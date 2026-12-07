<?php

use App\Http\Controllers\Api\AcademicYearController;
use App\Http\Controllers\Api\AssignmentController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AttendanceSessionController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookController;
use App\Http\Controllers\Api\BookLoanController;
use App\Http\Controllers\Api\CertificateLetterController;
use App\Http\Controllers\Api\ClassFeedbackController;
use App\Http\Controllers\Api\ClassScheduleController;
use App\Http\Controllers\Api\CourseClassController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\CourseRegistrationController;
use App\Http\Controllers\Api\CourseRequestController;
use App\Http\Controllers\Api\DispensationController;
use App\Http\Controllers\Api\FacultyController;
use App\Http\Controllers\Api\FinalProjectController;
use App\Http\Controllers\Api\GradeController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\KkmPointController;
use App\Http\Controllers\Api\KstController;
use App\Http\Controllers\Api\LecturerController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PortalController;
use App\Http\Controllers\Api\RegistrationController;
use App\Http\Controllers\Api\RegistrationSelfController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\StudyProgramController;
use App\Http\Controllers\Api\SubmissionController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me/password', [AuthController::class, 'changePassword']);
    Route::get('/me/transcript', [GradeController::class, 'transcript'])->middleware('role:mahasiswa');
    Route::get('/me/portal', [PortalController::class, 'me'])->middleware('role:mahasiswa');
    Route::put('/me/profile', [PortalController::class, 'updateProfile'])->middleware('role:mahasiswa');

    Route::get('/schedules', [ScheduleController::class, 'index']);
    Route::get('/course-registration', [CourseRegistrationController::class, 'show']);

    // Data pendukung yang boleh dibaca seluruh peran (katalog dan referensi).
    Route::get('/courses', [CourseController::class, 'index']);
    Route::get('/courses/{course}', [CourseController::class, 'show']);
    Route::get('/lecturers', [LecturerController::class, 'index']);
    Route::get('/lecturers/{lecturer}', [LecturerController::class, 'show']);
    Route::get('/academic-years', [AcademicYearController::class, 'index']);
    Route::get('/academic-years/{academicYear}', [AcademicYearController::class, 'show']);
    Route::get('/course-classes', [CourseClassController::class, 'index']);
    Route::get('/course-classes/{courseClass}', [CourseClassController::class, 'show']);

    /*
    |--------------------------------------------------------------------------
    | Data master (Admin)
    |--------------------------------------------------------------------------
    */
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::apiResource('faculties', FacultyController::class);
        Route::apiResource('study-programs', StudyProgramController::class)
            ->parameters(['study-programs' => 'studyProgram']);
        Route::apiResource('students', StudentController::class);
        Route::apiResource('lecturers', LecturerController::class)->except(['index', 'show']);
        Route::apiResource('courses', CourseController::class)->except(['index', 'show']);
        Route::apiResource('academic-years', AcademicYearController::class)
            ->except(['index', 'show'])
            ->parameters(['academic-years' => 'academicYear']);
        Route::patch('/academic-years/{academicYear}/registration', [AcademicYearController::class, 'registration']);
        Route::apiResource('course-classes', CourseClassController::class)
            ->except(['index', 'show'])
            ->parameters(['course-classes' => 'courseClass']);

        Route::post('/course-classes/{courseClass}/schedules', [ClassScheduleController::class, 'store']);
        Route::put('/course-classes/{courseClass}/schedules/{schedule}', [ClassScheduleController::class, 'update']);
        Route::delete('/course-classes/{courseClass}/schedules/{schedule}', [ClassScheduleController::class, 'destroy']);

        Route::post('/kst/{kst}/unlock', [KstController::class, 'unlock']);

        Route::patch('/course-registration', [CourseRegistrationController::class, 'update']);
        Route::get('/course-registration/history', [CourseRegistrationController::class, 'history']);
    });

    Route::get('/course-classes/{courseClass}/participants', [CourseClassController::class, 'participants'])
        ->middleware('role:admin,dosen');

    /*
    |--------------------------------------------------------------------------
    | Kartu Studi Tetap
    |--------------------------------------------------------------------------
    */
    Route::get('/kst', [KstController::class, 'index']);
    Route::post('/kst', [KstController::class, 'store'])->middleware('role:admin,mahasiswa');
    Route::get('/kst/{kst}', [KstController::class, 'show']);
    Route::post('/kst/{kst}/details', [KstController::class, 'addDetail'])->middleware('role:admin,mahasiswa');
    Route::delete('/kst/{kst}/details/{detail}', [KstController::class, 'removeDetail'])->middleware('role:admin,mahasiswa');

    /*
    |--------------------------------------------------------------------------
    | Tugas dan penilaian
    |--------------------------------------------------------------------------
    */
    Route::get('/assignments', [AssignmentController::class, 'index'])->middleware('role:dosen,mahasiswa');
    Route::post('/assignments', [AssignmentController::class, 'store'])->middleware('role:dosen');
    Route::get('/assignments/{assignment}', [AssignmentController::class, 'show'])->middleware('role:dosen,mahasiswa');
    Route::put('/assignments/{assignment}', [AssignmentController::class, 'update'])->middleware('role:dosen');
    Route::delete('/assignments/{assignment}', [AssignmentController::class, 'destroy'])->middleware('role:dosen');

    Route::get('/assignments/{assignment}/submissions', [SubmissionController::class, 'index'])->middleware('role:dosen,mahasiswa');
    Route::post('/assignments/{assignment}/submissions', [SubmissionController::class, 'store'])->middleware('role:mahasiswa');
    Route::put('/assignments/{assignment}/submissions/{submission}', [SubmissionController::class, 'updateScore'])
        ->middleware('role:dosen');

    Route::get('/grades', [GradeController::class, 'index'])->middleware('role:dosen');
    Route::put('/kst-details/{kstDetail}/grade', [GradeController::class, 'update'])->middleware('role:dosen');
    Route::delete('/kst-details/{kstDetail}/grade', [GradeController::class, 'destroy'])->middleware('role:dosen');

    /*
    |--------------------------------------------------------------------------
    | Presensi dan kritik saran
    |--------------------------------------------------------------------------
    */
    Route::get('/attendance-sessions', [AttendanceSessionController::class, 'index']);
    Route::post('/attendance-sessions', [AttendanceSessionController::class, 'store'])->middleware('role:admin,dosen');
    Route::put('/attendance-sessions/{attendanceSession}', [AttendanceSessionController::class, 'update'])
        ->middleware('role:admin,dosen');
    Route::post('/attendance-sessions/{attendanceSession}/close', [AttendanceSessionController::class, 'close'])
        ->middleware('role:admin,dosen');
    Route::delete('/attendance-sessions/{attendanceSession}', [AttendanceSessionController::class, 'destroy'])
        ->middleware('role:admin,dosen');

    Route::get('/attendances', [AttendanceController::class, 'index']);
    Route::post('/attendances', [AttendanceController::class, 'store'])->middleware('role:mahasiswa');

    Route::get('/class-feedbacks', [ClassFeedbackController::class, 'index']);
    Route::post('/class-feedbacks', [ClassFeedbackController::class, 'store'])->middleware('role:mahasiswa');

    /*
    |--------------------------------------------------------------------------
    | Registrasi & keuangan
    |--------------------------------------------------------------------------
    */
    Route::get('/registrations', [RegistrationController::class, 'index']);
    Route::post('/registrations/self', [RegistrationSelfController::class, 'store'])->middleware('role:mahasiswa');
    Route::post('/registrations/{registration}/confirm', [RegistrationSelfController::class, 'confirm'])->middleware('role:mahasiswa');
    Route::post('/registrations', [RegistrationController::class, 'store'])->middleware('role:admin');
    Route::patch('/registrations/{registration}', [RegistrationController::class, 'update'])->middleware('role:admin');

    Route::get('/invoices', [InvoiceController::class, 'index']);
    Route::post('/invoices', [InvoiceController::class, 'store'])->middleware('role:admin');
    Route::get('/invoices/{invoice}', [InvoiceController::class, 'show']);
    Route::post('/invoices/{invoice}/confirm', [InvoiceController::class, 'confirm'])->middleware('role:admin');

    Route::get('/payments', [PaymentController::class, 'index']);
    Route::post('/payments', [PaymentController::class, 'store'])->middleware('role:admin');

    /*
    |--------------------------------------------------------------------------
    | Layanan tambahan
    |--------------------------------------------------------------------------
    */
    Route::get('/kkm-points', [KkmPointController::class, 'index']);
    Route::post('/kkm-points', [KkmPointController::class, 'store'])->middleware('role:mahasiswa');
    Route::patch('/kkm-points/{kkmPoint}', [KkmPointController::class, 'update'])->middleware('role:admin');

    Route::get('/dispensations', [DispensationController::class, 'index']);
    Route::post('/dispensations', [DispensationController::class, 'store'])->middleware('role:mahasiswa');
    Route::patch('/dispensations/{dispensation}', [DispensationController::class, 'update'])->middleware('role:admin');

    Route::get('/certificate-letters', [CertificateLetterController::class, 'index']);
    Route::post('/certificate-letters', [CertificateLetterController::class, 'store'])->middleware('role:mahasiswa');
    Route::patch('/certificate-letters/{certificateLetter}', [CertificateLetterController::class, 'update'])
        ->middleware('role:admin');

    Route::get('/books', [BookController::class, 'index']);
    Route::post('/books', [BookController::class, 'store'])->middleware('role:admin');
    Route::put('/books/{book}', [BookController::class, 'update'])->middleware('role:admin');
    Route::delete('/books/{book}', [BookController::class, 'destroy'])->middleware('role:admin');

    Route::get('/book-loans', [BookLoanController::class, 'index']);
    Route::post('/book-loans', [BookLoanController::class, 'store'])->middleware('role:admin');
    Route::put('/book-loans/{bookLoan}', [BookLoanController::class, 'update'])->middleware('role:admin');

    Route::get('/course-requests', [CourseRequestController::class, 'index']);
    Route::post('/course-requests', [CourseRequestController::class, 'store'])->middleware('role:mahasiswa');
    Route::patch('/course-requests/{courseRequest}', [CourseRequestController::class, 'update'])->middleware('role:admin');

    Route::get('/final-projects', [FinalProjectController::class, 'index']);
    Route::post('/final-projects', [FinalProjectController::class, 'store'])->middleware('role:mahasiswa');
    Route::patch('/final-projects/{finalProject}', [FinalProjectController::class, 'update'])->middleware('role:admin,dosen');
});
