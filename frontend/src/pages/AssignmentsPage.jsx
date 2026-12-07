import { useState } from 'react';
import { api, fileUrl } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import { useAuth } from '../lib/auth';
import {
  Badge, Button, ConfirmDialog, DataTable, Field, Input, Modal, PageHeader, Pagination,
  SearchBox, Select, Textarea,
} from '../components/ui';
import { formatDate, periodLabel } from '../lib/format';

const emptyForm = { course_class_id: '', title: '', description: '', due_at: '' };

function toLocalInput(value) {
  if (!value) return '';
  return String(value).slice(0, 16);
}

export default function AssignmentsPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const isStudent = user.role === 'mahasiswa';

  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const list = useAsync(
    () => api.get(`/assignments?page=${page}&per_page=10${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}`),
    [page, debounced],
  );

  const classParams = new URLSearchParams({ lecturer_id: user.lecturer_id });
  if (user.academic_year?.id) classParams.set('academic_year_id', user.academic_year.id);
  const classPath = user.role === 'dosen'
    ? `/course-classes?${classParams}`
    : '/course-classes';
  const classes = useOptions(classPath, (item) => `${item.course?.code} ${item.code} — ${item.course?.name}`);

  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const [submitting, setSubmitting] = useState(null);
  const [submitForm, setSubmitForm] = useState({ answer: '', attachment: null, student_id: '' });
  const [submitErrors, setSubmitErrors] = useState({});
  const [submitSaving, setSubmitSaving] = useState(false);
  const [participants, setParticipants] = useState([]);

  const [submissionModal, setSubmissionModal] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [scores, setScores] = useState({});
  const [scoreBusy, setScoreBusy] = useState(null);

  const rows = list.data?.data || [];

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setCreating(true);
  }

  function openEdit(row) {
    setCreating(false);
    setEditing(row);
    setForm({
      course_class_id: row.course_class_id,
      title: row.title,
      description: row.description || '',
      due_at: toLocalInput(row.due_at),
    });
    setErrors({});
  }

  async function saveAssignment(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        course_class_id: Number(form.course_class_id),
        title: form.title,
        description: form.description || null,
        due_at: form.due_at,
      };
      const response = editing
        ? await api.put(`/assignments/${editing.id}`, payload)
        : await api.post('/assignments', payload);
      push(response.message);
      setEditing(null);
      setCreating(false);
      setForm(emptyForm);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function removeAssignment() {
    setSaving(true);
    try {
      await api.delete(`/assignments/${confirm.id}`);
      push('Tugas dihapus');
      setConfirm(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function openSubmit(row) {
    setSubmitting(row);
    setSubmitForm({ answer: '', attachment: null, student_id: '' });
    setSubmitErrors({});
    setParticipants([]);
    if (user.role === 'admin') {
      try {
        const response = await api.get(`/course-classes/${row.course_class_id}/participants`);
        setParticipants(response.data?.participants || []);
      } catch {
        setParticipants([]);
      }
    }
  }

  async function saveSubmission(event) {
    event?.preventDefault();
    setSubmitSaving(true);
    setSubmitErrors({});
    try {
      const data = new FormData();
      if (submitForm.answer) data.append('answer', submitForm.answer);
      if (submitForm.attachment) data.append('attachment', submitForm.attachment);
      if (user.role === 'admin' && submitForm.student_id) data.append('student_id', submitForm.student_id);
      const response = await api.post(`/assignments/${submitting.id}/submissions`, data);
      push(response.message);
      setSubmitting(null);
      await list.reload();
    } catch (error) {
      setSubmitErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSubmitSaving(false);
    }
  }

  async function openSubmissions(row) {
    setSubmissionModal(row);
    setSubmissionLoading(true);
    setScores({});
    try {
      const response = await api.get(`/assignments/${row.id}/submissions?per_page=100`);
      setSubmissions(response.data || []);
    } catch (error) {
      push(error.message, 'error');
      setSubmissions([]);
    } finally {
      setSubmissionLoading(false);
    }
  }

  async function saveScore(submission) {
    const value = scores[submission.id];
    if (value === undefined || value === '') return;
    setScoreBusy(submission.id);
    try {
      const response = await api.put(`/assignments/${submissionModal.id}/submissions/${submission.id}`, { score: Number(value) });
      push(response.message);
      setSubmissions((current) => current.map((item) => (item.id === submission.id ? { ...item, score: response.data.score } : item)));
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setScoreBusy(null);
    }
  }

  const classLabel = (row) => `${row.course_class?.course?.code ?? ''} ${row.course_class?.code ?? ''}`;

  return (
    <>
      <PageHeader
        title={isStudent ? 'Tugas' : 'Tugas Perkuliahan'}
        action={!isStudent ? <Button icon="plus" onClick={openCreate}>Buat tugas</Button> : null}
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Cari judul tugas…" />
        </div>
      </div>

      <DataTable
        loading={list.loading}
        rows={rows}
        empty="Belum ada tugas"
        emptyDescription={isStudent ? 'Tugas akan tampil setelah dosen menambahkannya pada kelas yang Anda ambil.' : 'Buat tugas pertama untuk kelas yang Anda ampu.'}
        columns={[
          {
            key: 'title',
            label: 'Tugas',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.title}</span>
                <span className="cell-sub">{row.course_class?.course?.name} · Kelas {row.course_class?.code} · {periodLabel(row.course_class?.academic_year)}</span>
              </div>
            ),
          },
          { key: 'due_at', label: 'Batas pengumpulan', render: (row) => formatDate(row.due_at, true) },
          ...(isStudent
            ? [{
              key: 'status',
              label: 'Status',
              render: (row) => {
                const own = row.submissions?.[0];
                if (own) {
                  return (
                    <div className="row">
                      <Badge tone="success">Dikumpulkan</Badge>
                      {own.score !== null && own.score !== undefined ? <Badge tone="brand">Nilai {own.score}</Badge> : null}
                    </div>
                  );
                }
                const late = new Date(row.due_at) < new Date();
                return <Badge tone={late ? 'danger' : 'warning'}>{late ? 'Terlambat' : 'Belum dikumpulkan'}</Badge>;
              },
            }]
            : [{ key: 'submissions_count', label: 'Pengumpulan', align: 'center', render: (row) => row.submissions_count ?? 0 }]),
        ]}
        actions={(row) => (
          <div className="row-actions">
            {isStudent ? (
              row.submissions?.[0]
                ? <Button variant="secondary" size="sm" onClick={() => openSubmit(row)} disabled>Sudah dikumpulkan</Button>
                : <Button variant="secondary" size="sm" onClick={() => openSubmit(row)}>Kumpulkan</Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" onClick={() => openSubmissions(row)}>Pengumpulan</Button>
                <Button variant="ghost" size="sm" icon="edit" aria-label="Ubah tugas" onClick={() => openEdit(row)} />
                <Button variant="ghost" size="sm" icon="trash" aria-label="Hapus tugas" onClick={() => setConfirm(row)} />
              </>
            )}
          </div>
        )}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={creating || !!editing}
        onClose={() => { setCreating(false); setEditing(null); }}
        title={editing ? 'Ubah tugas' : 'Buat tugas'}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => { setCreating(false); setEditing(null); }}>Batal</Button>
            <Button loading={saving} onClick={saveAssignment}>Simpan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={saveAssignment}>
          <Field label="Kelas" required error={errors.course_class_id} className="full">
            <Select value={form.course_class_id} invalid={!!errors.course_class_id} onChange={(event) => setForm({ ...form, course_class_id: event.target.value })}>
              <option value="">Pilih kelas…</option>
              {classes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Judul tugas" required error={errors.title} className="full">
            <Input value={form.title} invalid={!!errors.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="Deskripsi" error={errors.description} className="full">
            <Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <Field label="Batas pengumpulan" required error={errors.due_at} className="full">
            <Input type="datetime-local" value={form.due_at} invalid={!!errors.due_at} onChange={(event) => setForm({ ...form, due_at: event.target.value })} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={!!submitting}
        onClose={() => setSubmitting(null)}
        title={`Kumpulkan tugas: ${submitting?.title ?? ''}`}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setSubmitting(null)}>Batal</Button>
            <Button loading={submitSaving} onClick={saveSubmission}>Kumpulkan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={saveSubmission}>
          {user.role === 'admin' ? (
            <Field label="Mahasiswa" required error={submitErrors.student_id} className="full">
              <Select value={submitForm.student_id} onChange={(event) => setSubmitForm({ ...submitForm, student_id: event.target.value })}>
                <option value="">Pilih peserta…</option>
                {participants.map((participant) => (
                  <option key={participant.kst_detail_id} value={participant.student?.id}>
                    {participant.student?.nim} — {participant.student?.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Jawaban" error={submitErrors.answer} className="full">
            <Textarea value={submitForm.answer} onChange={(event) => setSubmitForm({ ...submitForm, answer: event.target.value })} />
          </Field>
          <Field label="Lampiran" error={submitErrors.attachment} className="full">
            <input
              type="file"
              className="input file-input"
              onChange={(event) => setSubmitForm({ ...submitForm, attachment: event.target.files?.[0] || null })}
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={!!submissionModal}
        onClose={() => setSubmissionModal(null)}
        title="Pengumpulan tugas"
        size="lg"
        footer={user.role === 'admin' ? (
          <Button
            icon="plus"
            onClick={() => { const row = submissionModal; setSubmissionModal(null); openSubmit(row); }}
          >
            Catat pengumpulan
          </Button>
        ) : null}
      >
        {submissionLoading ? <p className="muted">Memuat…</p> : submissions.length === 0 ? (
          <p className="muted">Belum ada mahasiswa yang mengumpulkan tugas ini.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Mahasiswa</th><th>Waktu kumpul</th><th>Jawaban</th><th>Nilai</th><th className="align-right">Aksi</th></tr>
              </thead>
              <tbody>
                {submissions.map((submission) => (
                  <tr key={submission.id}>
                    <td>
                      <span className="cell-strong">{submission.kst_detail?.kst?.student?.name}</span>
                      <span className="cell-sub">{submission.kst_detail?.kst?.student?.nim}</span>
                    </td>
                    <td>{formatDate(submission.submitted_at, true)}</td>
                    <td>
                      <span className="small">{submission.answer || '—'}</span>
                      {submission.attachment ? (
                        <a className="cell-sub" href={fileUrl(submission.attachment)} target="_blank" rel="noreferrer">Lihat lampiran</a>
                      ) : null}
                    </td>
                    <td>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={scores[submission.id] ?? submission.score ?? ''}
                        onChange={(event) => setScores({ ...scores, [submission.id]: event.target.value })}
                      />
                    </td>
                    <td className="align-right">
                      <Button size="sm" variant="secondary" loading={scoreBusy === submission.id} onClick={() => saveScore(submission)}>Simpan</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        title="Hapus tugas"
        message="Tugas beserta seluruh pengumpulannya akan dihapus."
        loading={saving}
        onCancel={() => setConfirm(null)}
        onConfirm={removeAssignment}
      />
    </>
  );
}
