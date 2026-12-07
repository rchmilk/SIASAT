<?php

namespace App\Http\Controllers\Api;

use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\KstDetail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubmissionController extends ApiController
{
    public function index(Request $request, Assignment $assignment): JsonResponse
    {
        $user = $request->user();

        if (! in_array($user->role, ['dosen', 'mahasiswa'], true)) {
            abort(403);
        }

        $query = AssignmentSubmission::query()
            ->where('assignment_id', $assignment->id)
            ->with(['kstDetail.kst.student', 'kstDetail.courseClass.course'])
            ->orderBy('submitted_at');

        if ($user->role === 'mahasiswa') {
            $query->whereHas('kstDetail.kst', fn ($q) => $q->where('student_id', $user->student?->id ?? 0));
        } elseif ($user->role === 'dosen') {
            $this->authorizeLecturer($request, $assignment);
        }

        return $this->paginate($query, $request, function ($q, string $term) {
            $q->whereHas('kstDetail.kst.student', function ($s) use ($term) {
                $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request, Assignment $assignment): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            abort(403);
        }

        $validated = $request->validate([
            'answer' => ['nullable', 'string', 'max:10000', 'required_without:attachment'],
            'attachment' => ['nullable', 'file', 'max:5120', 'mimes:pdf,doc,docx,zip,jpg,jpeg,png'],
        ]);

        $student = $user->student;

        $detail = KstDetail::query()
            ->where('course_class_id', $assignment->course_class_id)
            ->whereHas('kst', fn ($q) => $q->where('student_id', $student?->id ?? 0))
            ->first();

        if (! $detail) {
            abort(403, 'Anda bukan peserta kelas ini');
        }

        if (now()->greaterThan($assignment->due_at)) {
            throw ValidationException::withMessages([
                'answer' => ['Melewati batas pengumpulan tugas'],
            ]);
        }

        if (AssignmentSubmission::where('assignment_id', $assignment->id)->where('kst_detail_id', $detail->id)->exists()) {
            throw ValidationException::withMessages([
                'answer' => ['Tugas sudah dikumpulkan'],
            ]);
        }

        $attachment = null;
        if ($request->hasFile('attachment')) {
            $attachment = $request->file('attachment')->store('submissions', 'public');
        }

        $submission = DB::transaction(fn () => AssignmentSubmission::create([
            'assignment_id' => $assignment->id,
            'kst_detail_id' => $detail->id,
            'answer' => $validated['answer'] ?? null,
            'attachment' => $attachment,
            'submitted_at' => now(),
        ]));

        return $this->created(
            $submission->load(['kstDetail.kst.student']),
            'Tugas berhasil dikumpulkan'
        );
    }

    public function updateScore(Request $request, Assignment $assignment, AssignmentSubmission $submission): JsonResponse
    {
        if ($submission->assignment_id !== $assignment->id) {
            abort(404);
        }

        if ($request->user()->role !== 'dosen') {
            abort(403);
        }

        $this->authorizeLecturer($request, $assignment);

        $validated = $request->validate([
            'score' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);

        $submission->update(['score' => $validated['score']]);

        return $this->ok($submission->fresh()->load('kstDetail.kst.student'), 'Nilai tugas tersimpan');
    }

    private function authorizeLecturer(Request $request, Assignment $assignment): void
    {
        $owns = $assignment->courseClass()
            ->where('lecturer_id', $request->user()->lecturer?->id ?? 0)
            ->exists();

        if (! $owns) {
            abort(403);
        }
    }
}
