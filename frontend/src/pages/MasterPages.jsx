import CrudPage from './CrudPage';
import { Badge } from '../components/ui';
import { periodLabel, roleNames } from '../lib/format';
import { useOptions } from '../lib/options';

const roleTone = { admin: 'brand', dosen: 'warning', mahasiswa: 'success' };

export function UsersPage() {
  return (
    <CrudPage
      title="User"
      endpoint="/users"
      searchPlaceholder="Cari nama atau email…"
      createLabel="Tambah user"
      columns={[
        { key: 'name', label: 'Nama', render: (row) => <span className="cell-strong">{row.name}</span> },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Peran', render: (row) => <Badge tone={roleTone[row.role]}>{roleNames[row.role]}</Badge> },
        { key: 'created_at', label: 'Dibuat', render: (row) => new Date(row.created_at).toLocaleDateString('id-ID') },
      ]}
      fields={[
        { name: 'name', label: 'Nama lengkap', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        {
          name: 'role',
          label: 'Peran',
          type: 'select',
          required: true,
          options: [
            { value: 'admin', label: 'Admin' },
            { value: 'dosen', label: 'Dosen' },
            { value: 'mahasiswa', label: 'Mahasiswa' },
          ],
        },
        { name: 'password', label: 'Password', type: 'password', required: false },
      ]}
      mapRowToForm={(row) => ({ name: row.name, email: row.email, role: row.role, password: '' })}
    />
  );
}

export function FacultiesPage() {
  return (
    <CrudPage
      title="Fakultas"
      endpoint="/faculties"
      searchPlaceholder="Cari kode atau nama fakultas…"
      createLabel="Tambah fakultas"
      columns={[
        { key: 'code', label: 'Kode', width: 110, render: (row) => <span className="cell-mono">{row.code}</span> },
        { key: 'name', label: 'Nama Fakultas', render: (row) => <span className="cell-strong">{row.name}</span> },
        { key: 'study_programs_count', label: 'Program Studi', align: 'center', render: (row) => row.study_programs_count ?? 0 },
      ]}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'FTI' },
        { name: 'name', label: 'Nama fakultas', required: true },
      ]}
    />
  );
}

export function StudyProgramsPage() {
  const faculties = useOptions('/faculties', (item) => `${item.code} — ${item.name}`);

  return (
    <CrudPage
      title="Program Studi"
      endpoint="/study-programs"
      searchPlaceholder="Cari kode atau nama program studi…"
      createLabel="Tambah program studi"
      columns={[
        { key: 'code', label: 'Kode', width: 110, render: (row) => <span className="cell-mono">{row.code}</span> },
        { key: 'nim_prefix', label: 'Prefix NIM', width: 120, align: 'center', render: (row) => <span className="cell-mono">{row.nim_prefix ?? '-'}</span> },
        { key: 'name', label: 'Nama Program Studi', render: (row) => <span className="cell-strong">{row.name}</span> },
        { key: 'faculty', label: 'Fakultas', render: (row) => row.faculty?.name ?? '-' },
      ]}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'TI' },
        { name: 'nim_prefix', label: 'Prefix NIM', required: true, placeholder: '67', maxLength: 2, pattern: '[0-9]{2}', inputMode: 'numeric' },
        { name: 'name', label: 'Nama program studi', required: true },
        { name: 'faculty_id', label: 'Fakultas', type: 'select', required: true, options: faculties, full: true },
      ]}
    />
  );
}

