<?php

namespace App\Http\Controllers\Api;

use App\Models\Assignment;
use App\Models\Kst;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AssignmentController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Assignment::query()
            ->with(['courseClass.course', 'courseClass.lecturer', 'courseClass.academicYear'])
            ->withCount('submissions')
            ->orderByDesc('due_at');

        if ($user->role === 'dosen') {
            $query->whereHas('courseClass', fn (Builder $q) => $q->where('lecturer_id', $user->lecturer?->id ?? 0))
                ->whereHas('courseClass.academicYear', fn (Builder $q) => $q->where('is_active', true));
        } elseif ($user->role === 'mahasiswa') {
            $studentId = $user->student?->id ?? 0;
            $query->whereHas('courseClass.kstDetails.kst', fn (Builder $q) => $q
                ->where('student_id', $studentId)
                ->whereHas('academicYear', fn (Builder $year) => $year->where('is_active', true)));
            $query->with(['submissions' => function ($q) use ($studentId) {
                $q->whereHas('kstDetail.kst', fn (Builder $k) => $k->where('student_id', $studentId));
            }]);
        }

        if ($request->filled('course_class_id')) {
            $query->where('course_class_id', $request->query('course_class_id'));
        }
        if ($request->filled('academic_year_id')) {
            $query->whereHas('courseClass', fn (Builder $q) => $q->where('academic_year_id', $request->query('academic_year_id')));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where('title', 'like', "%{$term}%");
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'course_class_id' => ['required', 'exists:course_classes,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'due_at' => ['required', 'date'],
        ]);

        $this->authorizeClass($request, (int) $validated['course_class_id']);

        $assignment = Assignment::create($validated);

        return $this->created($assignment->load(['courseClass.course', 'courseClass.academicYear']), 'Tugas tersimpan');
    }

    public function show(Request $request, Assignment $assignment): JsonResponse
    {
        $this->authorizeView($request, $assignment);

        return $this->ok(
            $assignment->load(['courseClass.course', 'courseClass.lecturer', 'courseClass.academicYear']),
            'Detail tugas'
        );
    }

    public function update(Request $request, Assignment $assignment): JsonResponse
    {
        $this->authorizeClass($request, $assignment->course_class_id);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'due_at' => ['required', 'date'],
        ]);

        $assignment->update($validated);

        return $this->ok($assignment->load(['courseClass.course']), 'Tugas diperbarui');
    }

    public function destroy(Request $request, Assignment $assignment): JsonResponse|Response
    {
        $this->authorizeClass($request, $assignment->course_class_id);

        $assignment->delete();

        return $this->deleted();
    }

    private function authorizeClass(Request $request, int $classId): void
    {
        $user = $request->user();

        $owns = $user->role === 'dosen'
            && \App\Models\CourseClass::whereKey($classId)->where('lecturer_id', $user->lecturer?->id ?? 0)->exists();

        if (! $owns) {
            abort(403);
        }
    }

    private function authorizeView(Request $request, Assignment $assignment): void
    {
        $user = $request->user();

        if ($user->role === 'dosen') {
            $this->authorizeClass($request, $assignment->course_class_id);

            return;
        }

        $participates = $assignment->courseClass->kstDetails()
            ->whereHas('kst', fn (Builder $q) => $q->where('student_id', $user->student?->id ?? 0))
            ->exists();

        if (! $participates) {
            abort(403);
        }
    }
}
