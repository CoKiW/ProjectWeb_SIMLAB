// Skrip uji riwayat dan pembatalan booking. Jalankan saat server sedang menyala.
import { db } from "../src/db/connection";
import { hariDariTanggal, hariIni, tambahHari } from "../src/utils/tanggal";

const BASE = "http://localhost:3000";

async function ambilTiket(username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return ((await res.json()) as { token: string }).token;
}

function tanggalHari(hari: number) {
  let t = tambahHari(hariIni(), 1);
  while (hariDariTanggal(t) !== hari) t = tambahHari(t, 1);
  return t;
}

const buatIds: number[] = [];
let salah = 0;

async function kirim(metode: string, path: string, tiket?: string, body?: object) {
  const res = await fetch(`${BASE}${path}`, {
    method: metode,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(tiket ? { Authorization: `Bearer ${tiket}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as any };
}

function periksa(judul: string, status: number, harapan: number, catatan = "") {
  const cocok = status === harapan;
  if (!cocok) salah++;
  console.log(`\n${cocok ? "[OK]    " : "[SALAH] "}${judul}\n  Status ${status}${cocok ? "" : ` (harusnya ${harapan})`}${catatan ? ": " + catatan : ""}`);
}

const naufal = await ambilTiket("452024611110", "Simlab#110");
const asep = await ambilTiket("452024612345", "Simlab#345");
const laboran = await ambilTiket("laboran", "Laboran#2026");

const senin = tanggalHari(1);
const dasar = { lab_id: 1, tanggal: senin, slot_mulai: 5, slot_selesai: 5, keperluan: "Belajar kelompok" };

try {
  // Persiapan: Naufal pesan Jam 5, Asep pesan Jam 7
  const a = await kirim("POST", "/api/bookings", naufal, dasar);
  const b = await kirim("POST", "/api/bookings", asep, { ...dasar, slot_mulai: 7, slot_selesai: 7 });
  buatIds.push(a.data.booking.id, b.data.booking.id);
  console.log(`Booking Naufal: id ${a.data.booking.id}, booking Asep: id ${b.data.booking.id}`);

  const saya = await kirim("GET", "/api/bookings/saya", naufal);
  const hanyaMilikNaufal = saya.data.length === 1 && saya.data[0].id === a.data.booking.id;
  periksa("Riwayat Naufal hanya berisi miliknya", saya.status, 200, `${saya.data.length} booking, ${saya.data[0]?.lab}, status ${saya.data[0]?.status}`);
  if (!hanyaMilikNaufal) { salah++; console.log("  [SALAH] isi riwayat tidak sesuai"); }

  const orangLain = await kirim("DELETE", `/api/bookings/${a.data.booking.id}`, asep);
  periksa("Asep membatalkan booking milik Naufal", orangLain.status, 404, orangLain.data.error);

  const batal = await kirim("DELETE", `/api/bookings/${a.data.booking.id}`, naufal);
  periksa("Naufal membatalkan booking miliknya", batal.status, 200, `${batal.data.pesan}, status jadi ${batal.data.booking?.status}`);

  const ulang = await kirim("DELETE", `/api/bookings/${a.data.booking.id}`, naufal);
  periksa("Membatalkan booking yang sudah dibatalkan", ulang.status, 409, ulang.data.error);

  const pesanLagi = await kirim("POST", "/api/bookings", asep, dasar);
  if (pesanLagi.data.booking?.id) buatIds.push(pesanLagi.data.booking.id);
  periksa("Slot yang dibatalkan bisa dipesan orang lain", pesanLagi.status, 201, pesanLagi.data.pesan);

  periksa("Booking tidak ada", (await kirim("DELETE", "/api/bookings/99999", naufal)).status, 404);
  periksa("Id bukan angka", (await kirim("DELETE", "/api/bookings/abc", naufal)).status, 422);
  periksa("Laboran melihat riwayat mahasiswa", (await kirim("GET", "/api/bookings/saya", laboran)).status, 403);
  periksa("Riwayat tanpa tiket", (await kirim("GET", "/api/bookings/saya")).status, 401);
  periksa("Batalkan tanpa tiket", (await kirim("DELETE", `/api/bookings/${b.data.booking.id}`)).status, 401);
} finally {
  for (const id of buatIds) await db.query("DELETE FROM bookings WHERE id = ?").run(id);
  console.log(`\n(${buatIds.length} data uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
