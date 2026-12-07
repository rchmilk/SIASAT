import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import {
  Badge, Button, ConfirmDialog, DataTable, EmptyState, Field, Modal, PageHeader, Pagination,
  SearchBox, Select, Spinner,
} from '../components/ui';
import { clock, dayNames, periodLabel } from '../lib/format';

function lockBadge(kst) {
  return kst?.is_locked
    ? <Badge tone="success">terkunci</Badge>
    : <Badge tone="neutral">terbuka</Badge>;
}

function ClassPicker({ classes, selected, onToggle, emptyText }) {
  if (!classes.length) {
    return <p className="muted small">{emptyText || 'Tidak ada kelas.'}</p>;
  }

  return (
    <div className="class-option-list">
      {classes.map((item) => {
        const full = item.taken >= item.quota;
        const checked = selected.includes(item.id);
        return (
          <label key={item.id} className={`class-option${checked ? ' is-selected' : ''}${full ? ' is-full' : ''}`}>
            <input type="checkbox" checked={checked} disabled={full} onChange={() => onToggle(item.id)} />
            <span className="class-option-main">
              <strong>{item.course?.name}</strong>
              <span>
                {item.course?.code} · Kelas {item.code} · {item.lecturer?.name}
              </span>
              <span className="row">
                {(item.schedules || []).map((schedule) => (
                  <span className="chip" key={schedule.id}>
                    {dayNames[schedule.day]} {clock(schedule.start_time)}–{clock(schedule.end_time)} · {schedule.room}
                  </span>
                ))}
                {!item.schedules?.length ? <span className="small muted">Jadwal belum ditetapkan</span> : null}
              </span>
            </span>
            <span className="class-option-meta">
              {item.course?.credits_a}/{item.course?.credits_b} SKS
              <br />
              {full ? <Badge tone="danger">penuh</Badge> : `${item.taken}/${item.quota}`}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export default function KstPage() {
  return <AdminKst />;
}

function AdminKst() {
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const list = useAsync(() => api.get(`/kst?page=${page}&per_page=10${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}`), [page, debounced]);
  const classQuery = useAsync(() => api.get('/course-classes?per_page=100'), []);
  const yearQuery = useAsync(() => api.get('/academic-years?is_active=1'), []);
  const students = useOptions('/students', (item) => `${item.nim} — ${item.name}`);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selection, setSelection] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDetail, setConfirmDetail] = useState(null);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ student_id: '' });
  const [createErrors, setCreateErrors] = useState({});
  const [createSelection, setCreateSelection] = useState([]);

  const activeYear = yearQuery.data?.data?.[0] ?? null;
  const openClasses = (classQuery.data?.data || []).filter(
    (item) => item.academic_year_id === activeYear?.id,
  );

  async function openDetail(row) {
    setDetail(row);
    setSelection([]);
    setErrors({});
    setDetailLoading(true);
    try {
      const response = await api.get(`/kst/${row.id}`);
      setDetail(response.data);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setDetailLoading(false);
    }
  }

  async function refreshDetail(id) {
    const response = await api.get(`/kst/${id}`);
    setDetail(response.data);
    await list.reload();
  }

  function toggle(id) {
    setSelection((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  const availableForDetail = useMemo(() => {
    if (!detail) return [];
    const taken = (detail.details || []).map((item) => item.course_class_id);
    return (classQuery.data?.data || []).filter(
      (item) => item.academic_year_id === detail.academic_year_id && !taken.includes(item.id),
    );
  }, [detail, classQuery.data]);

  async function addToDetail() {
    if (!selection.length) {
      setErrors({ course_class_ids: ['Pilih minimal satu kelas'] });
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      for (const classId of selection) {
        await api.post(`/kst/${detail.id}/details`, { course_class_id: classId });
      }
      push('Kelas ditambahkan ke KST');
      setSelection([]);
      await refreshDetail(detail.id);
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
      await refreshDetail(detail.id);
    } finally {
      setSaving(false);
    }
  }

  async function removeDetail() {
    setSaving(true);
    try {
      await api.delete(`/kst/${detail.id}/details/${confirmDetail.id}`);
      push('Kelas dihapus dari KST');
      setConfirmDetail(null);
      await refreshDetail(detail.id);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function unlock() {
    setSaving(true);
    try {
      const response = await api.post(`/kst/${detail.id}/unlock`);
      push(response.message);
      await refreshDetail(detail.id);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function createKst() {
    if (!activeYear) {
      push('Belum ada periode kuliah aktif', 'error');
      return;
    }
    setSaving(true);
    setCreateErrors({});
    try {
      const response = await api.post('/kst', {
        student_id: Number(createForm.student_id),
        academic_year_id: activeYear.id,
        course_class_ids: createSelection,
      });
      push(response.message);
      setCreating(false);
      setCreateSelection([]);
      setCreateForm({ student_id: '' });
      await list.reload();
    } catch (error) {
      setCreateErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const rows = list.data?.data || [];

  return (
    <>
      <PageHeader
        title="Kartu Studi Tetap"
        action={<Button icon="plus" disabled={!activeYear} title={activeYear ? undefined : 'Belum ada periode kuliah aktif'} onClick={() => { setCreating(true); setCreateForm({ student_id: '' }); setCreateSelection([]); setCreateErrors({}); }}>Buat KST</Button>}
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Cari NIM atau nama mahasiswa…" />
        </div>
      </div>

      <DataTable
        loading={list.loading}
        rows={rows}
        empty="Belum ada KST"
        emptyDescription="KST terbentuk saat mahasiswa mengambil kelas pada periode aktif."
        columns={[
          {
            key: 'student',
            label: 'Mahasiswa',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.student?.name}</span>
                <span className="cell-sub">{row.student?.nim} · {row.student?.study_program?.name}</span>
              </div>
            ),
          },
          { key: 'period', label: 'Periode', render: (row) => periodLabel(row.academic_year) },
          { key: 'sks', label: 'SKS A / B', align: 'center', render: (row) => `${row.total_credits_a} / ${row.total_credits_b}` },
          {
            key: 'details',
            label: 'Kelas',
            align: 'center',
            render: (row) => row.details?.length ?? 0,
          },
          { key: 'status', label: 'Status', render: (row) => lockBadge(row) },
        ]}
        actions={(row) => <Button variant="secondary" size="sm" onClick={() => openDetail(row)}>Kelola</Button>}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `KST ${detail.student?.name ?? ''}` : 'KST'}
        size="lg"
      >
        {detailLoading || !detail ? <Spinner /> : (
          <>
            <div className="row-between">
              <div className="row">
                <span className="muted small">Status</span>
                {lockBadge(detail)}
              </div>
              <div className="row">
                {detail.is_locked ? (
                  <Button variant="secondary" size="sm" icon="unlock" loading={saving} onClick={unlock}>Buka kunci</Button>
                ) : null}
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Mata Kuliah</th><th>Kelas</th><th className="align-center">SKS A</th><th className="align-center">SKS B</th><th className="align-right">Aksi</th></tr>
                </thead>
                <tbody>
                  {detail.details?.length ? detail.details.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <span className="cell-strong">{row.course_class?.course?.name}</span>
                        <span className="cell-sub">{row.course_class?.course?.code}</span>
                      </td>
                      <td>{row.course_class?.code} · {row.course_class?.lecturer?.name}</td>
                      <td className="align-center">{row.credits_a}</td>
                      <td className="align-center">{row.credits_b}</td>
                      <td className="align-right">
                        {!detail.is_locked ? (
                          <Button variant="ghost" size="sm" icon="trash" aria-label="Hapus kelas" onClick={() => setConfirmDetail(row)} />
                        ) : null}
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="muted">KST belum memiliki kelas.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="total-bar">
              <div><span>Total SKS A</span> <strong>{detail.total_credits_a}</strong></div>
              <div><span>Total SKS B</span> <strong>{detail.total_credits_b}</strong></div>
            </div>

            {!detail.is_locked ? (
              <div className="mt-4">
                <h3>Tambah kelas</h3>
                <ClassPicker
                  classes={availableForDetail}
                  selected={selection}
                  onToggle={toggle}
                  emptyText="Semua kelas periode ini sudah diambil."
                />
                {errors.course_class_ids ? <p className="field-error mt-2">{errors.course_class_ids[0]}</p> : null}
                <div className="form-actions">
                  <Button variant="secondary" onClick={() => setSelection([])}>Kosongkan pilihan</Button>
                  <Button loading={saving} onClick={addToDetail}>Tambah ke KST</Button>
                </div>
              </div>
            ) : (
              <div className="notice mt-3">KST terkunci. Hanya Admin yang dapat membukanya kembali.</div>
            )}
          </>
        )}
      </Modal>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Buat KST mahasiswa"
        size="lg"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>Batal</Button>
            <Button loading={saving} onClick={createKst}>Simpan KST</Button>
          </>
        )}
      >
        <div className="form-grid">
          <Field label="Mahasiswa" required error={createErrors.student_id}>
            <Select value={createForm.student_id} onChange={(event) => setCreateForm({ ...createForm, student_id: event.target.value })}>
              <option value="">Pilih mahasiswa…</option>
              {students.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Periode kuliah">
            <p className="strong">{activeYear ? periodLabel(activeYear) : 'Belum ada periode aktif'}</p>
          </Field>
        </div>
        <ClassPicker
          classes={openClasses}
          selected={createSelection}
          onToggle={(id) => setCreateSelection((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))}
          emptyText="Belum ada kelas pada periode aktif."
        />
        {createErrors.course_class_ids ? <p className="field-error mt-2">{createErrors.course_class_ids[0]}</p> : null}
      </Modal>

      <ConfirmDialog
        open={!!confirmDetail}
        title="Hapus kelas"
        message="Kelas akan dihapus dari KST mahasiswa dan total SKS menyesuaikan."
        loading={saving}
        onCancel={() => setConfirmDetail(null)}
        onConfirm={removeDetail}
      />
    </>
  );
}
