import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import {
  Button, Checkbox, ConfirmDialog, DataTable, Field, Input, Modal, PageHeader, Pagination,
  SearchBox, Select,
} from '../components/ui';
import { clock, dayNames, periodLabel } from '../lib/format';

const dayOptions = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

const emptyClass = { course_id: '', academic_year_id: '', lecturer_id: '', code: 'A', quota: 40, is_shared: false };
const emptySchedule = { day: 'senin', start_time: '', end_time: '', room: '' };

export default function CourseClassesPage() {
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ academic_year_id: '', course_id: '', lecturer_id: '' });

  const courses = useOptions('/courses', (item) => `${item.code} — ${item.name}`);
  const years = useOptions('/academic-years', periodLabel);
  const lecturers = useOptions('/lecturers', (item) => item.name);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), per_page: '10' });
    if (debounced) params.set('search', debounced);
    if (filters.academic_year_id) params.set('academic_year_id', filters.academic_year_id);
    if (filters.course_id) params.set('course_id', filters.course_id);
    if (filters.lecturer_id) params.set('lecturer_id', filters.lecturer_id);
    return params.toString();
  }, [page, debounced, filters]);

  const list = useAsync(() => api.get(`/course-classes?${query}`), [query]);

  const [form, setForm] = useState(emptyClass);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [scheduleClass, setScheduleClass] = useState(null);
  const [scheduleForm, setScheduleForm] = useState(emptySchedule);
  const [scheduleEdit, setScheduleEdit] = useState(null);
  const [scheduleErrors, setScheduleErrors] = useState({});
  const [scheduleSaving, setScheduleSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setForm(emptyClass);
    setErrors({});
  }

  function openEdit(row) {
    setCreating(false);
    setEditing(row);
    setForm({
      course_id: row.course_id,
      academic_year_id: row.academic_year_id,
      lecturer_id: row.lecturer_id,
      code: row.code,
      quota: row.quota,
      is_shared: !!row.is_shared,
    });
    setErrors({});
  }

  async function saveClass(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = { ...form, course_id: Number(form.course_id), academic_year_id: Number(form.academic_year_id), lecturer_id: Number(form.lecturer_id), quota: Number(form.quota), is_shared: !!form.is_shared };
      const response = editing
        ? await api.put(`/course-classes/${editing.id}`, payload)
        : await api.post('/course-classes', payload);
      push(response.message);
      setEditing(null);
      setCreating(false);
      setForm(emptyClass);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function removeClass() {
    setDeleting(true);
    try {
      await api.delete(`/course-classes/${confirm.id}`);
      push('Kelas dihapus');
      setConfirm(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  async function toggleShare(row) {
    if (!row) return;
    try {
      await api.put(`/course-classes/${row.id}`, {
        course_id: row.course_id,
        academic_year_id: row.academic_year_id,
        lecturer_id: row.lecturer_id,
        code: row.code,
        quota: row.quota,
        is_shared: !row.is_shared,
      });
      push(!row.is_shared ? 'Kelas dibuka untuk matakuliah share' : 'Kelas ditutup dari matakuliah share');
      await refreshScheduleClass(row.id);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    }
  }

  async function refreshScheduleClass(id) {
    const response = await api.get(`/course-classes/${id}`);
    setScheduleClass(response.data);
  }

  async function openSchedule(row) {
    setScheduleForm(emptySchedule);
    setScheduleEdit(null);
    setScheduleErrors({});
    setScheduleClass(row);
    await refreshScheduleClass(row.id);
  }

  async function saveSchedule(event) {
    event?.preventDefault();
    setScheduleSaving(true);
    setScheduleErrors({});
    try {
      const payload = { ...scheduleForm, start_time: scheduleForm.start_time, end_time: scheduleForm.end_time };
      if (scheduleEdit) {
        await api.put(`/course-classes/${scheduleClass.id}/schedules/${scheduleEdit}`, payload);
        push('Jadwal diperbarui');
      } else {
        await api.post(`/course-classes/${scheduleClass.id}/schedules`, payload);
        push('Jadwal tersimpan');
      }
      setScheduleForm(emptySchedule);
      setScheduleEdit(null);
      await refreshScheduleClass(scheduleClass.id);
      await list.reload();
    } catch (error) {
      setScheduleErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setScheduleSaving(false);
    }
  }

  async function removeSchedule(scheduleId) {
    try {
      await api.delete(`/course-classes/${scheduleClass.id}/schedules/${scheduleId}`);
      push('Jadwal dihapus');
      await refreshScheduleClass(scheduleClass.id);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    }
  }

  const rows = list.data?.data || [];

  return (
    <>
      <PageHeader
        title="Jadwal Kuliah"
        action={<Button icon="plus" onClick={openCreate}>Tambah kelas</Button>}
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Cari kode kelas atau mata kuliah…" />
          <Select value={filters.academic_year_id} onChange={(event) => { setFilters({ ...filters, academic_year_id: event.target.value }); setPage(1); }}>
            <option value="">Semua periode</option>
            {years.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
          <Select value={filters.lecturer_id} onChange={(event) => { setFilters({ ...filters, lecturer_id: event.target.value }); setPage(1); }}>
            <option value="">Semua dosen</option>
            {lecturers.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </div>
      </div>

      <DataTable
        loading={list.loading}
        rows={rows}
        empty="Belum ada kelas"
        emptyDescription="Buat kelas pada periode aktif agar mahasiswa dapat mengisi KST."
        columns={[
          {
            key: 'course',
            label: 'Mata Kuliah',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.course?.name}</span>
                <span className="cell-sub">{row.course?.code} · Kelas {row.code} · {row.course?.credits_a}/{row.course?.credits_b} SKS</span>
              </div>
            ),
          },
          { key: 'period', label: 'Periode', render: (row) => periodLabel(row.academic_year) },
          { key: 'lecturer', label: 'Dosen', render: (row) => row.lecturer?.name ?? '-' },
          { key: 'is_shared', label: 'Share', align: 'center', render: (row) => (row.is_shared ? 'Terbuka' : '—') },
          {
            key: 'quota',
            label: 'Kuota',
            align: 'center',
            render: (row) => (
              <span>
                {row.taken}/{row.quota}
                <span className="cell-sub">{row.taken >= row.quota ? 'Penuh' : 'Tersedia'}</span>
              </span>
            ),
          },
          {
            key: 'schedules',
            label: 'Jadwal',
            render: (row) => (
              <div className="row">
                {row.schedules?.length ? row.schedules.map((schedule) => (
                  <span className="chip" key={schedule.id}>
                    {dayNames[schedule.day]} {clock(schedule.start_time)}–{clock(schedule.end_time)} · {schedule.room}
                  </span>
                )) : <span className="muted small">Belum ada jadwal</span>}
              </div>
            ),
          },
        ]}
        actions={(row) => (
          <div className="row-actions">
            <Button variant="secondary" size="sm" onClick={() => openSchedule(row)}>Jadwal</Button>
            <Button variant="ghost" size="sm" icon="edit" onClick={() => openEdit(row)} aria-label="Ubah kelas" />
            <Button variant="ghost" size="sm" icon="trash" onClick={() => setConfirm(row)} aria-label="Hapus kelas" />
          </div>
        )}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={creating || !!editing}
        onClose={() => { setEditing(null); setCreating(false); }}
        title={editing ? 'Ubah kelas' : 'Tambah kelas'}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => { setEditing(null); setCreating(false); }}>Batal</Button>
            <Button loading={saving} onClick={saveClass}>Simpan</Button>
          </>
        )}
      >
        <ClassForm form={form} setForm={setForm} errors={errors} courses={courses} years={years} lecturers={lecturers} />
      </Modal>

      <Modal
        open={!!scheduleClass}
        onClose={() => setScheduleClass(null)}
        title={`Jadwal ${scheduleClass?.course?.name ?? ''}`}
        size="lg"
      >
        <Field className="full">
          <Checkbox
            label="Terbuka untuk matakuliah share (mahasiswa program studi lain)"
            checked={!!scheduleClass?.is_shared}
            onChange={() => toggleShare(scheduleClass)}
          />
        </Field>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Hari</th><th>Jam</th><th>Ruang</th><th className="align-right">Aksi</th></tr>
            </thead>
            <tbody>
              {scheduleClass?.schedules?.length ? scheduleClass.schedules.map((schedule) => (
                <tr key={schedule.id}>
                  <td>{dayNames[schedule.day]}</td>
                  <td>{clock(schedule.start_time)}–{clock(schedule.end_time)}</td>
                  <td>{schedule.room}</td>
                  <td className="align-right">
                    <div className="row-actions">
                      <Button variant="ghost" size="sm" icon="edit" aria-label="Ubah jadwal" onClick={() => { setScheduleEdit(schedule.id); setScheduleForm({ day: schedule.day, start_time: clock(schedule.start_time), end_time: clock(schedule.end_time), room: schedule.room }); }} />
                      <Button variant="ghost" size="sm" icon="trash" aria-label="Hapus jadwal" onClick={() => removeSchedule(schedule.id)} />
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={4} className="muted">Belum ada jadwal untuk kelas ini.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <form className="form-grid" onSubmit={saveSchedule}>
          <Field label="Hari" required error={scheduleErrors.day}>
            <Select value={scheduleForm.day} onChange={(event) => setScheduleForm({ ...scheduleForm, day: event.target.value })}>
              {dayOptions.map((day) => <option key={day} value={day}>{dayNames[day]}</option>)}
            </Select>
          </Field>
          <Field label="Ruang" required error={scheduleErrors.room}>
            <Input value={scheduleForm.room} onChange={(event) => setScheduleForm({ ...scheduleForm, room: event.target.value })} />
          </Field>
          <Field label="Jam mulai" required error={scheduleErrors.start_time}>
            <Input type="time" value={scheduleForm.start_time} onChange={(event) => setScheduleForm({ ...scheduleForm, start_time: event.target.value })} />
          </Field>
          <Field label="Jam selesai" required error={scheduleErrors.end_time}>
            <Input type="time" value={scheduleForm.end_time} onChange={(event) => setScheduleForm({ ...scheduleForm, end_time: event.target.value })} />
          </Field>
          <div className="full form-actions">
            {scheduleEdit ? <Button variant="secondary" onClick={() => { setScheduleEdit(null); setScheduleForm(emptySchedule); }}>Batal ubah</Button> : null}
            <Button type="submit" loading={scheduleSaving} icon={scheduleEdit ? 'check' : 'plus'}>
              {scheduleEdit ? 'Simpan perubahan' : 'Tambah jadwal'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        message="Kelas yang masih memiliki peserta atau tugas tidak dapat dihapus."
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={removeClass}
      />
    </>
  );
}

function ClassForm({ form, setForm, errors, courses, years, lecturers }) {
  return (
    <form className="form-grid" onSubmit={(event) => event.preventDefault()}>
      <Field label="Mata kuliah" required error={errors.course_id} className="full">
        <Select value={form.course_id} invalid={!!errors.course_id} onChange={(event) => setForm({ ...form, course_id: event.target.value })}>
          <option value="">Pilih mata kuliah…</option>
          {courses.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </Field>
      <Field label="Periode kuliah" required error={errors.academic_year_id}>
        <Select value={form.academic_year_id} invalid={!!errors.academic_year_id} onChange={(event) => setForm({ ...form, academic_year_id: event.target.value })}>
          <option value="">Pilih periode…</option>
          {years.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </Field>
      <Field label="Dosen pengampu" required error={errors.lecturer_id}>
        <Select value={form.lecturer_id} invalid={!!errors.lecturer_id} onChange={(event) => setForm({ ...form, lecturer_id: event.target.value })}>
          <option value="">Pilih dosen…</option>
          {lecturers.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </Field>
      <Field label="Kode kelas" required error={errors.code}>
        <Input value={form.code} invalid={!!errors.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
      </Field>
      <Field label="Kuota" required error={errors.quota}>
        <Input type="number" min={1} value={form.quota} invalid={!!errors.quota} onChange={(event) => setForm({ ...form, quota: event.target.value })} />
      </Field>
      <Field className="full" error={errors.is_shared}>
        <Checkbox
          label="Terbuka untuk matakuliah share (mahasiswa program studi lain)"
          checked={!!form.is_shared}
          onChange={(event) => setForm({ ...form, is_shared: event.target.checked })}
        />
      </Field>
    </form>
  );
}
