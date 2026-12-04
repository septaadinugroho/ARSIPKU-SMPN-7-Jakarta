# ARSIPKU — Arsip Kepegawaian & Tata Usaha (SMPN 7 Jakarta)

Aplikasi web monolith **Next.js (App Router) + TypeScript** untuk pengelolaan arsip dokumen kepegawaian & tata usaha internal **SMPN 7 Jakarta**, terintegrasi dengan **PostgreSQL (Supabase / Neon) + Prisma ORM**, **NextAuth Google OAuth2**, dan **Google Drive API**.

---

## 📌 Latar Belakang & Masalah yang Diselesaikan

Pengelolaan arsip kepegawaian dan tata usaha sekolah negeri sering kali menghadapi tantangan administratif yang menghambat efisiensi operasional. **ARSIPKU** dikembangkan khusus untuk mengatasi berbagai kendala tersebut:

1. **Penyimpanan Berkas Tersebar & Rentan Hilang (Silo Data)**
   - *Masalah:* Dokumen penting (SK, Ijazah, Sertifikat Pendidik, KTP/NPWP, Kontrak Kerja) sering tersebar di penyimpanan lokal masing-masing guru/staf, flashdisk, atau lemari fisik yang rentan rusak dan tercecer.
   - *Solusi:* Sentralisasi repositori digital berbasis cloud yang tersinkronisasi langsung dengan **Google Drive resmi sekolah** melalui API otomatis.

2. **Kekhawatiran Keamanan Data & Privasi Dokumen Kepegawaian**
   - *Masalah:* Akses file bersama yang terbuka berisiko menimbulkan insiden data sensitif pegawai diintip, diubah, atau dihapus oleh pihak lain atau pihak luar instansi.
   - *Solusi:* Penerapan **Row-Level Security / Data Ownership**. Setiap pengguna hanya memiliki akses untuk melihat dan mengelola berkas yang diunggah oleh akunnya sendiri, sementara tim Tata Usaha / Admin memiliki kontrol penuh atas seluruh arsip instansi.

3. **Keterlambatan Monitoring Masa Berlaku Dokumen (Kedaluwarsa)**
   - *Masalah:* Berkas dinas seperti SK penugasan berkala, STR/sertifikasi, atau Kontrak Kerja (PKWT) sering terlewat masa perpanjangannya tanpa peringatan dini.
   - *Solusi:* Fitur otomatisasi **Status Verifikasi & Notifikasi H-30**, di mana sistem mendeteksi dokumen yang mendekati kedaluwarsa (H-30 hari) atau sudah kedaluwarsa secara *real-time* di dashboard.

4. **Kebutuhan Rekap & Pelaporan Dinas yang Memakan Waktu**
   - *Masalah:* Penyusunan laporan berkas kepegawaian untuk audit dinas pendidikan atau pengawas biasanya memerlukan entri manual satu per satu dari tabel fisik.
   - *Solusi:* Fitur **Ekspor Excel (`.xlsx`) Sekali Klik** yang menghasilkan rekap resmi terstandarisasi, lengkap dengan NIP terformat teks aman dan hyperlink langsung menuju berkas di Google Drive.

---

## 🚀 Fitur Utama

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

## 🛠️ Panduan Setup & Deployment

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
