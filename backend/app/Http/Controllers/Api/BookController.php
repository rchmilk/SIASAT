<?php

namespace App\Http\Controllers\Api;

use App\Models\Book;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class BookController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = Book::query()->orderBy('title');

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where(function (Builder $sub) use ($term) {
                $sub->where('title', 'like', "%{$term}%")
                    ->orWhere('author', 'like', "%{$term}%")
                    ->orWhere('code', 'like', "%{$term}%");
            });
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:books,code'],
            'title' => ['required', 'string', 'max:255'],
            'author' => ['required', 'string', 'max:255'],
            'publisher' => ['nullable', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'stock' => ['required', 'integer', 'min:0', 'max:10000'],
        ]);

        return $this->created(Book::create($validated), 'Buku tersimpan');
    }

    public function update(Request $request, Book $book): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('books', 'code')->ignore($book->id)],
            'title' => ['required', 'string', 'max:255'],
            'author' => ['required', 'string', 'max:255'],
            'publisher' => ['nullable', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'stock' => ['required', 'integer', 'min:0', 'max:10000'],
        ]);

        $book->update($validated);

        return $this->ok($book, 'Buku diperbarui');
    }

    public function destroy(Book $book): JsonResponse|Response
    {
        if ($book->loans()->exists()) {
            return $this->fail('Buku masih memiliki catatan peminjaman sehingga tidak dapat dihapus', 422);
        }

        $book->delete();

        return $this->deleted();
    }
}
