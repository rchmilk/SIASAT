<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinalProject extends Model
{
    protected $table = 'final_projects';

    protected $fillable = ['student_id', 'title', 'type', 'supervisor_id', 'status', 'note'];

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(Lecturer::class, 'supervisor_id');
    }
}
