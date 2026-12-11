<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pantry_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete()->restrictOnUpdate();
            $table->foreignId('ingredient_id')->constrained('ingredients')->restrictOnDelete()->restrictOnUpdate();
            $table->decimal('quantity', 12, 4);
            $table->string('unit', 32);
            $table->timestamps();
            $table->unique(['user_id', 'ingredient_id'], 'pantry_entries_user_ingredient_unique');
            $table->index('user_id', 'pantry_entries_user_index');
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE pantry_entries ADD CONSTRAINT pantry_entries_quantity_positive CHECK (quantity > 0)');
        }
    }

    public function down(): void
    {
        if (DB::table('pantry_entries')->exists()) {
            throw new LogicException('Cannot roll back pantry entries while pantry data exists.');
        }

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE pantry_entries DROP CONSTRAINT pantry_entries_quantity_positive');
        }

        Schema::dropIfExists('pantry_entries');
    }
};
