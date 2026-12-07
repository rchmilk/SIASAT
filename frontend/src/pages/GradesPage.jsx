import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select, Spinner } from '../components/ui';
import { periodLabel } from '../lib/format';

export function GradesPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const classParams = new URLSearchParams({ lecturer_id: user.lecturer_id });
  if (user.academic_year?.id) classParams.set('academic_year_id', user.academic_year.id);
  const classPath = user.role === 'dosen'
    ? `/course-classes?${classParams}`
    : '/course-classes';
  const classes = useOptions(classPath, (item) => `${item.course?.code} ${item.code} — ${item.course?.name}`);
  const [classId, setClassId] = useState('');

  useEffect(() => {
    if (!classId && classes.length) setClassId(String(classes[0].value));
  }, [classes, classId]);

  const data = useAsync(
    () => (classId ? api.get(`/course-classes/${classId}/participants`) : Promise.resolve(null)),
    [classId],
  );

  const [scores, setScores] = useState({});
  const [saving, setSaving] = useState(null);

  const participants = data.data?.data?.participants || [];
  const courseClass = data.data?.data?.course_class;

  async function save(participant) {
    const value = scores[participant.kst_detail_id] ?? participant.grade?.score ?? '';
    if (value === '') return;
    setSaving(participant.kst_detail_id);
    try {
      await api.put(`/kst-details/${participant.kst_detail_id}/grade`, { score: Number(value) });
      push('Nilai tersimpan');
      await data.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(null);
    }
  }

  const gradedCount = participants.filter((item) => item.grade).length;

  return (
    <>
      <PageHeader
        title="Penilaian"
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <Select value={classId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">Pilih kelas…</option>
            {classes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </div>
        {courseClass ? (
          <span className="small muted">
            {periodLabel(courseClass.academic_year)} · {gradedCount}/{participants.length} peserta dinilai
          </span>
        ) : null}
      </div>

      {!classId ? (
        <Card><EmptyState icon="award" title="Pilih kelas" /></Card>
      ) : data.loading ? <Spinner /> : participants.length === 0 ? (
        <Card><EmptyState icon="users" title="Belum ada peserta" /></Card>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mahasiswa</th>
                <th className="align-center">SKS A</th>
                <th>Nilai</th>
                <th>Huruf / Bobot</th>
                <th className="align-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((participant) => (
                <tr key={participant.kst_detail_id}>
                  <td>
                    <span className="cell-strong">{participant.student?.name}</span>
                    <span className="cell-sub">{participant.student?.nim}</span>
                  </td>
                  <td className="align-center">{participant.credits_a}</td>
                  <td>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="0–100"
                      value={scores[participant.kst_detail_id] ?? participant.grade?.score ?? ''}
                      onChange={(event) => setScores({ ...scores, [participant.kst_detail_id]: event.target.value })}
                    />
                  </td>
                  <td>
                    {participant.grade ? (
                      <div className="row">
                        <Badge tone="brand">{participant.grade.letter}</Badge>
                        <span className="small muted">bobot {participant.grade.weight}</span>
                      </div>
                    ) : <span className="muted small">Belum dinilai</span>}
                  </td>
                  <td className="align-right">
                    <Button size="sm" variant="secondary" loading={saving === participant.kst_detail_id} onClick={() => save(participant)}>Simpan</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function TranscriptPage() {
  const data = useAsync(() => api.get('/me/transcript'), []);

  if (data.loading) return <Spinner />;

  const transcript = data.data?.data || { periods: [], gpa: null };

  return (
    <>
      <PageHeader title="Nilai" />

      <div className="stat-grid">
        <div className="stat-card stat-success">
          <div>
            <p className="stat-label">IPK</p>
            <strong className="stat-value">{transcript.gpa ?? '—'}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <p className="stat-label">Total SKS A</p>
            <strong className="stat-value">{transcript.total_credits_a ?? 0}</strong>
          </div>
        </div>
      </div>

      {(!transcript.periods || transcript.periods.length === 0) ? (
        <Card><EmptyState icon="award" title="Belum ada nilai" /></Card>
      ) : (
        <div className="stack">
          {transcript.periods.map((period) => (
            <Card
              key={period.academic_year?.id}
              title={periodLabel(period.academic_year)}
              action={<span className="strong">IP {period.ip ?? '—'}</span>}
            >
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Mata Kuliah</th><th>Kelas</th><th className="align-center">SKS A</th><th className="align-center">Nilai</th><th className="align-center">Bobot</th></tr>
                  </thead>
                  <tbody>
                    {period.details.map((detail) => (
                      <tr key={detail.kst_detail_id}>
                        <td>{detail.course?.name}</td>
                        <td>{detail.class_code}</td>
                        <td className="align-center">{detail.credits_a}</td>
                        <td className="align-center">{detail.grade ? <Badge tone="brand">{detail.grade.letter}</Badge> : <span className="muted small">—</span>}</td>
                        <td className="align-center">{detail.grade ? detail.grade.weight : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
