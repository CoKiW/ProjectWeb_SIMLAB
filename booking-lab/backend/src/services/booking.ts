import { db } from "../db/connection";
import { HARI_TIDAK_TERSEDIA, MAKS_HARI_KE_DEPAN, MAKS_SLOT_PER_BOOKING } from "../config/aturan";
import { SLOTS } from "../config/slot";
import { hariDariTanggal, hariIni, tambahHari, tanggalValid } from "../utils/tanggal";
import type { Pengguna } from "./auth";

type DataBooking = {
  lab_id: number;
  tanggal: string;
  slot_mulai: number;
  slot_selesai: number;
  keperluan: string;
};

type Hasil = { ok: true; booking: unknown } | { ok: false; status: number; error: string };

const tolak = (status: number, error: string): Hasil => ({ ok: false, status, error });

// Mengajukan booking. Semua pemeriksaan dilakukan berurutan;
// kalau lolos semua, booking disimpan dengan status "menunggu" persetujuan laboran.
export function ajukanBooking(pengguna: Pengguna, data: DataBooking): Hasil {
  const keperluan = data.keperluan.trim();
  const { lab_id, tanggal, slot_mulai, slot_selesai } = data;

  // 1) Pemeriksaan isian
  if (!keperluan) return tolak(400, "Keperluan wajib diisi");
  if (keperluan.length > 200) return tolak(400, "Keperluan maksimal 200 karakter");
  if (!tanggalValid(tanggal)) return tolak(400, "Tanggal harus berformat YYYY-MM-DD");

  if (!db.query("SELECT 1 FROM labs WHERE id = ?").get(lab_id)) return tolak(404, "Lab tidak ditemukan");

  // 2) Pemeriksaan slot
  if (slot_mulai < 1 || slot_selesai > SLOTS.length || slot_mulai > slot_selesai)
    return tolak(400, `Slot harus antara 1 sampai ${SLOTS.length}, dan slot mulai tidak boleh melebihi slot selesai`);
  if (slot_selesai - slot_mulai + 1 > MAKS_SLOT_PER_BOOKING)
    return tolak(400, `Maksimal ${MAKS_SLOT_PER_BOOKING} slot per booking`);

  // 3) Pemeriksaan tanggal
  const hariIniWib = hariIni();
  if (tanggal < hariIniWib) return tolak(400, "Tanggal booking sudah lewat");
  if (tanggal > tambahHari(hariIniWib, MAKS_HARI_KE_DEPAN))
    return tolak(400, `Booking maksimal ${MAKS_HARI_KE_DEPAN} hari ke depan`);

  const hari = hariDariTanggal(tanggal);
  if (HARI_TIDAK_TERSEDIA.includes(hari)) return tolak(409, "Lab tidak tersedia pada hari Jumat");

  // 4) Bentrok dengan kuliah? Kuliah yang libur pada tanggal itu diabaikan.
  const kuliah = db
    .query(
      `SELECT j.mata_kuliah, j.slot FROM jadwal_kuliah j
       WHERE j.lab_id = ? AND j.hari = ? AND j.slot BETWEEN ? AND ?
         AND NOT EXISTS (
           SELECT 1 FROM libur_kuliah l WHERE l.jadwal_id = j.id AND l.tanggal = ?
         )
       ORDER BY j.slot`
    )
    .get(lab_id, hari, slot_mulai, slot_selesai, tanggal) as { mata_kuliah: string; slot: number } | null;

  if (kuliah) return tolak(409, `Lab dipakai kuliah ${kuliah.mata_kuliah} (Jam ${kuliah.slot})`);

  // 5) Bentrok dengan booking lain yang masih memegang slot?
  const bentrok = db
    .query(
      `SELECT 1 FROM bookings
       WHERE lab_id = ? AND tanggal = ? AND status IN ('menunggu', 'disetujui')
         AND ? <= slot_selesai AND ? >= slot_mulai`
    )
    .get(lab_id, tanggal, slot_mulai, slot_selesai);

  if (bentrok) return tolak(409, "Slot itu sudah dipesan atau sedang menunggu persetujuan");

  // 6) Lolos semua: simpan
  const booking = db
    .query(
      `INSERT INTO bookings (user_id, lab_id, keperluan, tanggal, slot_mulai, slot_selesai)
       VALUES (?, ?, ?, ?, ?, ?) RETURNING *`
    )
    .get(pengguna.id, lab_id, keperluan, tanggal, slot_mulai, slot_selesai);

  return { ok: true, booking };
}


// Daftar booking milik satu pengguna, yang terbaru di atas
export function daftarBookingSaya(penggunaId: number) {
  return db
    .query(
      `SELECT b.id, b.tanggal, b.slot_mulai, b.slot_selesai, b.keperluan, b.status,
              b.catatan_admin, b.dibuat_pada, l.nama AS lab
       FROM bookings b JOIN labs l ON l.id = b.lab_id
       WHERE b.user_id = ?
       ORDER BY b.tanggal DESC, b.slot_mulai`
    )
    .all(penggunaId);
}

// Membatalkan booking milik sendiri. Slot langsung terlepas untuk orang lain.
export function batalkanBooking(pengguna: Pengguna, id: number): Hasil {
  // Booking milik orang lain diperlakukan seolah-olah tidak ada
  const booking = db
    .query("SELECT id, status FROM bookings WHERE id = ? AND user_id = ?")
    .get(id, pengguna.id) as { id: number; status: string } | null;

  if (!booking) return tolak(404, "Booking tidak ditemukan");

  if (booking.status !== "menunggu" && booking.status !== "disetujui")
    return tolak(409, `Booking berstatus "${booking.status}", tidak bisa dibatalkan`);

  const hasil = db
    .query("UPDATE bookings SET status = 'dibatalkan' WHERE id = ? RETURNING *")
    .get(id);

  return { ok: true, booking: hasil };
}
