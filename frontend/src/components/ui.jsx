import { cloneElement, isValidElement, useEffect, useId } from 'react';
import Icon from './Icon';

export function Button({ children, variant = 'primary', size, icon, loading, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}${size === 'sm' ? ' btn-sm' : ''}${className ? ` ${className}` : ''}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : icon ? <Icon name={icon} /> : null}
      {children ? <span>{children}</span> : null}
    </button>
  );
}

export function Field({ label, error, required, htmlFor, children, className = '' }) {
  const autoId = useId();
  const canClone = isValidElement(children);
  const explicitChildId = canClone && children.props.id ? children.props.id : null;
  const controlId = htmlFor || explicitChildId || (canClone ? autoId : undefined);
  const control = canClone && !explicitChildId && htmlFor === undefined
    ? cloneElement(children, { id: autoId })
    : children;

  return (
    <div className={`field${className ? ` ${className}` : ''}`}>
      {label ? (
        <label className="field-label" htmlFor={controlId}>
          {label}
          {required ? <span className="req">*</span> : null}
        </label>
      ) : null}
      {control}
      {error ? <p className="field-error">{Array.isArray(error) ? error[0] : error}</p> : null}
    </div>
  );
}

export function Input({ id, invalid, ...props }) {
  return <input id={id} className={`input${invalid ? ' input-invalid' : ''}`} {...props} />;
}

export function Select({ id, invalid, children, ...props }) {
  return (
    <select id={id} className={`input select${invalid ? ' input-invalid' : ''}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ id, invalid, ...props }) {
  return <textarea id={id} className={`input textarea${invalid ? ' input-invalid' : ''}`} rows={4} {...props} />;
}

export function Checkbox({ label, ...props }) {
  return (
    <label className="checkbox">
      <input type="checkbox" {...props} />
      <span>{label}</span>
    </label>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Card({ children, className = '', title, action }) {
  return (
    <section className={`card${className ? ` ${className}` : ''}`}>
      {title || action ? (
        <header className="card-head">
          {title ? <h3>{title}</h3> : <span />}
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function PageHeader({ title, action }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      {action ? <div className="page-head-action">{action}</div> : null}
    </header>
  );
}

export function Spinner({ label = 'Memuat data…' }) {
  return (
    <div className="loading-block">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'Belum ada data', action }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {action}
    </div>
  );
}

export function DataTable({ columns, rows, loading, rowKey, actions, empty }) {
  if (loading) return <Spinner />;
  if (!rows || rows.length === 0) {
    return <EmptyState title={empty || 'Belum ada data'} />;
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.align ? `align-${column.align}` : ''}>
                {column.label}
              </th>
            ))}
            {actions ? <th className="align-right col-actions">Aksi</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row) : row.id ?? index}>
              {columns.map((column) => (
                <td key={column.key} className={column.align ? `align-${column.align}` : ''}>
                  {column.render ? column.render(row) : row[column.key] ?? '-'}
                </td>
              ))}
              {actions ? <td className="align-right col-actions">{actions(row)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ meta, onChange }) {
  if (!meta || meta.total === 0) return null;
  const { current_page: page, last_page: last, per_page: perPage, total } = meta;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(last, start + 4);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <div className="pagination">
      <span className="pagination-info">
        {from}–{to} dari {total} data
      </span>
      <div className="pagination-controls">
        <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Halaman sebelumnya">
          <Icon name="chevronLeft" />
        </button>
        {start > 1 ? <span className="page-gap">…</span> : null}
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            className={`page-btn${item === page ? ' is-active' : ''}`}
            onClick={() => onChange(item)}
            aria-current={item === page ? 'page' : undefined}
          >
            {item}
          </button>
        ))}
        {end < last ? <span className="page-gap">…</span> : null}
        <button type="button" className="page-btn" disabled={page >= last} onClick={() => onChange(page + 1)} aria-label="Halaman berikutnya">
          <Icon name="chevronRight" />
        </button>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup">
            <Icon name="close" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer ? <footer className="modal-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title = 'Konfirmasi', message, confirmLabel = 'Ya, lanjutkan', tone = 'danger', loading, onCancel, onConfirm }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={(
        <>
          <Button variant="secondary" onClick={onCancel}>Batal</Button>
          <Button variant={tone} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      )}
    >
      <p className="confirm-text">{message}</p>
    </Modal>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Cari…' }) {
  const id = useId();
  return (
    <div className="search-box">
      <Icon name="search" />
      <input
        id={id}
        className="input"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        aria-label={placeholder}
      />
    </div>
  );
}

export function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <div>
        <p className="stat-label">{label}</p>
        <strong className="stat-value">{value}</strong>
      </div>
    </div>
  );
}

export function InfoRow({ label, children }) {
  return (
    <div className="info-row">
      <span>{label}</span>
      <div>{children ?? '-'}</div>
    </div>
  );
}
