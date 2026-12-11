<?php

namespace App\Console\Commands;

use App\Models\Ingredient;
use App\Models\Recipe;
use App\Models\RecipeCategory;
use App\Models\RecipeSource;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Loads the recipe catalogue exported from the project workbook
 * (data/recipes/Sri_Lankan_Recipes_Master_Final.xlsx, via
 * research/scripts/export_recipe_catalogue.py) into the database.
 *
 * Safe to run again: recipes are matched by source_recipe_id, their fields
 * are refreshed and their ingredient lines and steps are replaced. Existing
 * publication status is kept unless --publish is given. Recipes stay
 * "unreviewed" because the workbook says expert approval is pending.
 */
class ImportRecipeCatalogue extends Command
{
    protected $signature = 'recipes:import
        {path? : JSON file (default: database/data/recipe_catalogue_v1.json)}
        {--publish : Publish imported recipes so customers can see them}
        {--dry-run : Validate and report without writing}';

    protected $description = 'Import the Sri Lankan recipe catalogue (recipes, ingredients, steps, sources)';

    /** Catalogue names for the six main ingredients (match the recognition labels). */
    private const MAIN_INGREDIENT_NAMES = [
        'Brinjal' => 'Brinjal',
        'Chicken' => 'Chicken',
        'Jackfruit' => 'Jackfruit',
        'Dhal' => 'Dhal',
        'Potato' => 'Potato',
        'Pumpkin' => 'Pumpkin',
    ];

