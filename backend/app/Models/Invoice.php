<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    protected $table = 'invoices';

    protected $fillable = [
        'student_id', 'academic_year_id', 'type', 'amount', 'breakdown', 'due_date', 'status',
        'bank', 'virtual_account', 'va_expires_at', 'created_by', 'confirmed_by', 'confirmed_at',
    ];

    protected $hidden = ['bank', 'virtual_account', 'va_expires_at'];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'due_date' => 'date',
            'breakdown' => 'array',
            'va_expires_at' => 'date',
            'confirmed_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class, 'academic_year_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function confirmer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'confirmed_by');
    }

    protected function paidTotal(): Attribute
    {
        return Attribute::get(fn ($value) => $value === null ? 0.0 : (float) $value);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
