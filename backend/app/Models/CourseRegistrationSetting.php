<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourseRegistrationSetting extends Model
{
    protected $table = 'course_registration_settings';

    protected $fillable = ['is_open', 'updated_by'];

    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
        ];
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
