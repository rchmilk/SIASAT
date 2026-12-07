import { useState } from 'react';
import { api, fileUrl } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import { Btn, Loading, PageTitle, Panel, tanggal, UModal, UTable } from '../../components/StudentUI';

function submissionOf(assignment) {
  return (assignment.submissions || [])[0] || null;
}

export default function StudentAssignmentsPage() {
  const { push } = useToast();
  const query = useAsync(() => api.get('/assignments?per_page=100'), []);
  const [selected, setSelected] = useState(null);
  const [answer, setAnswer] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const rows = query.data?.data || [];

  function open(assignment) {
    setSelected(assignment);
    setAnswer('');
    setFile(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const data = new FormData();
      if (answer.trim()) data.append('answer', answer.trim());
      if (file) data.append('attachment', file);
      const response = await api.post(`/assignments/${selected.id}/submissions`, data);
      push(response.message || 'Tugas berhasil dikumpulkan');
      setSelected(null);
      await query.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (query.loading) return <Loading />;

  return (
    <>
      <PageTitle>Tugas</PageTitle>

      <Panel title="Daftar Tugas Perkuliahan">
        <UTable head={['No', 'Mata Kuliah', 'Kelas', 'Judul Tugas', 'Batas Pengumpulan', 'Status', 'Nilai', 'Aksi']} empty="Belum ada tugas." colSpan={8}>
          {rows.map((assignment, index) => {
            const submission = submissionOf(assignment);
            const late = !submission && new Date(assignment.due_at) < new Date();
            return (
              <tr key={assignment.id}>
                <td className="u-no">{index + 1}</td>
                <td>{assignment.course_class?.course?.name}</td>
                <td className="u-center">{assignment.course_class?.code}</td>
                <td>{assignment.title}</td>
                <td>{tanggal(assignment.due_at)}</td>
                <td>
                  {submission ? <span className="u-green">Dikumpulkan</span> : late ? <span className="u-red">Terlambat</span> : <span className="u-muted">Belum dikumpulkan</span>}
                </td>
                <td className="u-center">{submission?.score ?? '-'}</td>
                <td>
                  {submission ? (
                    <span className="u-small">
                      {submission.attachment ? <a href={fileUrl(submission.attachment)} target="_blank" rel="noreferrer">Lihat file</a> : 'Terkirim'}
                    </span>
                  ) : late ? (
                    <span className="u-muted">Ditutup</span>
                  ) : (
                    <button type="button" className="u-btn u-btn-link" onClick={() => open(assignment)}>Kumpulkan</button>
                  )}
                </td>
              </tr>
            );
          })}
        </UTable>
      </Panel>

      <UModal open={!!selected} onClose={() => setSelected(null)} title={selected ? `Kumpulkan: ${selected.title}` : 'Kumpulkan Tugas'}>
        {selected ? (
          <form onSubmit={submit}>
            <table className="u-detail">
              <tbody>
                <tr><td>Mata Kuliah</td><td>: {selected.course_class?.course?.name}</td></tr>
                <tr><td>Batas Waktu</td><td>: {tanggal(selected.due_at)}</td></tr>
              </tbody>
            </table>
            {selected.description ? <div className="u-note">{selected.description}</div> : null}
            <label className="u-field">
              <span>Jawaban</span>
              <textarea className="u-input" rows={5} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Tulis jawaban Anda" />
            </label>
            <label className="u-field">
              <span>Lampiran</span>
              <input type="file" className="u-input" accept=".pdf,.doc,.docx,.zip,.jpg,.jpeg,.png" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            </label>
            <div className="u-actions">
              <Btn type="submit" variant="primary" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim'}</Btn>
              <Btn onClick={() => setSelected(null)}>Batal</Btn>
            </div>
          </form>
        ) : null}
      </UModal>
    </>
  );
}
