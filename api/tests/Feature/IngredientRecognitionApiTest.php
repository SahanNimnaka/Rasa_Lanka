<?php

namespace Tests\Feature;

use App\Models\Ingredient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * POST /api/v1/ingredient-recognition. The Python recognition service is
 * faked with Http::fake(); no model runs in these tests, and every response
 * below is a fixture, not a model result.
 */
class IngredientRecognitionApiTest extends TestCase
{
    use RefreshDatabase;

    private const SERVICE = 'http://recognition.test';

    private const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'recognition.enabled' => true,
            'recognition.service_url' => self::SERVICE,
            'recognition.api_key' => 'test-key',
        ]);
    }

    private function photo(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('photo.png', base64_decode(self::PNG_1PX));
    }

    private function ingredient(string $name, string $status = 'active'): Ingredient
    {
        return Ingredient::query()->create([
            'canonical_name' => $name,
            'normalized_name' => Ingredient::normalizeName($name),
            'status' => $status,
        ]);
    }

    /** @param  array<string, mixed>  $overrides */
    private function serviceBody(array $overrides = []): array
    {
        return array_merge([
            'status' => 'completed',
            'ingredients' => [],
            'uncertain' => [],
            'detections' => [],
            'inference_ms' => 30.0,
            'model_version' => 'rasalanka6-yolo11n-v1',
            'known_labels' => ['brinjal', 'chicken', 'jackfruit', 'parippu', 'potato', 'pumpkin'],
        ], $overrides);
    }

    public function test_it_maps_service_labels_to_catalogue_ingredients(): void
    {
        $brinjal = $this->ingredient('Brinjal');
        $dhal = $this->ingredient('Dhal');

        Http::fake([self::SERVICE.'/*' => Http::response($this->serviceBody([
            'ingredients' => [['label' => 'brinjal', 'confidence' => 0.8123]],
            'uncertain' => [['label' => 'parippu', 'confidence' => 0.05], ['label' => 'pumpkin', 'confidence' => 0.2]],
        ]))]);

        $response = $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.provider', 'rasalanka6-yolo11n-v1')
            ->assertJsonCount(3, 'data.suggestions')
            ->assertJsonPath('data.suggestions.0.label', 'Brinjal')
            ->assertJsonPath('data.suggestions.0.ingredient_id', (string) $brinjal->id)
            ->assertJsonPath('data.suggestions.0.confidence', 81.2)
            ->assertJsonPath('data.suggestions.0.uncertain', false)
            ->assertJsonPath('data.suggestions.1.ingredient_id', (string) $dhal->id)
            ->assertJsonPath('data.suggestions.1.model_label', 'parippu')
            ->assertJsonPath('data.suggestions.1.uncertain', true)
            // No "Pumpkin" ingredient in the catalogue: suggestion kept, unlinked.
            ->assertJsonPath('data.suggestions.2.label', 'Pumpkin')
            ->assertJsonPath('data.suggestions.2.ingredient_id', null);

        Http::assertSent(fn (HttpRequest $request) => $request->url() === self::SERVICE.'/v1/recognize'
            && $request->hasHeader('X-Recognition-Key', 'test-key')
            && $request->isMultipart());
    }

    public function test_inactive_ingredients_and_unknown_labels_are_not_linked(): void
    {
        $this->ingredient('Potato', 'inactive');

        Http::fake([self::SERVICE.'/*' => Http::response($this->serviceBody([
            'ingredients' => [['label' => 'potato', 'confidence' => 0.9], ['label' => 'carrot', 'confidence' => 0.9]],
        ]))]);

        $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(1, 'data.suggestions')
            ->assertJsonPath('data.suggestions.0.ingredient_id', null);
    }

    public function test_it_reports_unavailable_when_disabled_without_calling_the_service(): void
    {
        config(['recognition.enabled' => false]);
        Http::fake();

        $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.status', 'unavailable');

        Http::assertNothingSent();
    }

    public function test_it_rejects_missing_and_non_image_uploads(): void
    {
        Http::fake();

        $this->postJson('/api/v1/ingredient-recognition', [])->assertStatus(422)->assertJsonValidationErrors('image', 'error.details');

        $this->post('/api/v1/ingredient-recognition', [
            'image' => UploadedFile::fake()->createWithContent('notes.txt', 'not an image'),
        ], ['Accept' => 'application/json'])->assertStatus(422)->assertJsonValidationErrors('image', 'error.details');

        Http::assertNothingSent();
    }

    public function test_it_returns_503_when_the_service_fails_or_is_down(): void
    {
        Http::fake([self::SERVICE.'/*' => Http::response(['detail' => 'boom'], 500)]);

        $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json'])
            ->assertStatus(503)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'recognition_unavailable');

        Http::fake([self::SERVICE.'/*' => fn () => throw new ConnectionException('refused')]);

        $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json'])
            ->assertStatus(503);
    }

    public function test_it_is_rate_limited(): void
    {
        Http::fake([self::SERVICE.'/*' => Http::response($this->serviceBody())]);

        for ($i = 0; $i < 10; $i++) {
            $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json'])->assertOk();
        }

        $this->post('/api/v1/ingredient-recognition', ['image' => $this->photo()], ['Accept' => 'application/json'])
            ->assertStatus(429);
    }
}
