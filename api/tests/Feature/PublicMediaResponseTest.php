<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\InteractsWithCatalog;
use Tests\TestCase;

/**
 * Public media responses are cached by browsers and shared caches (Vercel,
 * CDNs), so they must never carry the visitor's session or XSRF cookie.
 */
class PublicMediaResponseTest extends TestCase
{
    use InteractsWithCatalog;
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'filesystems.media_disk' => 'bucket',
            'filesystems.private_media_disk' => 'private-bucket',
            'sanctum.stateful' => ['spa.example.test'],
        ]);
        Storage::fake('bucket');
        Storage::fake('private-bucket');
    }

    /** A request as the browser sends it from the SPA: stateful origin plus existing cookies. */
    private function fromSpa(string $uri): TestResponse
    {
        return $this->withHeaders([
            'Referer' => 'https://spa.example.test/recipes/1',
            'Origin' => 'https://spa.example.test',
        ])->get($uri);
    }

    public function test_media_from_the_spa_sets_no_session_or_xsrf_cookie_and_is_publicly_cacheable(): void
    {
        $recipe = $this->makePublishedRecipe(['source_title' => 'Fixture curry']);
        $key = "recipe_media/{$recipe->id}/photo.png";
        Storage::disk('bucket')->put($key, base64_decode(self::PNG));
        $recipe->media()->create(['media_type' => 'image', 'storage_key' => $key, 'status' => 'ready', 'published_at' => now(), 'sort_order' => 0]);
        Storage::disk('bucket')->put('catalog-images/ingredient/1-abc.png', base64_decode(self::PNG));

        foreach (["/api/v1/media/{$key}" => 'max-age=300', '/api/v1/media/catalog-images/ingredient/1-abc.png' => 'max-age=86400'] as $uri => $maxAge) {
            $response = $this->fromSpa($uri)->assertOk();

            $this->assertSame([], $response->headers->getCookies(), $uri);
            $this->assertFalse($response->headers->has('Set-Cookie'), $uri);
            $cacheControl = (string) $response->headers->get('Cache-Control');
            $this->assertStringContainsString('public', $cacheControl, $uri);
            $this->assertStringContainsString($maxAge, $cacheControl, $uri);
            $this->assertStringNotContainsString('private', $cacheControl, $uri);
            $response->assertHeader('X-Content-Type-Options', 'nosniff');
            $response->assertHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        }
    }

    public function test_the_spa_still_gets_session_cookies_from_ordinary_api_routes(): void
    {
        // Guards the test above: the stateful set-up does issue cookies elsewhere.
        $response = $this->fromSpa('/sanctum/csrf-cookie')->assertNoContent();

        $names = array_map(fn ($cookie) => $cookie->getName(), $response->headers->getCookies());
        $this->assertContains('XSRF-TOKEN', $names);
    }

    public function test_private_customer_photos_and_other_paths_are_not_served(): void
    {
        Storage::disk('private-bucket')->put('ingredient_images/1/secret.jpg', 'x');
        Storage::disk('bucket')->put('ingredient_images/1/secret.jpg', 'x');
        Storage::disk('bucket')->put('other/file.txt', 'x');

        foreach ([
            'ingredient_images/1/secret.jpg',
            'other/file.txt',
            'recipe_media/../ingredient_images/1/secret.jpg',
            'recipe_media/1/missing.png',
        ] as $path) {
            $response = $this->fromSpa('/api/v1/media/'.$path)->assertNotFound();
            $this->assertSame([], $response->headers->getCookies(), $path);
            $this->assertStringNotContainsString('public', (string) $response->headers->get('Cache-Control'), $path);
        }
    }
}
