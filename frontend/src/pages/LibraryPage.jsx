import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { useOptions } from '../lib/options';
import { useToast } from '../components/Toast';
import {
  Badge, Button, ConfirmDialog, DataTable, Field, Input, Modal, PageHeader, Pagination,
  SearchBox, Select,
} from '../components/ui';
import { formatDate, statusTone } from '../lib/format';

const emptyBook = { code: '', title: '', author: '', publisher: '', year: '', stock: 1 };
const emptyLoan = { book_id: '', student_id: '', loan_date: '', due_date: '' };

export default function LibraryPage() {
  const [tab, setTab] = useState('books');

  return (
    <>
      <PageHeader title="Perpustakaan" />
      <div className="tabs">
        <button type="button" className={`tab${tab === 'books' ? ' is-active' : ''}`} onClick={() => setTab('books')}>Buku</button>
        <button type="button" className={`tab${tab === 'loans' ? ' is-active' : ''}`} onClick={() => setTab('loans')}>Peminjaman</button>
      </div>
      {tab === 'books' ? <BooksTab /> : <LoansTab />}
    </>
  );
}

function BooksTab() {
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const list = useAsync(
    () => api.get(`/books?page=${page}&per_page=10${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}`),
    [page, debounced],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyBook);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyBook);
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(row) {
    setEditing(row);
    setForm({
      code: row.code,
      title: row.title,
      author: row.author,
      publisher: row.publisher || '',
      year: row.year || '',
      stock: row.stock,
    });
    setErrors({});
    setFormOpen(true);
  }

  async function save(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        ...form,
        year: form.year === '' ? null : Number(form.year),
        stock: Number(form.stock),
      };
      const response = editing
        ? await api.put(`/books/${editing.id}`, payload)
        : await api.post('/books', payload);
      push(response.message);
      setFormOpen(false);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setSaving(true);
    try {
      await api.delete(`/books/${confirm.id}`);
      push('Buku dihapus');
      setConfirm(null);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
      setConfirm(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Cari judul, penulis, atau kode buku…" />
        </div>
        <Button icon="plus" onClick={openCreate}>Tambah buku</Button>
      </div>

      <DataTable
        loading={list.loading}
        rows={list.data?.data || []}
        empty="Belum ada buku"
        columns={[
          { key: 'code', label: 'Kode', render: (row) => <span className="cell-mono">{row.code}</span> },
          {
            key: 'title',
            label: 'Buku',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.title}</span>
                <span className="cell-sub">{row.author}</span>
              </div>
            ),
          },
          { key: 'publisher', label: 'Penerbit', render: (row) => row.publisher || '—' },
          { key: 'year', label: 'Tahun', align: 'center', render: (row) => row.year || '—' },
          { key: 'stock', label: 'Stok', align: 'center' },
        ]}
        actions={(row) => (
          <div className="row-actions">
            <Button variant="ghost" size="sm" icon="edit" aria-label="Ubah buku" onClick={() => openEdit(row)} />
            <Button variant="ghost" size="sm" icon="trash" aria-label="Hapus buku" onClick={() => setConfirm(row)} />
          </div>
        )}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Ubah buku' : 'Tambah buku'}
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button loading={saving} onClick={save}>Simpan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={save}>
          <Field label="Kode buku" required error={errors.code}>
            <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="BK-001" />
          </Field>
          <Field label="Stok" required error={errors.stock}>
            <Input type="number" min={0} value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} />
          </Field>
          <Field label="Judul" required error={errors.title} className="full">
            <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="Penulis" required error={errors.author}>
            <Input value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} />
          </Field>
          <Field label="Penerbit" error={errors.publisher}>
            <Input value={form.publisher} onChange={(event) => setForm({ ...form, publisher: event.target.value })} />
          </Field>
          <Field label="Tahun terbit" error={errors.year}>
            <Input type="number" min={1900} max={2100} value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        title="Hapus buku"
        message="Buku yang masih memiliki catatan peminjaman tidak dapat dihapus."
        loading={saving}
        onCancel={() => setConfirm(null)}
        onConfirm={remove}
      />
    </>
  );
}

