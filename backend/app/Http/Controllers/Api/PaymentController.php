<?php

namespace App\Http\Controllers\Api;

use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Payment::query()
            ->with(['invoice.student', 'invoice.academicYear'])
            ->orderByDesc('paid_at');

        if ($user->role === 'mahasiswa') {
            $query->whereHas('invoice', fn (Builder $q) => $q->where('student_id', $user->student?->id ?? 0));
        }

        if ($request->filled('invoice_id')) {
            $query->where('invoice_id', $request->query('invoice_id'));
        }

        return $this->paginate($query, $request);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'invoice_id' => ['required', 'exists:invoices,id'],
            'amount' => ['required', 'numeric', 'min:1'],
            'paid_at' => ['required', 'date'],
        ]);

        $payment = DB::transaction(function () use ($validated, $request) {
            $invoice = Invoice::whereKey($validated['invoice_id'])->lockForUpdate()->firstOrFail();

            $payment = Payment::create($validated + ['recorded_by' => $request->user()->id]);

            $total = (float) Payment::where('invoice_id', $invoice->id)->sum('amount');

            $invoice->update([
                'status' => $total >= (float) $invoice->amount ? 'lunas' : 'belum_lunas',
            ]);

            return $payment;
        });

        return $this->created(
            $payment->load(['invoice.student']),
            'Pembayaran tercatat'
        );
    }
}
