<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Models\Lecturer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class LecturerController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = Lecturer::query()->with(['user:id,name,email,role', 'studyProgram'])->orderBy('nidn');

        if ($request->filled('study_program_id')) {
            $query->where('study_program_id', $request->query('study_program_id'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('nidn', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validated($request);
        $account = [
            'email' => $validated['account_email'] ?? null,
            'password' => $validated['account_password'] ?? null,
        ];
        unset($validated['account_email'], $validated['account_password']);

        $lecturer = DB::transaction(function () use ($validated, $account, $request) {
            if (blank($validated['user_id'] ?? null)) {
                $validated['user_id'] = User::create([
                    'name' => $validated['name'],
                    'email' => $account['email'],
                    'password' => $account['password'],
                    'role' => 'dosen',
                ])->id;
            }

            return Lecturer::create($validated + ['created_by' => $request->user()->id]);
        });

        return $this->created($lecturer->load(['user', 'studyProgram']), 'Dosen tersimpan');
    }

    public function show(Lecturer $lecturer): JsonResponse
    {
        return $this->ok($lecturer->load(['user', 'studyProgram']), 'Detail dosen');
    }

    public function update(Request $request, Lecturer $lecturer): JsonResponse
    {
        $validated = $this->validated($request, $lecturer);
        $accountEmail = $validated['account_email'] ?? null;
        $accountPassword = $validated['account_password'] ?? null;
        unset($validated['account_email'], $validated['account_password']);

        DB::transaction(function () use ($lecturer, $validated, $accountEmail, $accountPassword) {
            $lecturer->update($validated);

            if ($lecturer->wasChanged('user_id') || ! $lecturer->user) {
                return;
            }

            $account = ['name' => $validated['name']];
            if (filled($accountEmail)) {
                $account['email'] = $accountEmail;
            }
            if (filled($accountPassword)) {
                $account['password'] = $accountPassword;
            }

            $lecturer->user->update($account);
        });

        return $this->ok($lecturer->load(['user', 'studyProgram']), 'Dosen diperbarui');
    }

    public function destroy(Lecturer $lecturer): JsonResponse|Response
    {
        if ($lecturer->courseClasses()->exists() || $lecturer->advisees()->exists()) {
            return $this->fail('Dosen masih dipakai sebagai pengampu atau dosen wali sehingga tidak dapat dihapus', 422);
        }

        $lecturer->delete();

        return $this->deleted();
    }

    private function validated(Request $request, ?Lecturer $lecturer = null): array
    {
        $validated = $request->validate([
            'user_id' => ['nullable', 'exists:users,id', Rule::unique('lecturers', 'user_id')->ignore($lecturer?->id)],
            'account_email' => [$lecturer ? 'nullable' : 'required_without:user_id', 'nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($lecturer?->user_id)],
            'account_password' => [$lecturer ? 'nullable' : 'required_without:user_id', 'nullable', 'string', 'min:8'],
            'nidn' => ['required', 'string', 'max:30', Rule::unique('lecturers', 'nidn')->ignore($lecturer?->id)],
            'name' => ['required', 'string', 'max:255'],
            'study_program_id' => ['required', 'exists:study_programs,id'],
            'type' => ['sometimes', Rule::in(['tetap', 'umum'])],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        if (filled($validated['user_id'] ?? null) && User::find($validated['user_id'])?->role !== 'dosen') {
            throw ValidationException::withMessages([
                'user_id' => ['Akun yang dipilih bukan akun dosen'],
            ]);
        }

        return $validated;
    }
}
