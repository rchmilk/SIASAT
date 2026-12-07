import ServicePage from './ServicePage';
import { Badge } from '../components/ui';
import { useOptions } from '../lib/options';
import { periodLabel } from '../lib/format';
import { useAuth } from '../lib/auth';

export function KkmPage() {
  return (
    <ServicePage
      title="Poin KKM"
      endpoint="/kkm-points"
      searchPlaceholder="Cari kegiatan…"
      submitLabel="Ajukan poin KKM"
      processLabel="Verifikasi"
      columns={[
        { key: 'title', label: 'Kegiatan', render: (row) => <span className="cell-strong">{row.title}</span> },
        { key: 'points', label: 'Poin', align: 'center' },
      ]}
      submitFields={[
        { name: 'title', label: 'Nama kegiatan', required: true, full: true },
        { name: 'points', label: 'Poin', type: 'number', required: true, min: 1, max: 100 },
        { name: 'proof', label: 'Bukti kegiatan', type: 'file', full: true },
      ]}
      processFields={[
        {
          name: 'status',
          label: 'Keputusan',
          type: 'select',
          required: true,
          options: [
            { value: 'disetujui', label: 'Disetujui' },
            { value: 'ditolak', label: 'Ditolak' },
          ],
        },
        { name: 'note', label: 'Catatan', type: 'textarea', full: true },
      ]}
    />
  );
}

export function DispensationsPage() {
  const years = useOptions('/academic-years', periodLabel);

  return (
    <ServicePage
      title="Dispensasi"
      endpoint="/dispensations"
      searchPlaceholder="Cari pengajuan…"
      submitLabel="Ajukan dispensasi"
      processLabel="Proses surat"
      columns={[
        {
          key: 'reason',
          label: 'Alasan',
          render: (row) => <span className="cell-strong">{row.reason}</span>,
        },
        {
          key: 'dates',
          label: 'Tanggal',
          render: (row) => (
            <span className="small">
              {String(row.start_date).slice(0, 10)} s.d. {String(row.end_date).slice(0, 10)}
            </span>
          ),
        },
        { key: 'period', label: 'Periode', render: (row) => (row.academic_year ? periodLabel(row.academic_year) : '—') },
      ]}
      submitFields={[
        { name: 'reason', label: 'Alasan dispensasi', type: 'textarea', required: true, full: true },
        { name: 'start_date', label: 'Tanggal mulai', type: 'date', required: true },
        { name: 'end_date', label: 'Tanggal selesai', type: 'date', required: true },
        { name: 'academic_year_id', label: 'Periode kuliah', type: 'select', options: years, full: true },
      ]}
      processFields={[
        {
          name: 'status',
          label: 'Keputusan',
          type: 'select',
          required: true,
          options: [
            { value: 'disetujui', label: 'Disetujui' },
            { value: 'ditolak', label: 'Ditolak' },
          ],
        },
        { name: 'letter_file', label: 'Berkas surat', type: 'file', full: true },
      ]}
    />
  );
}

export function CertificatesPage() {
  return (
    <ServicePage
      title="Surat Keterangan"
      endpoint="/certificate-letters"
      searchPlaceholder="Cari surat…"
      processLabel="Proses surat"
      columns={[
        { key: 'type', label: 'Jenis surat', render: (row) => <span className="cell-strong">{row.type}</span> },
        { key: 'purpose', label: 'Keperluan', render: (row) => <span className="small">{row.purpose}</span> },
      ]}
      processFields={[
        {
          name: 'status',
          label: 'Keputusan',
          type: 'select',
          required: true,
          options: [
            { value: 'disetujui', label: 'Disetujui' },
            { value: 'ditolak', label: 'Ditolak' },
          ],
        },
        { name: 'letter_file', label: 'Berkas surat', type: 'file', full: true },
      ]}
    />
  );
}

export function CourseRequestsPage() {
  const years = useOptions('/academic-years', periodLabel);
  const courses = useOptions('/courses', (item) => `${item.code} — ${item.name}`);

  return (
    <ServicePage
      title="Request Mata Kuliah"
      endpoint="/course-requests"
      searchPlaceholder="Cari mata kuliah…"
      submitLabel="Ajukan request"
      processLabel="Proses"
      columns={[
        {
          key: 'course',
          label: 'Mata Kuliah',
          render: (row) => (
            <div>
              <span className="cell-strong">{row.course?.name}</span>
              <span className="cell-sub">{row.course?.code}</span>
            </div>
          ),
        },
        { key: 'period', label: 'Periode', render: (row) => periodLabel(row.academic_year) },
        { key: 'reason', label: 'Alasan', render: (row) => <span className="small">{row.reason}</span> },
      ]}
      submitFields={[
        { name: 'course_id', label: 'Mata kuliah', type: 'select', required: true, options: courses, full: true },
        { name: 'academic_year_id', label: 'Periode kuliah', type: 'select', required: true, options: years, full: true },
        { name: 'reason', label: 'Alasan', type: 'textarea', required: true, full: true },
      ]}
      processFields={[
        {
          name: 'status',
          label: 'Keputusan',
          type: 'select',
          required: true,
          options: [
            { value: 'disetujui', label: 'Disetujui' },
            { value: 'ditolak', label: 'Ditolak' },
          ],
        },
      ]}
    />
  );
}

export function FinalProjectsPage() {
  const { user } = useAuth();
  const lecturers = useOptions('/lecturers', (item) => item.name);

  return (
    <ServicePage
      title={user.role === 'dosen' ? 'Persetujuan TTU' : 'Skripsi / Thesis'}
      endpoint="/final-projects"
      searchPlaceholder="Cari judul TTU…"
      submitLabel="Daftar TTU"
      processLabel="Putuskan"
      columns={[
        { key: 'title', label: 'Judul', render: (row) => <span className="cell-strong">{row.title}</span> },
        { key: 'type', label: 'Jenis', render: (row) => <Badge tone="brand">{row.type}</Badge> },
        { key: 'supervisor', label: 'Pembimbing', render: (row) => row.supervisor?.name ?? '—' },
      ]}
      submitFields={[
        { name: 'title', label: 'Judul tugas akhir', required: true, full: true },
        {
          name: 'type',
          label: 'Jenis',
          type: 'select',
          required: true,
          options: [
            { value: 'skripsi', label: 'Skripsi' },
            { value: 'tesis', label: 'Tesis' },
          ],
        },
        { name: 'supervisor_id', label: 'Dosen pembimbing', type: 'select', required: true, options: lecturers },
      ]}
      processFields={[
        {
          name: 'status',
          label: 'Keputusan',
          type: 'select',
          required: true,
          options: [
            { value: 'disetujui', label: 'Disetujui' },
            { value: 'ditolak', label: 'Ditolak' },
          ],
        },
        { name: 'note', label: 'Catatan', type: 'textarea', full: true },
      ]}
    />
  );
}
