import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import {
  Btn, Loading, PageTitle, Panel, UTable, jam, hariNama, periode,
} from '../../components/StudentUI';

function jamMasuk(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function StudentAttendancePage() {
  const { courseClassId } = useParams();
  const { push } = useToast();
  const [feedback, setFeedback] = useState({});
  const [busy, setBusy] = useState(null);
  const classQuery = useAsync(() => api.get(`/course-classes/${courseClassId}`), [courseClassId]);
  const sessionsQuery = useAsync(
    () => api.get(`/attendance-sessions?course_class_id=${courseClassId}&per_page=50`),
    [courseClassId],
  );

  const courseClass = classQuery.data?.data;
  const sessions = [...(sessionsQuery.data?.data || [])].sort((a, b) => a.meeting_no - b.meeting_no);
  const schedule = (courseClass?.schedules || [])[0];

  async function attend(session) {
    setBusy(`attendance-${session.id}`);
    try {
      const response = await api.post('/attendances', { attendance_session_id: session.id });
      push(response.message || 'Presensi tercatat');
      await sessionsQuery.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  async function sendFeedback(session) {
    const text = (feedback[session.id] || '').trim();
    if (!text) return;
    setBusy(`feedback-${session.id}`);
    try {
      const response = await api.post('/class-feedbacks', {
        attendance_session_id: session.id,
        feedback: text,
      });
      push(response.message || 'Kritik dan saran tersimpan');
      setFeedback((current) => ({ ...current, [session.id]: '' }));
      await sessionsQuery.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  if (classQuery.loading || sessionsQuery.loading) return <Loading />;

  return (
    <>
      <PageTitle>Presensi</PageTitle>
      <p>
        {courseClass?.course?.code} — {courseClass?.course?.name}
      </p>
      <p className="u-muted">
        {periode(courseClass?.academic_year)}
        {schedule ? <> · {hariNama[schedule.day] || schedule.day} {jam(schedule.start_time)}-{jam(schedule.end_time)} · {schedule.room}</> : null}
      </p>

      <Panel title="Daftar Pertemuan">
        <UTable
          head={['No', 'Nama Pertemuan', 'RPS/Materi Belajar', 'Alamat Link Materi', 'Alamat Join Meet', 'Jam Masuk', 'Hadir', 'Kritik & Saran']}
          empty="Belum ada pertemuan."
          colSpan={8}
        >
          {sessions.map((session, index) => (
            <tr key={session.id}>
              <td className="u-no">{index + 1}</td>
              <td>{session.topic || `Pertemuan ${session.meeting_no}`}</td>
              <td>{session.material || '-'}</td>
              <td>
                {session.material_link
                  ? <a href={session.material_link} target="_blank" rel="noreferrer">Materi</a>
                  : '-'}
              </td>
              <td>
                {session.join_link
                  ? <a href={session.join_link} target="_blank" rel="noreferrer">Join Meet</a>
                  : '-'}
              </td>
              <td>{jamMasuk(session.my_attendance?.attended_at)}</td>
              <td>
                {session.my_attendance ? (
                  <span className="u-green">Hadir</span>
                ) : session.can_attend ? (
                  <button
                    type="button"
                    className="u-btn u-btn-primary"
                    onClick={() => attend(session)}
                    disabled={busy === `attendance-${session.id}`}
                  >
                    Hadir
                  </button>
                ) : (
                  <span className="u-muted">Tidak hadir</span>
                )}
              </td>
              <td>
                {session.my_feedback ? (
                  <span className="u-small">{session.my_feedback.feedback}</span>
                ) : (
                  <div className="u-inline-form">
                    <textarea
                      className="u-input"
                      rows={2}
                      value={feedback[session.id] || ''}
                      onChange={(event) => setFeedback((current) => ({ ...current, [session.id]: event.target.value }))}
                      placeholder="Kritik & saran"
                      aria-label={`Kritik dan saran pertemuan ${session.meeting_no}`}
                    />
                    <Btn onClick={() => sendFeedback(session)} disabled={busy === `feedback-${session.id}`}>Kirim</Btn>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </UTable>
      </Panel>
    </>
  );
}
