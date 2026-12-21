export default {
  nama: "003_booking_pakai_user",
  sql: `
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS peminjaman_barang;

CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  lab_id INTEGER NOT NULL REFERENCES labs(id) ON DELETE CASCADE,
  keperluan TEXT NOT NULL DEFAULT '',
  tanggal TEXT NOT NULL,
  slot_mulai INTEGER NOT NULL CHECK (slot_mulai BETWEEN 1 AND 7),
  slot_selesai INTEGER NOT NULL CHECK (slot_selesai BETWEEN 1 AND 7),
  status TEXT NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu','disetujui','ditolak','dibatalkan')),
  catatan_admin TEXT NOT NULL DEFAULT '',
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (slot_mulai <= slot_selesai)
);

CREATE TABLE peminjaman_barang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  barang_id INTEGER NOT NULL REFERENCES barang(id) ON DELETE CASCADE,
  jumlah INTEGER NOT NULL CHECK (jumlah > 0),
  tanggal_pinjam TEXT NOT NULL,
  tanggal_kembali_rencana TEXT NOT NULL,
  tanggal_kembali_aktual TEXT,
  status TEXT NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu','dipinjam','ditolak','dikembalikan','dibatalkan')),
  catatan_admin TEXT NOT NULL DEFAULT ''
);

-- Index: mempercepat pengecekan bentrok, stok, dan riwayat per pengguna
CREATE INDEX idx_booking_lab_tanggal_status ON bookings (lab_id, tanggal, status);
CREATE INDEX idx_booking_user ON bookings (user_id);
CREATE INDEX idx_peminjaman_barang_status ON peminjaman_barang (barang_id, status);
CREATE INDEX idx_peminjaman_user ON peminjaman_barang (user_id);
`,
};
