<?php

namespace App\Http\Controllers\Api;

use App\Models\Invoice;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InvoiceController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Invoice::query()
            ->with(['student.studyProgram', 'academicYear', 'confirmer:id,name'])
            ->withSum('payments as paid_total', 'amount')
            ->orderByDesc('id');

        if ($user->role === 'mahasiswa') {
            $query->where('student_id', $user->student?->id ?? 0);
        } elseif ($request->filled('student_id')) {
            $query->where('student_id', $request->query('student_id'));
        }

        if ($request->filled('academic_year_id')) {
            $query->where('academic_year_id', $request->query('academic_year_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->whereHas('student', function (Builder $s) use ($term) {
                $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_id' => ['required', 'exists:students,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'type' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'numeric', 'min:1'],
            'due_date' => ['required', 'date'],
        ]);

        $invoice = Invoice::create($validated + [
            'status' => 'belum_lunas',
            'created_by' => $request->user()->id,
        ]);

        return $this->created(
            $invoice->load(['student', 'academicYear', 'confirmer:id,name'])->setAttribute('paid_total', 0),
            'Tagihan tersimpan'
        );
    }

    public function confirm(Request $request, Invoice $invoice): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        if ($invoice->status === 'lunas') {
            return $this->fail('Tagihan sudah lunas', 422);
        }

        $invoice = DB::transaction(function () use ($invoice, $request) {
            $locked = Invoice::query()->whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            $remaining = max(0, (float) $locked->amount - (float) $locked->payments()->sum('amount'));

            if ($remaining > 0) {
                $locked->payments()->create([
                    'amount' => $remaining,
                    'paid_at' => now()->toDateString(),
                    'recorded_by' => $request->user()->id,
                ]);
            }

            $locked->update([
                'status' => 'lunas',
                'confirmed_by' => $request->user()->id,
                'confirmed_at' => now(),
            ]);

            return $locked;
        });

        return $this->ok(
            $invoice->fresh()->load([
                'student.studyProgram',
                'academicYear',
                'confirmer:id,name',
                'payments.recorder:id,name',
            ])->loadSum('payments as paid_total', 'amount'),
            'Tagihan dikonfirmasi lunas'
        );
    }

    public function show(Request $request, Invoice $invoice): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'mahasiswa' && $invoice->student_id !== $user->student?->id) {
            return $this->fail('Tidak berhak mengakses data ini', 403);
        }

        $invoice->load(['student', 'academicYear', 'payments.recorder:id,name', 'confirmer:id,name'])
            ->loadSum('payments as paid_total', 'amount');

        return $this->ok($invoice->setAttribute(
            'remaining',
            max(0, (float) $invoice->amount - (float) $invoice->paid_total)
        ), 'Detail tagihan');
    }
}
