import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import { useAuth } from '../lib/auth';
import {
  Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, Field, Input, Modal,
  PageHeader, Pagination, Select, Spinner, Textarea,
} from '../components/ui';
import { formatDate, periodLabel } from '../lib/format';

function sessionState(session) {
  const now = new Date();
  if (now < new Date(session.opens_at)) return 'Belum dibuka';
  if (now > new Date(session.closes_at)) return 'Ditutup';
  return 'Dibuka';
}

function stateTone(state) {
  if (state === 'Dibuka') return 'success';
  if (state === 'Ditutup') return 'neutral';
  return 'warning';
}

function toJakartaInput(value) {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const part = (type) => parts.find((item) => item.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

const emptySession = { course_class_id: '', meeting_no: 1, opens_at: '', closes_at: '' };

export default function AttendancePage() {
  const { user } = useAuth();
  return user.role === 'mahasiswa' ? <StudentAttendance /> : <LecturerAttendance user={user} />;
}

function LecturerAttendance({ user }) {
  const { push } = useToast();
  const activeYearId = user.academic_year?.id;
  const classParams = new URLSearchParams();
  if (user.role === 'dosen' && user.lecturer_id) classParams.set('lecturer_id', user.lecturer_id);
  if (activeYearId) classParams.set('academic_year_id', activeYearId);
  const classes = useOptions(
    `/course-classes${classParams.toString() ? `?${classParams}` : ''}`,
    (item) => `${item.course?.code} ${item.code} — ${item.course?.name}`,
  );
  const [page, setPage] = useState(1);
  const list = useAsync(() => api.get(`/attendance-sessions?page=${page}&per_page=10`), [page]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [opening, setOpening] = useState(null);
  const [form, setForm] = useState(emptySession);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState(null);
  const [attendances, setAttendances] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [stopping, setStopping] = useState(null);
  const [stoppingBusy, setStoppingBusy] = useState(false);

  const sessions = list.data?.data || [];

  function openCreate() {
    setEditing(null);
    setForm({ ...emptySession, course_class_id: classes[0]?.value ?? '' });
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(session) {
    setEditing(session);
    setForm({
      course_class_id: String(session.course_class_id),
      meeting_no: session.meeting_no,
      opens_at: toJakartaInput(session.opens_at),
      closes_at: toJakartaInput(session.closes_at),
    });
    setErrors({});
    setFormOpen(true);
  }

  async function save(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        meeting_no: Number(form.meeting_no),
        opens_at: form.opens_at,
        closes_at: form.closes_at,
      };
      if (!editing) payload.course_class_id = Number(form.course_class_id);
      const response = editing
        ? await api.put(`/attendance-sessions/${editing.id}`, payload)
        : await api.post('/attendance-sessions', payload);
      push(response.message || (editing ? 'Sesi presensi diperbarui' : 'Sesi presensi dibuat'));
      setFormOpen(false);
      setEditing(null);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function openView(session) {
    setViewing(session);
    setAttendanceLoading(true);
    try {
      const response = await api.get(`/attendances?attendance_session_id=${session.id}&per_page=100`);
      setAttendances(response.data || []);
    } catch (error) {
      push(error.message, 'error');
      setAttendances([]);
    } finally {
      setAttendanceLoading(false);
    }
  }

  async function stopSession() {
    if (!stopping) return;
    setStoppingBusy(true);
    try {
      const response = await api.post(`/attendance-sessions/${stopping.id}/close`);
      push(response.message || 'Sesi presensi dihentikan');
      setStopping(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setStoppingBusy(false);
    }
  }

  async function openNow(session) {
    setOpening(session.id);
    try {
      const response = await api.put(`/attendance-sessions/${session.id}`, {
        meeting_no: session.meeting_no,
        opens_at: toJakartaInput(new Date()),
        closes_at: toJakartaInput(session.closes_at),
      });
      push(response.message || 'Sesi presensi dibuka');
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setOpening(null);
    }
  }

  async function removeSession() {
    setSaving(true);
    try {
      await api.delete(`/attendance-sessions/${confirm.id}`);
      push('Sesi presensi dihapus');
      setConfirm(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Presensi"
        action={<Button icon="plus" onClick={openCreate}>Buat sesi</Button>}
      />

      <DataTable
        loading={list.loading}
        rows={sessions}
        empty="Belum ada sesi"
        emptyDescription="Buat sesi presensi agar mahasiswa dapat melakukan presensi."
        columns={[
          {
            key: 'class',
            label: 'Kelas',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.course_class?.course?.name}</span>
                <span className="cell-sub">Kelas {row.course_class?.code} · {periodLabel(row.course_class?.academic_year)}</span>
              </div>
            ),
          },
          { key: 'meeting_no', label: 'Pertemuan', align: 'center', render: (row) => `Ke-${row.meeting_no}` },
          {
            key: 'window',
            label: 'Waktu',
            render: (row) => (
              <span className="small">
                {formatDate(row.opens_at, true)}
                <br />
                s.d. {formatDate(row.closes_at, true)}
              </span>
            ),
          },
          { key: 'attendances_count', label: 'Hadir', align: 'center' },
          { key: 'state', label: 'Status', render: (row) => <Badge tone={stateTone(sessionState(row))}>{sessionState(row)}</Badge> },
        ]}
        actions={(row) => (
          <div className="row-actions">
            {sessionState(row) === 'Belum dibuka' ? (
              <Button variant="secondary" size="sm" loading={opening === row.id} onClick={() => openNow(row)}>Buka sekarang</Button>
            ) : null}
            {sessionState(row) === 'Dibuka' ? (
              <Button variant="secondary" size="sm" onClick={() => setStopping(row)}>Stop presensi</Button>
            ) : null}
            <Button variant="secondary" size="sm" onClick={() => openView(row)}>Kehadiran</Button>
            <Button variant="ghost" size="sm" icon="edit" aria-label="Ubah sesi" onClick={() => openEdit(row)} />
            <Button variant="ghost" size="sm" icon="trash" aria-label="Hapus sesi" onClick={() => setConfirm(row)} />
          </div>
        )}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        title={editing ? 'Ubah sesi presensi' : 'Buat sesi presensi'}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => { setFormOpen(false); setEditing(null); }}>Batal</Button>
            <Button loading={saving} onClick={save}>{editing ? 'Simpan perubahan' : 'Buat sesi'}</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={save}>
          <Field label="Kelas" required error={errors.course_class_id} className="full">
            <Select disabled={!!editing} value={form.course_class_id} onChange={(event) => setForm({ ...form, course_class_id: event.target.value })}>
              <option value="">Pilih kelas…</option>
              {classes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Pertemuan ke-" required error={errors.meeting_no}>
            <Input type="number" min={1} max={16} value={form.meeting_no} onChange={(event) => setForm({ ...form, meeting_no: event.target.value })} />
          </Field>
          <Field label="Waktu buka (WIB)" required error={errors.opens_at}>
            <Input type="datetime-local" value={form.opens_at} onChange={(event) => setForm({ ...form, opens_at: event.target.value })} />
          </Field>
          <Field label="Waktu tutup (WIB)" required error={errors.closes_at} className="full">
            <Input type="datetime-local" value={form.closes_at} onChange={(event) => setForm({ ...form, closes_at: event.target.value })} />
          </Field>
          <p className="full small muted">
            Status otomatis: Belum dibuka sebelum waktu buka, Dibuka di antara waktu buka dan tutup, Ditutup setelah waktu tutup.
          </p>
        </form>
      </Modal>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Kehadiran peserta"
        size="lg"
      >
        {attendanceLoading ? <Spinner /> : attendances.length === 0 ? (
          <EmptyState icon="check" title="Belum ada kehadiran" />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Mahasiswa</th><th>NIM</th><th>Waktu check-in</th></tr></thead>
              <tbody>
                {attendances.map((attendance) => (
                  <tr key={attendance.id}>
                    <td>{attendance.kst_detail?.kst?.student?.name}</td>
                    <td>{attendance.kst_detail?.kst?.student?.nim}</td>
                    <td>{formatDate(attendance.attended_at, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!stopping}
        title="Stop presensi"
        message={stopping ? `Tutup sesi pertemuan ke-${stopping.meeting_no} sekarang? Mahasiswa tidak dapat lagi melakukan presensi pada sesi ini.` : ''}
        confirmLabel="Ya, stop presensi"
        loading={stoppingBusy}
        onCancel={() => setStopping(null)}
        onConfirm={stopSession}
      />

      <ConfirmDialog
        open={!!confirm}
        title="Hapus sesi presensi"
        message="Sesi beserta catatan kehadiran dan kritik saran terkait akan dihapus."
        loading={saving}
        onCancel={() => setConfirm(null)}
        onConfirm={removeSession}
      />
    </>
  );
}
