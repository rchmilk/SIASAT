import { Panel, UTable, periode, rupiah, tanggalSingkat } from './StudentUI';

export default function InvoiceBreakdown({ invoice, title = 'Rincian Tagihan' }) {
  const rows = Array.isArray(invoice?.breakdown) && invoice.breakdown.length
    ? invoice.breakdown
    : [{ label: invoice?.type || 'Tagihan', amount: invoice?.amount || 0 }];
  const total = Number(invoice?.amount ?? rows.reduce((sum, row) => sum + Number(row.amount || 0), 0));
  const paid = Number(invoice?.paid_total || 0);
  const remaining = Number(invoice?.remaining ?? Math.max(0, total - paid));

  return (
    <Panel title={title}>
      {invoice?.academic_year ? <p className="u-muted">{periode(invoice.academic_year)}</p> : null}
      <UTable head={['No', 'Item', 'Jumlah']} colSpan={3}>
        {rows.map((row, index) => (
          <tr key={`${row.label}-${index}`}>
            <td className="u-no">{index + 1}</td>
            <td>{row.label}</td>
            <td className="u-right">{rupiah(row.amount)}</td>
          </tr>
        ))}
        <tr>
          <td />
          <td className="u-right"><strong>Total</strong></td>
          <td className="u-right"><strong>{rupiah(total)}</strong></td>
        </tr>
        {paid ? (
          <tr>
            <td />
            <td className="u-right">Terbayar</td>
            <td className="u-right">{rupiah(paid)}</td>
          </tr>
        ) : null}
        <tr>
          <td />
          <td className="u-right">Yang harus dibayar</td>
          <td className="u-right"><strong className="u-red">{rupiah(remaining)}</strong></td>
        </tr>
      </UTable>
      {invoice?.due_date ? <p className="u-small">Jatuh tempo: {tanggalSingkat(invoice.due_date)}</p> : null}
    </Panel>
  );
}
