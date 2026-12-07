import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useToast } from '../components/Toast';
import {
  Badge, Button, DataTable, PageHeader,
} from '../components/ui';
import { periodLabel } from '../lib/format';

export default function RegistrationsPage() {
  const { push } = useToast();
  const list = useAsync(() => api.get('/academic-years?per_page=100'), []);
  const [savingId, setSavingId] = useState(null);

  async function toggle(row) {
    setSavingId(row.id);
    try {
      const response = await api.patch(`/academic-years/${row.id}/registration`, {
        registration_open: !row.registration_open,
      });
      push(response.message);
      await list.reload();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSavingId(null);
    }
  }

  const rows = list.data?.data || [];

  return (
    <>
      <PageHeader title="Registrasi" />

      <p className="muted">
        Buka atau tutup registrasi ulang per periode kuliah. Mahasiswa hanya dapat mendaftar pada periode yang aktif.
      </p>

      <DataTable
        loading={list.loading}
        rows={rows}
        empty="Belum ada periode kuliah"
        columns={[
          { key: 'period', label: 'Periode', render: (row) => <span className="cell-strong">{periodLabel(row)}</span> },
          {
            key: 'active',
            label: 'Periode Aktif',
            render: (row) => <Badge tone={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Aktif' : 'Arsip'}</Badge>,
          },
          {
            key: 'registration',
            label: 'Registrasi Ulang',
            render: (row) => <Badge tone={row.registration_open ? 'success' : 'danger'}>{row.registration_open ? 'Dibuka' : 'Ditutup'}</Badge>,
          },
        ]}
        actions={(row) => (
          <Button
            variant={row.registration_open ? 'secondary' : 'primary'}
            size="sm"
            loading={savingId === row.id}
            onClick={() => toggle(row)}
          >
            {row.registration_open ? 'Tutup registrasi ulang' : 'Buka registrasi ulang'}
          </Button>
        )}
      />
    </>
  );
}
