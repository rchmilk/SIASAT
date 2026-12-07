<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\CertificateLetter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CertificateLetterController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = CertificateLetter::query()
            ->with(['student.studyProgram', 'processor:id,name'])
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
                $sub->where('type', 'like', "%{$term}%")
                    ->orWhereHas('student', fn (Builder $s) => $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%"));
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa') {
            return $this->fail('Hanya mahasiswa yang dapat mengajukan surat keterangan', 403);
        }

        $student = $user->student->loadMissing('studyProgram.faculty');

        if ($student->status !== 'aktif') {
            return $this->fail('Status mahasiswa tidak aktif sehingga tidak dapat mengajukan surat keterangan', 422);
        }

        if (! AcademicYear::where('is_active', true)->exists()) {
            return $this->fail('Belum ada semester aktif', 422);
        }

        $validated = $request->validate([
            'payload' => ['required', 'array'],
            'payload.nama_orang_tua' => ['nullable', 'string', 'max:150'],
            'payload.alamat_orang_tua' => ['nullable', 'string', 'max:500'],
            'payload.nip_orang_tua' => ['nullable', 'string', 'max:50'],
            'payload.pangkat_golongan' => ['nullable', 'string', 'max:50'],
            'payload.nama_instansi' => ['nullable', 'string', 'max:150'],
            'payload.nomor_pembayaran' => ['nullable', 'string', 'max:50'],
            'payload.jenis_pensiun' => ['nullable', 'string', 'max:50'],
            'payload.kantor_bayar_pensiun' => ['nullable', 'string', 'max:150'],
            'payload.dipergunakan_untuk' => ['required', 'string', 'max:2000'],
        ]);

        $payload = $validated['payload'];

        $payload['nama_lengkap'] = $student->name;
        $payload['tempat_tanggal_lahir'] = trim(($student->birth_place ?? '') . ', ' . ($student->birth_date?->format('d-m-Y') ?? ''), ', ');
        $payload['fakultas_jurusan_progdi'] = trim(
            ($student->studyProgram?->faculty?->name ?? '') . ' / ' . ($student->studyProgram?->name ?? ''),
            ' /'
        );
        $payload['nim'] = $student->nim;

        $letter = CertificateLetter::create([
            'student_id' => $student->id,
            'type' => 'Surat Keterangan Aktif Kuliah',
            'purpose' => $payload['dipergunakan_untuk'],
            'payload' => $payload,
            'status' => 'diajukan',
        ]);

        return $this->created($letter->load('student.studyProgram'), 'Pengajuan surat keterangan tersimpan');
    }

    public function update(Request $request, CertificateLetter $certificateLetter): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak'])],
            'letter_file' => ['nullable', 'file', 'max:5120', 'mimes:pdf,jpg,jpeg,png'],
        ]);

        $file = $certificateLetter->letter_file;

        if ($request->hasFile('letter_file')) {
            $file = $request->file('letter_file')->store('certificates', 'public');
        }

        $certificateLetter->update([
            'status' => $validated['status'],
            'letter_file' => $file,
            'processed_by' => $request->user()->id,
        ]);

        return $this->ok(
            $certificateLetter->fresh()->load(['student.studyProgram', 'processor:id,name']),
            'Pengajuan surat keterangan diproses'
        );
    }
}
