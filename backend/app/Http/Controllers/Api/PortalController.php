<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\FinalProject;
use App\Models\Invoice;
use App\Models\KkmPoint;
use App\Models\Kst;
use App\Models\KstDetail;
use App\Models\Registration;
use App\Support\GradeScale;
use App\Support\RegistrationEligibility;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PortalController extends ApiController
{
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa' || ! $user->student) {
            return $this->fail('Portal ini hanya untuk mahasiswa', 403);
        }

        $student = $user->student->loadMissing(['studyProgram.faculty', 'advisor']);
        $activeYear = AcademicYear::where('is_active', true)->first();

        $kst = null;
        if ($activeYear) {
            $kst = Kst::query()
                ->where('student_id', $student->id)
                ->where('academic_year_id', $activeYear->id)
                ->with(['details.courseClass.course', 'details.courseClass.lecturer', 'details.courseClass.schedules', 'details.grade'])
                ->first();
        }

        $registration = $activeYear
            ? Registration::where('student_id', $student->id)->where('academic_year_id', $activeYear->id)->first()
            : null;

        $invoiceQuery = Invoice::query()
            ->where('student_id', $student->id)
            ->withSum('payments as paid_total', 'amount');

        if ($activeYear) {
            $invoiceQuery->where('academic_year_id', $activeYear->id);
        }

        $invoices = $invoiceQuery->get();
        $invoiceTotal = (float) $invoices->sum('amount');
        $paidTotal = (float) $invoices->sum('paid_total');
        $remaining = max(0, $invoiceTotal - $paidTotal);

        $approvedKkm = KkmPoint::where('student_id', $student->id)->where('status', 'disetujui');
        $kkmByCategory = (clone $approvedKkm)
            ->select('category', DB::raw('sum(points) as points'))
            ->groupBy('category')
            ->pluck('points', 'category');

        $finalProject = FinalProject::where('student_id', $student->id)->latest('id')->first();

        $cumulativeCredits = (int) KstDetail::query()
            ->whereHas('kst', fn ($q) => $q->where('student_id', $student->id))
            ->sum('credits_a');

        $eligibility = RegistrationEligibility::evaluate($student, $activeYear);

        $details = $kst?->details ?? collect();
        $graded = $details->filter(fn ($detail) => $detail->grade !== null);
        $gradedCredits = (int) $graded->sum('credits_a');
        $weighted = $graded->sum(fn ($detail) => $detail->grade->weight * $detail->credits_a);

        return $this->ok([
            'student' => [
                'id' => $student->id,
                'nim' => $student->nim,
                'name' => $student->name,
                'angkatan' => $student->angkatan,
                'status' => $student->status,
                'study_program' => $student->studyProgram?->name,
                'study_program_id' => $student->study_program_id,
                'faculty' => $student->studyProgram?->faculty?->name,
                'faculty_id' => $student->studyProgram?->faculty_id,
                'advisor' => $student->advisor?->name,
                'profile' => $student,
            ],
            'academic_year' => $activeYear,
            'max_credits' => $student->max_credits ?? GradeScale::maxCreditsA(),
            'registration' => $registration,
            'course_registration_open' => $eligibility['course_registration_open'],
            'registration_eligibility' => $eligibility,
            'cumulative_credits' => $cumulativeCredits,
            'kst' => $kst ? [
                'id' => $kst->id,
                'is_locked' => $kst->is_locked,
                'total_credits_a' => (int) $details->sum('credits_a'),
                'total_credits_b' => (int) $details->sum('credits_b'),
                'course_count' => $details->count(),
                'gpa' => $gradedCredits > 0 ? round($weighted / $gradedCredits, 2) : null,
            ] : null,
            'billing' => [
                'total' => $invoiceTotal,
                'paid' => $paidTotal,
                'remaining' => $remaining,
                'invoice_count' => $invoices->count(),
                'unpaid_count' => $invoices->where('status', 'belum_lunas')->count(),
            ],
            'kkm' => [
                'total' => (int) $approvedKkm->sum('points'),
                'categories' => $kkmByCategory,
            ],
            'final_project' => $finalProject,
        ], 'Data portal mahasiswa');
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa' || ! $user->student) {
            return $this->fail('Portal ini hanya untuk mahasiswa', 403);
        }

        $validated = $request->validate([
            'birth_place' => ['nullable', 'string', 'max:100'],
            'birth_date' => ['nullable', 'date'],
            'nik' => ['nullable', 'string', 'max:20'],
            'kk_number' => ['nullable', 'string', 'max:20'],
            'phone' => ['nullable', 'string', 'max:30'],
            'personal_email' => ['nullable', 'email', 'max:150'],
            'bank_name' => ['nullable', 'string', 'max:50'],
            'bank_account' => ['nullable', 'string', 'max:50'],
            'account_holder' => ['nullable', 'string', 'max:150'],
            'account_relation' => ['nullable', 'string', 'max:50'],
        ]);

        DB::transaction(function () use ($user, $validated) {
            $user->student->update($validated);
        });

        return $this->ok($user->student->fresh()->load(['studyProgram.faculty', 'advisor']), 'Profil tersimpan');
    }
}
