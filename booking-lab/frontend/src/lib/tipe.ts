// Bentuk data yang dikirim backend. Dipakai di seluruh frontend.
export type Peran = "mahasiswa" | "laboran";

export type Pengguna = {
  id: number;
  username: string;
  nama: string;
  peran: Peran;
};

// ---------- Jadwal ----------
export type Lab = { id: number; nama: string; kapasitas: number; lokasi: string };

export type Slot = { no: number; mulai: string; selesai: string };

export type KuliahPekan = {
  id: number;
  slot: number;
  mata_kuliah: string;
  kelas: string;
  dosen: string;
  semester: number | null;
  libur: boolean;
  libur_id: number | null;
  keterangan_libur: string | null;
};

export type BookingPekan = {
  id: number;
  slot_mulai: number;
  slot_selesai: number;
  status: "menunggu" | "disetujui";
  milik_saya: boolean;
  // Hanya ada untuk pemilik booking dan laboran
  nama?: string;
  keperluan?: string;
};

export type HariPekan = {
  tanggal: string;
  hari: number;
  nama_hari: string;
  tersedia: boolean;
  kuliah: KuliahPekan[];
  booking: BookingPekan[];
};

export type JadwalPekan = {
  lab: Lab;
  slots: Slot[];
  awal_pekan: string;
  akhir_pekan: string;
  hari: HariPekan[];
};

// ---------- Booking Saya ----------
export type StatusBooking = "menunggu" | "disetujui" | "ditolak" | "dibatalkan";

export type BookingSaya = {
  id: number;
  tanggal: string;
  slot_mulai: number;
  slot_selesai: number;
  keperluan: string;
  status: StatusBooking;
  catatan_admin: string | null;
  dibuat_pada: string;
  lab: string;
};

// ---------- Barang & Peminjaman ----------
export type Barang = {
  id: number;
  nama: string;
  kategori: string | null;
  stok_total: number;
  stok_tersedia: number;
};

export type StatusPeminjaman = "menunggu" | "dipinjam" | "ditolak" | "dikembalikan" | "dibatalkan";

export type PeminjamanSaya = {
  id: number;
  barang: string;
  jumlah: number;
  tanggal_pinjam: string;
  tanggal_kembali_rencana: string;
  tanggal_kembali_aktual: string | null;
  status: StatusPeminjaman;
  catatan_admin: string | null;
  terlambat: boolean;
};

// ---------- Admin Persetujuan ----------
export type BookingAdmin = {
  id: number;
  tanggal: string;
  slot_mulai: number;
  slot_selesai: number;
  keperluan: string;
  status: StatusBooking;
  catatan_admin: string | null;
  dibuat_pada: string;
  lab: string;
  pemohon: string;
  nim: string;
};

export type PeminjamanAdmin = {
  id: number;
  barang: string;
  jumlah: number;
  tanggal_pinjam: string;
  tanggal_kembali_rencana: string;
  tanggal_kembali_aktual: string | null;
  status: StatusPeminjaman;
  catatan_admin: string | null;
  pemohon: string;
  nim: string;
  terlambat: boolean;
};

// ---------- Admin Data Master ----------
export type AkunAdmin = {
  id: number;
  username: string;
  nama: string;
  peran: Peran;
  aktif: number | boolean;
  menunggu_konfirmasi: number | boolean;
};
