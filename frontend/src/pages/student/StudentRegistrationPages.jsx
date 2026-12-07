import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import InvoiceBreakdown from '../../components/InvoiceBreakdown';
import { Btn, Loading, PageTitle, Panel, usePortal, UTable, jam, hariNama } from '../../components/StudentUI';

export function StudentRegistrationPage() {
  const { portal, reloadPortal } = usePortal();
  const { push } = useToast();
  const navigate = useNavigate();
  const [type, setType] = useState('kuliah');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const registration = portal?.registration;
  const registrationOpen = portal?.academic_year?.registration_open !== false;
  const invoice = result?.invoice;

  async function ok() {
    setBusy(true);
    try {
      const response = await api.post('/registrations/self', { type });
      setResult(response.data);
      push(response.message);
      await reloadPortal();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function agree(agreeValue) {
    if (!result?.registration) {
      if (agreeValue) navigate('/invoices');
      return;
    }
    setBusy(true);
    try {
      if (agreeValue) {
        await api.post(`/registrations/${result.registration.id}/confirm`);
        push('Registrasi ulang dikonfirmasi. Silakan lanjut ke pembayaran.');
      }
      await reloadPortal();
      navigate('/invoices');
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle>Registrasi Ulang</PageTitle>

      {!invoice && registration ? (
        <div className="u-note">
          Registrasi tercatat: <strong>{(registration.type || 'kuliah').toUpperCase()}</strong>.
        </div>
      ) : !invoice && !registrationOpen ? (
        <div className="u-note">
          Registrasi ulang pada periode ini ditutup.
        </div>
      ) : !invoice ? (
        <Panel>
          <div className="u-radio-group">
            <label className="u-radio">
              <input type="radio" name="jenis" checked={type === 'kuliah'} onChange={() => setType('kuliah')} />
              Kuliah
            </label>
            <label className="u-radio">
              <input type="radio" name="jenis" checked={type === 'magang'} onChange={() => setType('magang')} />
              Magang
            </label>
          </div>
          <Btn variant="primary" onClick={ok} disabled={busy}>{busy ? 'Memproses…' : 'OK'}</Btn>
        </Panel>
      ) : (
        <>
          <InvoiceBreakdown invoice={invoice} title="Tagihan Registrasi" />
          <div className="u-actions">
            <Btn variant="primary" onClick={() => agree(true)} disabled={busy}>Setuju</Btn>
            <Btn onClick={() => agree(false)} disabled={busy}>Tidak Setuju</Btn>
          </div>
        </>
      )}
    </>
  );
}



function scheduleText(schedules) {
  return (schedules || []).map((schedule) => `${hariNama[schedule.day] || schedule.day} ${jam(schedule.start_time)}-${jam(schedule.end_time)}`).join(', ');
}

export function StudentCourseRegistrationPage() {
  const { push } = useToast();
  const { portal, loading: portalLoading } = usePortal();
  const [busy, setBusy] = useState(null);
  const kstQuery = useAsync(() => api.get('/kst?per_page=20'), []);
  const classQuery = useAsync(() => api.get('/course-classes?per_page=100'), []);

  const ksts = kstQuery.data?.data || [];
  const kst = ksts.find((item) => item.academic_year?.is_active) ?? null;
  const classes = (classQuery.data?.data || []).filter((item) => item.academic_year?.is_active);
  const details = kst?.details || [];
  const takenIds = details.map((detail) => detail.course_class_id);
  const totalSks = details.reduce((sum, detail) => sum + Number(detail.credits_a || 0), 0);
  const activeYear = kst?.academic_year || portal?.academic_year || classes[0]?.academic_year;
  const reasons = portal?.registration_eligibility?.reasons || [];
  const canRegister = portal?.registration_eligibility != null && reasons.length === 0;

  async function add(item) {
    if (!activeYear) return;
    setBusy(item.id);
    try {
      const response = await api.post('/kst', {
        academic_year_id: activeYear.id,
        course_class_ids: [item.id],
      });
      push(response.message || `${item.course?.name} ditambahkan ke KST`);
      await Promise.all([kstQuery.reload(), classQuery.reload()]);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  async function remove(detail) {
    if (!kst) return;
    setBusy(detail.id);
    try {
      await api.delete(`/kst/${kst.id}/details/${detail.id}`);
      push('Kelas dihapus dari KST');
      await Promise.all([kstQuery.reload(), classQuery.reload()]);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  if (kstQuery.loading || classQuery.loading || portalLoading) return <Loading />;

  if (portal?.course_registration_open === false) {
    return (
      <>
        <PageTitle>Registrasi Matakuliah</PageTitle>
        <div className="u-note">Maaf, bukan saatnya registrasi matakuliah.</div>
      </>
    );
  }

  return (
    <>
      <PageTitle>Registrasi Matakuliah</PageTitle>
      <p className="u-muted">
        Tahun Ajaran: {activeYear ? `${activeYear.year} - ${activeYear.year + 1} (${activeYear.semester})` : '-'} ·
        Beban SKS diambil: <strong>{totalSks}</strong> SKS
      </p>

      {reasons.length ? (
        <div className="u-note u-note-red">
          <ul>
            {reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
        </div>
      ) : null}

      <Panel title="Kartu Studi Tetap">
        <UTable head={['No', 'Kode', 'Mata Kuliah', 'Kelas', 'SKS', 'Jadwal', 'Ruang', 'Aksi']} empty="KST kosong." colSpan={8}>
          {details.length ? details.map((detail, index) => {
            const courseClass = detail.course_class;
            const schedule = (courseClass?.schedules || [])[0];
            return (
              <tr key={detail.id}>
                <td className="u-no">{index + 1}</td>
                <td>{courseClass?.course?.code}</td>
                <td>{courseClass?.course?.name}</td>
                <td className="u-center">{courseClass?.code}</td>
                <td className="u-center">{detail.credits_a}</td>
                <td>{scheduleText(courseClass?.schedules)}</td>
                <td>{schedule?.room || '-'}</td>
                <td>
                  {canRegister ? (
                    <button type="button" className="u-btn u-btn-link" onClick={() => remove(detail)} disabled={busy === detail.id}>
                      Hapus
                    </button>
                  ) : <span className="u-muted">Tidak tersedia</span>}
                </td>
              </tr>
            );
          }) : null}
        </UTable>
        <div>
          <strong>Total SKS: {totalSks}</strong>
        </div>
      </Panel>

      <Panel title="Kelas Ditawarkan">
        <UTable head={['No', 'Kode', 'Mata Kuliah', 'Kelas', 'Dosen', 'Jadwal', 'Ruang', 'Kuota', 'Sisa', 'Aksi']} empty="Tidak ada kelas." colSpan={10}>
          {classes.map((item, index) => {
            const taken = takenIds.includes(item.id);
            const full = item.taken >= item.quota;
            const schedule = (item.schedules || [])[0];
            return (
              <tr key={item.id}>
                <td className="u-no">{index + 1}</td>
                <td>{item.course?.code}</td>
                <td>{item.course?.name}</td>
                <td className="u-center">{item.code}</td>
                <td>{item.lecturer?.name || '-'}</td>
                <td>{scheduleText(item.schedules)}</td>
                <td>{schedule?.room || '-'}</td>
                <td className="u-center">{item.quota}</td>
                <td className="u-center">{Math.max(0, item.quota - item.taken)}</td>
                <td>
                  {taken ? <span className="u-green">Terdaftar</span> : full ? <span className="u-red">Penuh</span> : canRegister ? (
                    <button type="button" className="u-btn u-btn-link" onClick={() => add(item)} disabled={busy === item.id}>
                      Tambah
                    </button>
                  ) : <span className="u-muted">Tidak tersedia</span>}
                </td>
              </tr>
            );
          })}
        </UTable>
      </Panel>
    </>
  );
}
