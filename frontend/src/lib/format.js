export const dayNames = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat',
  sabtu: 'Sabtu',
};

export const roleNames = {
  admin: 'Admin',
  dosen: 'Dosen',
  mahasiswa: 'Mahasiswa',
};

export function periodLabel(year) {
  if (!year) return '-';
  return `${year.year}/${year.year + 1} ${year.semester === 'ganjil' ? 'Ganjil' : 'Genap'}`;
}

export function shortPeriod(year) {
  if (!year) return '-';
  return `${year.year}/${year.year + 1} · ${year.semester}`;
}

export function formatDate(value, withTime = false) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const options = withTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' };
  return date.toLocaleDateString('id-ID', options);
}

export function formatRupiah(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(number);
}

export function clock(time) {
  return time ? String(time).slice(0, 5) : '-';
}

export function statusTone(status) {
  switch (status) {
    case 'disetujui':
    case 'lunas':
    case 'dikembalikan':
    case 'aktif':
      return 'success';
    case 'ditolak':
    case 'nonaktif':
      return 'danger';
    case 'menunggu':
    case 'diajukan':
    case 'dipinjam':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function initials(name) {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
