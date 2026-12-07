<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

abstract class ApiController extends Controller
{
    protected function ok(mixed $data = null, string $message = 'Berhasil'): JsonResponse
    {
        return response()->json(['message' => $message, 'data' => $data], 200);
    }

    protected function created(mixed $data = null, string $message = 'Data tersimpan'): JsonResponse
    {
        return response()->json(['message' => $message, 'data' => $data], 201);
    }

    protected function deleted(string $message = 'Data dihapus'): Response
    {
        return response()->noContent();
    }

    protected function fail(string $message, int $status = 422, array $errors = []): JsonResponse
    {
        $payload = ['message' => $message];

        if ($errors !== []) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $status);
    }

    /**
     * Terapkan pencarian dan pagination pada query daftar (NFR-06).
     */
    protected function pagePayload(Builder $query, Request $request, ?callable $search = null, ?callable $map = null): array
    {
        $perPage = (int) $request->query('per_page', 10);
        $perPage = max(1, min($perPage, 100));

        $search ??= function (Builder $q, string $term) {
            return $q;
        };

        $term = trim((string) $request->query('search', ''));
        if ($term !== '') {
            $search($query, $term);
        }

        $page = max(1, (int) $request->query('page', 1));
        $total = (clone $query)->count();
        $items = $query->forPage($page, $perPage)->get();

        return [
            'message' => 'Daftar data',
            'data' => $map ? $items->map($map)->values() : $items,
            'meta' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'last_page' => max(1, (int) ceil($total / $perPage)),
            ],
        ];
    }

    protected function paginate(Builder $query, Request $request, ?callable $search = null): JsonResponse
    {
        return response()->json($this->pagePayload($query, $request, $search));
    }
}
