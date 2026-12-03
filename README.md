# SIPAKAR — Sistem Informasi Pengelolaan Arsip Kepegawaian (SMPN 7 Jakarta)

Aplikasi web monolith **Next.js (App Router) + TypeScript** untuk pengelolaan arsip dokumen kepegawaian internal **SMPN 7 Jakarta**, terintegrasi dengan **PostgreSQL (Supabase / Neon) + Prisma ORM**, **NextAuth Google OAuth2**, dan **Google Drive API**.

## Fitur Utama

- **Google OAuth2 Authentication (Tanpa RBAC)**: Semua pengguna yang berhasil login via Google memiliki hak akses penuh yang setara (Lihat, Tambah, Edit, Hapus, Pratinjau, Ekspor CSV).
- **Dashboard & Statistik Real-time**:
  - Total Pegawai Terdata (NIP unik)
  - Total Dokumen Arsip
  - Dokumen Terverifikasi
  - Perlu Tindak Lanjut (Menunggu Verifikasi / Kedaluwarsa)
- **Filter & Pencarian Cepat**: Cari berdasarkan Nama Pegawai, NIP, atau Nomor Dokumen, serta filter berdasarkan Divisi/Unit Kerja dan Kategori Dokumen.
- **Form Arsip Reusable (Tambah & Edit)**:
  - Bisa pilih pegawai yang sudah terdaftar (auto-fill NIP, Jabatan, Divisi) atau input pegawai baru langsung.
  - Checkbox **Seumur Hidup** yang menonaktifkan kolom tanggal kedaluwarsa.
  - Dua sumber lampiran: **Upload File Lokal** (stream langsung ke folder Google Drive SMPN 7 via `/api/drive/upload`) atau **Link / ID Google Drive** yang sudah ada.
- **Pratinjau Dokumen Inline**: Klik ikon mata pada tabel lalu klik **Pratinjau File** untuk membuka iframe Google Drive Viewer langsung di dalam modal tanpa berpindah halaman.
- **Ekspor CSV**: Ekspor data tabel yang sedang ditampilkan ke file `.csv` kompatibel Excel (UTF-8 BOM + format NIP aman).

---

## Panduan Setup & Deployment

### 1. Siapkan Database PostgreSQL (Supabase / Neon)
1. Buat project baru di [Supabase](https://supabase.com) atau [Neon](https://neon.tech).
2. Salin connection string untuk:
   - `DATABASE_URL` (pooled / pgbouncer URL untuk runtime Next.js di Vercel)
   - `DIRECT_URL` (direct URL untuk Prisma CLI `db push`)

### 2. Siapkan Google Cloud Console (OAuth2 & Google Drive API)
1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Buat atau pilih project, lalu aktifkan **Google Drive API** di menu **APIs & Services > Library**.
3. Konfigurasikan **OAuth Consent Screen** (tambahkan scope `openid`, `email`, `profile`, dan `https://www.googleapis.com/auth/drive.file`).
4. Buat kredensial **OAuth 2.0 Client ID** (Application type: *Web application*):
   - **Authorized redirect URIs**:
     - Local: `http://localhost:3000/api/auth/callback/google`
     - Production (Vercel): `https://<domain-anda>.vercel.app/api/auth/callback/google`
5. Salin `Client ID` dan `Client Secret` ke `.env`.

### 3. Ambil `GOOGLE_DRIVE_FOLDER_ID`
1. Buka folder target penyimpanan arsip di Google Drive (misal folder *Arsip Kepegawaian SMPN 7 Jakarta*).
2. Lihat URL browser: `https://drive.google.com/drive/folders/<FOLDER_ID>`
3. Salin `<FOLDER_ID>` ke `GOOGLE_DRIVE_FOLDER_ID`.

### 4. Jalankan Secara Lokal
```bash
# 1. Salin template env dan isi nilai aslinya
cp .env.example .env

# 2. Install dependensi
npm install

# 3. Sinkronkan schema Prisma ke PostgreSQL
npm run db:push

# 4. (Opsional) Isi data contoh SMPN 7 Jakarta
npm run db:seed

# 5. Jalankan development server
npm run dev
```

### 5. Deploy ke Vercel
1. Push repository ke GitHub/GitLab/Bitbucket dan import ke Vercel.
2. Masukkan seluruh variabel dari `.env.example` ke **Project Settings > Environment Variables** di Vercel (ubah `NEXTAUTH_URL` menjadi URL domain Vercel Anda).
3. Deploy — script `"build": "prisma generate && next build"` akan otomatis men-generate Prisma Client sebelum build Next.js.
# SIPAKAR-SMPN-7-Jakarta
