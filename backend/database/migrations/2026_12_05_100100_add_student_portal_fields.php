<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->string('birth_place', 100)->nullable()->after('name');
            $table->date('birth_date')->nullable()->after('birth_place');
            $table->string('nik', 20)->nullable()->after('birth_date');
            $table->string('kk_number', 20)->nullable()->after('nik');
            $table->string('phone', 30)->nullable()->after('kk_number');
            $table->string('personal_email', 150)->nullable()->after('phone');
            $table->string('bank_name', 50)->nullable()->after('personal_email');
            $table->string('bank_account', 50)->nullable()->after('bank_name');
            $table->string('account_holder', 150)->nullable()->after('bank_account');
            $table->string('parent_name', 150)->nullable()->after('account_holder');
            $table->string('parent_nip', 50)->nullable()->after('parent_name');
            $table->string('parent_rank', 50)->nullable()->after('parent_nip');
            $table->string('parent_office', 150)->nullable()->after('parent_rank');
            $table->string('parent_pension_office', 150)->nullable()->after('parent_office');
            $table->string('parent_purpose', 150)->nullable()->after('parent_pension_office');
            $table->text('address')->nullable()->after('parent_purpose');
        });

        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->string('topic', 255)->nullable()->after('meeting_no');
            $table->text('material')->nullable()->after('topic');
            $table->string('material_link', 255)->nullable()->after('material');
            $table->string('join_link', 255)->nullable()->after('material_link');
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->json('breakdown')->nullable()->after('amount');
            $table->string('bank', 30)->nullable()->after('status');
            $table->string('virtual_account', 32)->nullable()->after('bank');
            $table->date('va_expires_at')->nullable()->after('virtual_account');
        });

        Schema::table('kkm_points', function (Blueprint $table) {
            $table->string('category', 40)->nullable()->after('points');
        });

        Schema::table('certificate_letters', function (Blueprint $table) {
            $table->json('payload')->nullable()->after('purpose');
        });
    }

    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropColumn([
                'birth_place', 'birth_date', 'nik', 'kk_number', 'phone', 'personal_email',
                'bank_name', 'bank_account', 'account_holder', 'parent_name', 'parent_nip',
                'parent_rank', 'parent_office', 'parent_pension_office', 'parent_purpose', 'address',
            ]);
        });

        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->dropColumn(['topic', 'material', 'material_link', 'join_link']);
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn(['breakdown', 'bank', 'virtual_account', 'va_expires_at']);
        });

        Schema::table('kkm_points', function (Blueprint $table) {
            $table->dropColumn('category');
        });

        Schema::table('certificate_letters', function (Blueprint $table) {
            $table->dropColumn('payload');
        });
    }
};
