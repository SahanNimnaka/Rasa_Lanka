<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recipes', function (Blueprint $table) {
            $table->id();
            $table->string('source_recipe_id', 100)->nullable()->index();
            $table->text('source_title');
            $table->text('display_title')->nullable();
            $table->string('source_category_label', 100);
            $table->foreignId('category_id')->constrained('recipe_categories')->restrictOnDelete()->restrictOnUpdate();
            $table->string('origin_label', 100)->nullable();
            $table->text('recipe_type_source')->nullable();
            $table->text('cooking_variation_source')->nullable();
            $table->text('region_source')->nullable();
            $table->text('source_description')->nullable();
            $table->text('display_description')->nullable();
            $table->text('source_yield_text')->nullable();
            $table->decimal('base_servings', 10, 3)->nullable();
            $table->enum('yield_basis', ['unknown', 'source_stated', 'assumed', 'interpreted', 'conflicting'])->default('unknown');
            $table->text('source_preparation_time_text')->nullable();
            $table->unsignedInteger('preparation_minutes')->nullable();
            $table->enum('preparation_time_basis', ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'])->default('unknown');
            $table->text('source_cooking_time_text')->nullable();
            $table->unsignedInteger('cooking_minutes')->nullable();
            $table->enum('cooking_time_basis', ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'])->default('unknown');
            $table->text('source_total_time_text')->nullable();
            $table->unsignedInteger('total_minutes')->nullable();
            $table->enum('total_time_basis', ['unknown', 'source_stated', 'derived', 'estimated', 'conflicting'])->default('unknown');
            $table->text('source_method_text')->nullable();
            $table->enum('validation_status', ['unreviewed', 'in_review', 'validated', 'changes_requested', 'rejected'])->default('unreviewed');
            $table->enum('publication_status', ['draft', 'published', 'unpublished', 'archived'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['publication_status', 'category_id', 'id'], 'recipes_publication_category_index');
        });

        Schema::create('recipe_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->string('source_id', 120)->nullable();
            $table->text('source_title')->nullable();
            $table->text('source_url')->nullable();
            $table->string('source_workbook', 255)->nullable();
            $table->string('source_sheet', 120)->nullable();
            $table->unsignedInteger('source_row')->nullable();
            $table->text('source_reference')->nullable();
            $table->enum('rights_status', ['unreviewed', 'approved', 'restricted', 'unknown'])->default('unreviewed');
            $table->timestamp('verified_at')->nullable();
            $table->text('evidence_notes')->nullable();
            $table->timestamps();
            $table->index(['recipe_id', 'source_id'], 'recipe_sources_recipe_source_index');
        });

        Schema::create('recipe_ingredients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete()->restrictOnUpdate();
            $table->foreignId('ingredient_id')->nullable()->constrained('ingredients')->restrictOnDelete()->restrictOnUpdate();
            $table->string('source_line_id', 120)->nullable();
            $table->unsignedSmallInteger('source_order');
            $table->text('source_ingredient_name');
            $table->text('source_ingredient_category')->nullable();
            $table->boolean('source_is_main_ingredient')->nullable();
            $table->text('original_quantity_text')->nullable();
            $table->text('original_unit_text')->nullable();
            $table->enum('quantity_kind', ['exact', 'range', 'qualitative', 'unspecified', 'missing', 'ambiguous', 'unparsed'])->default('unparsed');
            $table->decimal('quantity_value', 12, 4)->nullable();
            $table->decimal('quantity_upper_bound', 12, 4)->nullable();
            $table->foreignId('parsed_unit_id')->nullable()->constrained('measurement_units')->restrictOnDelete()->restrictOnUpdate();
            $table->text('preparation_note')->nullable();
            $table->string('source_required_label', 80)->nullable();
            $table->text('source_notes')->nullable();
            $table->timestamps();
            $table->unique(['recipe_id', 'source_order'], 'recipe_ingredients_recipe_order_unique');
            $table->index('ingredient_id');
            $table->index('source_line_id');
        });

        Schema::create('recipe_instructions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->cascadeOnDelete()->restrictOnUpdate();
            $table->unsignedSmallInteger('source_order');
            $table->text('source_text');
            $table->text('display_text')->nullable();
            $table->timestamps();
            $table->unique(['recipe_id', 'source_order'], 'recipe_instructions_recipe_order_unique');
        });

        Schema::create('recipe_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->enum('media_type', ['image', 'video']);
            $table->string('storage_key', 512)->nullable()->unique();
            $table->text('external_url')->nullable();
            $table->string('provider_reference', 255)->nullable();
            $table->string('mime_type', 127)->nullable();
            $table->unsignedBigInteger('byte_size')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->string('title', 255)->nullable();
            $table->text('description')->nullable();
            $table->text('alt_text')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->enum('status', ['pending', 'ready', 'failed', 'unpublished', 'deleted'])->default('pending');
            $table->timestamp('published_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->timestamps();
            $table->index(['recipe_id', 'media_type', 'status', 'sort_order'], 'recipe_media_listing_index');
        });

        Schema::create('recipe_validation_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('recipe_id')->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->enum('review_type', ['recipe_expert', 'nutrition', 'content_rights', 'owner']);
            $table->enum('status', ['pending', 'approved', 'rejected', 'changes_requested'])->default('pending');
            $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('reviewer_name', 255)->nullable();
            $table->text('evidence_reference')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['recipe_id', 'review_type', 'status'], 'recipe_reviews_type_status_index');
        });

        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE recipes ADD CONSTRAINT recipes_base_servings_positive CHECK (base_servings IS NULL OR base_servings > 0)');
            DB::statement('ALTER TABLE recipes ADD CONSTRAINT recipes_time_values_nonnegative CHECK ((preparation_minutes IS NULL OR preparation_minutes >= 0) AND (cooking_minutes IS NULL OR cooking_minutes >= 0) AND (total_minutes IS NULL OR total_minutes >= 0))');
            DB::statement('ALTER TABLE recipe_sources ADD CONSTRAINT recipe_sources_source_row_positive CHECK (source_row IS NULL OR source_row > 0)');
            DB::statement('ALTER TABLE recipe_ingredients ADD CONSTRAINT recipe_ingredients_order_positive CHECK (source_order > 0)');
            DB::statement('ALTER TABLE recipe_ingredients ADD CONSTRAINT recipe_ingredients_quantity_nonnegative CHECK ((quantity_value IS NULL OR quantity_value >= 0) AND (quantity_upper_bound IS NULL OR quantity_upper_bound >= 0))');
            DB::statement("ALTER TABLE recipe_ingredients ADD CONSTRAINT recipe_ingredients_quantity_shape_check CHECK (
                (quantity_kind = 'exact' AND quantity_value IS NOT NULL AND quantity_upper_bound IS NULL)
                OR (quantity_kind = 'range' AND quantity_value IS NOT NULL AND quantity_upper_bound IS NOT NULL AND quantity_upper_bound >= quantity_value)
                OR (quantity_kind NOT IN ('exact', 'range') AND quantity_value IS NULL AND quantity_upper_bound IS NULL)
            )");
            DB::statement('ALTER TABLE recipe_instructions ADD CONSTRAINT recipe_instructions_order_positive CHECK (source_order > 0)');
            DB::statement('ALTER TABLE recipe_media ADD CONSTRAINT recipe_media_source_check CHECK ((storage_key IS NOT NULL AND external_url IS NULL AND provider_reference IS NULL) OR (storage_key IS NULL AND external_url IS NOT NULL AND provider_reference IS NULL) OR (storage_key IS NULL AND external_url IS NULL AND provider_reference IS NOT NULL))');
            DB::statement('ALTER TABLE recipe_media ADD CONSTRAINT recipe_media_order_positive CHECK (sort_order >= 0)');
            DB::statement('ALTER TABLE recipe_validation_reviews ADD CONSTRAINT recipe_reviews_reviewed_at_check CHECK ((status = \'pending\' AND reviewed_at IS NULL) OR (status <> \'pending\' AND reviewed_at IS NOT NULL))');
        }
    }

    public function down(): void
    {
        foreach (['recipe_validation_reviews', 'recipe_media', 'recipe_instructions', 'recipe_ingredients', 'recipe_sources', 'recipes'] as $table) {
            if (DB::table($table)->exists()) {
                throw new LogicException('Cannot roll back the recipe catalog schema while recipe data or review history exists.');
            }
        }

        Schema::dropIfExists('recipe_validation_reviews');
        Schema::dropIfExists('recipe_media');
        Schema::dropIfExists('recipe_instructions');
        Schema::dropIfExists('recipe_ingredients');
        Schema::dropIfExists('recipe_sources');
        Schema::dropIfExists('recipes');
    }
};
