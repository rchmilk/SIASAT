# SIASAT — Sistem Informasi Akademik

Aplikasi web akademik sesuai *Software Requirements Specification (SRS) SIASAT* (Tugas Rancang Pemrograman Berorientasi Platform 2026, FTI UKSW). Frontend React dan backend Laravel REST API berjalan terpisah dan seluruh fitur diakses melalui API.

## Ringkasan fitur

**Wajib**

- Autentikasi token (Laravel Sanctum), logout, ganti password, reset password via email.
- Data master: User, Fakultas, Program Studi, Mahasiswa, Dosen, Mata Kuliah, Periode Kuliah, Kelas & Jadwal Kuliah.
- KST: pengisian, validasi, ubah, rekap SKS A/SKS B, pembatasan kuota dan batas SKS.
- Tugas: kelola tugas kelas, pengumpulan oleh peserta, penilaian tugas.
- Penilaian: input/ubah nilai, konversi huruf & bobot, tampilan nilai per peran, IP/IPK.

**Tambahan**

- Presensi (sesi + kode), kritik & saran, registrasi, tagihan & pembayaran.
- Poin KKM, dispensasi, surat keterangan, perpustakaan, request mata kuliah, pendaftaran TTU.

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8 |
| Backend | PHP 8.3, Laravel 13, Laravel Sanctum |
| Database | MySQL 8 (3NF, foreign key, transaksi) |

## Struktur repositori

```
SIASAT/
├── backend/            # REST API Laravel
│   ├── app/Http/Controllers/Api/
│   ├── app/Models/
│   ├── database/migrations/
│   ├── database/seeders/
│   └── routes/api.php
├── frontend/           # Aplikasi React
│   └── src/
│       ├── components/
│       ├── lib/
│       └── pages/
├── docs/               # Dokumentasi API, koleksi Postman, hasil pengujian
└── bruno/SIASAT-API/   # Koleksi Bruno (49 request, 6 folder, environment Local)
```

## Prasyarat

- PHP 8.3+ dengan ekstensi `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `zip`
- Composer 2
- Node.js 20+ dan npm
- MySQL 8 (server berjalan)

## Instalasi backend

```bash
cd backend
composer install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
```

Buat database lalu sesuaikan `.env`:

```sql
CREATE DATABASE siasat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=siasat
DB_USERNAME=root
DB_PASSWORD=

FRONTEND_URL=http://localhost:5173
MAIL_MAILER=log
```

Migrasi, data contoh, dan tautan penyimpanan berkas:

```bash
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve --port=8000
```

## Instalasi frontend

```bash
cd frontend
npm install
cp .env.example .env          # Windows: copy .env.example .env
npm run dev
```

Buka <http://localhost:5173>. `VITE_API_URL` default `http://localhost:8000/api`.

## Akun demo (`password` untuk semua akun)

| Peran | Email | NIM |
| --- | --- | --- |
| Admin | admin@siasat.test | — |
| Dosen | dosen@siasat.test | — |
| Dosen | dosen2@siasat.test | — |
| Dosen | dosen3@siasat.test | — |
| Mahasiswa | 71220001@student.uksw.edu | 672022001 |
| Mahasiswa | 71220002@student.uksw.edu | 672022002 |
| Mahasiswa | 71220003@student.uksw.edu | 682022003 |

Mahasiswa dapat login memakai email atau NIM. Jika database masih memakai seed lama, email dosen mengikuti NIDN (mis. `0601018501@siasat.dosen`); nilai ini dapat diubah lewat environment koleksi Bruno.

Data contoh mencakup dua fakultas, tiga program studi, tiga dosen, tiga mahasiswa, enam mata kuliah, dua periode (satu aktif), delapan kelas berjadwal, satu KST terisi, dan satu buku perpustakaan.

## Alur demo singkat

1. Login Admin → isi/lihat KST mahasiswa, buat tugas, catat pembayaran.
2. Login Dosen → buat sesi presensi, nilai peserta KST.
3. Login Mahasiswa → isi KST, kumpulkan tugas, lihat nilai, check-in presensi.

## Dokumentasi API

- Ringkasan endpoint: [`docs/API.md`](docs/API.md)
- Koleksi Postman: [`docs/SIASAT.postman_collection.json`](docs/SIASAT.postman_collection.json)
- Koleksi Bruno: [`bruno/SIASAT-API/`](bruno/SIASAT-API/) — 49 request, 6 folder, 1 environment

### Menjalankan koleksi Bruno

1. Bruno → **Open Collection** → pilih folder `bruno/SIASAT-API`.
2. Pilih environment **Local** (kanan atas), base URL `http://localhost:8000/api`.
3. Jalankan folder **Auth** lebih dulu, lalu `Master Data` → `Akademik` → `Tugas dan Presensi` → `Registrasi dan Keuangan` → `Layanan`.

Token dan ID ditangkap otomatis dari response login/list, jadi tidak perlu mengisi manual. Kredensial default ada di `bruno/SIASAT-API/environments/Local.bru`; detail variabel dan catatan alur ada di [`bruno/SIASAT-API/README.md`](bruno/SIASAT-API/README.md).

Bentuk respons:

```json
{ "message": "…", "data": { } }
{ "message": "Data tidak valid", "errors": { "kolom": ["pesan"] } }
```

Status: 200, 201, 204, 401, 403, 404, 422.

## Pengujian

- Hasil pengujian kriteria penerimaan: [`docs/HASIL_PENGUJIAN.md`](docs/HASIL_PENGUJIAN.md)
- Pemeriksaan cepat backend: `cd backend && php artisan route:list --path=api`
- Build frontend: `cd frontend && npm run build`

## Catatan implementasi

- Batas maksimum SKS A per KST mengikuti `students.max_credits` (default 20; fallback `SIASAT_MAX_CREDITS_A`).
- Skala nilai default (BR-09) berada di `backend/config/siasat.php`.
- Perubahan KST, pembayaran tagihan, dan operasi lintas tabel dijalankan dalam transaksi database.
- CORS hanya mengizinkan origin `FRONTEND_URL`.
