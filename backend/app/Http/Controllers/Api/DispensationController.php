<?php

namespace App\Http\Controllers\Api;

use App\Models\Dispensation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DispensationController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Dispensation::query()
            ->with(['student.studyProgram', 'academicYear', 'processor:id,name'])
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0);
        } elseif ($request->filled('student_id')) {
            $query->where('student_id', $request->query('student_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->whereHas('student', function (Builder $s) use ($term) {
                $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            return $this->fail('Hanya mahasiswa yang dapat mengajukan dispensasi', 403);
        }

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:2000'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'academic_year_id' => ['nullable', 'exists:academic_years,id'],
        ]);

        $dispensation = Dispensation::create($validated + [
            'student_id' => $user->student->id,
            'status' => 'diajukan',
        ]);

        return $this->created(
            $dispensation->load(['student', 'academicYear']),
            'Pengajuan dispensasi tersimpan'
        );
    }

    public function update(Request $request, Dispensation $dispensation): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak'])],
            'letter_file' => ['nullable', 'file', 'max:5120', 'mimes:pdf,jpg,jpeg,png'],
        ]);

        $letter = $dispensation->letter_file;

        if ($request->hasFile('letter_file')) {
            $letter = $request->file('letter_file')->store('dispensations', 'public');
        }

        $dispensation->update([
            'status' => $validated['status'],
            'letter_file' => $letter,
            'processed_by' => $request->user()->id,
        ]);

        return $this->ok(
            $dispensation->fresh()->load(['student', 'academicYear', 'processor:id,name']),
            'Pengajuan dispensasi diproses'
        );
    }
}
