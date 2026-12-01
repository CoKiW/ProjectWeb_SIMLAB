export default {
  nama: "001_tabel_awal",
  sql: `
CREATE TABLE labs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  kapasitas INTEGER NOT NULL DEFAULT 0,
  lokasi TEXT NOT NULL DEFAULT ''
);

CREATE TABLE jadwal_kuliah (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lab_id INTEGER NOT NULL REFERENCES labs(id) ON DELETE CASCADE,
  hari INTEGER NOT NULL CHECK (hari BETWEEN 1 AND 7),
  slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 7),
  mata_kuliah TEXT NOT NULL,
  kelas TEXT NOT NULL DEFAULT '',
  dosen TEXT NOT NULL DEFAULT '',
  semester INTEGER
);

CREATE TABLE libur_kuliah (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jadwal_id INTEGER NOT NULL REFERENCES jadwal_kuliah(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  keterangan TEXT NOT NULL DEFAULT '',
  dicatat_oleh TEXT NOT NULL DEFAULT 'admin',
  UNIQUE (jadwal_id, tanggal)
);

CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lab_id INTEGER NOT NULL REFERENCES labs(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  nim TEXT NOT NULL,
  keperluan TEXT NOT NULL DEFAULT '',
  tanggal TEXT NOT NULL,
  slot_mulai INTEGER NOT NULL CHECK (slot_mulai BETWEEN 1 AND 7),
  slot_selesai INTEGER NOT NULL CHECK (slot_selesai BETWEEN 1 AND 7),
  status TEXT NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu','disetujui','ditolak','dibatalkan')),
  catatan_admin TEXT NOT NULL DEFAULT '',
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE barang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lab_id INTEGER REFERENCES labs(id) ON DELETE SET NULL,
  nama TEXT NOT NULL,
  kategori TEXT NOT NULL DEFAULT '',
  stok_total INTEGER NOT NULL DEFAULT 0 CHECK (stok_total >= 0)
);

CREATE TABLE peminjaman_barang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barang_id INTEGER NOT NULL REFERENCES barang(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  nim TEXT NOT NULL,
  jumlah INTEGER NOT NULL CHECK (jumlah > 0),
  tanggal_pinjam TEXT NOT NULL,
  tanggal_kembali_rencana TEXT NOT NULL,
  tanggal_kembali_aktual TEXT,
  status TEXT NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu','dipinjam','ditolak','dikembalikan','dibatalkan')),
  catatan_admin TEXT NOT NULL DEFAULT ''
);

-- Index: "daftar isi" supaya pencarian jadwal dan booking lebih cepat
CREATE INDEX idx_jadwal_lab_hari_slot ON jadwal_kuliah (lab_id, hari, slot);
CREATE INDEX idx_booking_lab_tanggal_status ON bookings (lab_id, tanggal, status);
`,
};
