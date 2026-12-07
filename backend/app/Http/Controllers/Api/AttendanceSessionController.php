<?php

namespace App\Http\Controllers\Api;

use App\Models\AttendanceSession;
use App\Models\CourseClass;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AttendanceSessionController extends ApiController
{
    private const LOCAL_TIMEZONE = 'Asia/Jakarta';
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = AttendanceSession::query()
            ->with(['courseClass.course', 'courseClass.lecturer', 'courseClass.academicYear'])
            ->withCount('attendances')
            ->orderByDesc('opens_at');

        if ($user->role === 'dosen') {
            $query->whereHas('courseClass', fn (Builder $q) => $q->where('lecturer_id', $user->lecturer?->id ?? 0))
                ->whereHas('courseClass.academicYear', fn (Builder $q) => $q->where('is_active', true));
        } elseif ($user->role === 'mahasiswa') {
            $studentId = $user->student?->id ?? 0;
            $query->whereHas('courseClass.kstDetails.kst', fn (Builder $q) => $q->where('student_id', $studentId))
                ->whereHas('courseClass.academicYear', fn (Builder $q) => $q->where('is_active', true))
                ->with([
                    'attendances' => fn ($q) => $q->whereHas(
                        'kstDetail.kst',
                        fn (Builder $kst) => $kst->where('student_id', $studentId)
                    ),
                    'feedbacks' => fn ($q) => $q->where('student_id', $studentId),
                ]);
        }

        if ($request->filled('course_class_id')) {
            $query->where('course_class_id', $request->query('course_class_id'));
        }

        $search = function (Builder $q, string $term) {
            $q->whereHas('courseClass.course', function (Builder $c) use ($term) {
                $c->where('name', 'like', "%{$term}%")->orWhere('code', 'like', "%{$term}%");
            });
        };

        if ($user->role === 'mahasiswa') {
            return response()->json($this->pagePayload($query, $request, $search, function (AttendanceSession $session) {
                $now = now();
                $isOpen = $now->greaterThanOrEqualTo($session->opens_at)
                    && $now->lessThanOrEqualTo($session->closes_at);
                $attendance = $session->attendances->first();

                $data = $session->toArray();
                unset($data['code']);

                return array_merge($data, [
                    'is_open' => $isOpen,
                    'can_attend' => $isOpen && ! $attendance,
                    'my_attendance' => $attendance,
                    'my_feedback' => $session->feedbacks->first(),
                ]);
            }));
        }

        return response()->json($this->pagePayload($query, $request, $search, function (AttendanceSession $session) {
            $data = $session->toArray();
            $data['code'] = $session->code;

            return $data;
        }));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->normalizeTimes($request->validate([
            'course_class_id' => ['required', 'exists:course_classes,id'],
            'meeting_no' => ['required', 'integer', 'min:1', 'max:16'],
            'topic' => ['nullable', 'string', 'max:255'],
            'material' => ['nullable', 'string', 'max:2000'],
            'material_link' => ['nullable', 'url', 'max:255'],
            'join_link' => ['nullable', 'url', 'max:255'],
            'opens_at' => ['required', 'date'],
            'closes_at' => ['required', 'date', 'after:opens_at'],
        ]));

        $class = CourseClass::findOrFail($validated['course_class_id']);
        $user = $request->user();

        if ($user->role === 'dosen' && $class->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Dosen hanya dapat membuat sesi pada kelas yang diampu', 403);
        }

        if ($user->role === 'mahasiswa') {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $validated['code'] = $this->uniqueCode();

        $session = AttendanceSession::create($validated);

        return $this->created($session->load('courseClass.course')->makeVisible('code'), 'Sesi presensi dibuat');
    }

    public function update(Request $request, AttendanceSession $attendanceSession): JsonResponse
    {
        $validated = $this->normalizeTimes($request->validate([
            'meeting_no' => ['required', 'integer', 'min:1', 'max:16'],
            'opens_at' => ['required', 'date'],
            'closes_at' => ['required', 'date', 'after:opens_at'],
        ]));

        $user = $request->user();
        $class = $attendanceSession->courseClass;

        if ($user->role !== 'admin' && $class->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $attendanceSession->update($validated);

        return $this->ok(
            $attendanceSession->fresh()->load('courseClass.course')->makeVisible('code'),
            'Sesi presensi diperbarui'
        );
    }

    public function close(Request $request, AttendanceSession $attendanceSession): JsonResponse
    {
        $user = $request->user();
        $class = $attendanceSession->courseClass;

        if ($user->role !== 'admin' && $class->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        if (now()->lessThan($attendanceSession->opens_at)) {
            return $this->fail('Sesi presensi belum dibuka', 422);
        }

        if (now()->greaterThan($attendanceSession->closes_at)) {
            return $this->fail('Sesi presensi sudah ditutup', 422);
        }

        $attendanceSession->update(['closes_at' => now()]);

        return $this->ok(
            $attendanceSession->fresh()->load('courseClass.course'),
            'Sesi presensi dihentikan'
        );
    }

    public function destroy(Request $request, AttendanceSession $attendanceSession): JsonResponse|Response
    {
        $user = $request->user();
        $class = $attendanceSession->courseClass;

        if ($user->role !== 'admin' && $class->lecturer_id !== $user->lecturer?->id) {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $attendanceSession->delete();

        return $this->deleted();
    }

    private function uniqueCode(): string
    {
        do {
            $code = strtoupper(Str::random(6));
        } while (AttendanceSession::where('code', $code)->exists());

        return $code;
    }

    private function normalizeTimes(array $validated): array
    {
        $validated['opens_at'] = Carbon::parse($validated['opens_at'], self::LOCAL_TIMEZONE)->utc();
        $validated['closes_at'] = Carbon::parse($validated['closes_at'], self::LOCAL_TIMEZONE)->utc();

        if ($validated['closes_at']->lessThanOrEqualTo($validated['opens_at'])) {
            throw ValidationException::withMessages([
                'closes_at' => 'Waktu tutup harus setelah waktu buka.',
            ]);
        }

        return $validated;
    }
}
