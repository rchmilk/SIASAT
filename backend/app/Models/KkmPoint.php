<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KkmPoint extends Model
{
    protected $table = 'kkm_points';

    protected $fillable = ['student_id', 'title', 'points', 'category', 'proof', 'status', 'note', 'verified_by', 'verified_at'];

    protected function casts(): array
    {
        return [
            'points' => 'integer',
            'verified_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
