import { useState } from 'react';
import { api, fileUrl } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import {
  Btn, Loading, PageTitle, Panel, Status, UField, UInput, UModal, UTable, jam, hariNama, rupiah, tanggal, periode, usePortal,
} from '../../components/StudentUI';

const kategori = {
  orientasi: 'Orientasi Mahasiswa Baru',
  profesional: 'Keterampilan Profesional',
  kemanusiaan: 'Keterampilan Bersifat Kemanusiaan',
  penunjang: 'Keterampilan Penunjang',
  karir: 'Pengembangan Karir',
};

const kategoriMinimal = {
  orientasi: 150,
  profesional: 300,
  kemanusiaan: 250,
  penunjang: 100,
};

export function StudentKkmPage() {
  const { portal, reloadPortal } = usePortal();
  const { push } = useToast();
  const [tab, setTab] = useState('transkrip');
  const [form, setForm] = useState({ title: '', category: 'orientasi', points: '' });
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(false);
  const query = useAsync(() => api.get('/kkm-points?per_page=100'), []);

  const points = query.data?.data || [];
  const categories = portal?.kkm?.categories || {};
  const total = portal?.kkm?.total || 0;

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = new FormData();
      data.append('title', form.title);
      data.append('category', form.category);
      data.append('points', form.points);
      if (proof) data.append('proof', proof);
      const response = await api.post('/kkm-points', data);
      push(response.message || 'Pengajuan poin KKM tersimpan');
      setForm({ title: '', category: 'orientasi', points: '' });
      setProof(null);
      await Promise.all([query.reload(), reloadPortal()]);
      setTab('transkrip');
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (query.loading) return <Loading />;

  return (
    <>
      <PageTitle>Keaktifan Mahasiswa</PageTitle>

      <div className="u-tabs">
        <button type="button" className={`u-tab${tab === 'transkrip' ? ' active' : ''}`} onClick={() => setTab('transkrip')}>Transkrip KKM</button>
        <button type="button" className={`u-tab${tab === 'ajukan' ? ' active' : ''}`} onClick={() => setTab('ajukan')}>Pengajuan Poin KKM</button>
        <button type="button" className={`u-tab${tab === 'pedoman' ? ' active' : ''}`} onClick={() => setTab('pedoman')}>Pedoman Poin KKM</button>
        <button type="button" className={`u-tab${tab === 'panduan' ? ' active' : ''}`} onClick={() => setTab('panduan')}>Panduan Input KKM</button>
      </div>

      {tab === 'transkrip' ? (
        <>
          <Panel title="Kredit Keaktifan Mahasiswa">
            <div className="u-kkm-summary">
              <div><strong>Rumpun</strong></div>
              <div><strong>Poin Minimal</strong></div>
              {Object.entries(kategoriMinimal).map(([key, minimal]) => (
                <div key={key}>
                  <div>{kategori[key]}</div>
                  <div>{minimal} poin</div>
                </div>
              ))}
              <div><strong>Total Poin</strong></div>
              <div><strong>{total} poin</strong></div>
            </div>
            <p className="u-small">Poin disetujui per rumpun: {Object.entries(categories).map(([key, value]) => `${kategori[key] || key} ${value}`).join(' · ') || '-'}</p>
          </Panel>

          <Panel title="Daftar Poin KKM">
            <UTable head={['No', 'Kegiatan', 'Rumpun', 'Poin', 'Status', 'Keterangan']} empty="Belum ada pengajuan." colSpan={6}>
              {points.map((point, index) => (
                <tr key={point.id}>
                  <td className="u-no">{index + 1}</td>
                  <td>
                    {point.title}
                    {point.proof ? <div className="u-small"><a href={fileUrl(point.proof)} target="_blank" rel="noreferrer">Bukti</a></div> : null}
                  </td>
                  <td>{kategori[point.category] || '-'}</td>
                  <td className="u-center">{point.points}</td>
                  <td><Status value={point.status} /></td>
                  <td>{point.note || '-'}</td>
                </tr>
              ))}
            </UTable>
          </Panel>
        </>
      ) : null}

      {tab === 'ajukan' ? (
        <Panel title="Pengajuan Poin KKM">
          <form onSubmit={submit}>
            <div className="u-form-grid">
              <UField label="Nama Kegiatan" wide>
                <UInput value={form.title} onChange={(event) => set('title', event.target.value)} required />
              </UField>
              <UField label="Rumpun">
                <UInput tag="select" value={form.category} onChange={(event) => set('category', event.target.value)}>
                  {Object.entries(kategori).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </UInput>
              </UField>
              <UField label="Poin">
                <UInput type="number" min={1} max={100} value={form.points} onChange={(event) => set('points', event.target.value)} required />
              </UField>
              <UField label="Bukti" wide>
                <input type="file" className="u-input" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setProof(event.target.files?.[0] || null)} />
              </UField>
            </div>
            <div>
              <Btn type="submit" variant="primary" disabled={busy}>{busy ? 'Mengirim…' : 'Ajukan'}</Btn>
            </div>
          </form>
        </Panel>
      ) : null}

      {tab === 'pedoman' ? (
        <Panel title="Pedoman Poin KKM">
          <ul>
            <li>Orientasi mahasiswa baru: minimal 150 poin.</li>
            <li>Keterampilan profesional: minimal 300 poin.</li>
            <li>Keterampilan bersifat kemanusiaan: minimal 250 poin.</li>
            <li>Keterampilan penunjang: minimal 100 poin.</li>
          </ul>
        </Panel>
      ) : null}

      {tab === 'panduan' ? (
        <Panel title="Panduan Input KKM">
          <ol>
            <li>Buka menu Pengajuan Poin KKM.</li>
            <li>Isi nama kegiatan, rumpun, dan poin sesuai pedoman.</li>
            <li>Unggah bukti kegiatan dalam format PDF, JPG, atau PNG.</li>
            <li>Kirim pengajuan lalu pantau status pada Transkrip KKM.</li>
          </ol>
        </Panel>
      ) : null}
    </>
  );
}

