import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { Loading, PageTitle, Panel, UTable, jam, hariNama } from '../../components/StudentUI';

export default function StudentSchedulePage() {
  const query = useAsync(() => api.get('/schedules?per_page=100'), []);
  const kstQuery = useAsync(() => api.get('/kst?per_page=20'), []);

  const schedules = query.data?.data || [];
  const kst = (kstQuery.data?.data || []).find((item) => item.academic_year?.is_active) ?? null;
  const details = kst?.details || [];
  const scheduledClassIds = new Set(schedules.map((item) => item.course_class_id));
  const unscheduled = details.filter((detail) => !scheduledClassIds.has(detail.course_class_id));

  const sorted = [...schedules].sort((a, b) => {
    const order = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
    return order.indexOf(a.day) - order.indexOf(b.day) || String(a.start_time).localeCompare(String(b.start_time));
  });

  if (query.loading || kstQuery.loading) return <Loading />;

  return (
    <>
      <PageTitle>Jadwal Kuliah</PageTitle>
      <Panel title="Jadwal Semester Aktif">
        <UTable head={['No', 'Hari', 'Jam', 'Kode', 'Mata Kuliah', 'Kelas', 'Ruang', 'Dosen', 'Kehadiran', 'Presensi']} empty="Belum ada jadwal." colSpan={10}>
          {sorted.map((item, index) => (
            <tr key={item.id}>
              <td className="u-no">{index + 1}</td>
              <td>{hariNama[item.day] || item.day}</td>
              <td>{jam(item.start_time)} - {jam(item.end_time)}</td>
              <td>{item.course_class?.course?.code}</td>
              <td>{item.course_class?.course?.name}</td>
              <td className="u-center">{item.course_class?.code}</td>
              <td>{item.room || '-'}</td>
              <td>{item.course_class?.lecturer?.name || '-'}</td>
              <td className="u-center">{item.attendance_count ?? 0}/{item.meeting_count ?? 0}</td>
              <td>
                <Link className="u-btn u-btn-link" to={`/schedules/${item.course_class_id}/presensi`}>
                  Presensi
                </Link>
              </td>
            </tr>
          ))}
        </UTable>
      </Panel>

      {unscheduled.length ? (
        <Panel title="Kelas Belum Berjadwal">
          <div className="u-note">
            Kelas berikut sudah masuk Kartu Studi, tetapi belum memiliki jadwal. Hubungi admin untuk mengisi hari, jam, dan ruang.
          </div>
          <UTable head={['No', 'Kode', 'Mata Kuliah', 'Kelas', 'SKS', 'Dosen', 'Keterangan']} empty="Semua kelas sudah memiliki jadwal." colSpan={7}>
            {unscheduled.map((detail, index) => {
              const courseClass = detail.course_class;
              return (
                <tr key={detail.id}>
                  <td className="u-no">{index + 1}</td>
                  <td>{courseClass?.course?.code}</td>
                  <td>{courseClass?.course?.name}</td>
                  <td className="u-center">{courseClass?.code}</td>
                  <td className="u-center">{detail.credits_a}</td>
                  <td>{courseClass?.lecturer?.name || '-'}</td>
                  <td><span className="u-muted">Jadwal belum diatur</span></td>
                </tr>
              );
            })}
          </UTable>
        </Panel>
      ) : null}
    </>
  );
}
