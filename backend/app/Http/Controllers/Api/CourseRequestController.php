<?php

namespace App\Http\Controllers\Api;

use App\Models\CourseRequest;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CourseRequestController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = CourseRequest::query()
            ->with(['student.studyProgram', 'academicYear', 'course', 'processor:id,name'])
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
            $q->where(function (Builder $sub) use ($term) {
                $sub->whereHas('course', fn (Builder $c) => $c->where('name', 'like', "%{$term}%")->orWhere('code', 'like', "%{$term}%"))
                    ->orWhereHas('student', fn (Builder $s) => $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%"));
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            return $this->fail('Hanya mahasiswa yang dapat mengajukan request mata kuliah', 403);
        }

        $validated = $request->validate([
            'course_id' => ['required', 'exists:courses,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);

        $courseRequest = CourseRequest::create($validated + [
            'student_id' => $user->student->id,
            'reason' => $validated['reason'] ?? 'Pengajuan mahasiswa',
            'status' => 'diajukan',
        ]);

        return $this->created(
            $courseRequest->load(['student', 'academicYear', 'course']),
            'Request mata kuliah tersimpan'
        );
    }

    public function update(Request $request, CourseRequest $courseRequest): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak'])],
        ]);

        $courseRequest->update([
            'status' => $validated['status'],
            'processed_by' => $request->user()->id,
        ]);

        return $this->ok(
            $courseRequest->fresh()->load(['student', 'academicYear', 'course', 'processor:id,name']),
            'Request mata kuliah diproses'
        );
    }
}
