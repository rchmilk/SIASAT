<?php

namespace App\Http\Controllers\Api;

use App\Models\ClassFeedback;
use App\Models\KstDetail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClassFeedbackController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = ClassFeedback::query()
            ->with(['attendanceSession.courseClass.course', 'student'])
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0);
        } elseif ($user->role === 'dosen') {
            $query->whereHas('attendanceSession.courseClass', fn (Builder $q) => $q->where('lecturer_id', $user->lecturer?->id ?? 0));
        }

        return $this->paginate($query, $request);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            return $this->fail('Hanya mahasiswa yang dapat mengirim kritik dan saran', 403);
        }

        $validated = $request->validate([
            'attendance_session_id' => ['required', 'exists:attendance_sessions,id'],
            'feedback' => ['required', 'string', 'max:2000'],
        ]);

        $session = \App\Models\AttendanceSession::findOrFail($validated['attendance_session_id']);

        $participates = KstDetail::query()
            ->where('course_class_id', $session->course_class_id)
            ->whereHas('kst', fn (Builder $q) => $q->where('student_id', $user->student?->id ?? 0))
            ->exists();

        if (! $participates) {
            abort(403, 'Anda bukan peserta kelas ini');
        }

        $feedback = ClassFeedback::create([
            'attendance_session_id' => $session->id,
            'student_id' => $user->student->id,
            'feedback' => $validated['feedback'],
        ]);

        return $this->created($feedback->load(['attendanceSession.courseClass.course', 'student']), 'Kritik dan saran tersimpan');
    }
}
