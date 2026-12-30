import { db } from "../db/connection";
import { hariIni } from "../utils/tanggal";
import { tolak, type HasilPinjam } from "./hasil";

export const STATUS_PEMINJAMAN = ["menunggu", "dipinjam", "ditolak", "dikembalikan", "dibatalkan"] as const;

// Daftar peminjaman untuk laboran, bisa difilter menurut status ("semua" = tanpa filter)
export async function daftarPeminjamanAdmin(status: string) {
  const filter = status === "semua" ? "" : "WHERE p.status = ?";
  const parameter = status === "semua" ? [] : [status];

  const baris = (await db
    .query(
      `SELECT p.id, br.nama AS barang, p.jumlah, p.tanggal_pinjam, p.tanggal_kembali_rencana,
              p.tanggal_kembali_aktual, p.status, p.catatan_admin,
              u.nama AS pemohon, u.username AS nim
       FROM peminjaman_barang p
       JOIN barang br ON br.id = p.barang_id
       JOIN users u ON u.id = p.user_id
       ${filter}
       ORDER BY p.id`
    )
    .all(...parameter)) as any[];

  const hari = hariIni();
  return baris.map((p) => ({
    ...p,
    terlambat: p.status === "dipinjam" && p.tanggal_kembali_rencana < hari,
  }));
}

// Mengambil peminjaman dengan status tertentu, atau menjelaskan kenapa tidak bisa diproses
async function ambilDenganStatus(id: number, statusDiharapkan: string): Promise<
  | { p: { id: number; tanggal_kembali_rencana: string } }
  | { gagal: HasilPinjam }
> {
  const p = (await db.query("SELECT id, status, tanggal_kembali_rencana FROM peminjaman_barang WHERE id = ?").get(id)) as
    | { id: number; status: string; tanggal_kembali_rencana: string }
    | null;

  if (!p) return { gagal: tolak(404, "Peminjaman tidak ditemukan") };
  if (p.status !== statusDiharapkan)
    return { gagal: tolak(409, `Peminjaman berstatus "${p.status}", bukan ${statusDiharapkan}`) };
  return { p };
}

// Menyetujui: barang mulai dipinjam hari ini
export async function setujuiPeminjaman(id: number): Promise<HasilPinjam> {
  const cek = await ambilDenganStatus(id, "menunggu");
  if ("gagal" in cek) return cek.gagal;

  if (cek.p.tanggal_kembali_rencana < hariIni())
    return tolak(409, "Tanggal kembali yang direncanakan sudah lewat, tidak bisa disetujui");

  const hasil = await db
    .query("UPDATE peminjaman_barang SET status = 'dipinjam', tanggal_pinjam = ?, catatan_admin = '' WHERE id = ? RETURNING *")
    .get(hariIni(), id);
  return { ok: true, peminjaman: hasil };
}

// Menolak: stok yang dicadangkan otomatis dilepas karena status tidak lagi dihitung
export async function tolakPeminjaman(id: number, alasan: string): Promise<HasilPinjam> {
  const teks = alasan.trim();
  if (!teks) return tolak(400, "Alasan penolakan wajib diisi");
  if (teks.length > 200) return tolak(400, "Alasan maksimal 200 karakter");

  const cek = await ambilDenganStatus(id, "menunggu");
  if ("gagal" in cek) return cek.gagal;

  const hasil = await db
    .query("UPDATE peminjaman_barang SET status = 'ditolak', catatan_admin = ? WHERE id = ? RETURNING *")
    .get(teks, id);
  return { ok: true, peminjaman: hasil };
}

// Koreksi oleh laboran: barang sudah diterima kembali secara fisik
export async function tandaiDikembalikan(id: number): Promise<HasilPinjam> {
  const cek = await ambilDenganStatus(id, "dipinjam");
  if ("gagal" in cek) return cek.gagal;

  const hasil = await db
    .query("UPDATE peminjaman_barang SET status = 'dikembalikan', tanggal_kembali_aktual = ? WHERE id = ? RETURNING *")
    .get(hariIni(), id);
  return { ok: true, peminjaman: hasil };
}
