<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Public `GET /api/v1/recipes`: published() scope, case-insensitive literal search
 * and page-size bounds. Fixtures exist only in the test database.
 */
class PublicRecipeCatalogueSearchTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    /** @return list<int> */
    private function ids(string $query = ''): array
    {
        return array_column($this->getJson('/api/v1/recipes'.$query)->assertOk()->json('data'), 'id');
    }

    public function test_search_ignores_letter_case(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Fixture Kukul Mas Title']);
        $this->makePublishedRecipe(['source_title' => 'Unrelated fixture']);

        $this->assertSame([$recipe->id], $this->ids('?search=kukul'));
        $this->assertSame([$recipe->id], $this->ids('?search=KUKUL%20MAS'));
    }

    public function test_search_matches_the_display_title_too(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Source fixture', 'display_title' => 'Display Fixture Wattakka']);

        $this->assertSame([$recipe->id], $this->ids('?search=wattakka'));
        $this->assertSame([$recipe->id], $this->ids('?search=source'));
    }

    public function test_like_wildcards_in_the_search_term_are_literal(): void
    {
        $this->makePublishedRecipe(['source_title' => 'Fixture one']);
        $literal = $this->makePublishedRecipe(['source_title' => 'Fixture 100% coconut']);

        $this->assertSame([], $this->ids('?search=%25%25%25missing'));
        $this->assertSame([$literal->id], $this->ids('?search=100%25'));
        $this->assertSame([], $this->ids('?search=Fixture_one'));
    }

    public function test_index_hides_published_recipes_that_are_archived(): void
    {
        $visible = $this->makePublishedRecipe(['source_title' => 'Visible fixture']);
        $this->makePublishedRecipe(['source_title' => 'Archived fixture', 'archived_at' => now()]);
        $this->makeRecipe(['source_title' => 'Draft fixture', 'publication_status' => 'draft']);

        $this->assertSame([$visible->id], $this->ids());
        $this->assertSame([], $this->ids('?search=archived'));
    }

    public function test_detail_hides_unpublished_and_archived_recipes_from_the_public(): void
    {
        $visible = $this->makePublishedRecipe();
        $archivedFlag = $this->makePublishedRecipe(['archived_at' => now()]);
        $archived = $this->makeRecipe(['publication_status' => 'archived', 'archived_at' => now()]);
        $draft = $this->makeRecipe(['publication_status' => 'draft']);
        $unpublished = $this->makeRecipe(['publication_status' => 'unpublished']);

        $this->getJson("/api/v1/recipes/{$visible->id}")->assertOk();
        foreach ([$archivedFlag, $archived, $draft, $unpublished] as $recipe) {
            $this->getJson("/api/v1/recipes/{$recipe->id}")->assertForbidden();
        }

        // Signed-in customers get no more than the public.
        $this->asSessionUser($this->customer())
            ->getJson("/api/v1/recipes/{$archivedFlag->id}")
            ->assertForbidden();
    }

    public function test_search_and_category_filter_combine(): void
    {
        $this->makePublishedRecipe(['category' => 'brinjal', 'source_title' => 'Fixture curry A']);
        $chicken = $this->makePublishedRecipe(['category' => 'chicken', 'source_title' => 'Fixture curry B']);

        $this->assertSame([$chicken->id], $this->ids('?category=chicken&search=CURRY'));
    }

    public function test_page_size_is_bounded(): void
    {
        $this->makePublishedRecipe();
        $this->makePublishedRecipe();

        $this->getJson('/api/v1/recipes?per_page=0')->assertOk()->assertJsonPath('meta.per_page', 1);
        $this->getJson('/api/v1/recipes?per_page=-5')->assertOk()->assertJsonPath('meta.per_page', 1);
        $this->getJson('/api/v1/recipes?per_page=500')->assertOk()->assertJsonPath('meta.per_page', 100);
    }

    public function test_list_items_keep_the_summary_contract(): void
    {
        $this->makePublishedRecipe(['category' => 'potato', 'base_servings' => '2.500']);

        $item = $this->getJson('/api/v1/recipes')->assertOk()->json('data.0');

        $this->assertSame('potato', $item['category']['slug']);
        $this->assertSame('2.5', $item['base_servings']);
        $this->assertArrayNotHasKey('ingredients', $item);
        $this->assertArrayNotHasKey('instructions', $item);
    }
}
