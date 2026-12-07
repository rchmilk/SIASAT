<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kst', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->restrictOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->boolean('is_locked')->default(false);
            $table->timestamps();
            $table->unique(['student_id', 'academic_year_id']);
        });

        Schema::create('kst_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kst_id')->constrained('kst')->cascadeOnDelete();
            $table->foreignId('course_class_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('credits_a');
            $table->unsignedTinyInteger('credits_b');
            $table->timestamps();
            $table->unique(['kst_id', 'course_class_id']);
        });

        Schema::create('academic_advisings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kst_id')->constrained('kst')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->restrictOnDelete();
            $table->foreignId('lecturer_id')->constrained('lecturers')->restrictOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->enum('status', ['menunggu', 'disetujui', 'ditolak'])->default('menunggu');
            $table->text('note')->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_advisings');
        Schema::dropIfExists('kst_details');
        Schema::dropIfExists('kst');
    }
};
