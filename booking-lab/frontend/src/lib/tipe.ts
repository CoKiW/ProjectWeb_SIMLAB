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