export function StudentCourseRequestPage() {
  const { portal } = usePortal();
  const { push } = useToast();
  const [form, setForm] = useState({ course_id: '', reason: '' });
  const [busy, setBusy] = useState(false);
  const coursesQuery = useAsync(() => api.get('/courses?per_page=200'), []);
  const listQuery = useAsync(() => api.get('/course-requests?per_page=50'), []);

  const courses = (coursesQuery.data?.data || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const requests = listQuery.data?.data || [];
  const activeYear = portal?.academic_year;

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!activeYear) return;
    setBusy(true);
    try {
      const response = await api.post('/course-requests', {
        course_id: Number(form.course_id),
        academic_year_id: activeYear.id,
        reason: form.reason || null,
      });
      push(response.message || 'Request mata kuliah tersimpan');
      setForm({ course_id: '', reason: '' });
      await listQuery.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (coursesQuery.loading || listQuery.loading) return <Loading />;

  return (
    <>
      <PageTitle>Request Mata Kuliah</PageTitle>

      <Panel title="Ajukan Mata Kuliah">
        <form onSubmit={submit}>
          <div className="u-form-grid">
            <UField label="Mata Kuliah" wide>
              <UInput tag="select" value={form.course_id} onChange={(event) => set('course_id', event.target.value)} required>
                <option value="">Pilih mata kuliah…</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.code} — {course.name}</option>
                ))}
              </UInput>
            </UField>
            <UField label="Alasan / Keterangan" wide>
              <UInput tag="textarea" value={form.reason} onChange={(event) => set('reason', event.target.value)} />
            </UField>
          </div>
          <div>
            <Btn type="submit" variant="primary" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim Request'}</Btn>
          </div>
        </form>
      </Panel>

      <Panel title="Riwayat Request">
        <UTable head={['No', 'Periode', 'Mata Kuliah', 'Alasan', 'Status']} empty="Belum ada permintaan." colSpan={5}>
          {requests.map((item, index) => (
            <tr key={item.id}>
              <td className="u-no">{index + 1}</td>
              <td>{periode(item.academic_year)}</td>
              <td>{item.course?.code} — {item.course?.name}</td>
              <td>{item.reason || '-'}</td>
              <td><Status value={item.status} /></td>
            </tr>
          ))}
        </UTable>
      </Panel>
    </>
  );
}

