<?php

namespace App\Http\Controllers\Api;

use App\Models\Attendance;
use App\Models\AttendanceSession;
use App\Models\KstDetail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AttendanceController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Attendance::query()
            ->with([
                'attendanceSession.courseClass.course',
                'attendanceSession.courseClass.academicYear',
                'kstDetail.kst.student',
            ])
            ->orderByDesc('attended_at');

        if ($user->role === 'mahasiswa') {
            $query->whereHas('kstDetail.kst', fn (Builder $q) => $q->where('student_id', $user->student?->id ?? 0));
        } elseif ($user->role === 'dosen') {
            $query->whereHas('attendanceSession.courseClass', fn (Builder $q) => $q->where('lecturer_id', $user->lecturer?->id ?? 0));
        }

        if ($request->filled('attendance_session_id')) {
            $query->where('attendance_session_id', $request->query('attendance_session_id'));
        }

        return $this->paginate($query, $request);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            return $this->fail('Hanya mahasiswa yang dapat melakukan presensi', 403);
        }

        $validated = $request->validate([
            'attendance_session_id' => ['required', 'integer', 'exists:attendance_sessions,id'],
        ]);

        $session = AttendanceSession::findOrFail($validated['attendance_session_id']);

        $now = now();

        if ($now->lessThan($session->opens_at)) {
            throw ValidationException::withMessages(['attendance_session_id' => ['Sesi presensi belum dibuka']]);
        }

        if ($now->greaterThan($session->closes_at)) {
            throw ValidationException::withMessages(['attendance_session_id' => ['Sesi presensi sudah ditutup']]);
        }

        $detail = KstDetail::query()
            ->where('course_class_id', $session->course_class_id)
            ->whereHas('kst', fn (Builder $q) => $q->where('student_id', $user->student?->id ?? 0))
            ->first();

        if (! $detail) {
            abort(403, 'Anda bukan peserta kelas ini');
        }

        if (Attendance::where('attendance_session_id', $session->id)->where('kst_detail_id', $detail->id)->exists()) {
            throw ValidationException::withMessages(['attendance_session_id' => ['Presensi sudah tercatat untuk sesi ini']]);
        }

        $attendance = Attendance::create([
            'attendance_session_id' => $session->id,
            'kst_detail_id' => $detail->id,
            'attended_at' => now(),
        ]);

        return $this->created(
            $attendance->load(['attendanceSession.courseClass.course', 'kstDetail.kst.student']),
            'Presensi tercatat'
        );
    }
}
