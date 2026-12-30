// Skrip uji persetujuan peminjaman barang oleh laboran. Jalankan saat server sedang menyala.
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

const barang = (await kirim("GET", "/api/barang", naufal)).data;
const mouse = barang.find((b: any) => b.nama === "Mouse");
const keyboard = barang.find((b: any) => b.nama === "Keyboard");
const tersedia = async (nama: string) => (await kirim("GET", "/api/barang", naufal)).data.find((b: any) => b.nama === nama).stok_tersedia;
const kembali = tambahHari(hariIni(), 3);

try {
  const p1 = await kirim("POST", "/api/peminjaman", naufal, { barang_id: mouse.id, jumlah: 3, tanggal_kembali: kembali });
  const p2 = await kirim("POST", "/api/peminjaman", asep, { barang_id: keyboard.id, jumlah: 2, tanggal_kembali: kembali });
  buatIds.push(p1.data.peminjaman.id, p2.data.peminjaman.id);
  console.log(`Peminjaman Naufal (3 Mouse): id ${p1.data.peminjaman.id}, peminjaman Asep (2 Keyboard): id ${p2.data.peminjaman.id}`);

  // Hak akses
  harapStatus("Mahasiswa melihat daftar pengajuan barang", await kirim("GET", "/api/admin/peminjaman", naufal), 403);
  harapStatus("Daftar pengajuan barang tanpa tiket", await kirim("GET", "/api/admin/peminjaman"), 401);
  harapStatus("Mahasiswa mencoba menyetujui", await kirim("PUT", `/api/admin/peminjaman/${p1.data.peminjaman.id}/setujui`, naufal), 403);

  // Daftar untuk laboran
  const daftar = await kirim("GET", "/api/admin/peminjaman", laboran);
  const baris1 = daftar.data.find((x: any) => x.id === p1.data.peminjaman.id);
  periksa("Laboran melihat pengajuan yang menunggu", daftar.status === 200 && baris1?.pemohon === "Naufal Razzaq Mu'afa" && baris1?.nim === "452024611110" && baris1?.barang === "Mouse",
    daftar.status, `${daftar.data.length} pengajuan, contoh: ${baris1?.pemohon} (${baris1?.nim}) minta ${baris1?.jumlah} ${baris1?.barang}`);
  harapStatus("Filter status tidak dikenal", await kirim("GET", "/api/admin/peminjaman?status=ngawur", laboran), 400);

  // Setujui
  const setuju = await kirim("PUT", `/api/admin/peminjaman/${p1.data.peminjaman.id}/setujui`, laboran);
  periksa("Laboran menyetujui peminjaman Naufal", setuju.status === 200 && setuju.data.peminjaman.status === "dipinjam" && setuju.data.peminjaman.tanggal_pinjam === hariIni(),
    setuju.status, `status jadi ${setuju.data.peminjaman?.status}, mulai dipinjam ${setuju.data.peminjaman?.tanggal_pinjam}`);
  harapStatus("Menyetujui lagi peminjaman yang sama", await kirim("PUT", `/api/admin/peminjaman/${p1.data.peminjaman.id}/setujui`, laboran), 409);

  // Tolak
  harapStatus("Menolak tanpa alasan (kosong)", await kirim("PUT", `/api/admin/peminjaman/${p2.data.peminjaman.id}/tolak`, laboran, { alasan: "  " }), 400);
  harapStatus("Menolak tanpa mengirim alasan", await kirim("PUT", `/api/admin/peminjaman/${p2.data.peminjaman.id}/tolak`, laboran, {}), 422);
  const stokSebelumTolak = await tersedia("Keyboard");
  const tolakP2 = await kirim("PUT", `/api/admin/peminjaman/${p2.data.peminjaman.id}/tolak`, laboran, { alasan: "Keyboard sedang dipakai ujian" });
  periksa("Laboran menolak peminjaman Asep dengan alasan", tolakP2.status === 200 && tolakP2.data.peminjaman.status === "ditolak", tolakP2.status, `status jadi ${tolakP2.data.peminjaman?.status}`);
  periksa("Stok Keyboard dilepas lagi (bertambah 2)", (await tersedia("Keyboard")) === stokSebelumTolak + 2, 200, `tersedia ${await tersedia("Keyboard")}`);
  harapStatus("Menolak yang sudah ditolak", await kirim("PUT", `/api/admin/peminjaman/${p2.data.peminjaman.id}/tolak`, laboran, { alasan: "lagi" }), 409);

  // Dampak bagi mahasiswa
  const riwayatNaufal = await kirim("GET", "/api/peminjaman/saya", naufal);
  const riwayatAsep = await kirim("GET", "/api/peminjaman/saya", asep);
  periksa("Naufal melihat peminjamannya sedang dipinjam", riwayatNaufal.data[0]?.status === "dipinjam" && riwayatNaufal.data[0]?.terlambat === false,
    riwayatNaufal.status, `status ${riwayatNaufal.data[0]?.status}, terlambat ${riwayatNaufal.data[0]?.terlambat}`);
  periksa("Asep melihat alasan penolakan", riwayatAsep.data[0]?.status === "ditolak" && riwayatAsep.data[0]?.catatan_admin === "Keyboard sedang dipakai ujian",
    riwayatAsep.status, `status ${riwayatAsep.data[0]?.status}, catatan: "${riwayatAsep.data[0]?.catatan_admin}"`);

  // Koreksi pengembalian oleh laboran
  const stokDipinjam = await tersedia("Mouse");
  const balik = await kirim("PUT", `/api/admin/peminjaman/${p1.data.peminjaman.id}/kembali`, laboran);
  periksa("Laboran menandai barang sudah dikembalikan", balik.status === 200 && balik.data.peminjaman.status === "dikembalikan" && balik.data.peminjaman.tanggal_kembali_aktual === hariIni(),
    balik.status, `status ${balik.data.peminjaman?.status}, tanggal kembali ${balik.data.peminjaman?.tanggal_kembali_aktual}`);
  periksa("Stok Mouse pulih (bertambah 3)", (await tersedia("Mouse")) === stokDipinjam + 3, 200, `tersedia ${await tersedia("Mouse")}`);
  harapStatus("Menandai dikembalikan dua kali", await kirim("PUT", `/api/admin/peminjaman/${p1.data.peminjaman.id}/kembali`, laboran), 409);
  harapStatus("Menandai dikembalikan yang sudah ditolak", await kirim("PUT", `/api/admin/peminjaman/${p2.data.peminjaman.id}/kembali`, laboran), 409);

  // Tanggal rencana kembali sudah lewat tidak bisa disetujui (dibuat langsung di database)
  const basi = (await db
    .query("INSERT INTO peminjaman_barang (user_id, barang_id, jumlah, tanggal_pinjam, tanggal_kembali_rencana, status) VALUES (1, ?, 1, ?, ?, 'menunggu') RETURNING id")
    .get(mouse.id, tambahHari(hariIni(), -5), tambahHari(hariIni(), -1))) as { id: number };
  buatIds.push(basi.id);
  harapStatus("Menyetujui pengajuan yang tanggal kembalinya sudah lewat", await kirim("PUT", `/api/admin/peminjaman/${basi.id}/setujui`, laboran), 409);

  // Filter dan salah input
  const dikembalikan = await kirim("GET", "/api/admin/peminjaman?status=dikembalikan", laboran);
  periksa("Filter status=dikembalikan", dikembalikan.data.some((x: any) => x.id === p1.data.peminjaman.id) && dikembalikan.data.every((x: any) => x.status === "dikembalikan"),
    dikembalikan.status, `${dikembalikan.data.length} peminjaman`);
  harapStatus("Peminjaman tidak ada", await kirim("PUT", "/api/admin/peminjaman/99999/setujui", laboran), 404);
  harapStatus("Nomor bukan angka", await kirim("PUT", "/api/admin/peminjaman/abc/setujui", laboran), 422);
} finally {
  for (const id of buatIds) await db.query("DELETE FROM peminjaman_barang WHERE id = ?").run(id);
  console.log(`\n(${buatIds.length} data uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
