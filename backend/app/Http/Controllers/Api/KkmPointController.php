<?php

namespace App\Http\Controllers\Api;

use App\Models\KkmPoint;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KkmPointController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = KkmPoint::query()
            ->with(['student.studyProgram', 'verifier:id,name'])
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0);
        } elseif ($request->filled('student_id')) {
            $query->where('student_id', $request->query('student_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('title', 'like', "%{$term}%")
                    ->orWhereHas('student', fn (Builder $s) => $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%"));
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            return $this->fail('Hanya mahasiswa yang dapat mengajukan poin KKM', 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'points' => ['required', 'integer', 'min:1', 'max:100'],
            'category' => ['nullable', Rule::in(['orientasi', 'profesional', 'kemanusiaan', 'penunjang', 'karir'])],
            'proof' => ['nullable', 'file', 'max:5120', 'mimes:pdf,jpg,jpeg,png'],
        ]);

        $proof = $request->hasFile('proof')
            ? $request->file('proof')->store('kkm', 'public')
            : null;

        $point = KkmPoint::create([
            'student_id' => $user->student->id,
            'title' => $validated['title'],
            'points' => $validated['points'],
            'category' => $validated['category'] ?? null,
            'proof' => $proof,
            'status' => 'diajukan',
        ]);

        return $this->created($point->load('student'), 'Pengajuan poin KKM tersimpan');
    }

    public function update(Request $request, KkmPoint $kkmPoint): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak'])],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $kkmPoint->update([
            'status' => $validated['status'],
            'note' => $validated['note'] ?? null,
            'verified_by' => $request->user()->id,
            'verified_at' => now(),
        ]);

        return $this->ok($kkmPoint->fresh()->load('student'), 'Pengajuan poin KKM diproses');
    }
}
