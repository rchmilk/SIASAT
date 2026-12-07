<?php

namespace App\Http\Controllers\Api;

use App\Models\StudyProgram;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class StudyProgramController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = StudyProgram::query()->with('faculty')->orderBy('code');

        if ($request->filled('faculty_id')) {
            $query->where('faculty_id', $request->query('faculty_id'));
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
            'faculty_id' => ['required', 'exists:faculties,id'],
            'code' => ['required', 'string', 'max:20', 'unique:study_programs,code'],
            'nim_prefix' => ['required', 'digits:2', 'unique:study_programs,nim_prefix'],
            'name' => ['required', 'string', 'max:255'],
        ]);

        return $this->created(StudyProgram::create($validated)->load('faculty'), 'Program studi tersimpan');
    }

    public function show(StudyProgram $studyProgram): JsonResponse
    {
        return $this->ok($studyProgram->load('faculty'), 'Detail program studi');
    }

    public function update(Request $request, StudyProgram $studyProgram): JsonResponse
    {
        $validated = $request->validate([
            'faculty_id' => ['required', 'exists:faculties,id'],
            'code' => ['required', 'string', 'max:20', Rule::unique('study_programs', 'code')->ignore($studyProgram->id)],
            'nim_prefix' => ['required', 'digits:2', Rule::unique('study_programs', 'nim_prefix')->ignore($studyProgram->id)],
            'name' => ['required', 'string', 'max:255'],
        ]);

        $studyProgram->update($validated);

        return $this->ok($studyProgram->load('faculty'), 'Program studi diperbarui');
    }

    public function destroy(StudyProgram $studyProgram): JsonResponse|Response
    {
        if ($studyProgram->students()->exists()
            || $studyProgram->lecturers()->exists()
            || $studyProgram->courses()->exists()) {
            return $this->fail('Program studi masih dipakai mahasiswa, dosen, atau mata kuliah sehingga tidak dapat dihapus', 422);
        }

        $studyProgram->delete();

        return $this->deleted();
    }
}
