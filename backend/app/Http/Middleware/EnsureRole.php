<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    /**
     * Tolak permintaan bila peran pengguna tidak termasuk peran yang diizinkan.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['message' => 'Belum login'], 401);
        }

        if (! in_array($user->role, $roles, true)) {
            return response()->json(['message' => 'Tidak berhak mengakses data ini'], 403);
        }

        return $next($request);
    }
}
