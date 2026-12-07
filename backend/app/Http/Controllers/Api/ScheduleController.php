<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\ClassSchedule;
use App\Models\Kst;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScheduleController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = ClassSchedule::query()
            ->with(['courseClass.course', 'courseClass.lecturer', 'courseClass.academicYear'])
            ->orderByRaw("FIELD(day, 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu')")
            ->orderBy('start_time');

        if ($request->filled('academic_year_id')) {
            $query->whereHas('courseClass', fn (Builder $q) => $q->where('academic_year_id', $request->query('academic_year_id')));
        }

        if ($user->role === 'dosen') {
            $lecturerId = $user->lecturer?->id;
            $query->whereHas('courseClass', fn (Builder $q) => $q
                ->where('lecturer_id', $lecturerId ?? 0)
                ->whereHas('academicYear', fn (Builder $year) => $year->where('is_active', true)));
        }

        if ($user->role === 'mahasiswa') {
            $student = $user->student;
            $activeYear = AcademicYear::where('is_active', true)->first();

            if (! $student || ! $activeYear) {
                $query->whereRaw('1 = 0');
            } else {
                $kst = Kst::where('student_id', $student->id)
                    ->where('academic_year_id', $activeYear->id)
                    ->with('details')
                    ->first();

                $classIds = $kst ? $kst->details->pluck('course_class_id') : collect();
                $query->whereIn('course_class_id', $classIds->isEmpty() ? [-1] : $classIds);

                if ($student) {
                    $query->with(['courseClass' => function ($q) use ($student) {
                        $q->withCount([
                            'attendanceSessions as meeting_count',
                            'attendanceSessions as attended_count' => function ($sessions) use ($student) {
                                $sessions->whereHas('attendances', function ($attendances) use ($student) {
                                    $attendances->whereHas('kstDetail.kst', function ($kst) use ($student) {
                                        $kst->where('student_id', $student->id);
                                    });
                                });
                            },
                        ]);
                    }]);
                }
            }
        }

        return response()->json($this->pagePayload(
            $query,
            $request,
            function (Builder $q, string $term) {
                $q->whereHas('courseClass.course', function (Builder $c) use ($term) {
                    $c->where('name', 'like', "%{$term}%")->orWhere('code', 'like', "%{$term}%");
                });
            },
            function (ClassSchedule $schedule) use ($user) {
                $data = $schedule->toArray();

                if ($user->role === 'mahasiswa') {
                    $data['meeting_count'] = (int) ($schedule->courseClass?->meeting_count ?? 0);
                    $data['attendance_count'] = (int) ($schedule->courseClass?->attended_count ?? 0);
                }

                return $data;
            }
        ));
    }
}
