<?php

namespace App\Http\Controllers\Api;

use App\Models\Faculty;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class FacultyController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = Faculty::query()->withCount('studyPrograms')->orderBy('code');

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('code', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:faculties,code'],
            'name' => ['required', 'string', 'max:255'],
        ]);

        return $this->created(Faculty::create($validated), 'Fakultas tersimpan');
    }

    public function show(Faculty $faculty): JsonResponse
    {
        return $this->ok($faculty->load('studyPrograms'), 'Detail fakultas');
    }

    public function update(Request $request, Faculty $faculty): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('faculties', 'code')->ignore($faculty->id)],
            'name' => ['required', 'string', 'max:255'],
        ]);

        $faculty->update($validated);

        return $this->ok($faculty, 'Fakultas diperbarui');
    }

    public function destroy(Faculty $faculty): JsonResponse|Response
    {
        if ($faculty->studyPrograms()->exists()) {
            return $this->fail('Fakultas masih memiliki program studi sehingga tidak dapat dihapus', 422);
        }

        $faculty->delete();

        return $this->deleted();
    }
}
