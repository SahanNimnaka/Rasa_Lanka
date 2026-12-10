<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saved_recipes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete()->restrictOnUpdate();
            $table->foreignId('recipe_id')->constrained('recipes')->cascadeOnDelete()->restrictOnUpdate();
            $table->timestamps();
            $table->unique(['user_id', 'recipe_id'], 'saved_recipes_user_recipe_unique');
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saved_recipes');
    }
};
