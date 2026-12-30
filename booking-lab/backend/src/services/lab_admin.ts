import { db } from "../db/connection";
import { tolak, type HasilData } from "./hasil";

type DataLab = { nama: string; kapasitas?: number; lokasi?: string };

const MAKS_KAPASITAS = 1000;

function periksaIsian(d: DataLab) {
  const nama = d.nama.trim();
  if (!nama) return tolak(400, "Nama lab wajib diisi");
  if (nama.length > 100) return tolak(400, "Nama lab maksimal 100 karakter");
  if ((d.lokasi ?? "").length > 100) return tolak(400, "Lokasi maksimal 100 karakter");
  if (d.kapasitas !== undefined && (d.kapasitas < 0 || d.kapasitas > MAKS_KAPASITAS))
    return tolak(400, `Kapasitas harus antara 0 sampai ${MAKS_KAPASITAS}`);
  return null;
}

async function namaSudahDipakai(nama: string, abaikanId = 0): Promise<boolean> {
  return !!(await db.query("SELECT 1 FROM labs WHERE LOWER(nama) = LOWER(?) AND id != ?").get(nama.trim(), abaikanId));
}

export async function tambahLab(d: DataLab): Promise<HasilData> {
  const salah = periksaIsian(d);
  if (salah) return salah;
  if (await namaSudahDipakai(d.nama)) return tolak(409, "Nama lab itu sudah dipakai");

  const data = await db
    .query("INSERT INTO labs (nama, kapasitas, lokasi) VALUES (?, ?, ?) RETURNING *")
    .get(d.nama.trim(), d.kapasitas ?? 0, (d.lokasi ?? "").trim());
  return { ok: true, data };
}

// Mengubah nama (dan boleh kapasitas atau lokasi). Isian yang tidak dikirim dibiarkan seperti semula.
export async function ubahLab(id: number, d: DataLab): Promise<HasilData> {
  const lama = (await db.query("SELECT * FROM labs WHERE id = ?").get(id)) as
    | { id: number; kapasitas: number; lokasi: string }
    | null;
  if (!lama) return tolak(404, "Lab tidak ditemukan");

  const salah = periksaIsian(d);
  if (salah) return salah;
  if (await namaSudahDipakai(d.nama, id)) return tolak(409, "Nama lab itu sudah dipakai");

  const data = await db
    .query("UPDATE labs SET nama = ?, kapasitas = ?, lokasi = ? WHERE id = ? RETURNING *")
    .get(d.nama.trim(), d.kapasitas ?? lama.kapasitas, (d.lokasi ?? lama.lokasi).trim(), id);
  return { ok: true, data };
}

// Lab yang sudah punya jadwal kuliah atau riwayat booking tidak dihapus
export async function hapusLab(id: number): Promise<HasilData> {
  if (!(await db.query("SELECT 1 FROM labs WHERE id = ?").get(id))) return tolak(404, "Lab tidak ditemukan");

  const jadwal = ((await db.query("SELECT COUNT(*) AS n FROM jadwal_kuliah WHERE lab_id = ?").get(id)) as { n: number }).n;
  const booking = ((await db.query("SELECT COUNT(*) AS n FROM bookings WHERE lab_id = ?").get(id)) as { n: number }).n;
  if (jadwal > 0 || booking > 0)
    return tolak(409, `Lab ini punya ${jadwal} jadwal kuliah dan ${booking} riwayat booking, jadi tidak bisa dihapus`);

  await db.query("DELETE FROM labs WHERE id = ?").run(id);
  return { ok: true, data: { id } };
}
