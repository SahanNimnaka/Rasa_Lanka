<?php

namespace App\Console\Commands;

use App\Models\Ingredient;
use App\Models\NutritionFact;
use App\Models\Recipe;
use Illuminate\Console\Command;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Loads the nutrition research (data/recipes/RasaLanka_Curry_Nutrition_Research_v1.xlsx)
 * for the ingredients and recipes already in the database. Run it after recipes:import.
 *
 * Safe to run again: values and descriptions an admin has edited are kept.
 * --overwrite replaces nutrition values, never descriptions.
 */
class ImportNutrition extends Command
{
    protected $signature = 'nutrition:import
        {path? : JSON file (default: database/data/nutrition_v1.json)}
        {--overwrite : Replace nutrition values that already exist}
        {--dry-run : Report without writing}';

    protected $description = 'Import nutrition values and ingredient descriptions from the nutrition research';

    public function handle(): int
    {
        $path = (string) ($this->argument('path') ?? database_path('data/nutrition_v1.json'));
        $data = is_file($path) ? json_decode((string) file_get_contents($path), true) : null;
        if (! is_array($data) || ! isset($data['foods'], $data['ingredients'], $data['recipes'])) {
            $this->error("Not a nutrition export: {$path}");

            return self::FAILURE;
        }

        $dryRun = (bool) $this->option('dry-run');
        $count = ['ingredients' => 0, 'recipes' => 0, 'descriptions' => 0, 'kept' => 0];

        DB::transaction(function () use ($data, $dryRun, &$count): void {
            $ingredients = Ingredient::query()->with('nutrition')
                ->whereIn('normalized_name', array_map('strval', array_keys($data['ingredients'])))->get();
            foreach ($ingredients as $ingredient) {
                $row = $data['ingredients'][$ingredient->normalized_name];
                if (blank($ingredient->description)) {
                    $count['descriptions']++;
                    if (! $dryRun) {
                        $ingredient->update(['description' => $row['description']]);
                    }
                }
                if ($row['food'] !== null) {
                    $food = $data['foods'][$row['food']];
                    $this->put($ingredient, [...$food, 'food_name' => $food['name']], 'ingredients', $count, $dryRun);
                }
            }

            $recipes = Recipe::query()->with('nutrition')
                ->whereIn('source_recipe_id', array_keys($data['recipes']))->get();
            foreach ($recipes as $recipe) {
                $row = $data['recipes'][$recipe->source_recipe_id];
                if ((float) $recipe->base_servings !== (float) $row['servings']) {
                    $this->warn("{$recipe->source_recipe_id}: skipped, its servings differ from the research.");

                    continue;
                }
                $this->put($recipe, [...$row, 'source' => $data['recipe_source']], 'recipes', $count, $dryRun);
            }
        });

        $this->info(sprintf(
            '%s nutrition for %d ingredients and %d recipes, and %d ingredient descriptions. %d existing entries kept.',
            $dryRun ? 'Dry run: would write' : 'Wrote',
            $count['ingredients'], $count['recipes'], $count['descriptions'], $count['kept'],
        ));

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $values
     * @param  array<string, int>  $count
     */
    private function put(Ingredient|Recipe $subject, array $values, string $type, array &$count, bool $dryRun): void
    {
        if ($subject->nutrition !== null && ! $this->option('overwrite')) {
            $count['kept']++;

            return;
        }

        $count[$type]++;
        if (! $dryRun) {
            $subject->nutrition()->updateOrCreate([], Arr::only($values, [
                ...NutritionFact::NUTRIENTS, 'food_name', 'source', 'confidence', 'salt_not_counted', 'notes',
            ]));
        }
    }
}
