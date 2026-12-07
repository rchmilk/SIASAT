import { useState } from 'react';
import { api, fileUrl } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useToast } from '../components/Toast';
import { useAuth } from '../lib/auth';
import {
  Badge, Button, DataTable, Field, Input, Modal, PageHeader, Pagination, SearchBox, Select, Textarea,
} from '../components/ui';
import { statusTone } from '../lib/format';

/**
 * Halaman layanan dengan pola yang sama: mahasiswa mengajukan, admin/dosen memproses.
 */
export default function ServicePage({
  title,
  endpoint,
  columns,
  submitFields = [],
  processFields = [{ name: 'status', label: 'Status', type: 'select', options: [{ value: 'disetujui', label: 'Disetujui' }, { value: 'ditolak', label: 'Ditolak' }], required: true }],
  submitLabel = 'Ajukan',
  processLabel = 'Proses',
  searchPlaceholder = 'Cari data…',
  showStudent = true,
  canSubmit = true,
  statusFilter = true,
}) {
  const { user } = useAuth();
  const { push } = useToast();
  const isStudent = user.role === 'mahasiswa';
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const query = `page=${page}&per_page=10${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}${status ? `&status=${status}` : ''}`;
  const list = useAsync(() => api.get(`${endpoint}?${query}`), [query]);

  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [formOpen, setFormOpen] = useState(false);
  const [formBusy, setFormBusy] = useState(false);

  const [processing, setProcessing] = useState(null);
  const [processValues, setProcessValues] = useState({ status: 'disetujui' });
  const [processErrors, setProcessErrors] = useState({});
  const [processBusy, setProcessBusy] = useState(false);

  function resetForm(fields) {
    const next = {};
    fields.forEach((field) => {
      next[field.name] = field.defaultValue ?? '';
    });
    return next;
  }

  function openSubmit() {
    setValues(resetForm(submitFields));
    setErrors({});
    setFormOpen(true);
  }

  function openProcess(row) {
    setProcessing(row);
    setProcessValues({ status: 'disetujui' });
    setProcessErrors({});
  }

  async function submit(event) {
    event?.preventDefault();
    setFormBusy(true);
    setErrors({});
    try {
      const data = new FormData();
      submitFields.forEach((field) => {
        const value = values[field.name];
        if (value instanceof File) data.append(field.name, value);
        else if (value !== '' && value !== undefined && value !== null) data.append(field.name, value);
      });
      const response = await api.post(endpoint, data);
      push(response.message || 'Pengajuan tersimpan');
      setFormOpen(false);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setFormBusy(false);
    }
  }

  async function process(event) {
    event?.preventDefault();
    setProcessBusy(true);
    setProcessErrors({});
    try {
      const data = new FormData();
      data.append('_method', 'PATCH');
      processFields.forEach((field) => {
        const value = processValues[field.name];
        if (value instanceof File) data.append(field.name, value);
        else if (value !== '' && value !== undefined && value !== null) data.append(field.name, value);
      });
      const response = await api.post(`${endpoint}/${processing.id}`, data);
      push(response.message || 'Pengajuan diproses');
      setProcessing(null);
      await list.reload();
    } catch (error) {
      setProcessErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setProcessBusy(false);
    }
  }

  const tableColumns = (showStudent && !isStudent)
    ? [
      {
        key: 'student',
        label: 'Mahasiswa',
        render: (row) => (
          <div>
            <span className="cell-strong">{row.student?.name}</span>
            <span className="cell-sub">{row.student?.nim}</span>
          </div>
        ),
      },
      ...columns,
    ]
    : columns;

  return (
    <>
      <PageHeader
        title={title}
       
        action={isStudent && canSubmit ? <Button icon="plus" onClick={openSubmit}>{submitLabel}</Button> : null}
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder={searchPlaceholder} />
          {statusFilter ? (
            <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">Semua status</option>
              <option value="diajukan">Diajukan</option>
              <option value="disetujui">Disetujui</option>
              <option value="ditolak">Ditolak</option>
            </Select>
          ) : null}
        </div>
      </div>

      <DataTable
        loading={list.loading}
        rows={list.data?.data || []}
        empty="Belum ada data"
        emptyDescription={isStudent ? 'Ajukan layanan melalui tombol di atas.' : 'Pengajuan mahasiswa akan tampil di sini.'}
        columns={[
          ...tableColumns,
          {
            key: 'status',
            label: 'Status',
            render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge>,
          },
          {
            key: 'processor',
            label: 'Diproses oleh',
            render: (row) => (row.processor?.name || row.verifier?.name ? (
              <span className="small">{row.processor?.name || row.verifier?.name}</span>
            ) : <span className="muted small">—</span>),
          },
        ]}
        actions={!isStudent ? (row) => (
          <div className="row-actions">
            {(row.letter_file || row.proof) ? (
              <a className="btn btn-ghost btn-sm" href={fileUrl(row.letter_file || row.proof)} target="_blank" rel="noreferrer">Berkas</a>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openProcess(row)}
              disabled={row.status !== 'diajukan'}
            >
              {processLabel}
            </Button>
          </div>
        ) : (row) => (row.letter_file || row.proof ? (
          <a className="btn btn-ghost btn-sm" href={fileUrl(row.letter_file || row.proof)} target="_blank" rel="noreferrer">Berkas</a>
        ) : null)}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={submitLabel}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button loading={formBusy} onClick={submit}>Kirim pengajuan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={submit}>
          {submitFields.map((field) => (
            <Field key={field.name} label={field.label} required={field.required} error={errors[field.name]} className={field.full ? 'full' : ''}>
              {field.type === 'select' ? (
                <Select value={values[field.name] ?? ''} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}>
                  <option value="">{field.placeholder || 'Pilih…'}</option>
                  {(typeof field.options === 'function' ? field.options() : field.options || []).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
              ) : field.type === 'textarea' ? (
                <Textarea value={values[field.name] ?? ''} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />
              ) : field.type === 'file' ? (
                <input type="file" className="input file-input" onChange={(event) => setValues({ ...values, [field.name]: event.target.files?.[0] || '' })} />
              ) : (
                <Input
                  type={field.type || 'text'}
                  value={values[field.name] ?? ''}
                  onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                  placeholder={field.placeholder}
                  min={field.min}
                  max={field.max}
                />
              )}
            </Field>
          ))}
        </form>
      </Modal>

      <Modal
        open={!!processing}
        onClose={() => setProcessing(null)}
        title={`${processLabel} pengajuan`}
        size="sm"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setProcessing(null)}>Batal</Button>
            <Button loading={processBusy} onClick={process}>Simpan keputusan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={process}>
          {processFields.map((field) => (
            <Field key={field.name} label={field.label} required={field.required} error={processErrors[field.name]} className={field.full ? 'full' : ''}>
              {field.type === 'select' ? (
                <Select value={processValues[field.name] ?? ''} onChange={(event) => setProcessValues({ ...processValues, [field.name]: event.target.value })}>
                  {(field.options || []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </Select>
              ) : field.type === 'textarea' ? (
                <Textarea value={processValues[field.name] ?? ''} onChange={(event) => setProcessValues({ ...processValues, [field.name]: event.target.value })} />
              ) : field.type === 'file' ? (
                <input type="file" className="input file-input" onChange={(event) => setProcessValues({ ...processValues, [field.name]: event.target.files?.[0] || '' })} />
              ) : (
                <Input
                  type={field.type || 'text'}
                  value={processValues[field.name] ?? ''}
                  onChange={(event) => setProcessValues({ ...processValues, [field.name]: event.target.value })}
                />
              )}
            </Field>
          ))}
        </form>
      </Modal>
    </>
  );
}