    public function handle(): int
    {
        $path = (string) ($this->argument('path') ?? database_path('data/recipe_catalogue_v1.json'));
        if (! is_file($path)) {
            $this->error("File not found: {$path}");

            return self::FAILURE;
        }

        $data = json_decode((string) file_get_contents($path), true);
        if (! is_array($data) || ! isset($data['recipes']) || ! is_array($data['recipes'])) {
            $this->error('The file is not a recipe catalogue export.');

            return self::FAILURE;
        }

        $categories = RecipeCategory::query()->pluck('id', 'slug');
        $problems = [];
        foreach ($data['recipes'] as $i => $recipe) {
            foreach (['source_recipe_id', 'source_title', 'category_slug', 'main_ingredient'] as $key) {
                if (empty($recipe[$key])) {
                    $problems[] = "Recipe #{$i}: missing {$key}";
                }
            }
            if (! empty($recipe['category_slug']) && ! $categories->has($recipe['category_slug'])) {
                $problems[] = "{$recipe['source_recipe_id']}: unknown category {$recipe['category_slug']}";
            }
            if (empty($recipe['ingredients']) || empty($recipe['steps'])) {
                $problems[] = ($recipe['source_recipe_id'] ?? "#{$i}").': no ingredients or steps';
            }
        }
        if ($problems !== []) {
            foreach ($problems as $problem) {
                $this->error($problem);
            }

            return self::FAILURE;
        }

        $lineCount = array_sum(array_map(fn ($r) => count($r['ingredients']), $data['recipes']));
        $this->info(sprintf('%d recipes, %d ingredient lines in %s', count($data['recipes']), $lineCount, basename($path)));

        if ($this->option('dry-run')) {
            $this->info('Dry run: nothing written.');

            return self::SUCCESS;
        }

        $created = 0;
        $updated = 0;
        $publish = (bool) $this->option('publish');

        DB::transaction(function () use ($data, $categories, $publish, &$created, &$updated): void {
            $ingredientIds = [];

            foreach ($data['recipes'] as $row) {
                $recipe = Recipe::query()->firstOrNew(['source_recipe_id' => $row['source_recipe_id']]);
                $recipe->exists ? $updated++ : $created++;

                $recipe->forceFill([
                    'source_title' => $row['source_title'],
                    'source_category_label' => $row['main_ingredient'],
                    'category_id' => $categories[$row['category_slug']],
                    'origin_label' => 'Sri Lankan',
                    'recipe_type_source' => $row['recipe_type'] ?? null,
                    'cooking_variation_source' => $row['cooking_variation'] ?? null,
                    'region_source' => $row['region'] ?? null,
                    'source_description' => $row['description'] ?? null,
                    'source_yield_text' => isset($row['base_servings']) ? (string) $row['base_servings'] : null,
                    'base_servings' => $row['base_servings'] ?? null,
                    'yield_basis' => $row['yield_basis'] ?? 'unknown',
                    'preparation_minutes' => $row['preparation_minutes'] ?? null,
                    'preparation_time_basis' => $row['time_basis'] ?? 'unknown',
                    'cooking_minutes' => $row['cooking_minutes'] ?? null,
                    'cooking_time_basis' => $row['time_basis'] ?? 'unknown',
                    'total_minutes' => $row['total_minutes'] ?? null,
                    'total_time_basis' => isset($row['total_minutes']) ? 'derived' : 'unknown',
                    'source_method_text' => $row['method'] ?? null,
                ]);
                if (! $recipe->exists) {
                    $recipe->validation_status = 'unreviewed';
                    $recipe->publication_status = 'draft';
                }
                if ($publish) {
                    $recipe->publication_status = 'published';
                    $recipe->published_at ??= now();
                    $recipe->archived_at = null;
                }
                $recipe->save();

                $recipe->ingredients()->delete();
                foreach (array_values($row['ingredients']) as $order => $line) {
                    $catalogueName = $line['is_main']
                        ? self::MAIN_INGREDIENT_NAMES[$row['main_ingredient']] ?? $line['name']
                        : $line['name'];
                    $key = Ingredient::normalizeName($catalogueName);
                    $ingredientIds[$key] ??= Ingredient::query()->firstOrCreate(
                        ['normalized_name' => $key],
                        ['canonical_name' => Str::squish($catalogueName), 'status' => 'active'],
                    )->id;

                    $recipe->ingredients()->create([
                        'ingredient_id' => $ingredientIds[$key],
                        'source_line_id' => $line['source_line_id'] ?? null,
                        'source_order' => $order + 1,
                        'source_ingredient_name' => $line['name'],
                        'source_ingredient_category' => $line['category'] ?? null,
                        'source_is_main_ingredient' => (bool) $line['is_main'],
                        'original_quantity_text' => $line['original_quantity'] ?? null,
                        'original_unit_text' => $line['original_unit'] ?? null,
                        'quantity_kind' => $line['quantity_kind'] ?? 'unparsed',
                        'quantity_value' => $line['quantity_value'] ?? null,
                        'quantity_upper_bound' => $line['quantity_upper'] ?? null,
                        'preparation_note' => $line['preparation'] ?? null,
                        'source_required_label' => $line['required'] ?? null,
                        'source_notes' => $line['notes'] ?? null,
                    ]);
                }

                $recipe->instructions()->delete();
                foreach (array_values($row['steps']) as $order => $step) {
                    $recipe->instructions()->create(['source_order' => $order + 1, 'source_text' => $step]);
                }

                $source = $row['source'] ?? [];
                RecipeSource::query()->updateOrCreate(
                    ['recipe_id' => $recipe->id, 'source_id' => $source['source_id'] ?? $row['source_recipe_id']],
                    [
                        'source_title' => $source['title'] ?? null,
                        'source_url' => $source['url'] ?? null,
                        'source_workbook' => $data['workbook'] ?? null,
                        'source_sheet' => $source['sheet'] ?? null,
                        'source_row' => $source['row'] ?? null,
                        'evidence_notes' => $source['evidence_notes'] ?? null,
                    ],
                );
            }
        });

        $this->info("Imported: {$created} new, {$updated} updated".($publish ? ', all published.' : '. New recipes are drafts (use --publish to show them to customers).'));

        return self::SUCCESS;
    }
}