function LoansTab() {
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const query = `page=${page}&per_page=10${debounced ? `&search=${encodeURIComponent(debounced)}` : ''}${status ? `&status=${status}` : ''}`;
  const list = useAsync(() => api.get(`/book-loans?${query}`), [query]);

  const books = useOptions('/books', (item) => `${item.title} (stok ${item.stock})`);
  const students = useOptions('/students', (item) => `${item.nim} — ${item.name}`);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyLoan);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function create(event) {
    event?.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const response = await api.post('/book-loans', {
        book_id: Number(form.book_id),
        student_id: Number(form.student_id),
        loan_date: form.loan_date,
        due_date: form.due_date,
      });
      push(response.message);
      setFormOpen(false);
      setForm(emptyLoan);
      await list.reload();
    } catch (error) {
      setErrors(error.errors || {});
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function returnLoan(row) {
    setSaving(true);
    try {
      const response = await api.put(`/book-loans/${row.id}`, {
        loan_date: String(row.loan_date).slice(0, 10),
        due_date: String(row.due_date).slice(0, 10),
        return_date: new Date().toISOString().slice(0, 10),
      });
      push(response.message);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-left">
          <SearchBox value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Cari buku atau mahasiswa…" />
          <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            <option value="dipinjam">Dipinjam</option>
            <option value="dikembalikan">Dikembalikan</option>
          </Select>
        </div>
        <Button icon="plus" onClick={() => { setForm({ ...emptyLoan, loan_date: new Date().toISOString().slice(0, 10) }); setErrors({}); setFormOpen(true); }}>Catat peminjaman</Button>
      </div>

      <DataTable
        loading={list.loading}
        rows={list.data?.data || []}
        empty="Belum ada peminjaman"
        columns={[
          {
            key: 'book',
            label: 'Buku',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.book?.title}</span>
                <span className="cell-sub">{row.book?.code}</span>
              </div>
            ),
          },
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
          { key: 'loan_date', label: 'Pinjam', render: (row) => formatDate(row.loan_date) },
          { key: 'due_date', label: 'Jatuh tempo', render: (row) => formatDate(row.due_date) },
          { key: 'status', label: 'Status', render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge> },
        ]}
        actions={(row) => (
          row.status === 'dipinjam'
            ? <Button variant="secondary" size="sm" loading={saving} onClick={() => returnLoan(row)}>Kembalikan</Button>
            : <span className="small muted">{formatDate(row.return_date)}</span>
        )}
      />

      <Pagination meta={list.data?.meta} onChange={setPage} />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Catat peminjaman"
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button loading={saving} onClick={create}>Simpan</Button>
          </>
        )}
      >
        <form className="form-grid" onSubmit={create}>
          <Field label="Buku" required error={errors.book_id} className="full">
            <Select value={form.book_id} onChange={(event) => setForm({ ...form, book_id: event.target.value })}>
              <option value="">Pilih buku…</option>
              {books.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Mahasiswa" required error={errors.student_id} className="full">
            <Select value={form.student_id} onChange={(event) => setForm({ ...form, student_id: event.target.value })}>
              <option value="">Pilih mahasiswa…</option>
              {students.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </Field>
          <Field label="Tanggal pinjam" required error={errors.loan_date}>
            <Input type="date" value={form.loan_date} onChange={(event) => setForm({ ...form, loan_date: event.target.value })} />
          </Field>
          <Field label="Jatuh tempo" required error={errors.due_date}>
            <Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
          </Field>
        </form>
      </Modal>
    </>
  );
}

export function BookLoansPage() {
  const [page, setPage] = useState(1);
  const list = useAsync(() => api.get(`/book-loans?page=${page}&per_page=10`), [page]);

  return (
    <>
      <PageHeader title="Peminjaman Buku" />
      <DataTable
        loading={list.loading}
        rows={list.data?.data || []}
        empty="Belum ada peminjaman"
        emptyDescription="Peminjaman yang dicatat Admin perpustakaan akan tampil di sini."
        columns={[
          {
            key: 'book',
            label: 'Buku',
            render: (row) => (
              <div>
                <span className="cell-strong">{row.book?.title}</span>
                <span className="cell-sub">{row.book?.author}</span>
              </div>
            ),
          },
          { key: 'loan_date', label: 'Tanggal pinjam', render: (row) => formatDate(row.loan_date) },
          { key: 'due_date', label: 'Jatuh tempo', render: (row) => formatDate(row.due_date) },
          { key: 'return_date', label: 'Tanggal kembali', render: (row) => (row.return_date ? formatDate(row.return_date) : '—') },
          { key: 'status', label: 'Status', render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge> },
        ]}
      />
      <Pagination meta={list.data?.meta} onChange={setPage} />
    </>
  );
}
