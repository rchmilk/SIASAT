<?php

namespace App\Http\Controllers\Api;

use App\Models\Grade;
use App\Models\KstDetail;
use App\Support\GradeScale;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GradeController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Grade::query()
            ->with([
                'kstDetail.kst.student',
                'kstDetail.kst.academicYear',
                'kstDetail.courseClass.course',
                'kstDetail.courseClass.lecturer',
                'grader',
            ])
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->whereHas('kstDetail.kst', fn (Builder $q) => $q->where('student_id', $user->student?->id ?? 0));
        } elseif ($user->role === 'dosen') {
            $query->whereHas('kstDetail.courseClass', fn (Builder $q) => $q->where('lecturer_id', $user->lecturer?->id ?? 0))
                ->whereHas('kstDetail.kst.academicYear', fn (Builder $q) => $q->where('is_active', true));
        }

        if ($request->filled('course_class_id')) {
            $query->whereHas('kstDetail', fn (Builder $q) => $q->where('course_class_id', $request->query('course_class_id')));
        }
        if ($request->filled('academic_year_id')) {
            $query->whereHas('kstDetail.kst', fn (Builder $q) => $q->where('academic_year_id', $request->query('academic_year_id')));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->whereHas('kstDetail.kst.student', function (Builder $s) use ($term) {
                $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function update(Request $request, KstDetail $kstDetail): JsonResponse
    {
        $user = $request->user();
        $class = $kstDetail->courseClass;

        if ($user->role !== 'dosen') {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        if ($class->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Dosen hanya dapat menilai kelas yang diampu', 403);
        }

        $validated = $request->validate([
            'score' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        $score = round((float) $validated['score'], 2);
        $converted = GradeScale::convert($score);

        $grade = DB::transaction(fn () => Grade::updateOrCreate(
            ['kst_detail_id' => $kstDetail->id],
            [
                'score' => $score,
                'letter' => $converted['letter'],
                'weight' => $converted['weight'],
                'graded_by' => $user->lecturer?->id,
            ]
        ));

        return $this->ok(
            $grade->load(['kstDetail.kst.student', 'kstDetail.courseClass.course']),
            'Nilai tersimpan'
        );
    }

    public function destroy(Request $request, KstDetail $kstDetail): JsonResponse
    {
        $user = $request->user();
        $class = $kstDetail->courseClass;

        if ($user->role !== 'dosen' || $class->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        Grade::where('kst_detail_id', $kstDetail->id)->delete();

        return $this->deleted();
    }

    public function transcript(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa' || ! $user->student) {
            return $this->fail('Hanya mahasiswa yang memiliki rekap hasil studi', 403);
        }

        $details = KstDetail::query()
            ->whereHas('kst', fn (Builder $q) => $q->where('student_id', $user->student->id))
            ->with(['kst.academicYear', 'courseClass.course', 'grade'])
            ->get();

        $grouped = $details->groupBy(fn (KstDetail $detail) => $detail->kst->academic_year_id);

        $periods = [];
        $totalWeighted = 0.0;
        $totalCredits = 0;
        $totalCreditsAll = 0;

        foreach ($grouped as $yearId => $items) {
            $year = $items->first()->kst->academicYear;
            $graded = $items->filter(fn (KstDetail $detail) => $detail->grade !== null);

            $credits = (int) $graded->sum('credits_a');
            $weighted = $graded->sum(fn (KstDetail $detail) => $detail->grade->weight * $detail->credits_a);

            $totalWeighted += $weighted;
            $totalCredits += $credits;
            $totalCreditsAll += (int) $items->sum('credits_a');

            $periods[] = [
                'academic_year' => $year,
                'credits_a' => (int) $items->sum('credits_a'),
                'graded_credits_a' => $credits,
                'ip' => $credits > 0 ? round($weighted / $credits, 2) : null,
                'details' => $items->map(fn (KstDetail $detail) => [
                    'kst_detail_id' => $detail->id,
                    'course' => $detail->courseClass->course,
                    'class_code' => $detail->courseClass->code,
                    'credits_a' => $detail->credits_a,
                    'credits_b' => $detail->credits_b,
                    'grade' => $detail->grade,
                ])->values(),
            ];
        }

        $semesterRank = ['ganjil' => 1, 'genap' => 2];

        usort($periods, function ($a, $b) use ($semesterRank) {
            return ($b['academic_year']->year <=> $a['academic_year']->year)
                ?: ($semesterRank[$b['academic_year']->semester] <=> $semesterRank[$a['academic_year']->semester]);
        });

        return $this->ok([
            'gpa' => $totalCredits > 0 ? round($totalWeighted / $totalCredits, 2) : null,
            'total_credits_a' => $totalCreditsAll,
            'graded_credits_a' => $totalCredits,
            'periods' => $periods,
        ], 'Rekap hasil studi');
    }
}
