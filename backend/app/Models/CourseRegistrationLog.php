<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourseRegistrationLog extends Model
{
    protected $table = 'course_registration_logs';

    public const UPDATED_AT = null;

    protected $fillable = ['is_open', 'changed_by'];

    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
        ];
    }

    public function changer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
