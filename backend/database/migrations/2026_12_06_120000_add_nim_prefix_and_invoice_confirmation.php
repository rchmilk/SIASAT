<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('study_programs', function (Blueprint $table) {
            $table->string('nim_prefix', 2)->nullable()->after('code');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->foreignId('confirmed_by')->nullable()->after('status')->constrained('users')->nullOnDelete();
            $table->timestamp('confirmed_at')->nullable()->after('confirmed_by');
        });

        $prefixes = [
            'TI' => '67',
            'SI' => '68',
            'MN' => '69',
        ];

        foreach ($prefixes as $code => $prefix) {
            DB::table('study_programs')->where('code', $code)->update(['nim_prefix' => $prefix]);
        }

        $programPrefixes = DB::table('study_programs')->pluck('nim_prefix', 'id');

        foreach (DB::table('students')->orderBy('id')->get() as $student) {
            if (preg_match('/^\d{9}$/', (string) $student->nim)) {
                continue;
            }

            $prefix = $programPrefixes[$student->study_program_id] ?? null;

            if (! $prefix) {
                continue;
            }

            $suffix = str_pad(substr((string) $student->nim, -3), 3, '0', STR_PAD_LEFT);
            $nim = $prefix.$student->angkatan.$suffix;

            if (strlen($nim) !== 9) {
                continue;
            }

            $duplicate = DB::table('students')
                ->where('nim', $nim)
                ->where('id', '!=', $student->id)
                ->exists();

            if (! $duplicate) {
                DB::table('students')->where('id', $student->id)->update(['nim' => $nim]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            $table->dropConstrainedForeignId('confirmed_by');
            $table->dropColumn('confirmed_at');
        });

        Schema::table('study_programs', function (Blueprint $table) {
            $table->dropColumn('nim_prefix');
        });
    }
};
