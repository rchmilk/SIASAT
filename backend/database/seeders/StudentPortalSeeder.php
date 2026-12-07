<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\AttendanceSession;
use App\Models\Book;
use App\Models\BookLoan;
use App\Models\ClassFeedback;
use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\CourseClass;
use App\Models\Dispensation;
use App\Models\Grade;
use App\Models\Invoice;
use App\Models\KkmPoint;
use App\Models\Kst;
use App\Models\Payment;
use App\Models\Student;
use Illuminate\Database\Seeder;

class StudentPortalSeeder extends Seeder
{
    public function run(): void
    {
        $student = Student::where('nim', '672022001')->firstOrFail();
        $adminId = \App\Models\User::where('role', 'admin')->value('id');

        $activeYear = AcademicYear::where('is_active', true)->firstOrFail();
        $years = [
            2024 => ['ganjil' => [2024, 9, 1, 2025, 1, 31], 'genap' => [2025, 2, 17, 2025, 6, 30]],
            2023 => ['ganjil' => [2023, 9, 1, 2024, 1, 31], 'genap' => [2024, 2, 19, 2024, 6, 28]],
        ];

        $archiveYears = [];
        foreach ($years as $year => $semesters) {
            foreach ($semesters as $semester => [$sy, $sm, $sd, $ey, $em, $ed]) {
                $archiveYears[$year.$semester] = AcademicYear::firstOrCreate(
                    ['year' => $year, 'semester' => $semester],
                    [
                        'start_date' => sprintf('%04d-%02d-%02d', $sy, $sm, $sd),
                        'end_date' => sprintf('%04d-%02d-%02d', $ey, $em, $ed),
                        'is_active' => false,
                    ]
                );
            }
        }

        $ti = \App\Models\StudyProgram::where('code', 'TI')->firstOrFail();

        $courseRows = [
            ['TI103', 'Pengantar Teknologi Informasi', 2, 2, 1],
            ['TI104', 'Logika Informatika', 3, 3, 1],
            ['TI203', 'Struktur Data', 3, 3, 3],
            ['TI204', 'Sistem Operasi', 3, 3, 3],
            ['TI301', 'Kecerdasan Buatan', 3, 3, 5],
            ['TI302', 'Jaringan Komputer', 3, 3, 5],
            ['TI303', 'Interaksi Manusia dan Komputer', 3, 3, 5],
            ['TI304', 'Manajemen Proyek Teknologi Informasi', 3, 3, 5],
            ['TI401', 'Keamanan Informasi', 3, 3, 7],
            ['TI402', 'Pemrograman Mobile', 3, 3, 7],
            ['KU101', 'Pendidikan Pancasila', 2, 2, 1],
            ['KU102', 'Bahasa Inggris', 2, 2, 1],
        ];

        foreach ($courseRows as [$code, $name, $a, $b, $semester]) {
            Course::updateOrCreate(
                ['code' => $code],
                [
                    'name' => $name,
                    'credits_a' => $a,
                    'credits_b' => $b,
                    'semester' => $semester,
                    'study_program_id' => $ti->id,
                ]
            );
        }

        $allCourses = Course::all()->keyBy('code');

        $makeClass = function (Course $course, AcademicYear $year, string $code, string $day, string $start, string $end, string $room, int $lecturerId): CourseClass {
            $class = CourseClass::firstOrCreate(
                ['course_id' => $course->id, 'academic_year_id' => $year->id, 'code' => $code],
                ['lecturer_id' => $lecturerId, 'quota' => 35]
            );

            ClassSchedule::updateOrCreate(
                ['course_class_id' => $class->id, 'day' => $day, 'start_time' => $start],
                ['end_time' => $end, 'room' => $room]
            );

            return $class;
        };

        $lecturerId = \App\Models\Lecturer::whereHas('studyProgram', fn ($q) => $q->where('code', 'TI'))->value('id');

        $activePlan = [
            ['TI201', 'A', 'rabu', '13:00', '15:30', 'Lab Basis Data'],
            ['TI202', 'A', 'kamis', '10:00', '12:30', 'Lab Komputer 2'],
            ['SI201', 'A', 'jumat', '08:00', '10:30', 'Ruang F-305'],
            ['TI301', 'A', 'selasa', '13:00', '15:30', 'Ruang F-301'],
            ['TI302', 'A', 'rabu', '08:00', '10:30', 'Lab Jaringan'],
            ['TI303', 'A', 'kamis', '13:00', '15:30', 'Ruang F-302'],
            ['TI304', 'A', 'jumat', '13:00', '15:30', 'Ruang F-303'],
        ];

        $activeClasses = [];
        foreach ($activePlan as [$code, $classCode, $day, $start, $end, $room]) {
            if ($allCourses->has($code)) {
                $activeClasses[$code] = $makeClass($allCourses[$code], $activeYear, $classCode, $day, $start, $end, $room, $lecturerId);
            }
        }

        $kst = Kst::firstOrCreate(
            ['student_id' => $student->id, 'academic_year_id' => $activeYear->id],
            ['is_locked' => false]
        );

        foreach (['TI201', 'TI202', 'TI301', 'TI302'] as $code) {
            if (! isset($activeClasses[$code])) {
                continue;
            }
            $course = $allCourses[$code];
            $kst->details()->firstOrCreate(
                ['course_class_id' => $activeClasses[$code]->id],
                ['credits_a' => $course->credits_a, 'credits_b' => $course->credits_b]
            );
        }

        $archivePlan = [
            '2024ganjil' => [
                ['TI101', 'A', 'senin', '08:00', '10:30', 'Lab Komputer 1', 86],
                ['TI102', 'A', 'selasa', '08:00', '10:30', 'Ruang F-201', 78],
                ['KU101', 'A', 'rabu', '10:00', '11:40', 'Ruang B-201', 88],
                ['KU102', 'A', 'kamis', '08:00', '09:40', 'Ruang B-202', 82],
            ],
            '2024genap' => [
                ['TI203', 'A', 'senin', '10:00', '12:30', 'Lab Komputer 3', 80],
                ['TI204', 'A', 'selasa', '13:00', '15:30', 'Lab Sistem', 76],
                ['TI103', 'A', 'rabu', '08:00', '09:40', 'Ruang F-204', 90],
                ['TI104', 'A', 'kamis', '10:00', '12:30', 'Ruang F-205', 74],
            ],
            '2023ganjil' => [
                ['TI301', 'A', 'senin', '13:00', '15:30', 'Ruang F-301', 72],
                ['TI302', 'A', 'rabu', '13:00', '15:30', 'Lab Jaringan', 84],
                ['TI303', 'A', 'jumat', '08:00', '10:30', 'Ruang F-302', 86],
            ],
        ];

        foreach ($archivePlan as $key => $rows) {
            $year = $archiveYears[$key];
            $archiveKst = Kst::firstOrCreate(
                ['student_id' => $student->id, 'academic_year_id' => $year->id],
                ['is_locked' => true]
            );

            foreach ($rows as [$code, $classCode, $day, $start, $end, $room, $score]) {
                $course = $allCourses[$code];
                $class = $makeClass($course, $year, $classCode, $day, $start, $end, $room, $lecturerId);
                $detail = $archiveKst->details()->firstOrCreate(
                    ['course_class_id' => $class->id],
                    ['credits_a' => $course->credits_a, 'credits_b' => $course->credits_b]
                );

                $converted = \App\Support\GradeScale::convert($score);
                Grade::updateOrCreate(
                    ['kst_detail_id' => $detail->id],
                    ['score' => $score, 'letter' => $converted['letter'], 'weight' => $converted['weight'], 'graded_by' => $lecturerId]
                );
            }
        }

        // Sesi presensi 13 pertemuan untuk dua kelas aktif.
        $meetingTopics = [
            'Pengenalan dan kontrak perkuliahan',
            'Konsep dasar dan terminologi',
            'Analisis kebutuhan',
            'Perancangan solusi',
            'Implementasi dasar',
            'Studi kasus 1',
            'Ujian tengah semester',
            'Pengembangan lanjutan',
            'Pengujian dan validasi',
            'Optimasi',
            'Studi kasus 2',
            'Presentasi proyek',
            'Evaluasi akhir',
        ];

        foreach (['TI101' => 'senin', 'TI102' => 'selasa'] as $code => $day) {
            $class = CourseClass::where('course_id', $allCourses[$code]->id)
                ->where('academic_year_id', $activeYear->id)
                ->first();

            if (! $class) {
                continue;
            }

            $detail = $kst->details()->where('course_class_id', $class->id)->first();

            foreach ($meetingTopics as $index => $topic) {
                $meeting = $index + 1;
                $date = $activeYear->start_date->copy()->addDays($index * 7)->setTime(8, 0);
                $isLive = $meeting === 13;

                $session = AttendanceSession::updateOrCreate(
                    ['course_class_id' => $class->id, 'meeting_no' => $meeting],
                    [
                        'topic' => $topic,
                        'material' => 'Materi pertemuan '.$meeting.' tersedia pada tautan berikut.',
                        'material_link' => 'https://siasat.uksw.edu/materi/'.$class->id.'/'.$meeting,
                        'join_link' => 'https://meet.uksw.edu/'.$class->id.'-'.$meeting,
                        'code' => strtoupper(substr(md5($class->id.'-'.$meeting), 0, 6)),
                        'opens_at' => $isLive ? now()->subMinutes(15) : $date,
                        'closes_at' => $isLive ? now()->addHours(3) : $date->copy()->addHours(3),
                    ]
                );

                if ($detail && $meeting <= 12 && $meeting !== 7) {
                    Attendance::firstOrCreate(
                        ['attendance_session_id' => $session->id, 'kst_detail_id' => $detail->id],
                        ['attended_at' => $date->copy()->addMinutes(10)]
                    );
                }

                if ($detail && $meeting === 5) {
                    ClassFeedback::firstOrCreate(
                        ['attendance_session_id' => $session->id, 'student_id' => $student->id],
                        ['feedback' => 'Materi jelas, contoh kasus membantu pemahaman.']
                    );
                }
            }
        }

        $breakdown = [
            ['label' => 'Uang Kuliah', 'amount' => 500000],
            ['label' => 'SPP/BPP', 'amount' => 1500000],
            ['label' => 'Layanan Kemahasiswaan', 'amount' => 334000],
        ];

        $invoice = Invoice::firstOrCreate(
            ['student_id' => $student->id, 'academic_year_id' => $activeYear->id, 'type' => 'Registrasi Ulang'],
            [
                'amount' => 2334000,
                'breakdown' => $breakdown,
                'due_date' => $activeYear->start_date->copy()->addDays(14)->toDateString(),
                'status' => 'belum_lunas',
                'created_by' => $adminId,
            ]
        );

        Payment::firstOrCreate(
            ['invoice_id' => $invoice->id, 'amount' => 1000000],
            ['paid_at' => $activeYear->start_date->copy()->addDays(3)->toDateString(), 'recorded_by' => $adminId]
        );

        $kkm = [
            ['Orientasi Mahasiswa Baru', 'orientasi', 150, 'disetujui'],
            ['Seminar Nasional Teknologi', 'profesional', 100, 'disetujui'],
            ['Workshop UI/UX', 'profesional', 100, 'disetujui'],
            ['Bakti Sosial Desa', 'kemanusiaan', 150, 'disetujui'],
            ['Latihan Dasar Kepemimpinan', 'kemanusiaan', 100, 'disetujui'],
            ['Kegiatan Himpunan', 'penunjang', 100, 'disetujui'],
            ['Pelatihan Karier', 'karir', 50, 'diajukan'],
        ];

        foreach ($kkm as [$title, $category, $points, $status]) {
            KkmPoint::updateOrCreate(
                ['student_id' => $student->id, 'title' => $title],
                [
                    'category' => $category,
                    'points' => $points,
                    'status' => $status,
                    'verified_by' => $status === 'disetujui' ? $adminId : null,
                    'verified_at' => $status === 'disetujui' ? now() : null,
                ]
            );
        }

        $books = [
            ['BK-002', 'Struktur Data dan Algoritma', 'Eko Prasetyo', 'Andi', 2019, 4],
            ['BK-003', 'Sistem Operasi Modern', 'Andrew S. Tanenbaum', 'Pearson', 2015, 3],
            ['BK-004', 'Kecerdasan Buatan', 'Suyanto', 'Informatika', 2021, 5],
            ['BK-005', 'Jaringan Komputer', 'James F. Kurose', 'Pearson', 2017, 2],
        ];

        foreach ($books as [$code, $title, $author, $publisher, $year, $stock]) {
            Book::updateOrCreate(['code' => $code], compact('title', 'author', 'publisher', 'year', 'stock'));
        }


        $assignmentPlan = [
            ['TI102', 'A', 'Latihan normalisasi basis data', 'Kerjakan studi kasus normalisasi hingga bentuk normal ketiga (3NF). Kumpulkan dalam format PDF.', 7],
            ['TI102', 'A', 'Kuis SQL lanjutan', 'Kerjakan 10 soal SQL pada portal latihan. Tuliskan query dan hasilnya pada dokumen jawaban.', -2],
            ['TI101', 'A', 'Laporan observasi sistem informasi', 'Amati satu sistem informasi di lingkungan sekitar, lalu susun laporan analisis kebutuhan pengguna.', 14],
        ];

        foreach ($assignmentPlan as [$code, $classCode, $title, $description, $dueOffset]) {
            $course = $allCourses[$code] ?? null;
            if (! $course) {
                continue;
            }

            $class = CourseClass::where('course_id', $course->id)
                ->where('academic_year_id', $activeYear->id)
                ->where('code', $classCode)
                ->first();

            if (! $class) {
                continue;
            }

            \App\Models\Assignment::updateOrCreate(
                ['course_class_id' => $class->id, 'title' => $title],
                ['description' => $description, 'due_at' => now()->addDays($dueOffset)->setTime(23, 59)]
            );
        }

        $bookOne = Book::where('code', 'BK-001')->first();
        $bookTwo = Book::where('code', 'BK-002')->first();

        if ($bookOne) {
            BookLoan::firstOrCreate(
                ['book_id' => $bookOne->id, 'student_id' => $student->id, 'loan_date' => now()->subDays(10)->toDateString()],
                ['due_date' => now()->addDays(4)->toDateString(), 'status' => 'dipinjam', 'recorded_by' => $adminId]
            );
        }

        if ($bookTwo) {
            BookLoan::firstOrCreate(
                ['book_id' => $bookTwo->id, 'student_id' => $student->id, 'loan_date' => now()->subDays(40)->toDateString()],
                [
                    'due_date' => now()->subDays(12)->toDateString(),
                    'return_date' => now()->subDays(14)->toDateString(),
                    'status' => 'dikembalikan',
                    'recorded_by' => $adminId,
                ]
            );
        }

        Dispensation::firstOrCreate(
            ['student_id' => $student->id, 'reason' => 'Mengikuti kompetisi nasional bidang pemrograman'],
            [
                'academic_year_id' => $activeYear->id,
                'start_date' => now()->subDays(30)->toDateString(),
                'end_date' => now()->subDays(27)->toDateString(),
                'status' => 'disetujui',
                'processed_by' => $adminId,
            ]
        );
    }
}
