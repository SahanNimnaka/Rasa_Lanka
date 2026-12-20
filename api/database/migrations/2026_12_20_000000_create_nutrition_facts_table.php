<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Nutrition values for one ingredient (per 100 g) or one recipe (per serving).
 * Each row belongs to exactly one of the two. New table only.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nutrition_facts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ingredient_id')->nullable()->unique()->constrained('ingredients')->cascadeOnDelete()->restrictOnUpdate();
            $table->foreignId('recipe_id')->nullable()->unique()->constrained('recipes')->cascadeOnDelete()->restrictOnUpdate();
            $table->decimal('energy_kcal', 10, 2);
            foreach ([
                'protein_g', 'fat_g', 'saturated_fat_g', 'carbohydrate_g', 'fibre_g', 'sodium_mg',
                'potassium_mg', 'calcium_mg', 'iron_mg', 'vitamin_c_mg', 'vitamin_a_ug',
            ] as $column) {
                $table->decimal($column, 10, 2)->nullable();
            }
            // The food the values were measured on, e.g. "Brinjal, raw".
            $table->string('food_name', 255)->nullable();
            $table->string('source', 255)->nullable();
            $table->enum('confidence', ['high', 'medium', 'low'])->nullable();
            // "Salt to taste" has no amount, so the sodium value is a minimum.
            $table->boolean('salt_not_counted')->default(false);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE nutrition_facts ADD CONSTRAINT nutrition_facts_one_subject CHECK ((ingredient_id IS NULL) <> (recipe_id IS NULL))');
        }
    }

    public function down(): void
    {
        if (DB::table('nutrition_facts')->exists()) {
            throw new LogicException('Cannot roll back nutrition facts while nutrition data exists.');
        }

        Schema::dropIfExists('nutrition_facts');
    }
};
