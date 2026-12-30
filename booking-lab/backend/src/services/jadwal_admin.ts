import { db } from "../db/connection";
import { SLOTS } from "../config/slot";
import { NAMA_HARI, hariDariTanggal, hariIni, tanggalValid } from "../utils/tanggal";
import type { Pengguna } from "./auth";
import { tolak, type HasilData } from "./hasil";

export type DataKuliah = {
  lab_id: number;
  hari: number;
  slot: number;
  mata_kuliah: string;
  kelas?: string;
  dosen?: string;
  semester?: number | null;
};

// Memeriksa isian kuliah. Mengembalikan pesan kesalahan, atau null kalau isiannya benar.
async function periksaIsian(d: DataKuliah) {
  if (d.hari < 1 || d.hari > 7) return tolak(400, "Hari harus 1 (Senin) sampai 7 (Minggu)");
  if (d.slot < 1 || d.slot > SLOTS.length) return tolak(400, `Slot harus 1 sampai ${SLOTS.length}`);
  if (!d.mata_kuliah.trim()) return tolak(400, "Nama mata kuliah wajib diisi");
  if (d.mata_kuliah.trim().length > 100) return tolak(400, "Nama mata kuliah maksimal 100 karakter");
  if ((d.kelas ?? "").length > 30) return tolak(400, "Kelas maksimal 30 karakter");
  if ((d.dosen ?? "").length > 100) return tolak(400, "Nama dosen maksimal 100 karakter");
  if (
    d.semester !== undefined &&
    d.semester !== null &&
    (!Number.isInteger(d.semester) || d.semester < 1 || d.semester > 14)
  )
    return tolak(400, "Semester harus bilangan bulat 1 sampai 14");
  if (!(await db.query("SELECT 1 FROM labs WHERE id = ?").get(d.lab_id))) return tolak(404, "Lab tidak ditemukan");
  return null;
}

// Booking aktif di tanggal mendatang yang jatuh pada hari + slot ini
async function bookingAktifDiSlot(labId: number, hari: number, slot: number) {
  const baris = (await db
    .query(
      `SELECT id, tanggal FROM bookings
       WHERE lab_id = ? AND status IN ('menunggu', 'disetujui') AND tanggal >= ?
         AND ? BETWEEN slot_mulai AND slot_selesai
       ORDER BY tanggal`
    )
    .all(labId, hariIni(), slot)) as { id: number; tanggal: string }[];
  return baris.filter((b) => hariDariTanggal(b.tanggal) === hari);
}

// Pemeriksaan "tempat tujuan": belum ada kuliah lain, dan tidak menabrak booking aktif
async function periksaTempat(d: DataKuliah, abaikanId = 0) {
  const sudahAda = (await db
    .query("SELECT mata_kuliah FROM jadwal_kuliah WHERE lab_id = ? AND hari = ? AND slot = ? AND id != ?")
    .get(d.lab_id, d.hari, d.slot, abaikanId)) as { mata_kuliah: string } | null;
  if (sudahAda) return tolak(409, `Slot itu sudah berisi kuliah ${sudahAda.mata_kuliah}`);

  const booking = await bookingAktifDiSlot(d.lab_id, d.hari, d.slot);
  const pertama = booking[0];
  if (pertama)
    return tolak(
      409,
      `Ada ${booking.length} booking aktif di slot ini pada tanggal mendatang (mulai ${pertama.tanggal}), batalkan atau tolak dulu`
    );
  return null;
}

export async function tambahKuliah(d: DataKuliah): Promise<HasilData> {
  const salah = (await periksaIsian(d)) ?? (await periksaTempat(d));
  if (salah) return salah;

  const data = await db
    .query(
      `INSERT INTO jadwal_kuliah (lab_id, hari, slot, mata_kuliah, kelas, dosen, semester)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`
    )
    .get(d.lab_id, d.hari, d.slot, d.mata_kuliah.trim(), (d.kelas ?? "").trim(), (d.dosen ?? "").trim(), d.semester ?? null);
  return { ok: true, data };
}

