<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\Course;
use App\Models\CourseClass;
use App\Models\Lecturer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class CourseClassController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = CourseClass::query()
            ->with(['course.studyProgram.faculty', 'academicYear', 'lecturer', 'schedules'])
            ->withCount('kstDetails as taken')
            ->orderByDesc('academic_year_id')
            ->orderBy('code');

        if ($request->user()?->role === 'mahasiswa') {
            $programId = $request->user()->student?->study_program_id ?? 0;

            if ($request->boolean('other_faculty')) {
                $query->where('is_shared', true)
                    ->whereHas('course', fn (Builder $course) => $course->where('study_program_id', '!=', $programId));
            } else {
                $query->whereHas('course', fn (Builder $course) => $course->where('study_program_id', $programId));
            }
        }

        if ($request->user()?->role === 'dosen') {
            $activeYearId = AcademicYear::where('is_active', true)->value('id');
            $query->where('lecturer_id', $request->user()->lecturer?->id ?? 0)
                ->where('academic_year_id', $activeYearId ?? 0);
        }

        foreach (['academic_year_id', 'course_id', 'lecturer_id'] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $request->query($filter));
            }
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('code', 'like', "%{$term}%")
                    ->orWhereHas('course', function (Builder $c) use ($term) {
                        $c->where('name', 'like', "%{$term}%")->orWhere('code', 'like', "%{$term}%");
                    });
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate(array_merge($this->rules(), [
            'code' => ['required', 'string', 'max:10'],
        ]));

        $this->guardDuplicateCode($validated, null);
        $this->guardLecturerFaculty($validated);

        $class = CourseClass::create($validated);

        return $this->created($class->load(['course', 'academicYear', 'lecturer', 'schedules']), 'Kelas tersimpan');
    }

    public function show(CourseClass $courseClass): JsonResponse
    {
        return $this->ok($courseClass->load(['course', 'academicYear', 'lecturer', 'schedules']), 'Detail kelas');
    }

    public function update(Request $request, CourseClass $courseClass): JsonResponse
    {
        $validated = $request->validate(array_merge($this->rules(), [
            'code' => ['required', 'string', 'max:10'],
        ]));

        $this->guardDuplicateCode($validated, $courseClass->id);
        $this->guardLecturerFaculty($validated);

        $courseClass->update($validated);

        return $this->ok($courseClass->load(['course', 'academicYear', 'lecturer', 'schedules']), 'Kelas diperbarui');
    }

    public function destroy(CourseClass $courseClass): JsonResponse|Response
    {
        if ($courseClass->kstDetails()->exists() || $courseClass->assignments()->exists()) {
            return $this->fail('Kelas masih memiliki peserta atau tugas sehingga tidak dapat dihapus', 422);
        }

        $courseClass->delete();

        return $this->deleted();
    }

    public function participants(Request $request, CourseClass $courseClass): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'dosen' && $courseClass->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Dosen hanya dapat melihat peserta kelas yang diampu', 403);
        }

        if ($user->role === 'mahasiswa') {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $details = $courseClass->kstDetails()
            ->with(['kst.student', 'grade'])
            ->get();

        $assignments = $courseClass->assignments()->orderBy('due_at')->get();

        $submissions = \App\Models\AssignmentSubmission::query()
            ->whereIn('assignment_id', $assignments->pluck('id'))
            ->get()
            ->groupBy('kst_detail_id');

        return $this->ok([
            'course_class' => $courseClass->load(['course', 'academicYear', 'lecturer', 'schedules']),
            'assignments' => $assignments,
            'participants' => $details->map(function ($detail) use ($submissions) {
                $own = $submissions->get($detail->id, collect());

                return [
                    'kst_detail_id' => $detail->id,
                    'student' => $detail->kst->student,
                    'credits_a' => $detail->credits_a,
                    'credits_b' => $detail->credits_b,
                    'grade' => $detail->grade,
                    'submissions' => $own->map(fn ($submission) => [
                        'id' => $submission->id,
                        'assignment_id' => $submission->assignment_id,
                        'submitted_at' => $submission->submitted_at,
                        'score' => $submission->score,
                    ])->values(),
                ];
            })->values(),
        ], 'Peserta kelas');
    }

    private function rules(): array
    {
        return [
            'course_id' => ['required', 'exists:courses,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'lecturer_id' => ['required', 'exists:lecturers,id'],
            'quota' => ['required', 'integer', 'min:1', 'max:500'],
            'is_shared' => ['sometimes', 'boolean'],
        ];
    }

    private function guardLecturerFaculty(array $validated): void
    {
        $lecturer = Lecturer::with('studyProgram')->find($validated['lecturer_id']);
        $course = Course::with('studyProgram')->find($validated['course_id']);

        if ($lecturer?->type !== 'tetap') {
            return;
        }

        if ($lecturer->studyProgram?->faculty_id !== $course?->studyProgram?->faculty_id) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'lecturer_id' => ['Dosen tetap hanya dapat mengajar di fakultasnya. Pilih dosen umum untuk kelas fakultas lain.'],
            ]);
        }
    }

    private function guardDuplicateCode(array $validated, ?int $ignoreId): void
    {
        $exists = CourseClass::query()
            ->where('course_id', $validated['course_id'])
            ->where('academic_year_id', $validated['academic_year_id'])
            ->where('code', $validated['code'])
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists();

        if ($exists) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'code' => ['Kode kelas sudah dipakai pada mata kuliah dan periode yang sama'],
            ]);
        }
    }
}
