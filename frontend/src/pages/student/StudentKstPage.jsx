import { useState } from 'react';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import { Btn, Loading, PageTitle, Panel, UTable, jam, hariNama, periode, usePortal } from '../../components/StudentUI';

export default function StudentKstPage() {
  const { push } = useToast();
  const { portal } = usePortal();
  const [busy, setBusy] = useState(null);
  const query = useAsync(() => api.get('/kst?per_page=20'), []);

  const ksts = query.data?.data || [];
  const kst = ksts.find((item) => item.academic_year?.is_active) ?? null;
  const details = kst?.details || [];
  const reasons = portal?.registration_eligibility?.reasons || [];
  const canRegister = portal?.registration_eligibility != null && reasons.length === 0;
  const totalA = details.reduce((sum, detail) => sum + Number(detail.credits_a || 0), 0);
  const totalB = details.reduce((sum, detail) => sum + Number(detail.credits_b || 0), 0);

  async function remove(detail) {
    if (!kst) return;
    setBusy(detail.id);
    try {
      await api.delete(`/kst/${kst.id}/details/${detail.id}`);
      push('Kelas dihapus dari KST');
      await query.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  function print() {
    window.print();
  }

  if (query.loading) return <Loading />;

  if (!kst) {
    return (
      <>
        <PageTitle>Kartu Studi Tetap</PageTitle>
        <div className="u-note">Belum ada Kartu Studi Tetap pada periode aktif.</div>
      </>
    );
  }

  return (
    <>
      <PageTitle>Kartu Studi Tetap</PageTitle>
      <p>{periode(kst.academic_year)}</p>

      {reasons.length ? (
        <div className="u-note u-note-red">
          <ul>
            {reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
        </div>
      ) : null}

      <Panel
        title="Daftar Mata Kuliah"
        action={(
          <div className="u-actions">
            <Btn onClick={print}>Cetak</Btn>
          </div>
        )}
      >
        <UTable head={['No', 'Kode', 'Mata Kuliah', 'Kelas', 'SKS A', 'SKS B', 'Dosen', 'Jadwal', 'Ruang', 'Aksi']} empty="KST belum diisi." colSpan={10}>
          {details.map((detail, index) => {
            const courseClass = detail.course_class;
            const schedule = (courseClass?.schedules || [])[0];
            return (
              <tr key={detail.id}>
                <td className="u-no">{index + 1}</td>
                <td>{courseClass?.course?.code}</td>
                <td>{courseClass?.course?.name}</td>
                <td className="u-center">{courseClass?.code}</td>
                <td className="u-center">{detail.credits_a}</td>
                <td className="u-center">{detail.credits_b}</td>
                <td>{courseClass?.lecturer?.name || '-'}</td>
                <td>
                  {(courseClass?.schedules || []).length ? (courseClass?.schedules || []).map((item) => (
                    <div key={item.id}>{hariNama[item.day] || item.day} {jam(item.start_time)}-{jam(item.end_time)}</div>
                  )) : <span className="u-muted">Belum diatur</span>}
                </td>
                <td>{schedule?.room || '-'}</td>
                <td>
                  {kst.is_locked ? <span className="u-muted">Terkunci</span> : !canRegister ? (
                    <span className="u-muted">Tidak tersedia</span>
                  ) : (
                    <button type="button" className="u-btn u-btn-link" onClick={() => remove(detail)} disabled={busy === detail.id}>Hapus</button>
                  )}
                </td>
              </tr>
            );
          })}
        </UTable>
        <table className="u-detail">
          <tbody>
            <tr>
              <td>Jumlah Mata Kuliah</td>
              <td>: {details.length}</td>
            </tr>
            <tr>
              <td>Total SKS A</td>
              <td>: {totalA}</td>
            </tr>
            <tr>
              <td>Total SKS B</td>
              <td>: {totalB}</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </>
  );
}
