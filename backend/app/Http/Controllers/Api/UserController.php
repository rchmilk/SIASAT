<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query()->orderBy('name');

        if ($request->filled('role')) {
            $query->where('role', $request->query('role'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('name', 'like', "%{$term}%")
                    ->orWhere('email', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in(['admin', 'dosen', 'mahasiswa'])],
        ]);

        $user = User::create($validated);

        return $this->created($user, 'User tersimpan');
    }

    public function show(User $user): JsonResponse
    {
        return $this->ok($user->load(['student', 'lecturer']), 'Detail user');
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(['admin', 'dosen', 'mahasiswa'])],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        DB::transaction(function () use ($user, $validated) {
            if (blank($validated['password'] ?? null)) {
                unset($validated['password']);
            }
            $user->update($validated);
        });

        return $this->ok($user->fresh(), 'User diperbarui');
    }

    public function destroy(User $user): JsonResponse|Response
    {
        if ($user->id === request()->user()->id) {
            return $this->fail('Tidak dapat menghapus akun yang sedang digunakan', 422);
        }

        if ($user->student()->exists() || $user->lecturer()->exists()) {
            return $this->fail('User masih terhubung ke profil mahasiswa atau dosen', 422);
        }

        $user->delete();

        return $this->deleted();
    }
}
