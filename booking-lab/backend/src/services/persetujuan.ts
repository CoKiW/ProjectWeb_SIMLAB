import { db } from "../db/connection";
import { hariIni } from "../utils/tanggal";
import { tolak, type Hasil } from "./hasil";

export const STATUS_BOOKING = ["menunggu", "disetujui", "ditolak", "dibatalkan"] as const;

// Daftar booking untuk laboran, bisa difilter menurut status ("semua" = tanpa filter)
export async function daftarBookingAdmin(status: string) {
  const filter = status === "semua" ? "" : "WHERE b.status = ?";
  const parameter = status === "semua" ? [] : [status];

  return await db
    .query(
      `SELECT b.id, b.tanggal, b.slot_mulai, b.slot_selesai, b.keperluan, b.status,
              b.catatan_admin, b.dibuat_pada,
              l.nama AS lab, u.nama AS pemohon, u.username AS nim
       FROM bookings b
       JOIN labs l ON l.id = b.lab_id
       JOIN users u ON u.id = b.user_id
       ${filter}
       ORDER BY b.tanggal, b.slot_mulai, b.id`
    )
    .all(...parameter);
}

// Mengambil booking yang masih menunggu keputusan, atau menjelaskan kenapa tidak bisa diproses
async function ambilYangMenunggu(id: number): Promise<{ booking: { id: number; tanggal: string } } | { gagal: Hasil }> {
  const booking = (await db.query("SELECT id, tanggal, status FROM bookings WHERE id = ?").get(id)) as
    | { id: number; tanggal: string; status: string }
    | null;

  if (!booking) return { gagal: tolak(404, "Booking tidak ditemukan") };
  if (booking.status !== "menunggu")
    return { gagal: tolak(409, `Booking berstatus "${booking.status}", bukan menunggu persetujuan`) };

  return { booking };
}

export async function setujuiBooking(id: number): Promise<Hasil> {
  const cek = await ambilYangMenunggu(id);
  if ("gagal" in cek) return cek.gagal;

  // Booking yang tanggalnya sudah lewat tidak ada gunanya disetujui
  if (cek.booking.tanggal < hariIni()) return tolak(409, "Tanggal booking sudah lewat, tidak bisa disetujui");

  const hasil = await db
    .query("UPDATE bookings SET status = 'disetujui', catatan_admin = '' WHERE id = ? RETURNING *")
    .get(id);
  return { ok: true, booking: hasil };
}

export async function tolakBooking(id: number, alasan: string): Promise<Hasil> {
  const teks = alasan.trim();
  if (!teks) return tolak(400, "Alasan penolakan wajib diisi");
  if (teks.length > 200) return tolak(400, "Alasan maksimal 200 karakter");

  const cek = await ambilYangMenunggu(id);
  if ("gagal" in cek) return cek.gagal;

  const hasil = await db
    .query("UPDATE bookings SET status = 'ditolak', catatan_admin = ? WHERE id = ? RETURNING *")
    .get(teks, id);
  return { ok: true, booking: hasil };
}
