<?php

namespace App\Support;

final class Nim
{
    public const PATTERN = '/^\d{9}$/';

    public static function hasFormat(mixed $value): bool
    {
        $nim = trim((string) $value);

        if (! preg_match(self::PATTERN, $nim)) {
            return false;
        }

        return (int) substr($nim, 7, 3) > 0;
    }

    public static function error(mixed $value, int $angkatan, ?string $prefix): ?string
    {
        $nim = trim((string) $value);

        if (! preg_match(self::PATTERN, $nim)) {
            return 'NIM harus terdiri dari 9 digit angka.';
        }

        if ((int) substr($nim, 2, 4) !== $angkatan) {
            return 'Empat digit tahun pada NIM harus sama dengan angkatan.';
        }

        if ((int) substr($nim, 7, 3) < 1) {
            return 'Tiga digit terakhir NIM harus berupa nomor urut minimal 001.';
        }

        if ($prefix && substr($nim, 0, 2) !== $prefix) {
            return "Dua digit pertama NIM harus sesuai kode program studi ({$prefix}).";
        }

        return null;
    }
}
