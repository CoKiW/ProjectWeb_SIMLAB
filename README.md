# SIMLAB — Sistem Informasi Manajemen Laboratorium

Aplikasi web untuk pengelolaan jadwal, reservasi (booking) ruang laboratorium, peminjaman barang, serta manajemen akun mahasiswa dan data master laboratorium berbasis peran (**Mahasiswa** dan **Laboran**).

## Fitur Utama

### Autentikasi & Akun
- Login berbasis token JWT (`8h`) yang disimpan di `localStorage` dan diverifikasi ulang ke database di setiap permintaan (memastikan akun masih ada dan aktif, dengan peran diambil langsung dari database).
- **Pendaftaran Akun Mandiri** di halaman Login: mahasiswa mendaftar memakai NIM (6–20 digit angka), nama lengkap, dan password. Peran otomatis dikunci sebagai `mahasiswa` dengan status awal **Menunggu** (`aktif = 0`, `menunggu_konfirmasi = 1`) sehingga baru bisa login setelah disetujui laboran.
- Saat login gagal pada akun berstatus **Menunggu** atau **Nonaktif**, password tetap diverifikasi terlebih dahulu agar status akun tidak bocor ke pihak yang menebak password.
- **Ubah Password Mandiri (`#/password`)** untuk semua peran (wajib memverifikasi password lama).
- Password di-*hash* menggunakan `Bun.password.hash` / `Bun.password.verify` dengan batas panjang **8–72 karakter** (`src/config/aturan.ts`).

### Mahasiswa
- Melihat **Jadwal Lab** mingguan dan status ketersediaan slot.
- Mengajukan dan memantau **Booking Saya** (maksimal 3 slot per booking, maksimal 14 hari ke depan, kecuali hari yang tidak tersedia yaitu Jumat).
- Melihat katalog **Barang**, mengajukan peminjaman, dan memantau **Peminjaman Saya** (maksimal lama pinjam 30 hari).
- Mengubah password akun sendiri.

### Laboran
- Mengelola **Jadwal Lab**, termasuk jadwal kuliah dan penandaan hari/sesi **Libur**.
- Memproses **Persetujuan** booking ruangan dan peminjaman barang.
- Mengelola **Data Master (`#/kelola`)**:
  - **Barang:** tambah, ubah, dan hapus data inventaris serta memantau stok total/tersedia/dipakai.
  - **Akun Mahasiswa:** pencarian NIM/nama, filter status (**Semua / Menunggu / Aktif / Nonaktif**), **Setujui** atau **Tolak** pengajuan akun baru, tambah akun langsung aktif, ubah nama, reset password, serta aktifkan/nonaktifkan akun (akun laboran dilindungi).
  - **Laboratorium:** tambah, ubah, dan hapus data ruang lab.
- Mengubah password akun sendiri.

> **Catatan keamanan & batasan saat ini:** Fitur lupa password otomatis via email/OTP belum tersedia karena tabel pengguna belum menyimpan email dan belum terhubung ke layanan email/SMTP. Pemulihan password sementara dilakukan melalui laboran di menu **Data Master → Akun Mahasiswa** (**Reset Password**).

## Tech Stack

- **Backend:** Bun, Elysia (`^1.4.32`), `@elysiajs/cors`, `@elysiajs/jwt`, SQLite (`simlab.sqlite`), TypeScript (`^7`)
- **Frontend:** Svelte 5 (`^5.62.0`), Vite (`^8.4.5`), TypeScript (`~6.0.3`), `svelte-check`, routing berbasis hash (`#/`)

## Struktur Proyek

```text
SIMLAB/
└── booking-lab/
    ├── backend/
    │   ├── src/
    │   │   ├── config/        # aturan.ts, slot.ts, env.ts
    │   │   ├── db/            # connection.ts, migrate.ts, migrations/, seeders/, seed.ts, reset.ts
    │   │   ├── middleware/    # auth.ts (verifikasi JWT & penjaga peran)
    │   │   ├── routes/        # Endpoint REST API (/api/auth, /api/admin/akun, dll.)
    │   │   ├── services/      # Logika bisnis & akses SQLite
    │   │   ├── utils/         # Helper angka, jawaban API, tanggal
    │   │   └── index.ts       # Entry point server Elysia
    │   ├── tes/               # Skrip pengujian endpoint
    │   ├── .env.example
    │   └── package.json
    └── frontend/
        ├── src/
        │   ├── lib/           # api.ts, jadwal.ts, router.svelte.ts, sesi.svelte.ts, tanggal.ts, tipe.ts
        │   ├── pages/         # Halaman & komponen UI Svelte 5
        │   ├── app.css
        │   ├── App.svelte
        │   └── main.ts
        └── package.json
```

## Cara Menjalankan Proyek

### Prasyarat
- **Bun** sudah terinstal di komputer.

### 1. Setup & Jalankan Backend

Masuk ke folder `booking-lab/backend`:

```powershell
cd booking-lab\backend
bun install
```

Salin `.env.example` menjadi `.env`, lalu isi `JWT_SECRET` dengan string acak panjang:

```powershell
Copy-Item .env.example .env
```

*(Di macOS/Linux: `cp .env.example .env`)*

Jalankan migrasi database (dan seeder jika database masih kosong):

```powershell
bun run migrate
bun run seed
```

Jalankan server pengembangan:

```powershell
bun run dev
```

*(Catat alamat/port backend yang tampil di terminal.)*

### 2. Setup & Jalankan Frontend

Buka terminal baru, masuk ke folder `booking-lab/frontend`:

```powershell
cd booking-lab\frontend
bun install
bun run dev
```

Buka browser di `http://localhost:5173`. (Disarankan memakai mode layar penuh/*maximize* agar seluruh menu navigasi sejajar satu baris.)

## Akun Demo & Skrip Berguna

Untuk melihat daftar NIM/username dan peran yang sudah terdaftar di database:

```powershell
cd booking-lab\backend
bun run db:users
```

- **Laboran:** username `laboran` *(password: isi sesuai seeder/konfigurasi lokal — jangan commit password sensitif jika repo publik)*
- **Mahasiswa:** dapat login dengan akun hasil seeder, akun yang dibuat laboran di **Data Master**, atau mengajukan akun baru lewat tab **Daftar Akun** di halaman Login lalu disetujui laboran.

### Perintah Penting Lainnya

**Backend (`booking-lab/backend`):**
- `bunx tsc --noEmit` — pengecekan tipe TypeScript
- `bun run migrate` — menjalankan migrasi database baru (saat ini sampai `004_status_daftar_akun`)
- `bun run seed` — mengisi data awal
- `bun run db:users` — menampilkan daftar akun di database
- `bun run db:reset` — menghapus & membangun ulang database lalu menjalankan migrasi + seeder *(hati-hati, menghapus seluruh data yang ada)*
- Tersedia skrip uji endpoint di `tes/`: `bun run tes:login`, `bun run tes:penjaga`, `bun run tes:pekan`, `bun run tes:booking`, `bun run tes:booking-saya`, `bun run tes:persetujuan`, `bun run tes:peminjaman`, `bun run tes:persetujuan-barang`, `bun run tes:jadwal-admin`, `bun run tes:akun-barang`, `bun run tes:lab-admin`

**Frontend (`booking-lab/frontend`):**
- `bun run check` — validasi tipe & diagnostik Svelte (`svelte-check`)
- `bun run build` — build produksi ke folder `dist/`
- `bun run preview` — pratinjau hasil build produksi
