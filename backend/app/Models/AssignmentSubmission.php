<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AssignmentSubmission extends Model
{
    protected $table = 'assignment_submissions';

    protected $fillable = ['assignment_id', 'kst_detail_id', 'answer', 'attachment', 'submitted_at', 'score'];

    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
            'score' => 'float',
        ];
    }

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(Assignment::class);
    }

    public function kstDetail(): BelongsTo
    {
        return $this->belongsTo(KstDetail::class);
    }
}
