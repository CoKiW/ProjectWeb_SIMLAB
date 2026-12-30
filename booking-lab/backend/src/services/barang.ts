import { db } from "../db/connection";
import { MAKS_HARI_PINJAM } from "../config/aturan";
import { hariIni, tambahHari, tanggalValid } from "../utils/tanggal";
import type { Pengguna } from "./auth";
import { tolak, type HasilPinjam } from "./hasil";

// Stok tersedia = stok total dikurangi yang sedang diajukan atau dipinjam.
// Tidak disimpan sebagai kolom, tapi dihitung setiap kali, jadi angkanya tidak mungkin tidak sinkron.
const STOK_TERSEDIA = `b.stok_total - COALESCE(
  (SELECT SUM(p.jumlah) FROM peminjaman_barang p
   WHERE p.barang_id = b.id AND p.status IN ('menunggu', 'dipinjam')), 0)`;

export async function daftarBarang() {
  return await db
    .query(`SELECT b.id, b.nama, b.kategori, b.stok_total, ${STOK_TERSEDIA} AS stok_tersedia FROM barang b ORDER BY b.nama`)
    .all();
}

type DataPinjam = { barang_id: number; jumlah: number; tanggal_kembali: string };

// Mengajukan peminjaman. Kalau lolos, stok langsung dicadangkan (status "menunggu").
export async function ajukanPeminjaman(pengguna: Pengguna, data: DataPinjam): Promise<HasilPinjam> {
  const { barang_id, jumlah, tanggal_kembali } = data;

  if (jumlah < 1) return tolak(400, "Jumlah minimal 1");
  if (!tanggalValid(tanggal_kembali)) return tolak(400, "Tanggal kembali harus berformat YYYY-MM-DD");

  const hari = hariIni();
  if (tanggal_kembali < hari) return tolak(400, "Tanggal kembali tidak boleh sudah lewat");
  if (tanggal_kembali > tambahHari(hari, MAKS_HARI_PINJAM))
    return tolak(400, `Peminjaman maksimal ${MAKS_HARI_PINJAM} hari`);

  const barang = (await db
    .query(`SELECT b.id, ${STOK_TERSEDIA} AS tersedia FROM barang b WHERE b.id = ?`)
    .get(barang_id)) as { id: number; tersedia: number } | null;

  if (!barang) return tolak(404, "Barang tidak ditemukan");
  if (jumlah > barang.tersedia) return tolak(409, `Stok tidak cukup, tersisa ${barang.tersedia}`);

  const peminjaman = await db
    .query(
      `INSERT INTO peminjaman_barang (user_id, barang_id, jumlah, tanggal_pinjam, tanggal_kembali_rencana)
       VALUES (?, ?, ?, ?, ?) RETURNING *`
    )
    .get(pengguna.id, barang_id, jumlah, hari, tanggal_kembali);

  return { ok: true, peminjaman };
}

// Riwayat peminjaman milik sendiri, lengkap dengan penanda terlambat
export async function daftarPeminjamanSaya(penggunaId: number) {
  const baris = (await db
    .query(
      `SELECT p.id, br.nama AS barang, p.jumlah, p.tanggal_pinjam, p.tanggal_kembali_rencana,
              p.tanggal_kembali_aktual, p.status, p.catatan_admin
       FROM peminjaman_barang p JOIN barang br ON br.id = p.barang_id
       WHERE p.user_id = ?
       ORDER BY p.id DESC`
    )
    .all(penggunaId)) as any[];

  const hari = hariIni();
  return baris.map((p) => ({
    ...p,
    terlambat: p.status === "dipinjam" && p.tanggal_kembali_rencana < hari,
  }));
}

// Mengambil peminjaman milik sendiri. Milik orang lain diperlakukan seolah-olah tidak ada.
async function ambilMilikSendiri(pengguna: Pengguna, id: number) {
  return (await db
    .query("SELECT id, status FROM peminjaman_barang WHERE id = ? AND user_id = ?")
    .get(id, pengguna.id)) as { id: number; status: string } | null;
}

// Membatalkan pengajuan, hanya selama belum disetujui
export async function batalkanPeminjaman(pengguna: Pengguna, id: number): Promise<HasilPinjam> {
  const p = await ambilMilikSendiri(pengguna, id);
  if (!p) return tolak(404, "Peminjaman tidak ditemukan");
  if (p.status !== "menunggu") return tolak(409, `Peminjaman berstatus "${p.status}", hanya yang menunggu yang bisa dibatalkan`);

  const hasil = await db.query("UPDATE peminjaman_barang SET status = 'dibatalkan' WHERE id = ? RETURNING *").get(id);
  return { ok: true, peminjaman: hasil };
}

// Mengembalikan barang yang sedang dipinjam. Stok otomatis kembali karena dihitung ulang.
export async function kembalikanBarang(pengguna: Pengguna, id: number): Promise<HasilPinjam> {
  const p = await ambilMilikSendiri(pengguna, id);
  if (!p) return tolak(404, "Peminjaman tidak ditemukan");
  if (p.status !== "dipinjam") return tolak(409, `Peminjaman berstatus "${p.status}", hanya yang sedang dipinjam yang bisa dikembalikan`);

  const hasil = await db
    .query("UPDATE peminjaman_barang SET status = 'dikembalikan', tanggal_kembali_aktual = ? WHERE id = ? RETURNING *")
    .get(hariIni(), id);
  return { ok: true, peminjaman: hasil };
}