export function StudentsPage() {
  const programs = useOptions('/study-programs', (item) => `${item.code} — ${item.name}`);
  const lecturers = useOptions('/lecturers', (item) => item.name);

  return (
    <CrudPage
      title="Mahasiswa"
      endpoint="/students"
      searchPlaceholder="Cari NIM atau nama mahasiswa…"
      createLabel="Tambah mahasiswa"
      columns={[
        { key: 'nim', label: 'NIM', width: 110, render: (row) => <span className="cell-mono">{row.nim}</span> },
        {
          key: 'name',
          label: 'Nama',
          render: (row) => (
            <div>
              <span className="cell-strong">{row.name}</span>
              <span className="cell-sub">{row.user?.email}</span>
            </div>
          ),
        },
        { key: 'study_program', label: 'Program Studi', render: (row) => row.study_program?.name ?? '-' },
        { key: 'angkatan', label: 'Angkatan', align: 'center' },
        { key: 'advisor', label: 'Dosen Wali', render: (row) => row.advisor?.name ?? '—' },
        {
          key: 'status',
          label: 'Status',
          render: (row) => <Badge tone={row.status === 'aktif' ? 'success' : row.status === 'cuti' ? 'warning' : 'neutral'}>{row.status}</Badge>,
        },
      ]}
      fields={[
        { name: 'account_email', label: 'Email akun', type: 'email', required: true },
        { name: 'account_password', label: 'Password akun', type: 'password', required: true, mode: 'create', placeholder: 'Minimal 8 karakter', autoComplete: 'new-password' },
        { name: 'account_password', label: 'Password baru (opsional)', type: 'password', mode: 'edit', placeholder: 'Kosongkan jika tidak diubah', autoComplete: 'new-password' },
        {
          name: 'nim',
          label: 'NIM',
          required: true,
          placeholder: '672024069',
          maxLength: 9,
          pattern: '[0-9]{9}',
          inputMode: 'numeric',
        },
        { name: 'name', label: 'Nama lengkap', required: true },
        { name: 'study_program_id', label: 'Program studi', type: 'select', required: true, options: programs },
        { name: 'angkatan', label: 'Angkatan', type: 'number', required: true, min: 2000, max: 2100 },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          required: true,
          defaultValue: 'aktif',
          options: [
            { value: 'aktif', label: 'Aktif' },
            { value: 'cuti', label: 'Cuti' },
            { value: 'lulus', label: 'Lulus' },
            { value: 'nonaktif', label: 'Nonaktif' },
          ],
        },
        { name: 'max_credits', label: 'Beban SKS maksimal', type: 'number', min: 0, max: 30, defaultValue: 20 },
        { name: 'advisor_id', label: 'Dosen wali', type: 'select', options: lecturers, full: true },
      ]}
      normalize={(values) => {
        const payload = {
          ...values,
          angkatan: Number(values.angkatan),
          max_credits: values.max_credits === '' ? null : Number(values.max_credits),
          advisor_id: values.advisor_id || null,
        };
        if (!payload.account_password) {
          delete payload.account_password;
        }
        return payload;
      }}
      mapRowToForm={(row) => ({
        account_email: row.user?.email ?? '',
        account_password: '',
        nim: row.nim,
        name: row.name,
        study_program_id: row.study_program_id,
        angkatan: row.angkatan,
        status: row.status,
        max_credits: row.max_credits ?? 20,
        advisor_id: row.advisor_id ?? '',
      })}
    />
  );
}

export function LecturersPage() {
  const programs = useOptions('/study-programs', (item) => `${item.code} — ${item.name}`);

  return (
    <CrudPage
      title="Dosen"
      endpoint="/lecturers"
      searchPlaceholder="Cari NIDN atau nama dosen…"
      createLabel="Tambah dosen"
      columns={[
        { key: 'nidn', label: 'NIDN', width: 130, render: (row) => <span className="cell-mono">{row.nidn}</span> },
        {
          key: 'name',
          label: 'Nama',
          render: (row) => (
            <div>
              <span className="cell-strong">{row.name}</span>
              <span className="cell-sub">{row.user?.email}</span>
            </div>
          ),
        },
        { key: 'study_program', label: 'Program Studi', render: (row) => row.study_program?.name ?? '-' },
        { key: 'type', label: 'Jenis', render: (row) => (row.type === 'umum' ? 'Dosen umum' : 'Dosen tetap') },
        { key: 'phone', label: 'No. HP', render: (row) => row.phone || '—' },
      ]}
      fields={[
        { name: 'account_email', label: 'Email akun', type: 'email', required: true },
        { name: 'account_password', label: 'Password akun', type: 'password', required: true, mode: 'create', placeholder: 'Minimal 8 karakter', autoComplete: 'new-password' },
        { name: 'account_password', label: 'Password baru (opsional)', type: 'password', mode: 'edit', placeholder: 'Kosongkan jika tidak diubah', autoComplete: 'new-password' },
        { name: 'nidn', label: 'NIDN', required: true },
        { name: 'name', label: 'Nama lengkap', required: true },
        { name: 'study_program_id', label: 'Program studi', type: 'select', required: true, options: programs },
        {
          name: 'type',
          label: 'Jenis dosen',
          type: 'select',
          required: true,
          defaultValue: 'tetap',
          options: [
            { value: 'tetap', label: 'Dosen tetap fakultas' },
            { value: 'umum', label: 'Dosen umum (bisa mengajar fakultas lain)' },
          ],
        },
        { name: 'phone', label: 'No. HP', type: 'tel' },
      ]}
      normalize={(values) => {
        const payload = { ...values };
        if (!payload.account_password) {
          delete payload.account_password;
        }
        return payload;
      }}
      mapRowToForm={(row) => ({
        account_email: row.user?.email ?? '',
        account_password: '',
        nidn: row.nidn,
        name: row.name,
        study_program_id: row.study_program_id,
        type: row.type ?? 'tetap',
        phone: row.phone ?? '',
      })}
    />
  );
}

