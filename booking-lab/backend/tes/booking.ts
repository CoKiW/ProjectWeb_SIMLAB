// Skrip uji logika booking. Jalankan saat server sedang menyala.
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

// Mencari tanggal terdekat (mulai besok) yang jatuh pada hari tertentu
function tanggalHari(hari: number) {
  let t = tambahHari(hariIni(), 1);
  while (hariDariTanggal(t) !== hari) t = tambahHari(t, 1);
  return t;
}

const buatIds: number[] = [];
let salah = 0;

async function coba(judul: string, tiket: string | undefined, body: object, harapan: number) {
  const res = await fetch(`${BASE}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(tiket ? { Authorization: `Bearer ${tiket}` } : {}) },
    body: JSON.stringify(body),
  });
  const hasil: any = await res.json();
  if (hasil.booking?.id) buatIds.push(hasil.booking.id);
  const cocok = res.status === harapan;
  if (!cocok) salah++;
  console.log(`\n${cocok ? "[OK]    " : "[SALAH] "}${judul}\n  Status ${res.status}${cocok ? "" : ` (harusnya ${harapan})`}: ${hasil.error ?? hasil.pesan}`);
}

const naufal = await ambilTiket("452024611110", "Simlab#110");
const asep = await ambilTiket("452024612345", "Simlab#345");
const laboran = await ambilTiket("laboran", "Laboran#2026");

const senin = tanggalHari(1);
const jumat = tanggalHari(5);
const dasar = { lab_id: 1, tanggal: senin, slot_mulai: 5, slot_selesai: 5, keperluan: "Rapat himpunan" };

try {
  console.log(`Tanggal uji: Senin ${senin}, Jumat ${jumat}`);

  await coba("Bentrok dengan kuliah (Senin Jam 1)", naufal, { ...dasar, slot_mulai: 1, slot_selesai: 1 }, 409);
  await coba("Slot kosong (Senin Jam 5) -> berhasil", naufal, dasar, 201);
  await coba("Slot yang sama oleh orang lain", asep, dasar, 409);
  await coba("Tumpang tindih sebagian (Senin Jam 5-6)", asep, { ...dasar, slot_mulai: 5, slot_selesai: 6 }, 409);
  await coba("Slot sebelahnya yang kosong (Senin Jam 7) -> berhasil", asep, { ...dasar, slot_mulai: 7, slot_selesai: 7 }, 201);
  await coba("Lebih dari 3 slot", naufal, { ...dasar, slot_mulai: 4, slot_selesai: 7 }, 400);
  await coba("Slot mulai melebihi slot selesai", naufal, { ...dasar, slot_mulai: 6, slot_selesai: 5 }, 400);
  await coba("Slot di luar 1 sampai 7", naufal, { ...dasar, slot_mulai: 8, slot_selesai: 8 }, 400);
  await coba("Hari Jumat", naufal, { ...dasar, tanggal: jumat }, 409);
  await coba("Lebih dari 14 hari ke depan", naufal, { ...dasar, tanggal: tambahHari(hariIni(), 20) }, 400);
  await coba("Tanggal sudah lewat", naufal, { ...dasar, tanggal: tambahHari(hariIni(), -1) }, 400);
  await coba("Tanggal ngawur", naufal, { ...dasar, tanggal: "2026-13-45" }, 400);
  await coba("Keperluan kosong", naufal, { ...dasar, slot_mulai: 6, slot_selesai: 6, keperluan: "   " }, 400);
  await coba("Lab tidak ada", naufal, { ...dasar, lab_id: 99 }, 404);
  await coba("Data tidak lengkap", naufal, { lab_id: 1 }, 422);
  await coba("Laboran mencoba booking", laboran, dasar, 403);
  await coba("Tanpa tiket", undefined, dasar, 401);

  // Kuliah yang libur boleh dipesan. Libur dicatat langsung ke database untuk uji ini.
  const jadwal = (await db.query("SELECT id FROM jadwal_kuliah WHERE lab_id = 1 AND hari = 1 AND slot = 1").get()) as { id: number };
    const libur = (await db
      .query("INSERT INTO libur_kuliah (jadwal_id, tanggal, keterangan) VALUES (?, ?, ?) RETURNING id")
      .get(jadwal.id, senin, "Dosen sakit (data uji)")) as { id: number };
    await coba("Kuliah libur (Senin Jam 1) -> berhasil", naufal, { ...dasar, slot_mulai: 1, slot_selesai: 1 }, 201);
    await db.query("DELETE FROM libur_kuliah WHERE id = ?").run(libur.id);
  } finally {
    for (const id of buatIds) await db.query("DELETE FROM bookings WHERE id = ?").run(id);
  console.log(`\n(${buatIds.length} data uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
