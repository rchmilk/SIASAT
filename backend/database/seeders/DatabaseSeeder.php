<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\Book;
use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\CourseClass;
use App\Models\Faculty;
use App\Models\Kst;
use App\Models\Lecturer;
use App\Models\Student;
use App\Models\StudyProgram;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');

        $admin = User::updateOrCreate(
            ['email' => 'admin@siasat.test'],
            ['name' => 'Admin BAAK', 'role' => 'admin', 'password' => $password]
        );

        $fti = Faculty::updateOrCreate(['code' => 'FTI'], ['name' => 'Fakultas Teknologi Informasi']);
        $feb = Faculty::updateOrCreate(['code' => 'FEB'], ['name' => 'Fakultas Ekonomi dan Bisnis']);

        $ti = StudyProgram::updateOrCreate(
            ['code' => 'TI'],
            ['name' => 'S1 Teknik Informatika', 'nim_prefix' => '67', 'faculty_id' => $fti->id]
        );
        $si = StudyProgram::updateOrCreate(
            ['code' => 'SI'],
            ['name' => 'S1 Sistem Informasi', 'nim_prefix' => '68', 'faculty_id' => $fti->id]
        );
        $mn = StudyProgram::updateOrCreate(
            ['code' => 'MN'],
            ['name' => 'S1 Manajemen', 'nim_prefix' => '69', 'faculty_id' => $feb->id]
        );

        $dosenUsers = [
            ['email' => 'dosen@siasat.test', 'name' => 'Dr. Budi Santoso', 'nidn' => '0601018501', 'prodi' => $ti],
            ['email' => 'dosen2@siasat.test', 'name' => 'Siti Rahayu, M.Kom.', 'nidn' => '0602028602', 'prodi' => $si],
            ['email' => 'dosen3@siasat.test', 'name' => 'Agus Wijaya, M.M.', 'nidn' => '0603038703', 'prodi' => $mn],
        ];

        $lecturers = [];
        foreach ($dosenUsers as $data) {
            $user = User::updateOrCreate(
                ['email' => $data['email']],
                ['name' => $data['name'], 'role' => 'dosen', 'password' => $password]
            );

            $lecturers[] = Lecturer::updateOrCreate(
                ['nidn' => $data['nidn']],
                [
                    'user_id' => $user->id,
                    'name' => $data['name'],
                    'study_program_id' => $data['prodi']->id,
                    'phone' => '081234567890',
                    'created_by' => $admin->id,
                ]
            );
        }

        $studentRows = [
            ['email' => '71220001@student.uksw.edu', 'name' => 'Rina Prasetyo', 'nim' => '672022001', 'prodi' => $ti],
            ['email' => '71220002@student.uksw.edu', 'name' => 'Doni Kurniawan', 'nim' => '672022002', 'prodi' => $ti],
            ['email' => '71220003@student.uksw.edu', 'name' => 'Lestari Dewi', 'nim' => '682022003', 'prodi' => $si],
        ];

        $students = [];
        foreach ($studentRows as $data) {
            $user = User::updateOrCreate(
                ['email' => $data['email']],
                ['name' => $data['name'], 'role' => 'mahasiswa', 'password' => $password]
            );

            $students[] = Student::updateOrCreate(
                ['nim' => $data['nim']],
                [
                    'user_id' => $user->id,
                    'name' => $data['name'],
                    'study_program_id' => $data['prodi']->id,
                    'angkatan' => 2022,
                    'status' => 'aktif',
                    'advisor_id' => $data['prodi']->id === $ti->id ? $lecturers[0]->id : $lecturers[1]->id,
                    'created_by' => $admin->id,
                ]
            );
        }

        $activeYear = AcademicYear::updateOrCreate(
            ['year' => 2025, 'semester' => 'ganjil'],
            ['start_date' => '2025-09-01', 'end_date' => '2026-01-31', 'is_active' => true, 'registration_open' => true]
        );

        AcademicYear::updateOrCreate(
            ['year' => 2025, 'semester' => 'genap'],
            ['start_date' => '2026-02-16', 'end_date' => '2026-06-30', 'is_active' => false]
        );

        $courseRows = [
            ['code' => 'TI101', 'name' => 'Algoritma dan Pemrograman', 'credits_a' => 3, 'credits_b' => 3, 'semester' => 1, 'prodi' => $ti],
            ['code' => 'TI102', 'name' => 'Matematika Diskrit', 'credits_a' => 3, 'credits_b' => 3, 'semester' => 1, 'prodi' => $ti],
            ['code' => 'TI201', 'name' => 'Basis Data', 'credits_a' => 3, 'credits_b' => 4, 'semester' => 3, 'prodi' => $ti],
            ['code' => 'TI202', 'name' => 'Pemrograman Web', 'credits_a' => 2, 'credits_b' => 3, 'semester' => 3, 'prodi' => $ti],
            ['code' => 'SI201', 'name' => 'Analisis dan Perancangan Sistem', 'credits_a' => 3, 'credits_b' => 3, 'semester' => 3, 'prodi' => $si],
            ['code' => 'MN101', 'name' => 'Pengantar Manajemen', 'credits_a' => 3, 'credits_b' => 3, 'semester' => 1, 'prodi' => $mn],
        ];

        $courses = [];
        foreach ($courseRows as $data) {
            $courses[$data['code']] = Course::updateOrCreate(
                ['code' => $data['code']],
                [
                    'name' => $data['name'],
                    'credits_a' => $data['credits_a'],
                    'credits_b' => $data['credits_b'],
                    'semester' => $data['semester'],
                    'study_program_id' => $data['prodi']->id,
                ]
            );
        }

        $classRows = [
            ['course' => 'TI101', 'code' => 'A', 'lecturer' => 0, 'quota' => 40, 'day' => 'senin', 'start' => '08:00', 'end' => '10:30', 'room' => 'Lab Komputer 1'],
            ['course' => 'TI102', 'code' => 'A', 'lecturer' => 0, 'quota' => 40, 'day' => 'selasa', 'start' => '08:00', 'end' => '10:30', 'room' => 'Ruang F-201'],
            ['course' => 'TI201', 'code' => 'A', 'lecturer' => 1, 'quota' => 30, 'day' => 'rabu', 'start' => '13:00', 'end' => '15:30', 'room' => 'Lab Basis Data'],
            ['course' => 'TI202', 'code' => 'A', 'lecturer' => 1, 'quota' => 30, 'day' => 'kamis', 'start' => '10:00', 'end' => '12:30', 'room' => 'Lab Komputer 2'],
            ['course' => 'SI201', 'code' => 'A', 'lecturer' => 1, 'quota' => 30, 'day' => 'jumat', 'start' => '08:00', 'end' => '10:30', 'room' => 'Ruang F-305'],
            ['course' => 'MN101', 'code' => 'A', 'lecturer' => 2, 'quota' => 30, 'day' => 'senin', 'start' => '10:00', 'end' => '12:30', 'room' => 'Ruang B-101'],
        ];

        foreach ($classRows as $row) {
            $class = CourseClass::updateOrCreate(
                [
                    'course_id' => $courses[$row['course']]->id,
                    'academic_year_id' => $activeYear->id,
                    'code' => $row['code'],
                ],
                [
                    'lecturer_id' => $lecturers[$row['lecturer']]->id,
                    'quota' => $row['quota'],
                ]
            );

            ClassSchedule::updateOrCreate(
                [
                    'course_class_id' => $class->id,
                    'day' => $row['day'],
                    'start_time' => $row['start'],
                ],
                ['end_time' => $row['end'], 'room' => $row['room']]
            );
        }

        Book::updateOrCreate(
            ['code' => 'BK-001'],
            [
                'title' => 'Algoritma dan Pemrograman',
                'author' => 'Rinaldi Munir',
                'publisher' => 'Informatika',
                'year' => 2016,
                'stock' => 5,
            ]
        );

        // Contoh KST terisi untuk satu mahasiswa agar beranda dan daftar tidak kosong.
        $kst = Kst::firstOrCreate(
            ['student_id' => $students[0]->id, 'academic_year_id' => $activeYear->id],
            ['is_locked' => false]
        );

        if ($kst->details()->count() === 0) {
            foreach (['TI101', 'TI102'] as $code) {
                $class = CourseClass::where('course_id', $courses[$code]->id)
                    ->where('academic_year_id', $activeYear->id)
                    ->first();

                if ($class) {
                    $kst->details()->create([
                        'course_class_id' => $class->id,
                        'credits_a' => $courses[$code]->credits_a,
                        'credits_b' => $courses[$code]->credits_b,
                    ]);
                }
            }
        }
    }
}
