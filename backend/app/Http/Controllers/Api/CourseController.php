<?php

namespace App\Http\Controllers\Api;

use App\Models\Course;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class CourseController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = Course::query()->with('studyProgram')->orderBy('code');

        if ($request->filled('study_program_id')) {
            $query->where('study_program_id', $request->query('study_program_id'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('code', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:courses,code'],
            'name' => ['required', 'string', 'max:255'],
            'credits_a' => ['required', 'integer', 'min:1', 'max:8'],
            'credits_b' => ['required', 'integer', 'min:1', 'max:8'],
            'semester' => ['required', 'integer', 'min:1', 'max:14'],
            'study_program_id' => ['required', 'exists:study_programs,id'],
        ]);

        return $this->created(Course::create($validated)->load('studyProgram'), 'Mata kuliah tersimpan');
    }

    public function show(Course $course): JsonResponse
    {
        return $this->ok($course->load('studyProgram'), 'Detail mata kuliah');
    }

    public function update(Request $request, Course $course): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('courses', 'code')->ignore($course->id)],
            'name' => ['required', 'string', 'max:255'],
            'credits_a' => ['required', 'integer', 'min:1', 'max:8'],
            'credits_b' => ['required', 'integer', 'min:1', 'max:8'],
            'semester' => ['required', 'integer', 'min:1', 'max:14'],
            'study_program_id' => ['required', 'exists:study_programs,id'],
        ]);

        $course->update($validated);

        return $this->ok($course->load('studyProgram'), 'Mata kuliah diperbarui');
    }

    public function destroy(Course $course): JsonResponse|Response
    {
        if ($course->courseClasses()->exists()) {
            return $this->fail('Mata kuliah masih memiliki kelas sehingga tidak dapat dihapus', 422);
        }

        $course->delete();

        return $this->deleted();
    }
}
