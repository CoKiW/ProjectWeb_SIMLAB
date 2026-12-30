import { db } from "../db/connection";
import { tolak, type HasilData } from "./hasil";

type DataBarang = { nama: string; kategori?: string; stok_total: number; lab_id?: number };

function periksaIsian(d: DataBarang) {
  const nama = d.nama.trim();
  if (!nama) return tolak(400, "Nama barang wajib diisi");
  if (nama.length > 100) return tolak(400, "Nama barang maksimal 100 karakter");
  if ((d.kategori ?? "").length > 50) return tolak(400, "Kategori maksimal 50 karakter");
  if (d.stok_total < 0) return tolak(400, "Stok tidak boleh negatif");
  if (d.stok_total > 10000) return tolak(400, "Stok maksimal 10000");
  return null;
}

async function namaSudahDipakai(nama: string, abaikanId = 0): Promise<boolean> {
  return !!(await db.query("SELECT 1 FROM barang WHERE LOWER(nama) = LOWER(?) AND id != ?").get(nama.trim(), abaikanId));
}

export async function tambahBarang(d: DataBarang): Promise<HasilData> {
  const salah = periksaIsian(d);
  if (salah) return salah;
  if (await namaSudahDipakai(d.nama)) return tolak(409, "Nama barang itu sudah ada");
  if (d.lab_id !== undefined && !(await db.query("SELECT 1 FROM labs WHERE id = ?").get(d.lab_id)))
    return tolak(404, "Lab tidak ditemukan");

  const data = await db
    .query("INSERT INTO barang (lab_id, nama, kategori, stok_total) VALUES (?, ?, ?, ?) RETURNING *")
    .get(d.lab_id ?? null, d.nama.trim(), (d.kategori ?? "").trim(), d.stok_total);
  return { ok: true, data };
}

export async function ubahBarang(id: number, d: DataBarang): Promise<HasilData> {
  const lama = (await db.query("SELECT id, kategori FROM barang WHERE id = ?").get(id)) as { id: number; kategori: string } | null;
  if (!lama) return tolak(404, "Barang tidak ditemukan");

  const salah = periksaIsian(d);
  if (salah) return salah;
  if (await namaSudahDipakai(d.nama, id)) return tolak(409, "Nama barang itu sudah ada");

  // Stok total tidak boleh lebih kecil dari yang sedang diajukan atau dipinjam
  const dipakai = (
    (await db
      .query("SELECT COALESCE(SUM(jumlah), 0) AS n FROM peminjaman_barang WHERE barang_id = ? AND status IN ('menunggu', 'dipinjam')")
      .get(id)) as { n: number }
  ).n;
  if (d.stok_total < dipakai)
    return tolak(409, `Stok total tidak boleh kurang dari ${dipakai} (sedang diajukan atau dipinjam)`);

  const data = await db
    .query("UPDATE barang SET nama = ?, kategori = ?, stok_total = ? WHERE id = ? RETURNING *")
    .get(d.nama.trim(), (d.kategori ?? lama.kategori).trim(), d.stok_total, id);
  return { ok: true, data };
}

// Barang yang punya riwayat peminjaman tidak dihapus supaya riwayatnya tetap utuh
export async function hapusBarang(id: number): Promise<HasilData> {
  if (!(await db.query("SELECT 1 FROM barang WHERE id = ?").get(id))) return tolak(404, "Barang tidak ditemukan");

  const riwayat = (await db.query("SELECT COUNT(*) AS n FROM peminjaman_barang WHERE barang_id = ?").get(id)) as { n: number };
  if (riwayat.n > 0)
    return tolak(409, "Barang ini punya riwayat peminjaman. Ubah stok menjadi 0 kalau sudah tidak dipakai");

  await db.query("DELETE FROM barang WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}