export function CoursesPage() {
  const programs = useOptions('/study-programs', (item) => `${item.code} — ${item.name}`);

  return (
    <CrudPage
      title="Mata Kuliah"
      endpoint="/courses"
      searchPlaceholder="Cari kode atau nama mata kuliah…"
      createLabel="Tambah mata kuliah"
      columns={[
        { key: 'code', label: 'Kode', width: 110, render: (row) => <span className="cell-mono">{row.code}</span> },
        { key: 'name', label: 'Mata Kuliah', render: (row) => <span className="cell-strong">{row.name}</span> },
        { key: 'credits_a', label: 'SKS A', align: 'center' },
        { key: 'credits_b', label: 'SKS B', align: 'center' },
        { key: 'semester', label: 'Semester', align: 'center' },
        { key: 'study_program', label: 'Program Studi', render: (row) => row.study_program?.name ?? '-' },
      ]}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'TI101' },
        { name: 'name', label: 'Nama mata kuliah', required: true },
        { name: 'credits_a', label: 'SKS A (diambil)', type: 'number', required: true, min: 1, max: 8, defaultValue: 3 },
        { name: 'credits_b', label: 'SKS B (dibayar)', type: 'number', required: true, min: 1, max: 8, defaultValue: 3 },
        { name: 'semester', label: 'Semester paket', type: 'number', required: true, min: 1, max: 14, defaultValue: 1 },
        { name: 'study_program_id', label: 'Program studi', type: 'select', required: true, options: programs },
      ]}
      normalize={(values) => ({
        ...values,
        credits_a: Number(values.credits_a),
        credits_b: Number(values.credits_b),
        semester: Number(values.semester),
      })}
    />
  );
}

export function AcademicYearsPage() {
  const toDateInput = (value) => (value ? String(value).slice(0, 10) : '');

  return (
    <CrudPage
      title="Periode Kuliah"
      endpoint="/academic-years"
      searchPlaceholder="Cari tahun…"
      createLabel="Tambah periode"
      columns={[
        { key: 'year', label: 'Periode', render: (row) => <span className="cell-strong">{periodLabel(row)}</span> },
        { key: 'start_date', label: 'Mulai', render: (row) => toDateInput(row.start_date) },
        { key: 'end_date', label: 'Selesai', render: (row) => toDateInput(row.end_date) },
        {
          key: 'is_active',
          label: 'Status',
          render: (row) => <Badge tone={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Aktif' : 'Tidak aktif'}</Badge>,
        },
        {
          key: 'registration_open',
          label: 'Registrasi Ulang',
          render: (row) => <Badge tone={row.registration_open ? 'success' : 'danger'}>{row.registration_open ? 'Buka' : 'Tutup'}</Badge>,
        },
      ]}
      fields={[
        { name: 'year', label: 'Tahun mulai', type: 'number', required: true, min: 2000, max: 2100, placeholder: '2026' },
        {
          name: 'semester',
          label: 'Semester',
          type: 'select',
          required: true,
          options: [
            { value: 'ganjil', label: 'Ganjil' },
            { value: 'genap', label: 'Genap' },
          ],
        },
        { name: 'start_date', label: 'Tanggal mulai', type: 'date', required: true },
        { name: 'end_date', label: 'Tanggal selesai', type: 'date', required: true },
        { name: 'is_active', label: 'Jadikan periode aktif', type: 'checkbox', full: true },
        {
          name: 'registration_open',
          label: 'Buka registrasi ulang',
          type: 'checkbox',
          full: true,
          defaultValue: true,
        },
      ]}
      normalize={(values) => ({
        ...values,
        year: Number(values.year),
        is_active: !!values.is_active,
        registration_open: !!values.registration_open,
      })}
      mapRowToForm={(row) => ({
        year: row.year,
        semester: row.semester,
        start_date: toDateInput(row.start_date),
        end_date: toDateInput(row.end_date),
        is_active: !!row.is_active,
        registration_open: !!row.registration_open,
      })}
    />
  );
}
