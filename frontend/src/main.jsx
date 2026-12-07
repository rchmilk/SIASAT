import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import './design-system.css';
import { AuthProvider, useAuth } from './lib/auth';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';
import { LoginPage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import SchedulesPage from './pages/SchedulesPage';
import KstPage from './pages/KstPage';
import AssignmentsPage from './pages/AssignmentsPage';
import { GradesPage } from './pages/GradesPage';
import ClassesPage from './pages/ClassesPage';
import AttendancePage from './pages/AttendancePage';
import RegistrationsPage from './pages/RegistrationsPage';
import CourseRegistrationPage from './pages/CourseRegistrationPage';
import InvoicesPage from './pages/InvoicesPage';
import CourseClassesPage from './pages/CourseClassesPage';
import LibraryPage, { BookLoansPage } from './pages/LibraryPage';
import {
  AcademicYearsPage, CoursesPage, FacultiesPage, LecturersPage, StudentsPage, StudyProgramsPage, UsersPage,
} from './pages/MasterPages';
import {
  CertificatesPage, CourseRequestsPage, DispensationsPage, FinalProjectsPage, KkmPage,
} from './pages/ServicePages';
import StudentHomePage from './pages/student/StudentHomePage';
import { StudentRegistrationPage, StudentCourseRegistrationPage } from './pages/student/StudentRegistrationPages';
import StudentKstPage from './pages/student/StudentKstPage';
import StudentSchedulePage from './pages/student/StudentSchedulePage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import { StudentStudyResultPage, StudentTranscriptPage } from './pages/student/StudentGradesPages';
import StudentInvoicePage from './pages/student/StudentInvoicePage';
import StudentAssignmentsPage from './pages/student/StudentAssignmentsPage';
import {
  StudentBookLoanPage, StudentCertificatePage, StudentCourseRequestPage, StudentDispensationPage,
  StudentGuidePage, StudentKkmPage, StudentPasswordPage, StudentSharePage,
} from './pages/student/StudentServicePages';

function LoadingScreen() {
  return (
    <div className="loading-block loading-screen">
      <span className="spinner" aria-hidden="true" />
      <span>Menyiapkan sesi…</span>
    </div>
  );
}

function RequireAuth() {
  const { user, ready } = useAuth();
  if (!ready) {
    return <div className="loading-block loading-screen"><span className="spinner" /><span>Memuat SIASAT…</span></div>;
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <LoadingScreen />;
  return user ? <Navigate to="/" replace /> : children;
}

function RolePage({ student, staff }) {
  const { user } = useAuth();
  return user.role === 'mahasiswa' ? student : staff;
}

function RoleGate({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />

            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route index element={<RolePage student={<StudentHomePage />} staff={<DashboardPage />} />} />
                <Route path="panduan" element={<RoleGate roles={['mahasiswa']}><StudentGuidePage /></RoleGate>} />
                <Route path="registrasi-ulang" element={<RoleGate roles={['mahasiswa']}><StudentRegistrationPage /></RoleGate>} />
                <Route path="registrasi-matakuliah" element={<RoleGate roles={['mahasiswa']}><StudentCourseRegistrationPage /></RoleGate>} />
                <Route path="mata-kuliah-share" element={<RoleGate roles={['mahasiswa']}><StudentSharePage /></RoleGate>} />
                <Route path="hasil-studi" element={<RoleGate roles={['mahasiswa']}><StudentStudyResultPage /></RoleGate>} />
                <Route path="password" element={<RoleGate roles={['mahasiswa']}><StudentPasswordPage /></RoleGate>} />

                <Route path="users" element={<RoleGate roles={['admin']}><UsersPage /></RoleGate>} />
                <Route path="faculties" element={<RoleGate roles={['admin']}><FacultiesPage /></RoleGate>} />
                <Route path="study-programs" element={<RoleGate roles={['admin']}><StudyProgramsPage /></RoleGate>} />
                <Route path="students" element={<RoleGate roles={['admin']}><StudentsPage /></RoleGate>} />
                <Route path="lecturers" element={<RoleGate roles={['admin']}><LecturersPage /></RoleGate>} />
                <Route path="courses" element={<RoleGate roles={['admin']}><CoursesPage /></RoleGate>} />
                <Route path="academic-years" element={<RoleGate roles={['admin']}><AcademicYearsPage /></RoleGate>} />
                <Route path="course-classes" element={<RoleGate roles={['admin']}><CourseClassesPage /></RoleGate>} />

                <Route path="schedules" element={<RolePage student={<StudentSchedulePage />} staff={<SchedulesPage />} />} />
                <Route path="schedules/:courseClassId/presensi" element={<RoleGate roles={['mahasiswa']}><StudentAttendancePage /></RoleGate>} />

                <Route path="kst" element={<RolePage student={<StudentKstPage />} staff={<RoleGate roles={['admin']}><KstPage /></RoleGate>} />} />

                <Route path="assignments" element={<RolePage student={<StudentAssignmentsPage />} staff={<RoleGate roles={['dosen']}><AssignmentsPage /></RoleGate>} />} />

                <Route path="grades" element={<RoleGate roles={['dosen']}><GradesPage /></RoleGate>} />
                <Route path="transcript" element={<RoleGate roles={['mahasiswa']}><StudentTranscriptPage /></RoleGate>} />

                <Route path="classes" element={<RoleGate roles={['admin', 'dosen']}><ClassesPage /></RoleGate>} />
                <Route path="attendance" element={<RoleGate roles={['dosen']}><AttendancePage /></RoleGate>} />

                <Route path="registrations" element={<RoleGate roles={['admin']}><RegistrationsPage /></RoleGate>} />
                <Route path="course-registration" element={<RoleGate roles={['admin']}><CourseRegistrationPage /></RoleGate>} />
                <Route path="invoices" element={<RolePage student={<StudentInvoicePage />} staff={<RoleGate roles={['admin']}><InvoicesPage /></RoleGate>} />} />

                <Route path="kkm" element={<RolePage student={<StudentKkmPage />} staff={<RoleGate roles={['admin']}><KkmPage /></RoleGate>} />} />
                <Route path="dispensations" element={<RolePage student={<StudentDispensationPage />} staff={<RoleGate roles={['admin']}><DispensationsPage /></RoleGate>} />} />
                <Route path="certificates" element={<RolePage student={<StudentCertificatePage />} staff={<RoleGate roles={['admin']}><CertificatesPage /></RoleGate>} />} />
                <Route path="course-requests" element={<RolePage student={<StudentCourseRequestPage />} staff={<RoleGate roles={['admin']}><CourseRequestsPage /></RoleGate>} />} />
                <Route path="final-projects" element={<RoleGate roles={['dosen', 'mahasiswa']}><FinalProjectsPage /></RoleGate>} />

                <Route path="library" element={<RoleGate roles={['admin']}><LibraryPage /></RoleGate>} />
                <Route path="book-loans" element={<RolePage student={<StudentBookLoanPage />} staff={<RoleGate roles={['admin']}><BookLoansPage /></RoleGate>} />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
