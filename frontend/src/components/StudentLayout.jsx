import { Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { PortalContext } from './StudentUI';
import AppShell from './AppShell';

const navItems = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/panduan', label: 'Panduan' },
  { to: '/registrasi-ulang', label: 'Registrasi Ulang' },
  { to: '/registrasi-matakuliah', label: 'Registrasi Matakuliah' },
  { to: '/mata-kuliah-share', label: 'Matakuliah Share' },
  { to: '/kst', label: 'Kartu Studi' },
  { to: '/hasil-studi', label: 'Hasil Studi' },
  { to: '/schedules', label: 'Jadwal Kuliah' },
  { to: '/assignments', label: 'Tugas' },
  { to: '/transcript', label: 'Transkrip Nilai' },
  { to: '/invoices', label: 'Tagihan' },
  { to: '/kkm', label: 'Keaktifan Mahasiswa' },
  { to: '/course-requests', label: 'Request Matakuliah' },
  { to: '/final-projects', label: 'Skripsi / Thesis' },
  { to: '/book-loans', label: 'Peminjaman Buku' },
  { to: '/dispensations', label: 'Dispensasi' },
  { to: '/certificates', label: 'Surat Keterangan' },
  { to: '/password', label: 'Ganti Password' },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const portalQuery = useAsync(() => api.get('/me/portal'), []);
  const portal = portalQuery.data?.data || null;

  return (
    <PortalContext.Provider value={{ portal, reloadPortal: portalQuery.reload, loading: portalQuery.loading }}>
      <AppShell nav={navItems} user={user} onLogout={logout}>
        <Outlet />
      </AppShell>
    </PortalContext.Provider>
  );
}
