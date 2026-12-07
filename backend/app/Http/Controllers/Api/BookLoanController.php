<?php

namespace App\Http\Controllers\Api;

use App\Models\Book;
use App\Models\BookLoan;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookLoanController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = BookLoan::query()
            ->with(['book', 'student.studyProgram', 'recorder:id,name'])
            ->orderByDesc('loan_date');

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
                $sub->whereHas('book', fn (Builder $b) => $b->where('title', 'like', "%{$term}%")->orWhere('code', 'like', "%{$term}%"))
                    ->orWhereHas('student', fn (Builder $s) => $s->where('nim', 'like', "%{$term}%")->orWhere('name', 'like', "%{$term}%"));
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'book_id' => ['required', 'exists:books,id'],
            'student_id' => ['required', 'exists:students,id'],
            'loan_date' => ['required', 'date'],
            'due_date' => ['required', 'date', 'after_or_equal:loan_date'],
        ]);

        $loan = DB::transaction(function () use ($validated, $request) {
            $book = Book::whereKey($validated['book_id'])->lockForUpdate()->firstOrFail();

            if ($book->stock < 1) {
                throw ValidationException::withMessages([
                    'book_id' => ['Stok buku habis'],
                ]);
            }

            $book->decrement('stock');

            return BookLoan::create($validated + [
                'status' => 'dipinjam',
                'recorded_by' => $request->user()->id,
            ]);
        });

        return $this->created($loan->load(['book', 'student']), 'Peminjaman tersimpan');
    }

    public function update(Request $request, BookLoan $bookLoan): JsonResponse
    {
        $validated = $request->validate([
            'loan_date' => ['required', 'date'],
            'due_date' => ['required', 'date', 'after_or_equal:loan_date'],
            'return_date' => ['nullable', 'date', 'after_or_equal:loan_date'],
        ]);

        DB::transaction(function () use ($bookLoan, $validated) {
            $returning = filled($validated['return_date'] ?? null) && $bookLoan->status === 'dipinjam';

            $bookLoan->update([
                'loan_date' => $validated['loan_date'],
                'due_date' => $validated['due_date'],
                'return_date' => $validated['return_date'] ?? null,
                'status' => $validated['return_date'] ? 'dikembalikan' : 'dipinjam',
            ]);

            if ($returning) {
                $bookLoan->book()->increment('stock');
            }
        });

        return $this->ok($bookLoan->fresh()->load(['book', 'student']), 'Peminjaman diperbarui');
    }
}
