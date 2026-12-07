<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\User;
use App\Support\GradeScale;
use App\Support\Nim;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends ApiController
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'login' => ['required_without:email', 'string', 'max:150'],
            'email' => ['required_without:login', 'email'],
            'password' => ['required', 'string'],
        ]);

        $identifier = trim((string) ($validated['login'] ?? $validated['email']));

        if (! filter_var($identifier, FILTER_VALIDATE_EMAIL) && ! Nim::hasFormat($identifier)) {
            return $this->fail('NIM harus terdiri dari 9 digit angka.', 422, [
                'login' => ['NIM harus terdiri dari 9 digit angka.'],
            ]);
        }

        $user = User::query()
            ->where('email', $identifier)
            ->orWhereHas('student', fn ($query) => $query->where('nim', $identifier))
            ->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return $this->fail('NIM/email atau password salah', 401);
        }

        $token = $user->createToken('api')->plainTextToken;

        return $this->ok([
            'token' => $token,
            'user' => $this->userPayload($user),
        ], 'Login berhasil');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return $this->ok(null, 'Logout berhasil');
    }

    public function me(Request $request): JsonResponse
    {
        return $this->ok($this->userPayload($request->user()), 'Data pengguna');
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password)) {
            return $this->fail('Password lama salah', 422, [
                'current_password' => ['Password lama salah'],
            ]);
        }

        $user->forceFill(['password' => Hash::make($validated['password'])])->save();

        return $this->ok(null, 'Password berhasil diubah');
    }

    private function userPayload(User $user): array
    {
        $user->loadMissing(['student.studyProgram.faculty', 'lecturer']);
        $student = $user->student;
        $activeYear = AcademicYear::where('is_active', true)->first();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'identity_code' => $student?->nim ?? $this->staffCode($user),
            'faculty' => $student?->studyProgram?->faculty?->name,
            'study_program' => $student?->studyProgram?->name,
            'academic_year' => $activeYear?->only(['id', 'year', 'semester', 'start_date', 'end_date', 'is_active']),
            'max_credits' => $student ? ($student->max_credits ?? GradeScale::maxCreditsA()) : null,
            'student_id' => $student?->id,
            'lecturer_id' => $user->lecturer?->id,
            'student' => $student,
            'lecturer' => $user->lecturer,
        ];
    }

    private function staffCode(User $user): string
    {
        $prefix = match ($user->role) {
            'admin' => 'ADM',
            'dosen' => 'DSN',
            default => 'USR',
        };

        return $prefix.str_pad((string) $user->id, 3, '0', STR_PAD_LEFT);
    }
}
