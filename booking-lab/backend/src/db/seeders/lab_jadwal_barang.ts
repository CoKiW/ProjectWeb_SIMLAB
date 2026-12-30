import { db } from "../connection";

// Nama dosen disimpan di "kotak nama" supaya tidak mengetik berulang
const DIHIN = "Dr. Dihin Muriyatmoko S.ST., M.T.";
const RIZFI = "Rizfi Syarif, M.Kom.";
const EKO = "Eko Prasetio Widhi, M.Kom.";
const AZIZ = "Aziz Musthafa S.Kom, M.T.";
const NASHEH = "Moch. Nasheh Annafii, S.Kom., M.Kom.";
const WAFZ = "Wahid Alfaridsi Achmad Zein, M.Kom.";
const ALDY = "Aldy Pradhana, S.Si., M.Phil.";
const WIDYA = "Widya Kurniawan M.Kom.";
const WAHID = "Abdul Wahid, S.Fil.I., M.Ag.";
const FAISAL = "Faisal Reza Pradhana S.Kom., M.Kom.";
const TRIANA = "Assoc. Prof. Triana Harmini, M.Pd.";
const ZAINUDIN = "Zainudin Bey Fananie, M.Sc.";
const ODDY = "Assoc. Prof. Dr. Ir. Oddy Virgantara Putra, S.Kom., M.T., IPP.";

// Hari: sesuai nomor di database (1 = Senin ... 7 = Minggu)
const [SENIN, SELASA, RABU, KAMIS, JUMAT, SABTU, MINGGU] = [1, 2, 3, 4, 5, 6, 7];

// [hari, slot, mata kuliah, kelas, dosen, semester]
// Semester mengikuti warna di tabel jadwal: merah = 4, hijau = 6, biru = 8
type Kuliah = [number, number, string, string, string, number];

const LAB_121: Kuliah[] = [
  [SABTU, 1, "Pemrograman Permainan", "A1", FAISAL, 6],
  [SABTU, 2, "Realitas Virtual dan Augmentasi", "A1", FAISAL, 6],
  [SABTU, 3, "Eksplorasi dan Visualisasi Data", "A1", TRIANA, 6],
  [MINGGU, 1, "Technopreneurship", "A1", ZAINUDIN, 6],
  [MINGGU, 2, "Metodologi Penelitian", "A2", DIHIN, 6],
  [MINGGU, 3, "Technopreneurship", "A2", ZAINUDIN, 6],
  [SENIN, 1, "Metodologi Penelitian", "A1", DIHIN, 6],
  [SENIN, 2, "Pemodelan Optimasi", "A3", DIHIN, 4],
  [SENIN, 3, "Komputasi Awan", "A3", RIZFI, 4],
  [SENIN, 4, "Jaringan Komputer", "A1, A2, A3", EKO, 4],
  [SENIN, 6, "KKN", "A1", AZIZ, 8],
  [SELASA, 1, "Pemrograman Web Lanjut", "A1", NASHEH, 6],
  [SELASA, 2, "Penambangan Data", "A1", AZIZ, 6],
  [SELASA, 3, "Pemrograman Perangkat Bergerak Lanjut", "A1", WAFZ, 6],
  [SELASA, 4, "Komputasi Awan", "A1", RIZFI, 4],
  [SELASA, 5, "Pemrograman Web", "A1", WAFZ, 4],
  [SELASA, 6, "Magang", "A1", AZIZ, 8],
  [RABU, 1, "Islamisasi Ilmu Pengetahuan", "A1", ALDY, 6],
  [RABU, 2, "Interaksi Manusia dan Komputer", "A1 & A2", WIDYA, 4],
  [RABU, 3, "Proyek Informatika", "A1 & A2", EKO, 6],
  [RABU, 4, "Etika Profesi", "A1 & A2", EKO, 6],
  [RABU, 6, "Seminar Proposal", "A1", DIHIN, 8],
  [KAMIS, 1, "Basis Data 2", "A1", AZIZ, 4],
  [KAMIS, 2, "Interaksi Manusia dan Komputer", "A3", WAFZ, 4],
  [KAMIS, 3, "Basis Data 2", "A3", AZIZ, 4],
  [KAMIS, 6, "Skripsi", "A1", DIHIN, 8],
];

