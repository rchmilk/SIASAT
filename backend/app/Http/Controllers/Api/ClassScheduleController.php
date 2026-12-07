<?php

namespace App\Http\Controllers\Api;

use App\Models\ClassSchedule;
use App\Models\CourseClass;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ClassScheduleController extends ApiController
{
    public function store(Request $request, CourseClass $courseClass): JsonResponse
    {
        $validated = $this->validated($request, $courseClass);

        $this->guardConflict($courseClass, $validated);

        $schedule = $courseClass->schedules()->create($validated);

        return $this->created($schedule, 'Jadwal tersimpan');
    }

    public function update(Request $request, CourseClass $courseClass, ClassSchedule $schedule): JsonResponse
    {
        $this->ensureScheduleBelongsToClass($courseClass, $schedule);

        $validated = $this->validated($request, $courseClass);

        $this->guardConflict($courseClass, $validated, $schedule->id);

        $schedule->update($validated);

        return $this->ok($schedule, 'Jadwal diperbarui');
    }

    public function destroy(CourseClass $courseClass, ClassSchedule $schedule): JsonResponse|Response
    {
        $this->ensureScheduleBelongsToClass($courseClass, $schedule);

        $schedule->delete();

        return $this->deleted();
    }

    private function validated(Request $request, CourseClass $courseClass): array
    {
        $validated = $request->validate([
            'day' => ['required', Rule::in(['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'])],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'room' => ['required', 'string', 'max:50'],
        ]);

        return $validated;
    }

    private function guardConflict(CourseClass $courseClass, array $data, ?int $ignoreId = null): void
    {
        $start = $data['start_time'].':00';
        $end = $data['end_time'].':00';

        $conflicts = ClassSchedule::query()
            ->where('day', $data['day'])
            ->where('start_time', '<', $end)
            ->where('end_time', '>', $start)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->where(function ($q) use ($courseClass, $data) {
                $q->whereHas('courseClass', function ($sub) use ($courseClass) {
                    $sub->where('academic_year_id', $courseClass->academic_year_id)
                        ->where('lecturer_id', $courseClass->lecturer_id);
                })->orWhere(function ($sub) use ($courseClass, $data) {
                    $sub->where('room', $data['room'])
                        ->whereHas('courseClass', fn ($c) => $c->where('academic_year_id', $courseClass->academic_year_id));
                });
            })
            ->with('courseClass.course')
            ->get();

        if ($conflicts->isNotEmpty()) {
            $conflict = $conflicts->first();
            $label = $conflict->courseClass?->course?->name ?? 'jadwal lain';

            throw ValidationException::withMessages([
                'start_time' => [sprintf(
                    'Jadwal bentrok dengan %s (%s %s-%s, ruang %s)',
                    $label,
                    $conflict->day,
                    substr($conflict->start_time, 0, 5),
                    substr($conflict->end_time, 0, 5),
                    $conflict->room
                )],
            ]);
        }
    }

    private function ensureScheduleBelongsToClass(CourseClass $courseClass, ClassSchedule $schedule): void
    {
        if ($schedule->course_class_id !== $courseClass->id) {
            abort(404);
        }
    }
}
