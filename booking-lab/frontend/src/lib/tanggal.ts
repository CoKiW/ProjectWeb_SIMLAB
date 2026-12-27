// Fungsi tanggal untuk tampilan. Tanggal selalu berbentuk teks "YYYY-MM-DD".
const SEHARI = 86400000;
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// Tanggal hari ini menurut waktu Indonesia barat
export const hariIniWib = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

export const tambahHari = (tanggal: string, n: number) =>
  new Date(Date.parse(tanggal + "T00:00:00Z") + n * SEHARI).toISOString().slice(0, 10);

function pecah(tanggal: string) {
  const [tahun = 0, bulan = 1, hari = 0] = tanggal.split("-").map(Number);
  return { tahun, bulan, hari };
}

// "19 Des"
export function tanggalPendek(tanggal: string) {
  const { bulan, hari } = pecah(tanggal);
  return `${hari} ${BULAN[bulan - 1]}`;
}

// "19 Des 2026"
export function tanggalLengkap(tanggal: string) {
  const { tahun } = pecah(tanggal);
  return `${tanggalPendek(tanggal)} ${tahun}`;
}
