<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recipe_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete()->restrictOnUpdate();
            $table->foreignId('recipe_id')->constrained('recipes')->cascadeOnDelete()->restrictOnUpdate();
            $table->timestamp('viewed_at')->useCurrent();
            $table->timestamps();
            $table->index(['user_id', 'viewed_at'], 'recipe_history_user_viewed_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recipe_histories');
    }
};
