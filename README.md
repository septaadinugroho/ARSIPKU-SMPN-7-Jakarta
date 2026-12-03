<<<<<<< HEAD
# ARSIPKU — Arsip Kepegawaian & Tata Usaha (SMPN 7 Jakarta)

Aplikasi web monolith **Next.js (App Router) + TypeScript** untuk pengelolaan arsip dokumen kepegawaian & tata usaha internal **SMPN 7 Jakarta**, terintegrasi dengan **PostgreSQL (Supabase / Neon) + Prisma ORM**, **NextAuth Google OAuth2**, dan **Google Drive API**.
=======
# ARSIPKU - Arsip Kepegawaian & Tata Usaha (SMPN 7 Jakarta)

Aplikasi web monolith **Next.js (App Router) + TypeScript** untuk pengelolaan arsip dokumen kepegawaian internal **SMPN 7 Jakarta**, terintegrasi dengan **PostgreSQL (Supabase) + Prisma ORM**, **NextAuth Google OAuth2**, dan **Google Drive API**.
>>>>>>> ea175dfb3861075dc21338b4ba21af488f2ba07a

## Fitur Utama

- **Google OAuth2 + Role & Ownership (`ADMIN_EMAILS`)**: Admin Utama yang terdaftar di `ADMIN_EMAILS` dapat mengelola seluruh arsip, sedangkan user non-admin hanya dapat mengedit/menghapus arsip yang mereka buat sendiri (`createdByEmail`).
- **Dashboard & Statistik Real-time**:
  - Total Pegawai (NIP unik)
  - Arsip Digital
  - Dokumen Terverifikasi
  - Perlu Tindak Lanjut (Menunggu Verifikasi / Kedaluwarsa)
- **Filter & Pencarian Cepat**: Cari berdasarkan Nama Pegawai, NIP, atau Nomor Dokumen, serta filter 5 Divisi/Unit Kerja baku dan 7 Kategori Dokumen baku.
- **Form Arsip Reusable (Tambah & Edit)**:
  - Pilih pegawai yang sudah terdaftar (auto-fill NIP, Jabatan, Divisi) atau input pegawai baru langsung.
  - Checkbox **Seumur Hidup** yang menonaktifkan kolom tanggal kedaluwarsa.
  - Dua sumber lampiran: **Upload File Lokal** (stream langsung ke folder Google Drive SMPN 7 via `/api/drive/upload`) atau **Link / ID Google Drive** yang sudah ada.
- **Pratinjau Dokumen Inline**: Klik ikon mata pada tabel lalu klik **Pratinjau File** untuk membuka iframe Google Drive Viewer langsung di dalam modal tanpa berpindah halaman.
- **Ekspor Excel (`.xlsx`)**: Ekspor data tabel yang sedang ditampilkan ke file Excel asli (`ARSIPKU_Pegawai_SMPN7_YYYY-MM-DD.xlsx`) dengan format NIP teks aman dan hyperlink Google Drive.

---

## Panduan Setup & Deployment

### 1. Siapkan Database PostgreSQL (Supabase / Neon)
1. Buat project baru di [Supabase](https://supabase.com).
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

### 3. Ambil `GOOGLE_DRIVE_FOLDER_ID` & Atur `ADMIN_EMAILS`
1. Buka folder target penyimpanan arsip di Google Drive (misal folder *ARSIPKU SMPN 7 Jakarta*).
2. Lihat URL browser: `https://drive.google.com/drive/folders/<FOLDER_ID>` dan salin `<FOLDER_ID>` ke `GOOGLE_DRIVE_FOLDER_ID`.
3. Isi `ADMIN_EMAILS` dengan email akun Google Admin Utama (pisahkan dengan koma jika lebih dari satu).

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
