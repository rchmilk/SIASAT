<?php

namespace App\Http\Controllers\Api;

use App\Models\Registration;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class RegistrationController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Registration::query()
            ->with(['student.studyProgram', 'academicYear', 'processor:id,name'])
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0);
        } elseif ($request->filled('student_id')) {
            $query->where('student_id', $request->query('student_id'));
        }

        if ($request->filled('academic_year_id')) {
            $query->where('academic_year_id', $request->query('academic_year_id'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->whereHas('student', function (Builder $s) use ($term) {
                $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_id' => ['required', 'exists:students,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'status' => ['required', Rule::in(['menunggu', 'disetujui', 'ditolak'])],
        ]);

        $exists = Registration::where('student_id', $validated['student_id'])
            ->where('academic_year_id', $validated['academic_year_id'])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'student_id' => ['Registrasi mahasiswa pada periode ini sudah tercatat'],
            ]);
        }

        $registration = Registration::create($validated + ['processed_by' => $request->user()->id]);

        return $this->created(
            $registration->load(['student', 'academicYear', 'processor:id,name']),
            'Registrasi tersimpan'
        );
    }

    public function update(Request $request, Registration $registration): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['menunggu', 'disetujui', 'ditolak'])],
        ]);

        $registration->update([
            'status' => $validated['status'],
            'processed_by' => $request->user()->id,
        ]);

        return $this->ok(
            $registration->fresh()->load(['student', 'academicYear', 'processor:id,name']),
            'Status registrasi diperbarui'
        );
    }
}
