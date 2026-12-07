import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { PageHeader, Spinner, EmptyState, Card } from '../components/ui';
import { clock, dayNames, periodLabel } from '../lib/format';
import { useAuth } from '../lib/auth';

const orderedDays = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

export default function SchedulesPage() {
  const { user } = useAuth();
  const list = useAsync(() => api.get('/schedules?per_page=100'), []);

  const schedules = list.data?.data || [];
  const grouped = orderedDays
    .map((day) => ({ day, items: schedules.filter((item) => item.day === day) }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <PageHeader
        title={user.role === 'dosen' ? 'Jadwal Mengajar' : 'Jadwal Kuliah'}
      />

      {list.loading ? <Spinner /> : grouped.length === 0 ? (
        <Card>
          <EmptyState
            icon="calendar"
            title="Belum ada jadwal"
          />
        </Card>
      ) : (
        <div className="stack">
          {grouped.map((group) => (
            <Card key={group.day} title={dayNames[group.day]}>
              <div className="schedule-list">
                {group.items.map((item) => (
                  <div className="schedule-item" key={item.id}>
                    <div className="schedule-day">
                      {dayNames[item.day].slice(0, 3)}
                      <small>{clock(item.start_time)}</small>
                    </div>
                    <div className="schedule-main">
                      <strong>{item.course_class?.course?.name}</strong>
                      <span>
                        {item.course_class?.course?.code} · Kelas {item.course_class?.code}
                        {item.course_class?.lecturer?.name ? ` · ${item.course_class.lecturer.name}` : ''}
                      </span>
                    </div>
                    <div className="schedule-side">
                      {clock(item.start_time)}–{clock(item.end_time)}
                      <br />
                      {item.room}
                      <br />
                      {periodLabel(item.course_class?.academic_year)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
