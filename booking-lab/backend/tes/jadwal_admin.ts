// Skrip uji ubah jadwal kuliah dan libur oleh laboran. Jalankan saat server sedang menyala.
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

const kuliahIds: number[] = [];
const bookingIds: number[] = [];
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
const laboran = await ambilTiket("laboran", "Laboran#2026");

const senin = tanggalHari(1);
const selasa = tanggalHari(2);
const kuliahBaru = { lab_id: 1, hari: 1, slot: 7, mata_kuliah: "Kuliah Uji Coba", kelas: "A1", dosen: "Dosen Uji", semester: 6 };
const booking = (slot: number, tanggal = senin) => ({ lab_id: 1, tanggal, slot_mulai: slot, slot_selesai: slot, keperluan: "Uji coba" });

try {
  // Hak akses dan isian
  harapStatus("Mahasiswa menambah kuliah", await kirim("POST", "/api/admin/jadwal-kuliah", naufal, kuliahBaru), 403);
  harapStatus("Tambah kuliah tanpa tiket", await kirim("POST", "/api/admin/jadwal-kuliah", undefined, kuliahBaru), 401);
  harapStatus("Data kuliah tidak lengkap", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { lab_id: 1 }), 422);
  harapStatus("Hari di luar 1 sampai 7", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { ...kuliahBaru, hari: 8 }), 400);
  harapStatus("Slot di luar 1 sampai 7", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { ...kuliahBaru, slot: 0 }), 400);
  harapStatus("Nama mata kuliah kosong", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { ...kuliahBaru, mata_kuliah: "  " }), 400);
  harapStatus("Lab tidak ada", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { ...kuliahBaru, lab_id: 99 }), 404);

  // Tambah kuliah
  const k = await kirim("POST", "/api/admin/jadwal-kuliah", laboran, kuliahBaru);
  if (k.data.data?.id) kuliahIds.push(k.data.data.id);
  periksa("Laboran menambah kuliah (Senin Jam 7)", k.status === 201 && k.data.data.mata_kuliah === "Kuliah Uji Coba", k.status, k.data.pesan ?? k.data.error);
  harapStatus("Menambah kuliah di slot yang sudah terisi", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, kuliahBaru), 409);

  // Dampak: kuliah baru langsung memblokir booking
  const pekan = await kirim("GET", `/api/jadwal/pekan?lab_id=1&tanggal=${senin}`, naufal);
  const hariSenin = pekan.data.hari.find((h: any) => h.tanggal === senin);
  periksa("Kuliah baru tampil di jadwal pekan", !!hariSenin.kuliah.find((x: any) => x.id === k.data.data.id), pekan.status, `${hariSenin.kuliah.length} kuliah pada hari Senin`);
  harapStatus("Booking di slot kuliah baru ditolak", await kirim("POST", "/api/bookings", naufal, booking(7)), 409);

  // Libur: hak akses dan isian
  const jadwalId = k.data.data.id;
  const liburBody = { jadwal_id: jadwalId, tanggal: senin, keterangan: "Dosen sakit" };
  harapStatus("Mahasiswa menandai libur", await kirim("POST", "/api/admin/libur", naufal, liburBody), 403);
  harapStatus("Libur pada hari yang salah (Selasa)", await kirim("POST", "/api/admin/libur", laboran, { ...liburBody, tanggal: selasa }), 400);
  harapStatus("Libur pada tanggal yang sudah lewat", await kirim("POST", "/api/admin/libur", laboran, { ...liburBody, tanggal: tambahHari(senin, -14) }), 400);
  harapStatus("Libur untuk kuliah yang tidak ada", await kirim("POST", "/api/admin/libur", laboran, { ...liburBody, jadwal_id: 99999 }), 404);
  harapStatus("Libur dengan tanggal ngawur", await kirim("POST", "/api/admin/libur", laboran, { ...liburBody, tanggal: "2026-13-45" }), 400);

  // Tandai libur
  const lb = await kirim("POST", "/api/admin/libur", laboran, liburBody);
  periksa("Laboran menandai kuliah libur", lb.status === 201 && lb.data.data.dicatat_oleh === "Laboran Lab TI", lb.status, `dicatat oleh ${lb.data.data?.dicatat_oleh}`);
  harapStatus("Menandai libur dua kali", await kirim("POST", "/api/admin/libur", laboran, liburBody), 409);

  const pekan2 = await kirim("GET", `/api/jadwal/pekan?lab_id=1&tanggal=${senin}`, naufal);
  const kuliahLibur = pekan2.data.hari.find((h: any) => h.tanggal === senin).kuliah.find((x: any) => x.id === jadwalId);
  periksa("Jadwal pekan menandai kuliah itu libur", kuliahLibur.libur === true && kuliahLibur.keterangan_libur === "Dosen sakit", pekan2.status, `libur: ${kuliahLibur.libur}, "${kuliahLibur.keterangan_libur}"`);

  // Kuliah libur boleh dibooking, lalu libur tidak boleh dibatalkan selama slotnya dibooking
  const b1 = await kirim("POST", "/api/bookings", naufal, booking(7));
  if (b1.data.booking?.id) bookingIds.push(b1.data.booking.id);
  harapStatus("Booking di slot kuliah yang libur berhasil", b1, 201);
  harapStatus("Membatalkan libur saat slotnya sudah dibooking", await kirim("DELETE", `/api/admin/libur/${lb.data.data.id}`, laboran), 409);
  await kirim("DELETE", `/api/bookings/${b1.data.booking.id}`, naufal);
  harapStatus("Membatalkan libur setelah booking dibatalkan", await kirim("DELETE", `/api/admin/libur/${lb.data.data.id}`, laboran), 200);
  harapStatus("Membatalkan libur yang sudah tidak ada", await kirim("DELETE", `/api/admin/libur/${lb.data.data.id}`, laboran), 404);

  // Ubah kuliah: slot yang dibooking tidak boleh ditimpa
  const b2 = await kirim("POST", "/api/bookings", naufal, booking(5));
  if (b2.data.booking?.id) bookingIds.push(b2.data.booking.id);
  harapStatus("Booking Senin Jam 5 untuk uji", b2, 201);
  harapStatus("Menambah kuliah di slot yang sudah dibooking", await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { ...kuliahBaru, slot: 5 }), 409);
  harapStatus("Memindahkan kuliah ke slot yang sudah dibooking", await kirim("PUT", `/api/admin/jadwal-kuliah/${jadwalId}`, laboran, { ...kuliahBaru, slot: 5 }), 409);

  // Ubah data tanpa pindah, lalu pindah dengan catatan libur ikut dibuang
  const ubahNama = await kirim("PUT", `/api/admin/jadwal-kuliah/${jadwalId}`, laboran, { ...kuliahBaru, dosen: "Dosen Pengganti" });
  periksa("Mengganti dosen tanpa memindahkan kuliah", ubahNama.status === 200 && ubahNama.data.data.dosen === "Dosen Pengganti", ubahNama.status, `dosen: ${ubahNama.data.data?.dosen}`);
  await kirim("POST", "/api/admin/libur", laboran, liburBody);
  const pindah = await kirim("PUT", `/api/admin/jadwal-kuliah/${jadwalId}`, laboran, { ...kuliahBaru, hari: 2, slot: 7 });
  periksa("Memindahkan kuliah ke Selasa Jam 7", pindah.status === 200 && pindah.data.data.hari === 2 && pindah.data.data.slot === 7, pindah.status, `hari ${pindah.data.data?.hari}, slot ${pindah.data.data?.slot}`);
  const sisaLibur = (await db.query("SELECT COUNT(*) AS n FROM libur_kuliah WHERE jadwal_id = ?").get(jadwalId)) as { n: number };
  periksa("Catatan libur lama ikut dibuang saat pindah", sisaLibur.n === 0, 200, `sisa catatan libur: ${sisaLibur.n}`);
  harapStatus("Slot lama (Senin Jam 7) bisa dibooking lagi", await kirim("POST", "/api/bookings", naufal, booking(7)).then((r) => { if (r.data.booking?.id) bookingIds.push(r.data.booking.id); return r; }), 201);
  harapStatus("Mengubah kuliah yang tidak ada", await kirim("PUT", "/api/admin/jadwal-kuliah/99999", laboran, kuliahBaru), 404);

  // Setelah booking dibatalkan, slotnya bisa diisi kuliah baru
  await kirim("DELETE", `/api/bookings/${b2.data.booking.id}`, naufal);
  const k2 = await kirim("POST", "/api/admin/jadwal-kuliah", laboran, { ...kuliahBaru, slot: 5, mata_kuliah: "Kuliah Uji Dua" });
  if (k2.data.data?.id) kuliahIds.push(k2.data.data.id);
  harapStatus("Menambah kuliah di slot yang bookingnya sudah dibatalkan", k2, 201);

  // Hapus
  harapStatus("Mahasiswa menghapus kuliah", await kirim("DELETE", `/api/admin/jadwal-kuliah/${jadwalId}`, naufal), 403);
  harapStatus("Laboran menghapus kuliah", await kirim("DELETE", `/api/admin/jadwal-kuliah/${jadwalId}`, laboran), 200);
  harapStatus("Menghapus kuliah yang sudah terhapus", await kirim("DELETE", `/api/admin/jadwal-kuliah/${jadwalId}`, laboran), 404);
  harapStatus("Nomor bukan angka", await kirim("DELETE", "/api/admin/jadwal-kuliah/abc", laboran), 422);
} finally {
  for (const id of bookingIds) await db.query("DELETE FROM bookings WHERE id = ?").run(id);
  for (const id of kuliahIds) await db.query("DELETE FROM jadwal_kuliah WHERE id = ?").run(id);
  console.log(`\n(${bookingIds.length} booking dan ${kuliahIds.length} kuliah uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
