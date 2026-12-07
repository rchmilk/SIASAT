import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useDebounced, useForm } from '../lib/hooks';
import { useAsync } from '../lib/hooks';
import { useToast } from '../components/Toast';
import { Button, ConfirmDialog, DataTable, Field, Input, Modal, PageHeader, Pagination, SearchBox, Select, Textarea, Checkbox } from '../components/ui';

function defaultValue(field) {
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === 'checkbox') return false;
  return '';
}

export default function CrudPage({
  title,
  endpoint,
  columns,
  fields,
  initialValues = {},
  mapRowToForm,
  normalize,
  extraActions,
  createLabel = 'Tambah data',
  searchPlaceholder = 'Cari data…',
  toolbarExtra,
  canDelete = true,
  perPage = 10,
}) {
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmRow, setConfirmRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const list = useAsync(
    () => api.get(`${endpoint}?page=${page}&per_page=${perPage}${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}`),
    [endpoint, page, debounced, perPage],
  );

  const emptyForm = useMemo(() => {
    const base = {};
    for (const field of fields) base[field.name] = defaultValue(field);
    return { ...base, ...initialValues };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, initialValues]);

  const form = useForm(emptyForm);

  function openCreate() {
    form.reset(emptyForm);
    setErrors({});
    setModal({ mode: 'create' });
  }

  function openEdit(row) {
    const mapped = mapRowToForm ? mapRowToForm(row) : {};
    if (!mapRowToForm) {
      for (const field of fields) {
        mapped[field.name] = row[field.name] ?? defaultValue(field);
      }
    }
    form.reset({ ...emptyForm, ...mapped });
    setErrors({});
    setModal({ mode: 'edit', row });
  }

  async function submit(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = normalize ? normalize(form.values) : form.values;
      const response = modal.mode === 'edit'
        ? await api.put(`${endpoint}/${modal.row.id}`, payload)
        : await api.post(endpoint, payload);
      push(response.message || 'Data tersimpan');
      setModal(null);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await api.delete(`${endpoint}/${confirmRow.id}`);
      push('Data dihapus');
      setConfirmRow(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
      setConfirmRow(null);
    } finally {
      setDeleting(false);
    }
  }

  const rows = list.data?.data || [];
  const meta = list.data?.meta;

  return (
    <>
      <PageHeader title={title} action={<Button icon="plus" onClick={openCreate}>{createLabel}</Button>} />

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder={searchPlaceholder} />
          {toolbarExtra}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={list.loading}
        empty="Belum ada data"
        emptyDescription="Tambahkan data baru untuk memulai."
        actions={(row) => (
          <div className="row-actions">
            {extraActions ? extraActions(row) : null}
            <Button variant="ghost" size="sm" icon="edit" onClick={() => openEdit(row)} aria-label="Ubah" />
            {canDelete ? (
              <Button variant="ghost" size="sm" icon="trash" onClick={() => setConfirmRow(row)} aria-label="Hapus" />
            ) : null}
          </div>
        )}
      />

      <Pagination meta={meta} onChange={setPage} />

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? `Ubah ${title.toLowerCase()}` : `Tambah ${title.toLowerCase()}`}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>Batal</Button>
            <Button loading={saving} onClick={submit}>Simpan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={submit}>
          {fields.filter((field) => !field.mode || field.mode === modal?.mode).map((field) => {
            if (field.type === 'checkbox') {
              return (
                <Field key={field.name} className={field.full ? 'full' : ''} error={errors[field.name]}>
                  <Checkbox
                    label={field.label}
                    checked={!!form.values[field.name]}
                    onChange={(event) => form.setField(field.name, event.target.checked)}
                  />
                </Field>
              );
            }

            return (
              <Field
                key={field.name}
                label={field.label}
                required={field.required}
                error={errors[field.name]}
                className={field.full ? 'full' : ''}
                htmlFor={`crud-${field.name}`}
              >
                {field.type === 'select' ? (
                  <Select
                    id={`crud-${field.name}`}
                    value={form.values[field.name] ?? ''}
                    invalid={!!errors[field.name]}
                    onChange={(event) => form.setField(field.name, event.target.value)}
                  >
                    <option value="">{field.placeholder || 'Pilih…'}</option>
                    {(typeof field.options === 'function' ? field.options(form.values) : field.options || []).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </Select>
                ) : field.type === 'textarea' ? (
                  <Textarea
                    id={`crud-${field.name}`}
                    value={form.values[field.name] ?? ''}
                    invalid={!!errors[field.name]}
                    onChange={(event) => form.setField(field.name, event.target.value)}
                  />
                ) : (
                  <Input
                    id={`crud-${field.name}`}
                    type={field.type || 'text'}
                    value={form.values[field.name] ?? ''}
                    invalid={!!errors[field.name]}
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    maxLength={field.maxLength}
                    pattern={field.pattern}
                    inputMode={field.inputMode}
                    autoComplete={field.autoComplete}
                    onChange={(event) => form.setField(field.name, event.target.value)}
                  />
                )}
              </Field>
            );
          })}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirmRow}
        title="Hapus data"
        message={`Yakin menghapus data ini? Tindakan ini tidak dapat dibatalkan.`}
        loading={deleting}
        onCancel={() => setConfirmRow(null)}
        onConfirm={remove}
      />
    </>
  );
}
