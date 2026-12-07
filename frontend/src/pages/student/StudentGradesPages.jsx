import { api } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { usePortal, Loading, PageTitle, Panel, periode, UTable } from '../../components/StudentUI';

function gradeCell(grade) {
  if (!grade) return <span className="u-muted">-</span>;
  const failed = grade.weight === 0 || grade.letter === 'E';
  return <span className={failed ? 'u-red' : ''}>{grade.letter}</span>;
}

function PeriodTable({ period }) {
  return (
    <div className="table-wrap">
      <table className="u-table">
        <thead>
          <tr>
            <th>No</th>
            <th>Kode</th>
            <th>Mata Kuliah</th>
            <th>Kelas</th>
            <th>SKS A</th>
            <th>SKS B</th>
            <th>Nilai</th>
            <th>Bobot</th>
          </tr>
        </thead>
        <tbody>
          {(period.details || []).map((detail, index) => (
            <tr key={detail.kst_detail_id}>
              <td className="u-no">{index + 1}</td>
              <td>{detail.course?.code}</td>
              <td>{detail.course?.name}</td>
              <td className="u-center">{detail.class_code}</td>
              <td className="u-center">{detail.credits_a}</td>
              <td className="u-center">{detail.credits_b}</td>
              <td className="u-center">{gradeCell(detail.grade)}</td>
              <td className="u-center">{detail.grade ? detail.grade.weight.toFixed(2) : '-'}</td>
            </tr>
          ))}
          <tr>
            <td />
            <td colSpan={3}><strong>Jumlah</strong></td>
            <td className="u-center"><strong>{period.credits_a}</strong></td>
            <td />
            <td colSpan={2}>IP: <strong>{period.ip ?? '-'}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function StudentStudyResultPage() {
  const { portal } = usePortal();
  const query = useAsync(() => api.get('/me/transcript'), []);
  const transcript = query.data?.data || { periods: [] };
  const active = portal?.academic_year;
  const activePeriod = transcript.periods?.find((period) => period.academic_year?.id === active?.id) || transcript.periods?.[0];

  if (query.loading) return <Loading />;

  return (
    <>
      <PageTitle>Hasil Studi</PageTitle>
      <p className="u-muted">
        {activePeriod ? periode(activePeriod.academic_year) : 'Belum ada hasil studi'}
      </p>

      <div className="u-summary">
        <div>
          <span>IP Semester</span>
          <strong>{activePeriod?.ip ?? '-'}</strong>
        </div>
        <div>
          <span>IPK</span>
          <strong>{transcript.gpa ?? '-'}</strong>
        </div>
        <div>
          <span>SKS Dinilai</span>
          <strong>{transcript.graded_credits_a ?? 0}</strong>
        </div>
      </div>

      <Panel title="Nilai Semester Aktif">
        {activePeriod ? <PeriodTable period={activePeriod} /> : <div className="u-note">Belum ada nilai pada semester aktif.</div>}
      </Panel>
    </>
  );
}

export function StudentTranscriptPage() {
  const query = useAsync(() => api.get('/me/transcript'), []);
  const transcript = query.data?.data || { periods: [] };

  if (query.loading) return <Loading />;

  return (
    <>
      <PageTitle>Transkrip Nilai</PageTitle>

      <div className="u-summary">
        <div>
          <span>IPK</span>
          <strong>{transcript.gpa ?? '-'}</strong>
        </div>
        <div>
          <span>Total SKS</span>
          <strong>{transcript.total_credits_a ?? 0}</strong>
        </div>
        <div>
          <span>SKS Dinilai</span>
          <strong>{transcript.graded_credits_a ?? 0}</strong>
        </div>
      </div>

      {!transcript.periods?.length ? <div className="u-note">Belum ada data transkrip.</div> : transcript.periods.map((period) => (
        <Panel key={period.academic_year?.id} title={periode(period.academic_year)}>
          <PeriodTable period={period} />
        </Panel>
      ))}
    </>
  );
}
