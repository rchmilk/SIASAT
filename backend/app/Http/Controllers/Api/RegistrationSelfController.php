<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\Invoice;
use App\Models\Kst;
use App\Models\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class RegistrationSelfController extends ApiController
{
    private const BREAKDOWN = [
        ['label' => 'Uang Kuliah', 'amount' => 500000],
        ['label' => 'SPP/BPP', 'amount' => 1500000],
        ['label' => 'Layanan Kemahasiswaan', 'amount' => 334000],
    ];

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa' || ! $user->student) {
            return $this->fail('Hanya mahasiswa yang dapat melakukan registrasi ulang', 403);
        }

        $validated = $request->validate([
            'type' => ['required', Rule::in(['kuliah', 'magang'])],
        ]);

        $activeYear = AcademicYear::where('is_active', true)->first();

        if (! $activeYear) {
            return $this->fail('Belum ada periode kuliah aktif', 422);
        }

        if (! $activeYear->registration_open) {
            return $this->fail('Registrasi ulang pada periode ini ditutup', 422);
        }

        $result = DB::transaction(function () use ($user, $activeYear, $validated) {
            $registration = Registration::firstOrCreate([
                'student_id' => $user->student->id,
                'academic_year_id' => $activeYear->id,
            ], [
                'type' => $validated['type'],
                'status' => 'menunggu',
            ]);

            if ($registration->wasRecentlyCreated) {
                Kst::where('student_id', $user->student->id)
                    ->where('academic_year_id', $activeYear->id)
                    ->delete();
            }

            $invoice = Invoice::firstOrCreate([
                'student_id' => $user->student->id,
                'academic_year_id' => $activeYear->id,
                'type' => 'Registrasi Ulang',
            ], [
                'amount' => collect(self::BREAKDOWN)->sum('amount'),
                'breakdown' => self::BREAKDOWN,
                'due_date' => now()->addDays(14)->toDateString(),
                'status' => 'belum_lunas',
            ]);

            return [$registration, $invoice];
        });

        [$registration, $invoice] = $result;

        $invoice->loadSum('payments as paid_total', 'amount');

        return $this->created([
            'registration' => $registration->load('academicYear'),
            'invoice' => $invoice,
        ], 'Registrasi ulang tersimpan');
    }

    public function confirm(Request $request, Registration $registration): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'mahasiswa' || $registration->student_id !== $user->student?->id) {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $registration->update(['status' => 'menunggu']);

        return $this->ok($registration->load('academicYear'), 'Registrasi dikonfirmasi');
    }
}