export async function ubahKuliah(id: number, d: DataKuliah): Promise<HasilData> {
  const lama = (await db.query("SELECT * FROM jadwal_kuliah WHERE id = ?").get(id)) as
    | { id: number; lab_id: number; hari: number; slot: number }
    | null;
  if (!lama) return tolak(404, "Jadwal kuliah tidak ditemukan");

  const salah = await periksaIsian(d);
  if (salah) return salah;

  // Pemeriksaan tempat hanya perlu kalau kuliahnya pindah (lab, hari, atau slot berubah)
  const pindah = lama.lab_id !== d.lab_id || lama.hari !== d.hari || lama.slot !== d.slot;
  if (pindah) {
    const salahTempat = await periksaTempat(d, id);
    if (salahTempat) return salahTempat;
  }

  const ubah = db.transaction(async () => {
    // Catatan libur menempel pada hari dan tanggal lama, jadi dibuang kalau kuliahnya pindah
    if (pindah) await db.query("DELETE FROM libur_kuliah WHERE jadwal_id = ?").run(id);
    return await db
      .query(
        `UPDATE jadwal_kuliah SET lab_id = ?, hari = ?, slot = ?, mata_kuliah = ?, kelas = ?, dosen = ?, semester = ?
         WHERE id = ? RETURNING *`
      )
      .get(d.lab_id, d.hari, d.slot, d.mata_kuliah.trim(), (d.kelas ?? "").trim(), (d.dosen ?? "").trim(), d.semester ?? null, id);
  });
  return { ok: true, data: await ubah() };
}

// Menghapus kuliah. Catatan liburnya ikut terhapus otomatis (ON DELETE CASCADE).
export async function hapusKuliah(id: number): Promise<HasilData> {
  const hasil = await db.query("DELETE FROM jadwal_kuliah WHERE id = ?").run(id);
  if (!hasil.changes) return tolak(404, "Jadwal kuliah tidak ditemukan");
  return { ok: true, data: { id } };
}

// ---------- Libur ----------

export async function tandaiLibur(laboran: Pengguna, data: { jadwal_id: number; tanggal: string; keterangan?: string }): Promise<HasilData> {
  const kuliah = (await db.query("SELECT id, hari, mata_kuliah FROM jadwal_kuliah WHERE id = ?").get(data.jadwal_id)) as
    | { id: number; hari: number; mata_kuliah: string }
    | null;
  if (!kuliah) return tolak(404, "Jadwal kuliah tidak ditemukan");

  if (!tanggalValid(data.tanggal)) return tolak(400, "Tanggal harus berformat YYYY-MM-DD");
  if (data.tanggal < hariIni()) return tolak(400, "Tanggal libur tidak boleh sudah lewat");

  const hariTanggal = hariDariTanggal(data.tanggal);
  if (hariTanggal !== kuliah.hari)
    return tolak(400, `Tanggal itu hari ${NAMA_HARI[hariTanggal]}, sedangkan kuliah ${kuliah.mata_kuliah} berlangsung hari ${NAMA_HARI[kuliah.hari]}`);

  const keterangan = (data.keterangan ?? "").trim();
  if (keterangan.length > 200) return tolak(400, "Keterangan maksimal 200 karakter");

  const sudah = await db.query("SELECT 1 FROM libur_kuliah WHERE jadwal_id = ? AND tanggal = ?").get(kuliah.id, data.tanggal);
  if (sudah) return tolak(409, "Kuliah ini sudah ditandai libur pada tanggal tersebut");

  const libur = await db
    .query("INSERT INTO libur_kuliah (jadwal_id, tanggal, keterangan, dicatat_oleh) VALUES (?, ?, ?, ?) RETURNING *")
    .get(kuliah.id, data.tanggal, keterangan, laboran.nama);
  return { ok: true, data: libur };
}

// Membatalkan libur. Ditolak kalau slot itu sudah dibooking karena kuliahnya libur.
export async function batalkanLibur(id: number): Promise<HasilData> {
  const libur = (await db
    .query(
      `SELECT l.id, l.tanggal, j.lab_id, j.slot FROM libur_kuliah l
       JOIN jadwal_kuliah j ON j.id = l.jadwal_id WHERE l.id = ?`
    )
    .get(id)) as { id: number; tanggal: string; lab_id: number; slot: number } | null;
  if (!libur) return tolak(404, "Catatan libur tidak ditemukan");

  const dipesan = await db
    .query(
      `SELECT 1 FROM bookings
       WHERE lab_id = ? AND tanggal = ? AND status IN ('menunggu', 'disetujui') AND ? BETWEEN slot_mulai AND slot_selesai`
    )
    .get(libur.lab_id, libur.tanggal, libur.slot);
  if (dipesan) return tolak(409, "Slot ini sudah dibooking karena kuliahnya libur, batalkan atau tolak bookingnya dulu");

  await db.query("DELETE FROM libur_kuliah WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}
