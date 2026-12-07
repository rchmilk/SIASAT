<?php

namespace App\Support;

use App\Models\AcademicYear;
use App\Models\CourseRegistrationSetting;
use App\Models\Invoice;
use App\Models\Student;

final class RegistrationEligibility
{
    public static function evaluate(Student $student, ?AcademicYear $year): array
    {
        $registrationOpen = (bool) (CourseRegistrationSetting::query()->value('is_open') ?? true);

        if (! $year) {
            return [
                'course_registration_open' => $registrationOpen,
                'billing_paid' => false,
                'reasons' => ['Belum ada periode kuliah aktif'],
            ];
        }

        $invoices = Invoice::query()
            ->where('student_id', $student->id)
            ->where('academic_year_id', $year->id)
            ->withSum('payments as paid_total', 'amount')
            ->get();

        $billingPaid = $invoices->every(function (Invoice $invoice) {
            $remaining = max(0, (float) $invoice->amount - (float) $invoice->paid_total);

            return $invoice->status === 'lunas' && $remaining <= 0;
        });

        $reasons = [];

        if (! $registrationOpen) {
            $reasons[] = 'Registrasi matakuliah ditutup';
        }

        if (! $billingPaid) {
            $reasons[] = 'Tagihan belum lunas';
        }

        return [
            'course_registration_open' => $registrationOpen,
            'billing_paid' => $billingPaid,
            'reasons' => $reasons,
        ];
    }
}
