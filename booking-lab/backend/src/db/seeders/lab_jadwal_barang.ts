import { db } from "../connection";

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

// [hari, slot, mata kuliah, kelas, dosen, semester]
// hari: 1 Senin, 2 Selasa, 3 Rabu, 4 Kamis, 6 Sabtu, 7 Minggu
const JADWAL = [
  [6, 1, "Pemrograman Permainan", "A1", FAISAL, 6],
  [7, 1, "Technopreneurship", "A1", ZAINUDIN, 6],
  [1, 1, "Metodologi Penelitian", "A1", DIHIN, 6],
  [2, 1, "Pemrograman Web Lanjut", "A1", NASHEH, 6],
  [3, 1, "Islamisasi Ilmu Pengetahuan", "A1", ALDY, 4],
  [4, 1, "Sejarah Peradaban Ilmu dalam Islam", "A3", WAHID, 4],
  [6, 2, "Realitas Virtual dan Augmentasi", "A1", FAISAL, 6],
  [7, 2, "Metodologi Penelitian", "A2", DIHIN, 6],
  [1, 2, "Komputasi Awan", "A2", RIZFI, 4],
  [2, 2, "Penambangan Data", "A1", AZIZ, 6],
  [3, 2, "Proyek Informatika", "A1", EKO, 6],
  [4, 2, "Interaksi Manusia dan Komputer", "A3", WAFZ, 4],
  [6, 3, "Eksplorasi dan Visualisasi Data", "A1", TRIANA, 6],
  [7, 3, "Technopreneurship", "A2", ZAINUDIN, 6],
  [1, 3, "Komputasi Awan", "A3", RIZFI, 4],
  [2, 3, "Pemrograman Perangkat Bergerak Lanjut", "A1", WAFZ, 6],
  [3, 3, "Proyek Informatika", "A1", EKO, 6],
  [4, 3, "Basis Data 2", "A3", AZIZ, 4],
  [1, 4, "Jaringan Komputer", "A1,A2,A3", EKO, 4],
  [2, 4, "Komputasi Awan", "A1", RIZFI, 4],
  [3, 4, "Etika Profesi", "A2", EKO, 6],
  [2, 5, "Pemrograman Web", "A1", WAFZ, 4],
  [3, 5, "Etika Profesi", "A1", EKO, 6],
  [1, 6, "KKN", "A1", AZIZ, 8],
  [2, 6, "Magang", "A1", AZIZ, 8],
  [3, 6, "Seminar Proposal", "A1", DIHIN, 8],
  [4, 6, "Skripsi", "A1", DIHIN, 8],
];

export default function seedLabJadwalBarang() {
  // Isi hanya kalau tabel labs masih kosong, supaya tidak dobel
  if (db.query("SELECT 1 FROM labs LIMIT 1").get()) {
    console.log("Dilewati: lab, jadwal, dan barang sudah terisi");
    return;
  }

  db.transaction(() => {
    const lab = db
      .query("INSERT INTO labs (nama, kapasitas, lokasi) VALUES (?, ?, ?) RETURNING id")
      .get("Lab TI Lantai 1 (121)", 40, "Gedung TI Lantai 1") as { id: number };

    const tambahJadwal = db.query(
      "INSERT INTO jadwal_kuliah (lab_id, hari, slot, mata_kuliah, kelas, dosen, semester) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    for (const baris of JADWAL) {
      tambahJadwal.run(lab.id, ...baris);
    }

    const tambahBarang = db.query(
      "INSERT INTO barang (lab_id, nama, kategori, stok_total) VALUES (?, ?, ?, ?)"
    );
    tambahBarang.run(lab.id, "Monitor", "Perangkat", 10);
    tambahBarang.run(lab.id, "Keyboard", "Perangkat", 15);
    tambahBarang.run(lab.id, "Mouse", "Perangkat", 20);
    tambahBarang.run(lab.id, "PC", "Komputer", 5);
  })();

  console.log("Seeder lab, jadwal, dan barang selesai:", JADWAL.length, "jadwal kuliah");
}