export function StudentBookLoanPage() {
  const query = useAsync(() => api.get('/book-loans?per_page=100'), []);
  const loans = query.data?.data || [];

  if (query.loading) return <Loading />;

  return (
    <>
      <PageTitle>Peminjaman Buku</PageTitle>

      <Panel title="Riwayat Peminjaman">
        <UTable head={['No', 'Kode', 'Judul Buku', 'Pengarang', 'Tanggal Pinjam', 'Jatuh Tempo', 'Tanggal Kembali', 'Status']} empty="Belum ada peminjaman." colSpan={8}>
          {loans.map((loan, index) => (
            <tr key={loan.id}>
              <td className="u-no">{index + 1}</td>
              <td>{loan.book?.code}</td>
              <td>{loan.book?.title}</td>
              <td>{loan.book?.author}</td>
              <td>{tanggal(loan.loan_date)}</td>
              <td>{tanggal(loan.due_date)}</td>
              <td>{loan.return_date ? tanggal(loan.return_date) : '-'}</td>
              <td><Status value={loan.status} /></td>
            </tr>
          ))}
        </UTable>
      </Panel>

    </>
  );
}

export function StudentDispensationPage() {
  const { portal } = usePortal();
  const { push } = useToast();
  const [form, setForm] = useState({ reason: '', start_date: '', end_date: '' });
  const [busy, setBusy] = useState(false);
  const query = useAsync(() => api.get('/dispensations?per_page=50'), []);
  const rows = query.data?.data || [];

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await api.post('/dispensations', {
        ...form,
        academic_year_id: portal?.academic_year?.id || null,
      });
      push(response.message || 'Pengajuan dispensasi tersimpan');
      setForm({ reason: '', start_date: '', end_date: '' });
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
      <PageTitle>Pengajuan Dispensasi</PageTitle>

      <Panel title="Form Pengajuan">
        <form onSubmit={submit}>
          <div className="u-form-grid">
            <UField label="Tanggal Mulai">
              <UInput type="date" value={form.start_date} onChange={(event) => set('start_date', event.target.value)} required />
            </UField>
            <UField label="Tanggal Selesai">
              <UInput type="date" value={form.end_date} onChange={(event) => set('end_date', event.target.value)} required />
            </UField>
            <UField label="Alasan Dispensasi" wide>
              <UInput tag="textarea" value={form.reason} onChange={(event) => set('reason', event.target.value)} required />
            </UField>
          </div>
          <div>
            <Btn type="submit" variant="primary" disabled={busy}>{busy ? 'Mengirim…' : 'Ajukan Dispensasi'}</Btn>
          </div>
        </form>
      </Panel>

      <Panel title="Riwayat Dispensasi">
        <UTable head={['No', 'Periode', 'Tanggal', 'Alasan', 'Status', 'Surat']} empty="Belum ada pengajuan." colSpan={6}>
          {rows.map((item, index) => (
            <tr key={item.id}>
              <td className="u-no">{index + 1}</td>
              <td>{periode(item.academic_year)}</td>
              <td>{tanggal(item.start_date)} s.d. {tanggal(item.end_date)}</td>
              <td>{item.reason}</td>
              <td><Status value={item.status} /></td>
              <td>{item.letter_file ? <a href={fileUrl(item.letter_file)} target="_blank" rel="noreferrer">Unduh</a> : '-'}</td>
            </tr>
          ))}
        </UTable>
      </Panel>
    </>
  );
}

const certificateFields = [
  ['Nama Lengkap', 'nama_lengkap'],
  ['Tempat Tanggal Lahir', 'tempat_tanggal_lahir'],
  ['Fakultas / Jurusan / Progdi', 'fakultas_jurusan_progdi'],
  ['Nomor Induk Mahasiswa', 'nim'],
  ['Nama Orang Tua', 'nama_orang_tua'],
  ['Alamat Orang Tua', 'alamat_orang_tua'],
  ['N.I.P / N.R.P Orang Tua', 'nip_orang_tua'],
  ['Pangkat / Golongan / Ruang', 'pangkat_golongan'],
  ['Nama Instansi Orang Tua Bekerja', 'nama_instansi'],
  ['Nomor Pembayaran', 'nomor_pembayaran'],
  ['Jenis Pensiun', 'jenis_pensiun'],
  ['Kantor Bayar Pensiun', 'kantor_bayar_pensiun'],
  ['Dipergunakan Untuk', 'dipergunakan_untuk'],
];

