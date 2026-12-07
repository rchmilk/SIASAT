import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useToast } from '../../components/Toast';
import { Loading, PageTitle, Panel, rupiah, usePortal, UField, UInput, Btn } from '../../components/StudentUI';

export default function StudentHomePage() {
  const { portal, reloadPortal, loading } = usePortal();
  const { push } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const student = portal?.student;
  const profile = student?.profile;

  useEffect(() => {
    if (!profile) return;
    setForm({
      birth_place: profile.birth_place || '',
      birth_date: profile.birth_date ? String(profile.birth_date).slice(0, 10) : '',
      kk_number: profile.kk_number || '',
      nik: profile.nik || '',
      phone: profile.phone || '',
      personal_email: profile.personal_email || '',
      bank_account: profile.bank_account || '',
      bank_name: profile.bank_name || '',
      account_holder: profile.account_holder || '',
      account_relation: profile.account_relation || '',
    });
  }, [profile]);

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function save(event) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const response = await api.put('/me/profile', form);
      push(response.message || 'Profil tersimpan');
      await reloadPortal();
    } catch (error) {
      push(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading && !portal) return <Loading />;

  return (
    <>
      <PageTitle>Beranda</PageTitle>
      <p className="u-muted">
        {student?.nim} · {student?.study_program} · {student?.faculty}
      </p>

      <div className="u-summary">
        <div>
          <span>Beban SKS</span>
          <strong>{portal?.cumulative_credits ?? 0}</strong>
        </div>
        <div>
          <span>Tagihan</span>
          <strong>{rupiah(portal?.billing?.remaining)}</strong>
        </div>
        <div>
          <span>Poin KKM</span>
          <strong>{portal?.kkm?.total ?? 0}</strong>
        </div>
      </div>

      <div className="u-actions">
        <Link to="/registrasi-ulang" className="u-btn u-btn-default">Registrasi Ulang</Link>
        <Link to="/registrasi-matakuliah" className="u-btn u-btn-default">Registrasi Matakuliah</Link>
        <Link to="/kst" className="u-btn u-btn-default">Kartu Studi</Link>
      </div>

      <Panel title="Data Diri">
        {!form ? <Loading label="Memuat profil…" /> : (
          <form onSubmit={save}>
            <div className="u-form-grid">
              <UField label="Tempat Tanggal Lahir" wide>
                <div className="u-inline-form">
                  <UInput
                    value={form.birth_place}
                    onChange={(event) => set('birth_place', event.target.value)}
                    placeholder="Tempat lahir"
                    aria-label="Tempat lahir"
                  />
                  <UInput
                    type="date"
                    value={form.birth_date}
                    onChange={(event) => set('birth_date', event.target.value)}
                    aria-label="Tanggal lahir"
                  />
                </div>
              </UField>
              <UField label="No. Kartu Keluarga">
                <UInput value={form.kk_number} maxLength={20} onChange={(event) => set('kk_number', event.target.value)} />
              </UField>
              <UField label="NIK">
                <UInput value={form.nik} maxLength={20} onChange={(event) => set('nik', event.target.value)} />
              </UField>
              <UField label="No. Handphone">
                <UInput value={form.phone} onChange={(event) => set('phone', event.target.value)} />
              </UField>
              <UField label="Email">
                <UInput type="email" value={form.personal_email} onChange={(event) => set('personal_email', event.target.value)} />
              </UField>
              <UField label="Nomor Rekening">
                <UInput value={form.bank_account} onChange={(event) => set('bank_account', event.target.value)} />
              </UField>
              <UField label="Bank">
                <UInput value={form.bank_name} onChange={(event) => set('bank_name', event.target.value)} />
              </UField>
              <UField label="Atas Nama Rekening">
                <UInput value={form.account_holder} onChange={(event) => set('account_holder', event.target.value)} />
              </UField>
              <UField label="Hubungan Dengan Pemilik Rekening">
                <UInput value={form.account_relation} onChange={(event) => set('account_relation', event.target.value)} />
              </UField>
            </div>
            <div className="u-form-actions">
              <Btn type="submit" variant="primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</Btn>
            </div>
          </form>
        )}
      </Panel>
    </>
  );
}