const LAB_329: Kuliah[] = [
  [SELASA, 1, "Pembelajaran Mesin 1", "A1", ODDY, 4],
  [SELASA, 2, "Pemodelan Optimasi", "A1", DIHIN, 4],
  [KAMIS, 2, "Sejarah Peradaban Ilmu dalam Islam", "A1", WAHID, 4],
];

const LAB_404: Kuliah[] = [
  [SENIN, 2, "Komputasi Awan", "A2", RIZFI, 4],
  [SELASA, 1, "Pemodelan Optimasi", "A2", DIHIN, 4],
  [SELASA, 2, "Pembelajaran Mesin 1", "A2", ODDY, 4],
  [SELASA, 3, "Pembelajaran Mesin 1", "A3", ODDY, 4],
  [RABU, 2, "Islamisasi Ilmu Pengetahuan", "A2", ALDY, 6],
  [RABU, 3, "Sejarah Peradaban Ilmu dalam Islam", "A3", WAHID, 4],
  [RABU, 4, "Pemrograman Web", "A2", WAFZ, 4],
  [KAMIS, 2, "Basis Data 2", "A2", AZIZ, 4],
  [KAMIS, 3, "Sejarah Peradaban Ilmu dalam Islam", "A2", WAHID, 4],
];

// Tiga laboratorium TI. Nama dan kapasitas bisa diubah laboran lewat aplikasi.
const DAFTAR_LAB = [
  { nama: "Lab TI Lantai 1 (121)", kapasitas: 40, lokasi: "Gedung TI Lantai 1", jadwal: LAB_121 },
  { nama: "Lab TI Lantai 3 (329)", kapasitas: 40, lokasi: "Gedung TI Lantai 3", jadwal: LAB_329 },
  { nama: "Lab TI Lantai 4 (404)", kapasitas: 40, lokasi: "Gedung TI Lantai 4", jadwal: LAB_404 },
];

export default async function seedLabJadwalBarang() {
  // Isi hanya kalau tabel labs masih kosong, supaya tidak dobel
  if (await db.query("SELECT 1 FROM labs LIMIT 1").get()) {
    console.log("Dilewati: lab, jadwal, dan barang sudah terisi");
    return;
  }

  let totalKuliah = 0;

  await db.transaction(async () => {
    const tambahLab = db.query("INSERT INTO labs (nama, kapasitas, lokasi) VALUES (?, ?, ?) RETURNING id");
    const tambahJadwal = db.query(
      "INSERT INTO jadwal_kuliah (lab_id, hari, slot, mata_kuliah, kelas, dosen, semester) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    let labPertama = 0;
    for (const lab of DAFTAR_LAB) {
      const baru = (await tambahLab.get(lab.nama, lab.kapasitas, lab.lokasi)) as { id: number };
      if (!labPertama) labPertama = baru.id;
      for (const k of lab.jadwal) {
        await tambahJadwal.run(baru.id, ...k);
        totalKuliah++;
      }
    }

    // Barang dicatat di lab pertama
    const tambahBarang = db.query(
      "INSERT INTO barang (lab_id, nama, kategori, stok_total) VALUES (?, ?, ?, ?)"
    );
    await tambahBarang.run(labPertama, "Monitor", "Perangkat", 10);
    await tambahBarang.run(labPertama, "Keyboard", "Perangkat", 15);
    await tambahBarang.run(labPertama, "Mouse", "Perangkat", 20);
    await tambahBarang.run(labPertama, "PC", "Komputer", 5);
  })();

  console.log(`Seeder selesai: ${DAFTAR_LAB.length} lab, ${totalKuliah} jadwal kuliah, 4 barang`);
}
