import { useState } from 'react';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/hooks';
import { useToast } from '../../components/Toast';
import InvoiceBreakdown from '../../components/InvoiceBreakdown';
import {
  Btn, Loading, PageTitle, Panel, UModal, UTable, periode, rupiah, tanggalSingkat,
} from '../../components/StudentUI';

function billStatus(value) {
  return (
    <span className={`u-status u-status-${value || 'neutral'}`}>
      {value === 'lunas' ? 'Lunas' : 'Belum Lunas'}
    </span>
  );
}

export default function StudentInvoicePage() {
  const { push } = useToast();
  const query = useAsync(() => api.get('/invoices?per_page=50'), []);
  const invoices = query.data?.data || [];

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  async function openDetail(invoice) {
    setDetail(null);
    setDetailLoading(true);
    try {
      const response = await api.get(`/invoices/${invoice.id}`);
      setDetail(response.data);
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setDetailLoading(false);
    }
  }

  if (query.loading) return <Loading />;

  return (
    <>
      <PageTitle>Tagihan</PageTitle>

      <Panel>
        <UTable head={['No', 'Semester', 'Rincian', 'Jumlah', 'Status', 'Aksi']} empty="Belum ada tagihan." colSpan={6}>
          {invoices.map((invoice, index) => (
            <tr key={invoice.id}>
              <td className="u-no">{index + 1}</td>
              <td>{periode(invoice.academic_year)}</td>
              <td>{invoice.type}</td>
              <td className="u-right">{rupiah(invoice.amount)}</td>
              <td>{billStatus(invoice.status)}</td>
              <td>
                <Btn onClick={() => openDetail(invoice)}>Rincian</Btn>
              </td>
            </tr>
          ))}
        </UTable>
      </Panel>

      <UModal
        open={detailLoading || !!detail}
        onClose={() => { setDetail(null); setDetailLoading(false); }}
        title="Rincian Tagihan"
        wide
      >
        {detailLoading || !detail ? <Loading /> : (
          <>
            <InvoiceBreakdown invoice={detail} title={null} />
            <p>Status: {billStatus(detail.status)}</p>

            <h3>Riwayat Pembayaran</h3>
            {detail.payments?.length ? (
              <UTable head={['Tanggal', 'Dicatat Oleh', 'Jumlah']} colSpan={3}>
                {detail.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{tanggalSingkat(payment.paid_at)}</td>
                    <td>{payment.recorder?.name || '-'}</td>
                    <td className="u-right">{rupiah(payment.amount)}</td>
                  </tr>
                ))}
              </UTable>
            ) : (
              <div className="u-note">Belum ada pembayaran.</div>
            )}
          </>
        )}
      </UModal>
    </>
  );
}
