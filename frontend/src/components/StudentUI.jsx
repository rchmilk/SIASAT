import { createContext, useContext } from 'react';

export const PortalContext = createContext(null);

export function usePortal() {
  return useContext(PortalContext);
}

export function Loading({ label = 'Memuat data…' }) {
  return (
    <div className="u-loading">
      <span className="u-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function PageTitle({ children }) {
  return (
    <div className="u-page-title">
      <h1>{children}</h1>
    </div>
  );
}

export function Panel({ title, children, className = '', action }) {
  return (
    <section className={`u-panel${className ? ` ${className}` : ''}`}>
      {title || action ? (
        <header className="u-panel-head">
          <h2>{title}</h2>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function Btn({ children, variant = 'default', ...props }) {
  return (
    <button type="button" className={`u-btn u-btn-${variant}`} {...props}>
      {children}
    </button>
  );
}

export function UInput({ tag = 'input', children, ...props }) {
  if (tag === 'textarea') return <textarea className="u-input" rows={4} {...props}>{children}</textarea>;
  if (tag === 'select') return <select className="u-input" {...props}>{children}</select>;
  return <input className="u-input" {...props} />;
}

export function UField({ label, children, wide }) {
  return (
    <label className={`u-field${wide ? ' u-field-wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function UModal({ open, onClose, title, children, footer, wide }) {
  if (!open) return null;

  return (
    <div className="u-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
      <div className={`u-modal${wide ? ' u-modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h3>{title}</h3>
          <button type="button" className="u-modal-close" onClick={onClose} aria-label="Tutup">×</button>
        </header>
        <div className="u-modal-body">{children}</div>
        {footer ? <footer>{footer}</footer> : null}
      </div>
    </div>
  );
}

export function UTable({ head, children, empty, colSpan = 1 }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <div className="u-table-wrap">
      <table className="u-table">
        <thead>
          <tr>{head.map((cell, index) => <th key={index}>{cell}</th>)}</tr>
        </thead>
        <tbody>
          {hasRows ? children : (
            <tr>
              <td colSpan={colSpan} className="u-empty">{empty || 'Belum ada data'}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Status({ value }) {
  const map = {
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    menunggu: 'Menunggu',
    diajukan: 'Diajukan',
    lunas: 'Lunas',
    belum_lunas: 'Belum lunas',
    dipinjam: 'Dipinjam',
    dikembalikan: 'Dikembalikan',
    aktif: 'Aktif',
    nonaktif: 'Nonaktif',
  };
  return <span className={`u-status u-status-${value || 'neutral'}`}>{map[value] || value || '-'}</span>;
}

export function rupiah(value) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Number(value || 0))}`;
}

export function tanggal(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function tanggalSingkat(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function jam(value) {
  return value ? String(value).slice(0, 5) : '-';
}

export function periode(year) {
  if (!year) return '-';
  return `SEMESTER ${year.semester === 'ganjil' ? 1 : 2} TA ${year.year} - ${year.year + 1}`;
}

export function periodePendek(year) {
  if (!year) return '-';
  return `${year.year}/${year.year + 1} ${year.semester === 'ganjil' ? 'Ganjil' : 'Genap'}`;
}

export const hariNama = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat',
  sabtu: 'Sabtu',
};
