<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** A stored file still to be deleted; see App\Support\FileDeletionQueue. */
#[Fillable(['disk', 'storage_key', 'reason', 'attempts', 'last_error', 'last_attempt_at'])]
class PendingFileDeletion extends Model
{
    protected function casts(): array
    {
        return [
            'attempts' => 'integer',
            'last_attempt_at' => 'datetime',
        ];
    }
}
