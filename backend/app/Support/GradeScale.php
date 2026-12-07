<?php

namespace App\Support;

class GradeScale
{
    /**
     * Turunkan nilai huruf dan bobot dari nilai angka (BR-09).
     *
     * @return array{letter: string, weight: float}
     */
    public static function convert(float $score): array
    {
        foreach (config('siasat.grade_scale') as $step) {
            if ($score >= $step['min']) {
                return ['letter' => $step['letter'], 'weight' => (float) $step['weight']];
            }
        }

        return ['letter' => 'E', 'weight' => 0.0];
    }

    public static function maxCreditsA(): int
    {
        return (int) config('siasat.max_credits_a');
    }
}
