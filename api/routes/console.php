<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Customer ingredient photos are kept for 24 hours only (P3-11).
Schedule::command('ingredient-images:prune')->hourly()->withoutOverlapping();

// Retries file deletions that failed after their rows were removed.
Schedule::command('media:purge-pending')->hourly()->withoutOverlapping();
