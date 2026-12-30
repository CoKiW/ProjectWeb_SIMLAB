// Skrip uji persetujuan booking oleh laboran. Jalankan saat server sedang menyala.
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

function periksa(judul: string, benar: boolean, status: number, catatan = "") {
  if (!benar) salah++;
  console.log(`\n${benar ? "[OK]    " : "[SALAH] "}${judul}\n  Status ${status}${catatan ? ": " + catatan : ""}`);
}
const harapStatus = (judul: string, r: { status: number; data: any }, harapan: number) =>
  periksa(judul, r.status === harapan, r.status, r.data?.error ?? r.data?.pesan ?? (harapan !== r.status ? `(harusnya ${harapan})` : ""));

const naufal = await ambilTiket("452024611110", "Simlab#110");
const asep = await ambilTiket("452024612345", "Simlab#345");
const laboran = await ambilTiket("laboran", "Laboran#2026");

const senin = tanggalHari(1);
const dasar = { lab_id: 1, tanggal: senin, slot_mulai: 5, slot_selesai: 5, keperluan: "Rapat himpunan" };

try {
  const a = await kirim("POST", "/api/bookings", naufal, dasar);
  const b = await kirim("POST", "/api/bookings", asep, { ...dasar, slot_mulai: 7, slot_selesai: 7, keperluan: "Belajar kelompok" });
  buatIds.push(a.data.booking.id, b.data.booking.id);
  console.log(`Booking Naufal: id ${a.data.booking.id}, booking Asep: id ${b.data.booking.id}`);

  // Hak akses
  harapStatus("Mahasiswa melihat daftar pengajuan", await kirim("GET", "/api/admin/bookings", naufal), 403);
  harapStatus("Daftar pengajuan tanpa tiket", await kirim("GET", "/api/admin/bookings"), 401);
  harapStatus("Mahasiswa mencoba menyetujui", await kirim("PUT", `/api/admin/bookings/${a.data.booking.id}/setujui`, naufal), 403);

  // Daftar untuk laboran
  const daftar = await kirim("GET", "/api/admin/bookings", laboran);
  const punyaA = daftar.data.find((x: any) => x.id === a.data.booking.id);
  periksa("Laboran melihat pengajuan yang menunggu", daftar.status === 200 && !!punyaA && punyaA.pemohon === "Naufal Razzaq Mu'afa" && punyaA.nim === "452024611110",
    daftar.status, `${daftar.data.length} pengajuan, contoh: ${punyaA?.pemohon} (${punyaA?.nim}) - ${punyaA?.lab}`);
  harapStatus("Filter status tidak dikenal", await kirim("GET", "/api/admin/bookings?status=ngawur", laboran), 400);

  // Setujui
  const setuju = await kirim("PUT", `/api/admin/bookings/${a.data.booking.id}/setujui`, laboran);
  periksa("Laboran menyetujui booking Naufal", setuju.status === 200 && setuju.data.booking.status === "disetujui", setuju.status, `status jadi ${setuju.data.booking?.status}`);
  harapStatus("Menyetujui lagi booking yang sama", await kirim("PUT", `/api/admin/bookings/${a.data.booking.id}/setujui`, laboran), 409);

  // Tolak
  harapStatus("Menolak tanpa alasan (kosong)", await kirim("PUT", `/api/admin/bookings/${b.data.booking.id}/tolak`, laboran, { alasan: "   " }), 400);
  harapStatus("Menolak tanpa mengirim alasan", await kirim("PUT", `/api/admin/bookings/${b.data.booking.id}/tolak`, laboran, {}), 422);
  const tolakB = await kirim("PUT", `/api/admin/bookings/${b.data.booking.id}/tolak`, laboran, { alasan: "Ruangan dipakai kegiatan fakultas" });
  periksa("Laboran menolak booking Asep dengan alasan", tolakB.status === 200 && tolakB.data.booking.status === "ditolak", tolakB.status, `status jadi ${tolakB.data.booking?.status}`);
  harapStatus("Menolak booking yang sudah ditolak", await kirim("PUT", `/api/admin/bookings/${b.data.booking.id}/tolak`, laboran, { alasan: "lagi" }), 409);

  // Dampak bagi mahasiswa
  const riwayatNaufal = await kirim("GET", "/api/bookings/saya", naufal);
  const riwayatAsep = await kirim("GET", "/api/bookings/saya", asep);
  periksa("Naufal melihat bookingnya sudah disetujui", riwayatNaufal.data[0]?.status === "disetujui", riwayatNaufal.status, `status ${riwayatNaufal.data[0]?.status}`);
  periksa("Asep melihat alasan penolakan", riwayatAsep.data[0]?.status === "ditolak" && riwayatAsep.data[0]?.catatan_admin === "Ruangan dipakai kegiatan fakultas",
    riwayatAsep.status, `status ${riwayatAsep.data[0]?.status}, catatan: "${riwayatAsep.data[0]?.catatan_admin}"`);

  // Slot yang ditolak dilepas, slot yang disetujui tetap terkunci
  const lagiJam7 = await kirim("POST", "/api/bookings", naufal, { ...dasar, slot_mulai: 7, slot_selesai: 7 });
  if (lagiJam7.data.booking?.id) buatIds.push(lagiJam7.data.booking.id);
  harapStatus("Slot yang ditolak bisa dipesan lagi (Jam 7)", lagiJam7, 201);
  harapStatus("Slot yang disetujui tetap terkunci (Jam 5)", await kirim("POST", "/api/bookings", asep, dasar), 409);

  // Filter dan salah input
  const disetujui = await kirim("GET", "/api/admin/bookings?status=disetujui", laboran);
  periksa("Filter status=disetujui", disetujui.data.some((x: any) => x.id === a.data.booking.id) && disetujui.data.every((x: any) => x.status === "disetujui"), disetujui.status, `${disetujui.data.length} booking`);
  harapStatus("Booking tidak ada", await kirim("PUT", "/api/admin/bookings/99999/setujui", laboran), 404);
  harapStatus("Nomor bukan angka", await kirim("PUT", "/api/admin/bookings/abc/setujui", laboran), 422);
} finally {
  for (const id of buatIds) await db.query("DELETE FROM bookings WHERE id = ?").run(id);
  console.log(`\n(${buatIds.length} data uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
