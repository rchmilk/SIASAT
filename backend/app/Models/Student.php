<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Student extends Model
{
    protected $table = 'students';

    protected $fillable = [
        'user_id', 'nim', 'name', 'study_program_id', 'angkatan', 'status', 'max_credits', 'advisor_id', 'created_by',
        'birth_place', 'birth_date', 'nik', 'kk_number', 'phone', 'personal_email',
        'bank_name', 'bank_account', 'account_holder', 'account_relation', 'parent_name', 'parent_nip',
        'parent_rank', 'parent_office', 'parent_pension_office', 'parent_purpose', 'address',
    ];

    protected function casts(): array
    {
        return [
            'angkatan' => 'integer',
            'max_credits' => 'integer',
            'birth_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function studyProgram(): BelongsTo
    {
        return $this->belongsTo(StudyProgram::class, 'study_program_id');
    }

    public function advisor(): BelongsTo
    {
        return $this->belongsTo(Lecturer::class, 'advisor_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function ksts(): HasMany
    {
        return $this->hasMany(Kst::class, 'student_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }

    public function kkmPoints(): HasMany
    {
        return $this->hasMany(KkmPoint::class);
    }

    public function dispensations(): HasMany
    {
        return $this->hasMany(Dispensation::class);
    }

    public function certificateLetters(): HasMany
    {
        return $this->hasMany(CertificateLetter::class);
    }

    public function courseRequests(): HasMany
    {
        return $this->hasMany(CourseRequest::class);
    }

    public function finalProjects(): HasMany
    {
        return $this->hasMany(FinalProject::class);
    }

    public function bookLoans(): HasMany
    {
        return $this->hasMany(BookLoan::class);
    }
}
