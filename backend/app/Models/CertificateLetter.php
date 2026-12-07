<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CertificateLetter extends Model
{
    protected $table = 'certificate_letters';

    protected $fillable = ['student_id', 'type', 'purpose', 'payload', 'status', 'letter_file', 'processed_by'];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function processor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }
}
