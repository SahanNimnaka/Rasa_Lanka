<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ingredient_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete()->restrictOnUpdate();
            $table->string('storage_key');
            $table->string('original_name');
            $table->string('mime_type', 64);
            $table->unsignedInteger('file_size');
            $table->timestamp('expires_at');
            $table->timestamps();
            $table->index('user_id', 'ingredient_images_user_index');
            $table->index('expires_at', 'ingredient_images_expires_index');
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE ingredient_images ADD CONSTRAINT ingredient_images_file_size_positive CHECK (file_size > 0)');
        }
    }

    public function down(): void
    {
        if (DB::table('ingredient_images')->exists()) {
            throw new LogicException('Cannot roll back ingredient images while image data exists.');
        }

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE ingredient_images DROP CONSTRAINT ingredient_images_file_size_positive');
        }

        Schema::dropIfExists('ingredient_images');
    }
};
