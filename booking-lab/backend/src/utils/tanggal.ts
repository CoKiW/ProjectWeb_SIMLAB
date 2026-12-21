const SEHARI = 86400000; // jumlah milidetik dalam satu hari

export const NAMA_HARI = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

// Teks "YYYY-MM-DD" -> objek tanggal (dibaca sebagai UTC supaya tidak kena zona waktu)
const keTanggal = (s: string) => new Date(s + "T00:00:00Z");
const keTeks = (d: Date) => d.toISOString().slice(0, 10);

// Apakah teks ini tanggal yang benar? (menolak 2026-02-31, 2026-13-45, dan sejenisnya)
export const tanggalValid = (s: unknown): s is string => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = keTanggal(s);
  // Tanggal yang tidak ada menghasilkan "Invalid Date", dan harus dicek sebelum diubah ke teks
  return !Number.isNaN(d.getTime()) && keTeks(d) === s;
};

// Tanggal hari ini menurut waktu Indonesia barat (WIB)
export const hariIni = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

// Menambah (atau mengurangi, kalau negatif) sejumlah hari
export const tambahHari = (s: string, n: number) => keTeks(new Date(keTanggal(s).getTime() + n * SEHARI));

// 1 = Senin ... 7 = Minggu
export const hariDariTanggal = (s: string) => ((keTanggal(s).getUTCDay() + 6) % 7) + 1;

// Awal pekan = hari Sabtu, sesuai tabel jadwal lab
export const awalPekan = (s: string) => tambahHari(s, -((keTanggal(s).getUTCDay() + 1) % 7));