const emptyCertificateForm = {
  nama_orang_tua: '',
  alamat_orang_tua: '',
  nip_orang_tua: '',
  pangkat_golongan: '',
  nama_instansi: '',
  nomor_pembayaran: '',
  jenis_pensiun: '',
  kantor_bayar_pensiun: '',
  dipergunakan_untuk: '',
};

export function StudentCertificatePage() {
  const { portal } = usePortal();
  const { push } = useToast();
  const [form, setForm] = useState(emptyCertificateForm);
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState(null);
  const query = useAsync(() => api.get('/certificate-letters?per_page=50'), []);
  const rows = query.data?.data || [];
  const student = portal?.student;
  const profile = student?.profile;
  const inactive = student?.status !== 'aktif';

  const tempatTanggalLahir = [profile?.birth_place, profile?.birth_date
    ? new Date(profile.birth_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    : '']
    .filter(Boolean)
    .join(', ');

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await api.post('/certificate-letters', { payload: form });
      push(response.message || 'Pengajuan surat keterangan tersimpan');
      setForm(emptyCertificateForm);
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
      <PageTitle>Surat Keterangan</PageTitle>

      <Panel title="Form Pengajuan Surat">
        {inactive ? <div className="u-note u-note-red">Status tidak aktif</div> : null}
        <form onSubmit={submit}>
          <div className="u-form-grid">
            <UField label="Nama Lengkap">
              <UInput value={student?.name || ''} readOnly />
            </UField>
            <UField label="Tempat Tanggal Lahir">
              <UInput value={tempatTanggalLahir} readOnly />
            </UField>
            <UField label="Fakultas / Jurusan / Progdi" wide>
              <UInput value={[student?.faculty, student?.study_program].filter(Boolean).join(' / ')} readOnly />
            </UField>
            <UField label="Nomor Induk Mahasiswa">
              <UInput value={student?.nim || ''} readOnly />
            </UField>
            <UField label="Nama Orang Tua">
              <UInput value={form.nama_orang_tua} onChange={(event) => set('nama_orang_tua', event.target.value)} />
            </UField>
            <UField label="Alamat Orang Tua" wide>
              <UInput tag="textarea" rows={2} value={form.alamat_orang_tua} onChange={(event) => set('alamat_orang_tua', event.target.value)} />
            </UField>
            <UField label="N.I.P / N.R.P Orang Tua">
              <UInput value={form.nip_orang_tua} onChange={(event) => set('nip_orang_tua', event.target.value)} />
            </UField>
            <UField label="Pangkat / Golongan / Ruang">
              <UInput value={form.pangkat_golongan} onChange={(event) => set('pangkat_golongan', event.target.value)} />
            </UField>
            <UField label="Nama Instansi Orang Tua Bekerja">
              <UInput value={form.nama_instansi} onChange={(event) => set('nama_instansi', event.target.value)} />
            </UField>
            <UField label="Nomor Pembayaran">
              <UInput value={form.nomor_pembayaran} onChange={(event) => set('nomor_pembayaran', event.target.value)} />
            </UField>
            <UField label="Jenis Pensiun">
              <UInput value={form.jenis_pensiun} onChange={(event) => set('jenis_pensiun', event.target.value)} />
            </UField>
            <UField label="Kantor Bayar Pensiun">
              <UInput value={form.kantor_bayar_pensiun} onChange={(event) => set('kantor_bayar_pensiun', event.target.value)} />
            </UField>
            <UField label="Dipergunakan Untuk" wide>
              <UInput tag="textarea" rows={3} value={form.dipergunakan_untuk} onChange={(event) => set('dipergunakan_untuk', event.target.value)} required />
            </UField>
          </div>
          <div className="u-form-actions">
            <Btn type="submit" variant="primary" disabled={busy || inactive}>{busy ? 'Mengirim…' : 'Ajukan Surat'}</Btn>
          </div>
        </form>
      </Panel>

      <Panel title="Riwayat Pengajuan">
        <UTable head={['No', 'Tanggal Pengajuan', 'Dipergunakan Untuk', 'Status', 'Aksi']} empty="Belum ada pengajuan." colSpan={5}>
          {rows.map((item, index) => (
            <tr key={item.id}>
              <td className="u-no">{index + 1}</td>
              <td>{tanggal(item.created_at)}</td>
              <td>{item.purpose}</td>
              <td><Status value={item.status} /></td>
              <td>
                <button type="button" className="u-btn u-btn-link" onClick={() => setDetail(item)}>Detail</button>
                {item.status === 'disetujui' && item.letter_file ? (
                  <> <a className="u-btn u-btn-link" href={fileUrl(item.letter_file)} target="_blank" rel="noreferrer">Unduh</a></>
                ) : null}
              </td>
            </tr>
          ))}
        </UTable>
      </Panel>

      <UModal open={!!detail} onClose={() => setDetail(null)} title="Detail Surat Keterangan">
        {detail ? (
          <table className="u-detail">
            <tbody>
              {certificateFields.map(([label, key]) => (
                <tr key={key}>
                  <td>{label}</td>
                  <td>: {detail.payload?.[key] || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </UModal>
    </>
  );
}

export function StudentPasswordPage() {
  const { push } = useToast();
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.put('/me/password', form);
      setMessage('Password berhasil diubah.');
      setForm({ current_password: '', password: '', password_confirmation: '' });
      push('Password berhasil diubah');
    } catch (error) {
      setMessage(error.message);
      push(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle>Ganti Password</PageTitle>
      <Panel>
        <form onSubmit={submit} className="u-form-narrow">
          <div className="u-form-grid">
            <UField label="Password Lama" wide>
              <UInput type="password" value={form.current_password} onChange={(event) => set('current_password', event.target.value)} required />
            </UField>
            <UField label="Password Baru">
              <UInput type="password" value={form.password} onChange={(event) => set('password', event.target.value)} required minLength={8} />
            </UField>
            <UField label="Konfirmasi">
              <UInput type="password" value={form.password_confirmation} onChange={(event) => set('password_confirmation', event.target.value)} required minLength={8} />
            </UField>
          </div>
          {message ? <p className="u-note">{message}</p> : null}
          <div className="u-form-actions">
            <Btn type="submit" variant="primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</Btn>
          </div>
        </form>
      </Panel>
    </>
  );
}

export function StudentGuidePage() {
  const sections = [
    ['Akses SIA-SAT', 'SIA-SAT adalah Sistem Informasi Akademik yang dapat diakses dimanapun melalui perangkat yang terhubung dengan internet dengan alamat https://siasat.uksw.edu. Login yang digunakan adalah Nomor Induk Mahasiswa serta Password diberikan oleh Bagian Admisi Registrasi (BARA).'],
    ['Registrasi Ulang', 'Mahasiswa yang melanjutkan studi pada semester berikutnya diharapkan melakukan Registrasi Ulang sesuai prosedur pada Buku Panduan Akademik. Mahasiswa yang belum melakukan Registrasi Ulang tidak diperbolehkan melakukan Registrasi Matakuliah.'],
    ['Registrasi Matakuliah', 'Mahasiswa yang telah melakukan Registrasi Ulang dapat mengakses Registrasi Matakuliah dengan syarat telah melunasi uang kuliah.'],
    ['Pengambilan Matakuliah', 'Pengambilan matakuliah dibatasi beban maksimum SKS dengan perhitungan IP semester dan IP kumulatif. Daftar kelas yang tampil adalah kelas yang dibuka Fakultas pada semester tersebut.'],
    ['Adjustment', 'Mahasiswa diberikan kesempatan menyesuaikan kelas yang telah diambil pada masa adjustment. Jika tidak ada perubahan kelas, mahasiswa tidak perlu melakukan adjustment.'],
    ['Daftar Kelas', 'Daftar kelas dikeluarkan setelah Registrasi Matakuliah selesai. Pastikan nama Anda tertera pada daftar kelas sebelum menyelesaikan registrasi.'],
    ['Jadwal Kuliah', 'Mahasiswa dapat melihat jadwal kuliah sesuai tahun semester aktif pada sistem.'],
    ['Hasil Studi', 'Hasil studi adalah hasil penilaian dosen selama proses belajar semester. Transkrip nilai adalah akumulasi hasil penilaian selama masa studi.'],
    ['Tagihan', 'Tagihan uang kuliah dapat dibayar melalui virtual account bank yang tersedia pada menu Tagihan.'],
  ];

  return (
    <>
      <PageTitle>Panduan SIASAT</PageTitle>
      <Panel title="Panduan">
        <div className="stack">
          {sections.map(([title, body]) => (
            <section key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </section>
          ))}
        </div>
      </Panel>
    </>
  );
}

export function StudentSharePage() {
  const { push } = useToast();
  const { portal } = usePortal();
  const [busy, setBusy] = useState(null);
  const query = useAsync(() => api.get('/course-classes?per_page=100&other_faculty=1'), []);
  const kstQuery = useAsync(() => api.get('/kst?per_page=20'), []);
  const ksts = kstQuery.data?.data || [];
  const kst = ksts.find((item) => item.academic_year?.is_active) ?? null;
  const classes = (query.data?.data || []).filter((item) => item.academic_year?.is_active);
  const details = kst?.details || [];
  const takenIds = details.map((detail) => detail.course_class_id);
  const totalSks = details.reduce((sum, detail) => sum + Number(detail.credits_a || 0), 0);
  const activeYear = kst?.academic_year || portal?.academic_year || classes[0]?.academic_year;
  const registrationOpen = portal?.course_registration_open !== false;

  async function add(item) {
    if (!activeYear) return;
    setBusy(item.id);
    try {
      const response = await api.post('/kst', {
        academic_year_id: activeYear.id,
        course_class_ids: [item.id],
      });
      push(response.message || `${item.course?.name} ditambahkan ke KST`);
      await Promise.all([kstQuery.reload(), query.reload()]);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setBusy(null);
    }
  }

  if (query.loading || kstQuery.loading) return <Loading />;

  return (
    <>
      <PageTitle>Matakuliah Share</PageTitle>
      <p className="u-muted">
        <strong>{portal?.student?.faculty || '-'}</strong> · <strong>{totalSks}</strong> SKS
      </p>

      {!registrationOpen ? (
        <div className="u-note u-note-red">
          Registrasi matakuliah ditutup.
        </div>
      ) : null}

      <Panel title="Kelas Program Studi Lain (Share)">
        <UTable head={['No', 'Fakultas', 'Kode', 'Mata Kuliah', 'Kelas', 'Dosen', 'Jadwal', 'Ruang', 'Kuota', 'Sisa', 'Aksi']} empty="Belum ada kelas." colSpan={11}>
          {classes.map((item, index) => {
            const taken = takenIds.includes(item.id);
            const full = item.taken >= item.quota;
            const schedule = (item.schedules || [])[0];
            return (
              <tr key={item.id}>
                <td className="u-no">{index + 1}</td>
                <td>{item.course?.study_program?.faculty?.name || '-'}</td>
                <td>{item.course?.code}</td>
                <td>{item.course?.name}</td>
                <td className="u-center">{item.code}</td>
                <td>{item.lecturer?.name || '-'}</td>
                <td>
                  {(item.schedules || []).map((slot) => `${hariNama[slot.day] || slot.day} ${jam(slot.start_time)}-${jam(slot.end_time)}`).join(', ') || '-'}
                </td>
                <td>{schedule?.room || '-'}</td>
                <td className="u-center">{item.quota}</td>
                <td className="u-center">{Math.max(0, item.quota - item.taken)}</td>
                <td>
                  {taken ? <span className="u-green">Terdaftar</span> : full ? <span className="u-red">Penuh</span> : registrationOpen ? (
                    <button type="button" className="u-btn u-btn-link" onClick={() => add(item)} disabled={busy === item.id}>
                      Tambah
                    </button>
                  ) : <span className="u-muted">Ditutup</span>}
                </td>
              </tr>
            );
          })}
        </UTable>
      </Panel>
    </>
  );
}
