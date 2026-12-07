<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\CourseClass;
use App\Models\Kst;
use App\Models\KstDetail;
use App\Models\Student;
use App\Support\GradeScale;
use App\Support\RegistrationEligibility;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class KstController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Kst::query()
            ->with($this->relations())
            ->orderByDesc('academic_year_id')
            ->orderBy('student_id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0)
                ->whereHas('academicYear', fn (Builder $q) => $q->where('is_active', true));
        } elseif ($user->role === 'dosen') {
            $query->whereHas('student', fn (Builder $q) => $q->where('advisor_id', $user->lecturer?->id ?? 0));
        } else {
            $query->whereHas('academicYear', fn (Builder $q) => $q->where('is_active', true));

            if ($request->filled('student_id')) {
                $query->where('student_id', $request->query('student_id'));
            }
        }

        if ($request->filled('academic_year_id')) {
            $query->where('academic_year_id', $request->query('academic_year_id'));
        }

        return response()->json($this->pagePayload(
            $query,
            $request,
            function (Builder $q, string $term) {
                $q->whereHas('student', function (Builder $s) use ($term) {
                    $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
                });
            },
            fn (Kst $kst) => $this->serialize($kst)
        ));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'student_id' => ['nullable', 'exists:students,id'],
            'course_class_ids' => ['required', 'array', 'min:1'],
            'course_class_ids.*' => ['integer', 'exists:course_classes,id'],
        ]);

        $student = $this->resolveStudent($request, $validated['student_id'] ?? null);

        $academicYear = AcademicYear::findOrFail($validated['academic_year_id']);

        if (! $academicYear->is_active) {
            throw ValidationException::withMessages([
                'academic_year_id' => ['Periode kuliah tidak aktif'],
            ]);
        }

        $this->ensureRegistrationEligibility($request, $student, $academicYear);
        $enforceProgram = $request->user()->role === 'mahasiswa';

        $kst = DB::transaction(function () use ($student, $academicYear, $validated, $enforceProgram) {
            $kst = Kst::firstOrCreate([
                'student_id' => $student->id,
                'academic_year_id' => $academicYear->id,
            ], ['is_locked' => false]);

            if ($kst->is_locked) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ['KST sudah terkunci sehingga tidak dapat diubah'],
                ]);
            }

            $this->addClasses($kst, $validated['course_class_ids'], $enforceProgram);

            return $kst;
        });

        return $this->created($this->serialize($kst->fresh()), 'KST tersimpan');
    }

    public function show(Request $request, Kst $kst): JsonResponse
    {
        $this->authorizeKst($request, $kst);

        return $this->ok($this->serialize($kst->fresh()), 'Detail KST');
    }

    public function addDetail(Request $request, Kst $kst): JsonResponse
    {
        $this->authorizeKst($request, $kst);

        $validated = $request->validate([
            'course_class_id' => ['required', 'integer', 'exists:course_classes,id'],
        ]);

        DB::transaction(function () use ($kst, $validated, $request) {
            $kst = Kst::whereKey($kst->id)->lockForUpdate()->firstOrFail();
            $kst->loadMissing('academicYear');

            if ($kst->is_locked) {
                throw ValidationException::withMessages([
                    'course_class_id' => ['KST terkunci sehingga tidak dapat diubah'],
                ]);
            }

            if (! $kst->academicYear?->is_active) {
                throw ValidationException::withMessages([
                    'course_class_id' => ['Periode kuliah tidak aktif'],
                ]);
            }

            $this->ensureRegistrationEligibility($request, $kst->student, $kst->academicYear);

            $this->addClasses($kst, [$validated['course_class_id']], $request->user()->role === 'mahasiswa');
        });

        return $this->created($this->serialize($kst->fresh()), 'Kelas ditambahkan ke KST');
    }

    public function removeDetail(Request $request, Kst $kst, KstDetail $detail): JsonResponse
    {
        $this->authorizeKst($request, $kst);

        if ($detail->kst_id !== $kst->id) {
            abort(404);
        }

        if ($kst->is_locked) {
            return $this->fail('KST terkunci sehingga tidak dapat diubah', 422);
        }

        $kst->loadMissing(['academicYear', 'student']);

        if ($request->user()->role === 'mahasiswa') {
            $eligibility = RegistrationEligibility::evaluate($kst->student, $kst->academicYear);

            if ($eligibility['reasons'] !== []) {
                return $this->fail($eligibility['reasons'][0], 422, ['registration' => $eligibility['reasons']]);
            }
        }

        $detail->delete();

        return $this->ok($this->serialize($kst->fresh()), 'Kelas dihapus dari KST');
    }

    public function unlock(Request $request, Kst $kst): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $this->authorizeKst($request, $kst);
        $kst->update(['is_locked' => false]);

        return $this->ok($this->serialize($kst->fresh()), 'KST dibuka kembali');
    }

    private function ensureRegistrationEligibility(Request $request, Student $student, AcademicYear $academicYear): void
    {
        if ($request->user()->role !== 'mahasiswa') {
            return;
        }

        $eligibility = RegistrationEligibility::evaluate($student, $academicYear);

        if ($eligibility['reasons'] !== []) {
            throw ValidationException::withMessages([
                'course_class_ids' => $eligibility['reasons'],
            ]);
        }
    }

    private function addClasses(Kst $kst, array $classIds, bool $enforceProgram = false): void
    {
        foreach ($classIds as $classId) {
            $class = CourseClass::with('course')->findOrFail($classId);

            if ($enforceProgram
                && $class->course->study_program_id !== $kst->student?->study_program_id
                && ! $class->is_shared) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ["Mata kuliah {$class->course->name} bukan dari program studi Anda dan tidak dibuka untuk share"],
                ]);
            }

            if ($class->academic_year_id !== $kst->academic_year_id) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ["Kelas {$class->code} bukan milik periode KST ini"],
                ]);
            }

            if ($kst->details()->where('course_class_id', $class->id)->exists()) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ["Kelas {$class->code} sudah diambil"],
                ]);
            }

            $courseTaken = $kst->details()
                ->whereHas('courseClass', fn (Builder $q) => $q->where('course_id', $class->course_id))
                ->exists();

            if ($courseTaken) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ["Mata kuliah {$class->course->name} sudah diambil pada kelas lain"],
                ]);
            }

            $taken = $class->kstDetails()->count();
            if ($taken >= $class->quota) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ["Kelas {$class->code} penuh"],
                ]);
            }

            $currentA = (int) $kst->details()->sum('credits_a');
            $maxA = (int) ($kst->student?->max_credits ?? GradeScale::maxCreditsA());

            if ($currentA + $class->course->credits_a > $maxA) {
                throw ValidationException::withMessages([
                    'course_class_ids' => ["Total SKS A melebihi batas maksimum {$maxA} SKS"],
                ]);
            }

            $kst->details()->create([
                'course_class_id' => $class->id,
                'credits_a' => $class->course->credits_a,
                'credits_b' => $class->course->credits_b,
            ]);
        }
    }

    private function resolveStudent(Request $request, ?int $studentId): Student
    {
        $user = $request->user();

        if ($user->role === 'mahasiswa') {
            if (! $user->student) {
                abort(422, 'Akun mahasiswa belum memiliki profil');
            }

            return $user->student;
        }

        if ($user->role === 'admin') {
            if (! $studentId) {
                throw ValidationException::withMessages([
                    'student_id' => ['Pilih mahasiswa terlebih dahulu'],
                ]);
            }

            return Student::findOrFail($studentId);
        }

        abort(403);
    }

    private function authorizeKst(Request $request, Kst $kst): void
    {
        $user = $request->user();

        if ($user->role === 'admin') {
            $kst->loadMissing('academicYear');

            if ($kst->academicYear?->is_active) {
                return;
            }

            abort(403, 'Admin hanya dapat mengakses KST periode aktif');
        }

        if ($user->role === 'mahasiswa' && $kst->student_id === $user->student?->id) {
            return;
        }

        if ($user->role === 'dosen' && $kst->student?->advisor_id === $user->lecturer?->id) {
            return;
        }

        abort(403);
    }

    private function relations(): array
    {
        return [
            'student.studyProgram',
            'academicYear',
            'details.courseClass.course',
            'details.courseClass.lecturer',
            'details.courseClass.schedules',
            'details.grade',
        ];
    }

    private function serialize(Kst $kst): array
    {
        $kst->loadMissing($this->relations());

        return array_merge($kst->toArray(), [
            'total_credits_a' => (int) $kst->details->sum('credits_a'),
            'total_credits_b' => (int) $kst->details->sum('credits_b'),
        ]);
    }
}
