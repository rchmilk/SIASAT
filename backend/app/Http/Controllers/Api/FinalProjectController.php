<?php

namespace App\Http\Controllers\Api;

use App\Models\FinalProject;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FinalProjectController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = FinalProject::query()
            ->with(['student.studyProgram', 'supervisor'])
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0);
        } elseif ($user->role === 'dosen') {
            $query->where('supervisor_id', $user->lecturer?->id ?? 0);
        } elseif ($request->filled('student_id')) {
            $query->where('student_id', $request->query('student_id'));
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
            return $this->fail('Hanya mahasiswa yang dapat mendaftar TTU', 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(['skripsi', 'tesis'])],
            'supervisor_id' => ['required', 'exists:lecturers,id'],
        ]);

        $student = $user->student;

        if (! $student) {
            return $this->fail('Akun ini tidak terhubung dengan data mahasiswa', 403);
        }

        $active = FinalProject::where('student_id', $student->id)
            ->whereIn('status', ['diajukan', 'disetujui'])
            ->exists();

        if ($active) {
            return $this->fail('Anda sudah memiliki pendaftaran TTU yang aktif', 422);
        }

        $project = FinalProject::create($validated + [
            'student_id' => $student->id,
            'status' => 'diajukan',
        ]);

        return $this->created($project->load(['student', 'supervisor']), 'Pendaftaran TTU tersimpan');
    }

    public function update(Request $request, FinalProject $finalProject): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'dosen' && $finalProject->supervisor_id !== $user->lecturer?->id) {
            return $this->fail('Hanya dosen pembimbing yang dapat memutuskan pendaftaran ini', 403);
        }

        if ($user->role === 'mahasiswa') {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak'])],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $finalProject->update([
            'status' => $validated['status'],
            'note' => $validated['note'] ?? null,
        ]);

        return $this->ok($finalProject->fresh()->load(['student', 'supervisor']), 'Pendaftaran TTU diproses');
    }
}
