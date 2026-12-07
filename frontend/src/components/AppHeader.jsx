import { useEffect, useRef } from 'react';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function tanggalHariIni() {
  const now = new Date();
  return `${HARI[now.getDay()]}, ${now.getDate()} ${BULAN[now.getMonth()]} ${now.getFullYear()}`;
}

function barisIdentitas(user) {
  const kode = user.identity_code || user.student?.nim || user.id || '-';

  if (user.role === 'mahasiswa') {
    const fakultas = user.faculty || '-';
    const prodi = user.study_program || '-';
    return `${kode} - ${user.name} (${fakultas} - ${prodi})`;
  }

  return `${kode} - ${user.name} (${String(user.role || '').toUpperCase()})`;
}

function barisSemester(user) {
  const year = user.academic_year;
  if (!year) return 'SEMESTER - TA -';
  const semester = year.semester === 'ganjil' ? 1 : year.semester === 'genap' ? 2 : '-';
  return `SEMESTER ${semester} TA ${year.year} - ${year.year + 1}`;
}

export default function AppHeader({ user, onLogout }) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const update = () => {
      document.documentElement.style.setProperty('--app-header-height', `${node.offsetHeight}px`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    window.addEventListener('resize', update);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <header className="global-header" ref={ref}>
      <div className="global-header-top">
        <span>{tanggalHariIni()}</span>
        <button type="button" className="global-header-logout" onClick={onLogout}>Logout</button>
      </div>
      <div className="global-header-line">{barisIdentitas(user)}</div>
      <div className="global-header-line">{barisSemester(user)}</div>
      {user.role === 'mahasiswa' ? (
        <div className="global-header-line global-header-sks">BEBAN SKS MAKSIMAL : {user.max_credits ?? '-'} sks</div>
      ) : null}
    </header>
  );
}
