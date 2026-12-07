<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Batas maksimum SKS A per KST (FR-20)
    |--------------------------------------------------------------------------
    */
    'max_credits_a' => (int) env('SIASAT_MAX_CREDITS_A', 20),

    /*
    |--------------------------------------------------------------------------
    | Skala nilai default (BR-09)
    |--------------------------------------------------------------------------
    |
    | Diurutkan dari batas bawah tertinggi. Nilai di bawah batas terakhir
    | memperoleh huruf E dengan bobot 0.
    |
    */
    'grade_scale' => [
        ['min' => 80, 'letter' => 'A', 'weight' => 4.0],
        ['min' => 75, 'letter' => 'B+', 'weight' => 3.5],
        ['min' => 70, 'letter' => 'B', 'weight' => 3.0],
        ['min' => 65, 'letter' => 'C+', 'weight' => 2.5],
        ['min' => 60, 'letter' => 'C', 'weight' => 2.0],
        ['min' => 50, 'letter' => 'D', 'weight' => 1.0],
    ],

];
