<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AttendanceSession extends Model
{
    protected $table = 'attendance_sessions';

    protected $fillable = ['course_class_id', 'meeting_no', 'topic', 'material', 'material_link', 'join_link', 'code', 'opens_at', 'closes_at'];

    protected $hidden = ['code'];

    protected function casts(): array
    {
        return [
            'meeting_no' => 'integer',
            'opens_at' => 'datetime',
            'closes_at' => 'datetime',
        ];
    }

    public function courseClass(): BelongsTo
    {
        return $this->belongsTo(CourseClass::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    public function feedbacks(): HasMany
    {
        return $this->hasMany(ClassFeedback::class);
    }
}
