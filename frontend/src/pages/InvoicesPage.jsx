import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import {
  Badge, Button, ConfirmDialog, DataTable, EmptyState, Field, Input, Modal, PageHeader, Pagination,
  SearchBox, Select, Spinner,
} from '../components/ui';
import { formatDate, formatRupiah, periodLabel, statusTone } from '../lib/format';

export default function InvoicesPage() {
  const { push } = useToast();

  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const list = useAsync(
    () => api.get(`/invoices?page=${page}&per_page=10${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}`),
    [page, debounced],
  );

  const students = useOptions('/students', (item) => `${item.nim} — ${item.name}`);
  const years = useOptions('/academic-years', periodLabel);

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ student_id: '', academic_year_id: '', type: 'UKT', amount: '', due_date: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [confirming, setConfirming] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  async function create(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const response = await api.post('/invoices', {
        student_id: Number(form.student_id),
        academic_year_id: Number(form.academic_year_id),
        type: form.type,
        amount: Number(form.amount),
        due_date: form.due_date,
      });
      push(response.message);
      setCreating(false);
      setForm({ student_id: '', academic_year_id: '', type: 'UKT', amount: '', due_date: '' });
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmPaid() {
    setSaving(true);
    try {
      const response = await api.post(`/invoices/${confirming.id}/confirm`);
      push(response.message);
      setConfirming(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function openDetail(row) {
    setDetail(row);
    setDetailLoading(true);
    try {
      const response = await api.get(`/invoices/${row.id}`);
      setDetail(response.data);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setDetailLoading(false);
    }
  }

  const rows = list.data?.data || [];

  return (
    <>
      <PageHeader
        title="Tagihan"
        action={<Button icon="plus" onClick={() => { setErrors({}); setCreating(true); }}>Buat tagihan</Button>}
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Cari NIM mahasiswa…" />
        </div>
      </div>

      <DataTable
        loading={list.loading}
        rows={rows}
        empty="Belum ada tagihan"
        columns={[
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
          { key: 'type', label: 'Jenis', render: (row) => <span className="cell-strong">{row.type}</span> },
          { key: 'period', label: 'Periode', render: (row) => periodLabel(row.academic_year) },
          { key: 'amount', label: 'Jumlah', align: 'right', render: (row) => formatRupiah(row.amount) },
          { key: 'paid_total', label: 'Terbayar', align: 'right', render: (row) => formatRupiah(row.paid_total) },
          { key: 'due_date', label: 'Jatuh tempo', render: (row) => formatDate(row.due_date) },
          {
            key: 'confirmed',
            label: 'Konfirmasi',
            render: (row) => (row.confirmer ? (
              <div>
                <span className="cell-strong">{row.confirmer.name}</span>
                <span className="cell-sub">{formatDate(row.confirmed_at, true)}</span>
              </div>
            ) : <span className="muted">-</span>),
          },
          { key: 'status', label: 'Status', render: (row) => <Badge tone={statusTone(row.status)}>{row.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}</Badge> },
        ]}
        actions={(row) => (
          <div className="row-actions">
            {row.status !== 'lunas' ? (
              <Button variant="secondary" size="sm" onClick={() => setConfirming(row)}>Konfirmasi Lunas</Button>
            ) : null}
            <Button variant="ghost" size="sm" icon="eye" aria-label="Lihat pembayaran" onClick={() => openDetail(row)} />
          </div>
        )}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Buat tagihan"
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>Batal</Button>
            <Button loading={saving} onClick={create}>Simpan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={create}>
          <Field label="Mahasiswa" required error={errors.student_id} className="full">
            <Select value={form.student_id} onChange={(event) => setForm({ ...form, student_id: event.target.value })}>
              <option value="">Pilih mahasiswa…</option>
              {students.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Periode kuliah" required error={errors.academic_year_id}>
            <Select value={form.academic_year_id} onChange={(event) => setForm({ ...form, academic_year_id: event.target.value })}>
              <option value="">Pilih periode…</option>
              {years.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Jenis tagihan" required error={errors.type}>
            <Input value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} placeholder="UKT / Praktikum" />
          </Field>
          <Field label="Jumlah (Rp)" required error={errors.amount}>
            <Input type="number" min={1} value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
          </Field>
          <Field label="Jatuh tempo" required error={errors.due_date}>
            <Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirming}
        title="Konfirmasi lunas"
        message={confirming ? `Tandai tagihan ${confirming.student?.name ?? ''} (${formatRupiah(confirming.amount)}) sebagai lunas?` : ''}
        confirmLabel="Ya, tandai lunas"
        loading={saving}
        onCancel={() => setConfirming(null)}
        onConfirm={confirmPaid}
      />

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title="Rincian tagihan"
        size="lg"
      >
        {detailLoading || !detail ? <Spinner /> : (
          <>
            <div className="receipt">
              <div className="receipt-row"><span>Tagihan</span><span>{formatRupiah(detail.amount)}</span></div>
              <div className="receipt-row"><span>Terbayar</span><span>{formatRupiah(detail.paid_total)}</span></div>
              <div className="receipt-row"><span>Sisa</span><span>{formatRupiah(detail.remaining)}</span></div>
              <div className="receipt-row total"><span>Status</span><span>{detail.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}</span></div>
            </div>

            {detail.confirmer ? (
              <p className="small muted">
                Dikonfirmasi oleh {detail.confirmer.name} pada {formatDate(detail.confirmed_at, true)}.
              </p>
            ) : (
              <p className="small muted">Belum dikonfirmasi lunas.</p>
            )}

            <h3>Riwayat pembayaran</h3>
            {detail.payments?.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Tanggal</th><th>Dicatat oleh</th><th className="align-right">Jumlah</th></tr></thead>
                  <tbody>
                    {detail.payments.map((row) => (
                      <tr key={row.id}>
                        <td>{formatDate(row.paid_at)}</td>
                        <td>{row.recorder?.name ?? '-'}</td>
                        <td className="align-right">{formatRupiah(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState icon="card" title="Belum ada pembayaran" />}
          </>
        )}
      </Modal>
    </>
  );
}
