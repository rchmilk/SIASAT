<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Grade extends Model
{
    protected $table = 'grades';

    protected $fillable = ['kst_detail_id', 'score', 'letter', 'weight', 'graded_by'];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'weight' => 'float',
        ];
    }

    public function kstDetail(): BelongsTo
    {
        return $this->belongsTo(KstDetail::class);
    }

    public function grader(): BelongsTo
    {
        return $this->belongsTo(Lecturer::class, 'graded_by');
    }
}
