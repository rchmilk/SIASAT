import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useAuth } from '../lib/auth';
import { Badge, Card, EmptyState, PageHeader, Select, Spinner } from '../components/ui';
import { clock, dayNames, periodLabel } from '../lib/format';

export default function ClassesPage() {
  const { user } = useAuth();
  const classParams = new URLSearchParams({ lecturer_id: user.lecturer_id });
  if (user.academic_year?.id) classParams.set('academic_year_id', user.academic_year.id);
  const classes = useOptions(
    user.role === 'dosen' ? `/course-classes?${classParams}` : '/course-classes',
    (item) => `${item.course?.code} ${item.code} — ${item.course?.name}`,
  );
  const [classId, setClassId] = useState('');

  useEffect(() => {
    if (!classId && classes.length) setClassId(String(classes[0].value));
  }, [classes, classId]);

  const data = useAsync(
    () => (classId ? api.get(`/course-classes/${classId}/participants`) : Promise.resolve(null)),
    [classId],
  );

  const payload = data.data?.data;
  const participants = payload?.participants || [];
  const assignments = payload?.assignments || [];
  const courseClass = payload?.course_class;

  return (
    <>
      <PageHeader
        title="Kelas dan Peserta"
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
            {courseClass.lecturer?.name} · {periodLabel(courseClass.academic_year)} · {participants.length} peserta
          </span>
        ) : null}
      </div>

      {!classId ? (
        <Card><EmptyState icon="users" title="Pilih kelas" /></Card>
      ) : data.loading ? <Spinner /> : (
        <>
          {courseClass?.schedules?.length ? (
            <div className="row">
              {courseClass.schedules.map((schedule) => (
                <span className="chip" key={schedule.id}>
                  {dayNames[schedule.day]} {clock(schedule.start_time)}–{clock(schedule.end_time)} · {schedule.room}
                </span>
              ))}
            </div>
          ) : null}

          {participants.length === 0 ? (
            <Card><EmptyState icon="users" title="Belum ada peserta" /></Card>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mahasiswa</th>
                    <th className="align-center">SKS A</th>
                    <th>Nilai</th>
                    <th>Pengumpulan tugas</th>
                  </tr>
                </thead>
                <tbody>
                  {participants.map((participant) => (
                    <tr key={participant.kst_detail_id}>
                      <td>
                        <span className="cell-strong">{participant.student?.name}</span>
                        <span className="cell-sub">{participant.student?.nim} · {participant.student?.study_program?.name}</span>
                      </td>
                      <td className="align-center">{participant.credits_a}</td>
                      <td>
                        {participant.grade ? (
                          <div className="row">
                            <Badge tone="brand">{participant.grade.letter}</Badge>
                            <span className="small muted">{participant.grade.score}</span>
                          </div>
                        ) : <span className="muted small">Belum dinilai</span>}
                      </td>
                      <td>
                        {assignments.length === 0 ? <span className="muted small">Belum ada tugas</span> : (
                          <div className="stack">
                            {assignments.map((assignment) => {
                              const submission = (participant.submissions || []).find((item) => item.assignment_id === assignment.id);
                              return (
                                <div className="row-between" key={assignment.id}>
                                  <span className="small">
                                    {assignment.title}
                                  </span>
                                  {submission ? (
                                    <Badge tone={submission.score !== null ? 'success' : 'brand'}>
                                      {submission.score !== null ? `Nilai ${submission.score}` : 'Dikumpulkan'}
                                    </Badge>
                                  ) : (
                                    <Badge tone={new Date(assignment.due_at) < new Date() ? 'danger' : 'neutral'}>Belum</Badge>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
