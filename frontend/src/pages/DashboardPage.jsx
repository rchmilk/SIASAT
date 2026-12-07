import { Link } from 'react-router-dom';
import { useAsync } from '../lib/hooks';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Card, EmptyState, Spinner, StatCard } from '../components/ui';
import { clock, dayNames, periodLabel } from '../lib/format';

const todayKey = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'][new Date().getDay()];

export default function DashboardPage() {
  const { user } = useAuth();

  if (user.role === 'admin') return <AdminDashboard />;
  if (user.role === 'dosen') return <LecturerDashboard user={user} />;
  return null;
}

function AdminDashboard() {
  const data = useAsync(async () => {
    const [students, lecturers, courses, classes, kst, years] = await Promise.all([
      api.get('/students?per_page=1'),
      api.get('/lecturers?per_page=1'),
      api.get('/courses?per_page=1'),
      api.get('/course-classes?per_page=1'),
      api.get('/kst?per_page=1'),
      api.get('/academic-years?is_active=1'),
    ]);
    return {
      students: students.meta.total,
      lecturers: lecturers.meta.total,
      courses: courses.meta.total,
      classes: classes.meta.total,
      kst: kst.meta.total,
      activeYear: years.data?.[0] ?? null,
    };
  }, []);

  if (data.loading) return <Spinner />;
  const stats = data.data || {};

  return (
    <>
      <div className="stat-grid">
        <StatCard label="Mahasiswa" value={stats.students ?? 0} />
        <StatCard label="Dosen" value={stats.lecturers ?? 0} />
        <StatCard label="Mata Kuliah" value={stats.courses ?? 0} />
        <StatCard label="Kelas" value={stats.classes ?? 0} />
      </div>

      <div className="grid-2">
        <Card title="Data Master">
          <div className="stack">
            {[
              { to: '/students', label: 'Mahasiswa' },
              { to: '/courses', label: 'Mata Kuliah' },
              { to: '/course-classes', label: 'Kelas' },
              { to: '/academic-years', label: 'Periode Kuliah' },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="row-between notice">
                <span>{item.label}</span>
                <span className="strong">Buka</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Proses Akademik">
          <div className="stack">
            {[
              { to: '/kst', label: 'KST' },
              { to: '/invoices', label: 'Tagihan' },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="row-between notice">
                <span>{item.label}</span>
                <span className="strong">Buka</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Periode Aktif">
        <div className="row-between">
          <span>{stats.activeYear ? periodLabel(stats.activeYear) : 'Belum ada'}</span>
          <span>KST {stats.kst ?? 0}</span>
        </div>
      </Card>
    </>
  );
}

function LecturerDashboard({ user }) {
  const lecturerId = user.lecturer_id;
  const data = useAsync(async () => {
    const [classes, assignments, schedules, sessions] = await Promise.all([
      api.get(`/course-classes?lecturer_id=${lecturerId}&per_page=100`),
      api.get('/assignments?per_page=1'),
      api.get('/schedules?per_page=100'),
      api.get('/attendance-sessions?per_page=1'),
    ]);
    return {
      classes: classes.meta.total,
      assignments: assignments.meta.total,
      schedules: schedules.data || [],
      sessions: sessions.meta.total,
    };
  }, [lecturerId]);

  if (data.loading) return <Spinner />;
  const info = data.data || {};
  const today = (info.schedules || []).filter((item) => item.day === todayKey);

  return (
    <>
      <div className="stat-grid">
        <StatCard label="Kelas" value={info.classes ?? 0} />
        <StatCard label="Tugas" value={info.assignments ?? 0} />
        <StatCard label="Presensi" value={info.sessions ?? 0} />
      </div>

      <div className="grid-2">
        <Card title="Jadwal Hari Ini">
          {today.length === 0 ? (
            <EmptyState title="Tidak ada jadwal" />
          ) : (
            <div className="schedule-list">
              {today.map((item) => (
                <div className="schedule-item" key={item.id}>
                  <div className="schedule-day">{clock(item.start_time)}<small>{clock(item.end_time)}</small></div>
                  <div className="schedule-main">
                    <strong>{item.course_class?.course?.name}</strong>
                    <span>Kelas {item.course_class?.code} · {item.room}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Menu">
          <div className="stack">
            <Link to="/assignments" className="row-between notice"><span>Tugas</span><span className="strong">Buka</span></Link>
            <Link to="/grades" className="row-between notice"><span>Penilaian</span><span className="strong">Buka</span></Link>
            <Link to="/attendance" className="row-between notice"><span>Presensi</span><span className="strong">Buka</span></Link>
          </div>
        </Card>
      </div>
    </>
  );
}
