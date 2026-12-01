import { Database } from "bun:sqlite";

// Membuka (atau membuat) file database bernama simlab.sqlite
export const db = new Database("simlab.sqlite", { create: true });

// Aktifkan pengecekan hubungan antar tabel
db.exec("PRAGMA foreign_keys = ON;");

// Membuat 6 tabel. "IF NOT EXISTS" artinya: kalau sudah ada, jangan dibuat lagi.
db.exec(`
CREATE TABLE IF NOT EXISTS labs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  kapasitas INTEGER NOT NULL DEFAULT 0,
  lokasi TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS jadwal_kuliah (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lab_id INTEGER NOT NULL REFERENCES labs(id) ON DELETE CASCADE,
  hari INTEGER NOT NULL CHECK (hari BETWEEN 1 AND 7),
  slot INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 7),
  mata_kuliah TEXT NOT NULL,
  kelas TEXT NOT NULL DEFAULT '',
  dosen TEXT NOT NULL DEFAULT '',
  semester INTEGER
);

CREATE TABLE IF NOT EXISTS libur_kuliah (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jadwal_id INTEGER NOT NULL REFERENCES jadwal_kuliah(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  keterangan TEXT NOT NULL DEFAULT '',
  dicatat_oleh TEXT NOT NULL DEFAULT 'admin',
  UNIQUE (jadwal_id, tanggal)
);

CREATE TABLE IF NOT EXISTS bookings (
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

CREATE TABLE IF NOT EXISTS barang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lab_id INTEGER REFERENCES labs(id) ON DELETE SET NULL,
  nama TEXT NOT NULL,
  kategori TEXT NOT NULL DEFAULT '',
  stok_total INTEGER NOT NULL DEFAULT 0 CHECK (stok_total >= 0)
);

CREATE TABLE IF NOT EXISTS peminjaman_barang (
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
`);

// ---------- DATA CONTOH ----------

// Nama dosen disimpan di "kotak nama" supaya tidak mengetik berulang
const FAISAL = "Faisal Reza Pradhana S.Kom., M.Kom.";
const ZAINUDIN = "Zainudin Bey Fananie, M.Sc.";
const DIHIN = "Dr. Dihin Muriyatmoko S.ST., M.T.";
const NASHEH = "Moch. Nasheh Annafii, S.Kom., M.Kom.";
const ALDY = "Aldy Pradhana, S.Si., M.Phil.";
const WAHID = "Abdul Wahid, S.Fil.I., M.Ag.";
const RIZFI = "Rizfi Syarif, M.Kom.";
const AZIZ = "Aziz Musthafa S.Kom, M.T.";
const EKO = "Eko Prasetio Widhi, M.Kom.";
const WAFZ = "Wahid Alfaridsi Achmad Zein, M.Kom.";
const TRIANA = "Assoc. Prof. Triana Harmini, M.Pd.";

// Setiap baris = satu kotak di foto jadwal:
// [hari, slot, mata kuliah, kelas, dosen, semester]
// hari: 1 Senin, 2 Selasa, 3 Rabu, 4 Kamis, 6 Sabtu, 7 Minggu
const JADWAL = [
  // Jam 1
  [6, 1, "Pemrograman Permainan", "A1", FAISAL, 6],
  [7, 1, "Technopreneurship", "A1", ZAINUDIN, 6],
  [1, 1, "Metodologi Penelitian", "A1", DIHIN, 6],
  [2, 1, "Pemrograman Web Lanjut", "A1", NASHEH, 6],
  [3, 1, "Islamisasi Ilmu Pengetahuan", "A1", ALDY, 4],
  [4, 1, "Sejarah Peradaban Ilmu dalam Islam", "A3", WAHID, 4],
  // Jam 2
  [6, 2, "Realitas Virtual dan Augmentasi", "A1", FAISAL, 6],
  [7, 2, "Metodologi Penelitian", "A2", DIHIN, 6],
  [1, 2, "Komputasi Awan", "A2", RIZFI, 4],
  [2, 2, "Penambangan Data", "A1", AZIZ, 6],
  [3, 2, "Proyek Informatika", "A1", EKO, 6],
  [4, 2, "Interaksi Manusia dan Komputer", "A3", WAFZ, 4],
  // Jam 3
  [6, 3, "Eksplorasi dan Visualisasi Data", "A1", TRIANA, 6],
  [7, 3, "Technopreneurship", "A2", ZAINUDIN, 6],
  [1, 3, "Komputasi Awan", "A3", RIZFI, 4],
  [2, 3, "Pemrograman Perangkat Bergerak Lanjut", "A1", WAFZ, 6],
  [3, 3, "Proyek Informatika", "A1", EKO, 6],
  [4, 3, "Basis Data 2", "A3", AZIZ, 4],
  // Jam 4
  [1, 4, "Jaringan Komputer", "A1,A2,A3", EKO, 4],
  [2, 4, "Komputasi Awan", "A1", RIZFI, 4],
  [3, 4, "Etika Profesi", "A2", EKO, 6],
  // Jam 5
  [2, 5, "Pemrograman Web", "A1", WAFZ, 4],
  [3, 5, "Etika Profesi", "A1", EKO, 6],
  // Jam 6
  [1, 6, "KKN", "A1", AZIZ, 8],
  [2, 6, "Magang", "A1", AZIZ, 8],
  [3, 6, "Seminar Proposal", "A1", DIHIN, 8],
  [4, 6, "Skripsi", "A1", DIHIN, 8],
];

// Isi hanya kalau tabel labs masih kosong
const labSudahAda = db.query("SELECT 1 FROM labs LIMIT 1").get();

if (!labSudahAda) {
  // Semua pengisian dibungkus satu paket: kalau ada yang gagal, semuanya dibatalkan
  db.transaction(() => {
    // 1) Isi satu lab, lalu ambil nomor id-nya
    const lab = db
      .query("INSERT INTO labs (nama, kapasitas, lokasi) VALUES (?, ?, ?) RETURNING id")
      .get("Lab TI Lantai 1 (121)", 40, "Gedung TI Lantai 1") as { id: number };

    // 2) Isi jadwal kuliah satu per satu
    const tambahJadwal = db.query(
      "INSERT INTO jadwal_kuliah (lab_id, hari, slot, mata_kuliah, kelas, dosen, semester) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    for (const baris of JADWAL) {
      tambahJadwal.run(lab.id, ...baris);
    }

    // 3) Isi barang
    const tambahBarang = db.query(
      "INSERT INTO barang (lab_id, nama, kategori, stok_total) VALUES (?, ?, ?, ?)"
    );
    tambahBarang.run(lab.id, "Monitor", "Perangkat", 10);
    tambahBarang.run(lab.id, "Keyboard", "Perangkat", 15);
    tambahBarang.run(lab.id, "Mouse", "Perangkat", 20);
    tambahBarang.run(lab.id, "PC", "Komputer", 5);
  })();
}

// Untuk mengecek hasilnya
const jumlahJadwal = db.query("SELECT COUNT(*) AS n FROM jadwal_kuliah").get() as { n: number };
console.log("Jumlah jadwal kuliah:", jumlahJadwal.n);

console.log("Database siap");
