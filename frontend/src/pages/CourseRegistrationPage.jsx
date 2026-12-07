import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { useToast } from '../components/Toast';
import {
  Badge, Card, PageHeader, Spinner,
} from '../components/ui';
import { formatDate } from '../lib/format';

export default function CourseRegistrationPage() {
  const { push } = useToast();
  const status = useAsync(() => api.get('/course-registration'), []);
  const history = useAsync(() => api.get('/course-registration/history'), []);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    const next = !status.data?.data?.is_open;
    setSaving(true);
    try {
      const response = await api.patch('/course-registration', { is_open: next });
      push(response.message);
      await Promise.all([status.reload(), history.reload()]);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (status.loading) return <Spinner />;

  const current = status.data?.data;
  const isOpen = !!current?.is_open;
  const rows = (history.data?.data || []).map((row, index) => ({ ...row, number: index + 1 }));

  return (
    <>
      <PageHeader title="Registrasi Matakuliah" />

      <Card title="Status Registrasi Matakuliah">
        <div className="reg-status">
          <div>
            <p className="muted">Status saat ini</p>
            <Badge tone={isOpen ? 'success' : 'danger'}>{isOpen ? 'ON' : 'OFF'}</Badge>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isOpen}
            aria-label={isOpen ? 'Matikan registrasi matakuliah' : 'Nyalakan registrasi matakuliah'}
            className={`reg-switch${isOpen ? ' is-on' : ''}`}
            disabled={saving}
            onClick={toggle}
          >
            <span className="reg-switch-track"><span className="reg-switch-knob" /></span>
            <span>{isOpen ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </Card>

      <Card title="Riwayat Perubahan">
        {history.loading ? <Spinner /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal &amp; Jam</th>
                  <th>Diubah Oleh</th>
                  <th>Status Baru</th>
                </tr>
              </thead>
              <tbody>
                {rows.length ? rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.number}</td>
                    <td>{formatDate(row.created_at, true)}</td>
                    <td>{row.changer?.name || 'Sistem'}</td>
                    <td>
                      <Badge tone={row.is_open ? 'success' : 'danger'}>{row.is_open ? 'ON' : 'OFF'}</Badge>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="u-empty">Belum ada perubahan status</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
