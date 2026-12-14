<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class CustomerIngredientImageApiTest extends TestCase
{
    use RefreshDatabase;

    private function authAs(User $user): string
    {
        return $user->createToken('test')->plainTextToken;
    }

    public function test_webp_image_upload_is_accepted(): void
    {
        $user = User::factory()->create();
        $token = $this->authAs($user);

        $webpFile = UploadedFile::fake()->create('ingredient.webp', 100);

        $this->withToken($token)
            ->postJson('/api/v1/me/ingredient-images', [
                'image' => $webpFile,
            ])
            ->assertCreated()
            ->assertJsonPath('data.url', null);
    }

    public function test_unsupported_image_format_is_rejected(): void
    {
        $user = User::factory()->create();
        $token = $this->authAs($user);

        $bmpFile = UploadedFile::fake()->create('ingredient.bmp', 100);

        $this->withToken($token)
            ->postJson('/api/v1/me/ingredient-images', [
                'image' => $bmpFile,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'validation_failed');
    }
}
