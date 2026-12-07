<?php

namespace App\Http\Controllers\Api;

use App\Models\Lecturer;
use App\Models\Student;
use App\Models\StudyProgram;
use App\Models\User;
use App\Support\Nim;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StudentController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = Student::query()->with(['user:id,name,email,role', 'studyProgram', 'advisor'])->orderBy('nim');

        if ($request->filled('study_program_id')) {
            $query->where('study_program_id', $request->query('study_program_id'));
        }
        if ($request->filled('advisor_id')) {
            $query->where('advisor_id', $request->query('advisor_id'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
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

        $student = DB::transaction(function () use ($validated, $account, $request) {
            if (blank($validated['user_id'] ?? null)) {
                $validated['user_id'] = User::create([
                    'name' => $validated['name'],
                    'email' => $account['email'],
                    'password' => $account['password'],
                    'role' => 'mahasiswa',
                ])->id;
            }

            return Student::create($validated + ['created_by' => $request->user()->id]);
        });

        return $this->created($student->load(['user', 'studyProgram', 'advisor']), 'Mahasiswa tersimpan');
    }

    public function show(Student $student): JsonResponse
    {
        return $this->ok($student->load(['user', 'studyProgram', 'advisor']), 'Detail mahasiswa');
    }

    public function update(Request $request, Student $student): JsonResponse
    {
        $validated = $this->validated($request, $student);
        $accountEmail = $validated['account_email'] ?? null;
        $accountPassword = $validated['account_password'] ?? null;
        unset($validated['account_email'], $validated['account_password']);

        DB::transaction(function () use ($student, $validated, $accountEmail, $accountPassword) {
            $student->update($validated);

            if ($student->wasChanged('user_id') || ! $student->user) {
                return;
            }

            $account = ['name' => $validated['name']];
            if (filled($accountEmail)) {
                $account['email'] = $accountEmail;
            }
            if (filled($accountPassword)) {
                $account['password'] = $accountPassword;
            }

            $student->user->update($account);
        });

        return $this->ok($student->load(['user', 'studyProgram', 'advisor']), 'Mahasiswa diperbarui');
    }

    public function destroy(Student $student): JsonResponse|Response
    {
        if ($student->ksts()->exists() || $student->invoices()->exists() || $student->bookLoans()->exists()) {
            return $this->fail('Mahasiswa masih memiliki data akademik sehingga tidak dapat dihapus', 422);
        }

        $student->delete();

        return $this->deleted();
    }

    private function validated(Request $request, ?Student $student = null): array
    {
        $validated = $request->validate([
            'user_id' => ['nullable', 'exists:users,id', Rule::unique('students', 'user_id')->ignore($student?->id)],
            'account_email' => [$student ? 'nullable' : 'required_without:user_id', 'nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($student?->user_id)],
            'nim' => ['required', 'string', 'size:9', 'regex:'.Nim::PATTERN, Rule::unique('students', 'nim')->ignore($student?->id)],
            'name' => ['required', 'string', 'max:255'],
            'account_password' => [$student ? 'nullable' : 'required_without:user_id', 'nullable', 'string', 'min:8'],
            'study_program_id' => ['required', 'exists:study_programs,id'],
            'angkatan' => ['required', 'integer', 'min:2000', 'max:2100'],
            'status' => ['required', Rule::in(['aktif', 'cuti', 'lulus', 'nonaktif'])],
            'max_credits' => ['nullable', 'integer', 'min:0', 'max:30'],
            'advisor_id' => ['nullable', 'exists:lecturers,id'],
        ], [
            'nim.size' => 'NIM harus terdiri dari 9 digit angka.',
            'nim.regex' => 'NIM harus terdiri dari 9 digit angka.',
        ]);

        $program = StudyProgram::findOrFail($validated['study_program_id']);
        $error = Nim::error($validated['nim'], (int) $validated['angkatan'], $program->nim_prefix);

        if ($error) {
            throw \Illuminate\Validation\ValidationException::withMessages(['nim' => [$error]]);
        }

        if (filled($validated['user_id'] ?? null)) {
            $role = User::find($validated['user_id'])?->role;

            if ($role !== 'mahasiswa') {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'user_id' => ['Akun yang dipilih bukan akun mahasiswa'],
                ]);
            }
        }

        if (filled($validated['advisor_id'] ?? null)) {
            Lecturer::findOrFail($validated['advisor_id']);
        }

        return $validated;
    }
}
