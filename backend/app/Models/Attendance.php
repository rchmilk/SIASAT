<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    protected $table = 'attendances';

    protected $fillable = ['attendance_session_id', 'kst_detail_id', 'attended_at'];

    protected function casts(): array
    {
        return [
            'attended_at' => 'datetime',
        ];
    }

    public function attendanceSession(): BelongsTo
    {
        return $this->belongsTo(AttendanceSession::class);
    }

    public function kstDetail(): BelongsTo
    {
        return $this->belongsTo(KstDetail::class);
    }
}
