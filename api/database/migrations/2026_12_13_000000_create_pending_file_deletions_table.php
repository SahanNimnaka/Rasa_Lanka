<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Files whose database rows are gone but which storage has not yet confirmed
 * deleted. media:purge-pending retries them hourly. New table only.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pending_file_deletions', function (Blueprint $table) {
            $table->id();
            $table->string('disk', 64);
            $table->string('storage_key', 1024);
            $table->string('reason', 64);
            $table->unsignedInteger('attempts')->default(0);
            // Exception class only; provider messages can contain bucket details.
            $table->string('last_error', 255)->nullable();
            $table->timestamp('last_attempt_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        if (DB::table('pending_file_deletions')->exists()) {
            throw new LogicException('Cannot roll back pending file deletions while files are still waiting to be deleted.');
        }

        Schema::dropIfExists('pending_file_deletions');
    }
};
