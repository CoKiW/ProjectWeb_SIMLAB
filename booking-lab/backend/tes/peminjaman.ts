// Skrip uji peminjaman barang (sisi mahasiswa). Jalankan saat server sedang menyala.
import { db } from "../src/db/connection";
import { hariIni, tambahHari } from "../src/utils/tanggal";

const BASE = "http://localhost:3000";

async function ambilTiket(username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return ((await res.json()) as { token: string }).token;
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

function periksa(judul: string, benar: boolean, status: number, catatan = "") {
  if (!benar) salah++;
  console.log(`\n${benar ? "[OK]    " : "[SALAH] "}${judul}\n  Status ${status}${catatan ? ": " + catatan : ""}`);
}
const harapStatus = (judul: string, r: { status: number; data: any }, harapan: number) =>
  periksa(judul, r.status === harapan, r.status, r.data?.error ?? r.data?.pesan ?? (harapan !== r.status ? `(harusnya ${harapan})` : ""));

const naufal = await ambilTiket("452024611110", "Simlab#110");
const asep = await ambilTiket("452024612345", "Simlab#345");
const laboran = await ambilTiket("laboran", "Laboran#2026");

const stokMonitor = async () => {
  const r = await kirim("GET", "/api/barang", naufal);
  return r.data.find((b: any) => b.nama === "Monitor");
};
const kembali = tambahHari(hariIni(), 3);
const dasar = { barang_id: 0, jumlah: 4, tanggal_kembali: kembali };

try {
  const awal = await stokMonitor();
  dasar.barang_id = awal.id;
  const daftar = await kirim("GET", "/api/barang", naufal);
  periksa("Daftar barang beserta stok tersedia", daftar.status === 200 && daftar.data.length >= 4 && awal.stok_tersedia === awal.stok_total,
    daftar.status, `${daftar.data.length} barang, Monitor tersedia ${awal.stok_tersedia} dari ${awal.stok_total}`);
  harapStatus("Daftar barang tanpa tiket", await kirim("GET", "/api/barang"), 401);

  // Mengajukan dan mencadangkan stok
  const p1 = await kirim("POST", "/api/peminjaman", naufal, dasar);
  if (p1.data.peminjaman?.id) buatIds.push(p1.data.peminjaman.id);
  periksa("Naufal mengajukan 4 Monitor", p1.status === 201 && p1.data.peminjaman.status === "menunggu", p1.status, p1.data.pesan ?? p1.data.error);
  periksa("Stok langsung berkurang 4", (await stokMonitor()).stok_tersedia === awal.stok_total - 4, 200, `tersedia ${(await stokMonitor()).stok_tersedia}`);

  const sisa = awal.stok_total - 4;
  harapStatus(`Asep meminta ${sisa + 1} (melebihi sisa ${sisa})`, await kirim("POST", "/api/peminjaman", asep, { ...dasar, jumlah: sisa + 1 }), 409);
  const p2 = await kirim("POST", "/api/peminjaman", asep, { ...dasar, jumlah: sisa });
  if (p2.data.peminjaman?.id) buatIds.push(p2.data.peminjaman.id);
  harapStatus(`Asep meminta tepat ${sisa} (semua sisa)`, p2, 201);
  harapStatus("Stok sudah habis, minta 1 lagi", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: 1 }), 409);

  // Salah input
  harapStatus("Jumlah 0", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: 0 }), 400);
  harapStatus("Jumlah negatif", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: -2 }), 400);
  harapStatus("Jumlah pecahan", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: 1.5 }), 422);
  harapStatus("Tanggal kembali sudah lewat", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: 1, tanggal_kembali: tambahHari(hariIni(), -1) }), 400);
  harapStatus("Lebih dari 30 hari", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: 1, tanggal_kembali: tambahHari(hariIni(), 40) }), 400);
  harapStatus("Tanggal ngawur", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, jumlah: 1, tanggal_kembali: "2026-13-45" }), 400);
  harapStatus("Barang tidak ada", await kirim("POST", "/api/peminjaman", naufal, { ...dasar, barang_id: 99999, jumlah: 1 }), 404);
  harapStatus("Data tidak lengkap", await kirim("POST", "/api/peminjaman", naufal, { barang_id: 1 }), 422);
  harapStatus("Laboran mencoba meminjam", await kirim("POST", "/api/peminjaman", laboran, dasar), 403);
  harapStatus("Meminjam tanpa tiket", await kirim("POST", "/api/peminjaman", undefined, dasar), 401);

  // Riwayat
  const saya = await kirim("GET", "/api/peminjaman/saya", naufal);
  periksa("Riwayat Naufal hanya berisi miliknya", saya.status === 200 && saya.data.length === 1 && saya.data[0].barang === "Monitor" && saya.data[0].jumlah === 4,
    saya.status, `${saya.data.length} peminjaman: ${saya.data[0]?.jumlah} ${saya.data[0]?.barang}, status ${saya.data[0]?.status}`);

  // Pembatalan
  harapStatus("Asep membatalkan milik Naufal", await kirim("DELETE", `/api/peminjaman/${p1.data.peminjaman.id}`, asep), 404);
  harapStatus("Naufal membatalkan miliknya", await kirim("DELETE", `/api/peminjaman/${p1.data.peminjaman.id}`, naufal), 200);
  periksa("Stok kembali bertambah 4", (await stokMonitor()).stok_tersedia === 4, 200, `tersedia ${(await stokMonitor()).stok_tersedia}`);
  harapStatus("Membatalkan yang sudah dibatalkan", await kirim("DELETE", `/api/peminjaman/${p1.data.peminjaman.id}`, naufal), 409);

  // Pengembalian
  harapStatus("Mengembalikan sebelum disetujui", await kirim("PUT", `/api/peminjaman/${p2.data.peminjaman.id}/kembali`, asep), 409);
  // Persetujuan laboran belum dibuat, jadi disetujui langsung lewat database untuk uji ini
  await db.query("UPDATE peminjaman_barang SET status = 'dipinjam' WHERE id = ?").run(p2.data.peminjaman.id);
  harapStatus("Membatalkan yang sudah dipinjam", await kirim("DELETE", `/api/peminjaman/${p2.data.peminjaman.id}`, asep), 409);
  harapStatus("Naufal mengembalikan milik Asep", await kirim("PUT", `/api/peminjaman/${p2.data.peminjaman.id}/kembali`, naufal), 404);
  const balik = await kirim("PUT", `/api/peminjaman/${p2.data.peminjaman.id}/kembali`, asep);
  periksa("Asep mengembalikan barang", balik.status === 200 && balik.data.peminjaman.status === "dikembalikan" && balik.data.peminjaman.tanggal_kembali_aktual === hariIni(),
    balik.status, `status ${balik.data.peminjaman?.status}, tanggal kembali ${balik.data.peminjaman?.tanggal_kembali_aktual}`);
  periksa("Stok pulih penuh", (await stokMonitor()).stok_tersedia === awal.stok_total, 200, `tersedia ${(await stokMonitor()).stok_tersedia}`);
  harapStatus("Mengembalikan dua kali", await kirim("PUT", `/api/peminjaman/${p2.data.peminjaman.id}/kembali`, asep), 409);

  // Terlambat (dibuat langsung di database dengan tanggal kembali kemarin)
  const telat = (await db
    .query("INSERT INTO peminjaman_barang (user_id, barang_id, jumlah, tanggal_pinjam, tanggal_kembali_rencana, status) VALUES (1, ?, 1, ?, ?, 'dipinjam') RETURNING id")
    .get(awal.id, tambahHari(hariIni(), -5), tambahHari(hariIni(), -1))) as { id: number };
  buatIds.push(telat.id);
  const riwayat = await kirim("GET", "/api/peminjaman/saya", naufal);
  const barisTelat = riwayat.data.find((x: any) => x.id === telat.id);
  periksa("Peminjaman lewat tenggat ditandai terlambat", barisTelat?.terlambat === true, riwayat.status, `terlambat: ${barisTelat?.terlambat}`);

  harapStatus("Nomor bukan angka (batalkan)", await kirim("DELETE", "/api/peminjaman/abc", naufal), 422);
  harapStatus("Nomor bukan angka (kembalikan)", await kirim("PUT", "/api/peminjaman/abc/kembali", naufal), 422);
  harapStatus("Riwayat oleh laboran", await kirim("GET", "/api/peminjaman/saya", laboran), 403);
} finally {
  for (const id of buatIds) await db.query("DELETE FROM peminjaman_barang WHERE id = ?").run(id);
  console.log(`\n(${buatIds.length} data uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
