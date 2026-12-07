import { Outlet } from 'react-router-dom';
import AppShell from './AppShell';
import { useAuth } from '../lib/auth';
import StudentLayout from './StudentLayout';

const menus = {
  admin: [
    { to: '/', label: 'Beranda', end: true },
    {
      label: 'Data Master',
      items: [
        { to: '/users', label: 'User' },
        { to: '/faculties', label: 'Fakultas' },
        { to: '/study-programs', label: 'Program Studi' },
        { to: '/students', label: 'Mahasiswa' },
        { to: '/lecturers', label: 'Dosen' },
        { to: '/courses', label: 'Mata Kuliah' },
        { to: '/academic-years', label: 'Periode Kuliah' },
        { to: '/course-classes', label: 'Jadwal Kuliah' },
      ],
    },
    {
      label: 'Proses Akademik',
      items: [
        { to: '/kst', label: 'KST' },
        { to: '/course-registration', label: 'Registrasi Matakuliah' },
      ],
    },
    {
      label: 'Layanan',
      items: [
        { to: '/registrations', label: 'Registrasi Ulang' },
        { to: '/invoices', label: 'Tagihan' },
        { to: '/kkm', label: 'Poin KKM' },
        { to: '/dispensations', label: 'Dispensasi' },
        { to: '/certificates', label: 'Surat Keterangan' },
        { to: '/library', label: 'Perpustakaan' },
        { to: '/course-requests', label: 'Request Matakuliah' },
      ],
    },
  ],
  dosen: [
    { to: '/', label: 'Beranda', end: true },
    { to: '/schedules', label: 'Jadwal Mengajar' },
    { to: '/classes', label: 'Kelas' },
    { to: '/assignments', label: 'Tugas' },
    { to: '/grades', label: 'Penilaian' },
    { to: '/attendance', label: 'Presensi' },
    { to: '/final-projects', label: 'Persetujuan TTU' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();

  if (!user) return null;
  if (user.role === 'mahasiswa') return <StudentLayout />;

  return (
    <AppShell nav={menus[user.role] || []} user={user} onLogout={logout}>
      <Outlet />
    </AppShell>
  );
}
