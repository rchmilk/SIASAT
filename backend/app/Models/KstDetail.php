<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class KstDetail extends Model
{
    protected $table = 'kst_details';

    protected $fillable = ['kst_id', 'course_class_id', 'credits_a', 'credits_b'];

    protected function casts(): array
    {
        return [
            'credits_a' => 'integer',
            'credits_b' => 'integer',
        ];
    }

    public function kst(): BelongsTo
    {
        return $this->belongsTo(Kst::class);
    }

    public function courseClass(): BelongsTo
    {
        return $this->belongsTo(CourseClass::class);
    }

    public function grade(): HasOne
    {
        return $this->hasOne(Grade::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(AssignmentSubmission::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }
}
