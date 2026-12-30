import { db } from "../db/connection";
import { MAKS_PANJANG_PASSWORD, MIN_PANJANG_PASSWORD } from "../config/aturan";
import type { Pengguna } from "./auth";
import { tolak, type Gagal, type HasilData } from "./hasil";

const KOLOM_AMAN = "id, username, nama, peran, aktif, menunggu_konfirmasi"; // sengaja tanpa password_hash

// Daftar akun (pengajuan menunggu diletakkan paling atas), bisa dicari berdasarkan NIM atau nama
export async function daftarAkun(cari?: string) {
  const kata = (cari ?? "").trim();
  if (!kata) {
    return await db
      .query(`SELECT ${KOLOM_AMAN} FROM users ORDER BY menunggu_konfirmasi DESC, peran DESC, username`)
      .all();
  }

  const pola = `%${kata}%`;
  return await db
    .query(
      `SELECT ${KOLOM_AMAN} FROM users
       WHERE username LIKE ? OR nama LIKE ?
       ORDER BY menunggu_konfirmasi DESC, peran DESC, username`
    )
    .all(pola, pola);
}

function periksaPassword(password: string): Gagal | null {
  if (password.length < MIN_PANJANG_PASSWORD) return tolak(400, `Password minimal ${MIN_PANJANG_PASSWORD} karakter`);
  if (password.length > MAKS_PANJANG_PASSWORD) return tolak(400, `Password maksimal ${MAKS_PANJANG_PASSWORD} karakter`);
  return null;
}

function periksaIsianAkun(username: string, nama: string, password: string): Gagal | null {
  if (!/^[0-9]{6,20}$/.test(username)) return tolak(400, "NIM harus berupa angka, 6 sampai 20 digit");
  if (!nama) return tolak(400, "Nama wajib diisi");
  if (nama.length > 100) return tolak(400, "Nama maksimal 100 karakter");
  return periksaPassword(password);
}

// Hanya akun mahasiswa yang dikelola lewat fitur ini. Akun laboran dilindungi
// supaya laboran tidak bisa mengunci dirinya sendiri atau mengubah laboran lain.
async function ambilMahasiswa(id: number): Promise<{ akun: { id: number; nama: string } } | { gagal: Gagal }> {
  const akun = (await db.query("SELECT id, nama, peran FROM users WHERE id = ?").get(id)) as
    | { id: number; nama: string; peran: string }
    | null;
  if (!akun) return { gagal: tolak(404, "Akun tidak ditemukan") };
  if (akun.peran !== "mahasiswa") return { gagal: tolak(403, "Akun laboran tidak dikelola lewat fitur ini") };
  return { akun };
}

// Pengajuan pendaftaran akun mandiri oleh mahasiswa (wajib dikonfirmasi laboran)
export async function daftarMandiri(d: { username: string; nama: string; password: string }): Promise<HasilData> {
  const username = d.username.trim();
  const nama = d.nama.trim();

  const salah = periksaIsianAkun(username, nama, d.password);
  if (salah) return salah;

  const ada = (await db
    .query("SELECT aktif, menunggu_konfirmasi FROM users WHERE username = ?")
    .get(username)) as { aktif: number; menunggu_konfirmasi: number } | null;

  if (ada) {
    if (ada.menunggu_konfirmasi === 1) {
      return tolak(409, "NIM ini sudah diajukan dan sedang menunggu konfirmasi laboran");
    }
    if (ada.aktif === 0) {
      return tolak(409, "NIM ini sudah terdaftar namun akunnya sedang nonaktif. Hubungi laboran");
    }
    return tolak(409, "NIM itu sudah terdaftar");
  }

  const hash = await Bun.password.hash(d.password);
  try {
    // Peran, aktif, dan menunggu_konfirmasi dipaksa di server (tidak pernah diambil dari body)
    const data = await db
      .query(
        `INSERT INTO users (username, nama, password_hash, peran, aktif, menunggu_konfirmasi)
         VALUES (?, ?, ?, 'mahasiswa', 0, 1) RETURNING ${KOLOM_AMAN}`
      )
      .get(username, nama, hash);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return tolak(409, "NIM itu sudah terdaftar");
    }
    throw err;
  }
}

// Tambah akun mahasiswa langsung oleh laboran (langsung aktif)
export async function tambahAkun(d: { username: string; nama: string; password: string }): Promise<HasilData> {
  const username = d.username.trim();
  const nama = d.nama.trim();

  const salah = periksaIsianAkun(username, nama, d.password);
  if (salah) return salah;

  if (await db.query("SELECT 1 FROM users WHERE username = ?").get(username)) return tolak(409, "NIM itu sudah terdaftar");

  const hash = await Bun.password.hash(d.password);
  const data = await db
    .query(
      `INSERT INTO users (username, nama, password_hash, peran, aktif, menunggu_konfirmasi)
       VALUES (?, ?, ?, 'mahasiswa', 1, 0) RETURNING ${KOLOM_AMAN}`
    )
    .get(username, nama, hash);
  return { ok: true, data };
}

export async function ubahNamaAkun(id: number, namaBaru: string): Promise<HasilData> {
  const cek = await ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const nama = namaBaru.trim();
  if (!nama) return tolak(400, "Nama wajib diisi");
  if (nama.length > 100) return tolak(400, "Nama maksimal 100 karakter");

  const data = await db.query(`UPDATE users SET nama = ? WHERE id = ? RETURNING ${KOLOM_AMAN}`).get(nama, id);
  return { ok: true, data };
}

export async function resetPassword(id: number, passwordBaru: string): Promise<HasilData> {
  const cek = await ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const salahPassword = periksaPassword(passwordBaru);
  if (salahPassword) return salahPassword;

  const hash = await Bun.password.hash(passwordBaru);
  await db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, id);
  return { ok: true, data: { id } };
}

// Menyetujui pengajuan akun baru
export async function setujuiAkun(id: number): Promise<HasilData> {
  const cek = await ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const status = (await db
    .query("SELECT menunggu_konfirmasi FROM users WHERE id = ?")
    .get(id)) as { menunggu_konfirmasi: number } | null;
  if (!status) return tolak(404, "Akun tidak ditemukan");
  if (status.menunggu_konfirmasi !== 1) return tolak(409, "Akun ini tidak sedang menunggu konfirmasi");

  const data = await db
    .query(`UPDATE users SET aktif = 1, menunggu_konfirmasi = 0 WHERE id = ? RETURNING ${KOLOM_AMAN}`)
    .get(id);
  return { ok: true, data };
}

// Menolak dan menghapus pengajuan akun baru (hanya yang belum pernah aktif/punya riwayat)
export async function tolakAkun(id: number): Promise<HasilData> {
  const cek = await ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const status = (await db
    .query("SELECT aktif, menunggu_konfirmasi FROM users WHERE id = ?")
    .get(id)) as { aktif: number; menunggu_konfirmasi: number } | null;
  if (!status) return tolak(404, "Akun tidak ditemukan");
  if (status.menunggu_konfirmasi !== 1 || status.aktif !== 0) {
    return tolak(409, "Hanya pengajuan akun yang sedang menunggu konfirmasi yang dapat ditolak");
  }

  try {
    const hasil = await db.query("DELETE FROM users WHERE id = ? AND menunggu_konfirmasi = 1 AND aktif = 0").run(id);
    if (!hasil.changes) return tolak(409, "Pengajuan akun tidak dapat dihapus");
    return { ok: true, data: { id } };
  } catch {
    return tolak(409, "Pengajuan akun tidak dapat dihapus karena memiliki data terkait");
  }
}

// Menonaktifkan atau mengaktifkan akun: riwayat tetap utuh
export async function aturAktif(id: number, aktif: boolean): Promise<HasilData> {
  const cek = await ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const data = await db
    .query(`UPDATE users SET aktif = ?, menunggu_konfirmasi = 0 WHERE id = ? RETURNING ${KOLOM_AMAN}`)
    .get(aktif ? 1 : 0, id);
  return { ok: true, data };
}

// Mengubah password milik sendiri (semua peran)
export async function ubahPasswordSendiri(pengguna: Pengguna, lama: string, baru: string): Promise<HasilData> {
  const user = (await db.query("SELECT password_hash FROM users WHERE id = ?").get(pengguna.id)) as
    | { password_hash: string }
    | null;
  if (!user) return tolak(404, "Akun tidak ditemukan");

  if (!(await Bun.password.verify(lama, user.password_hash))) return tolak(400, "Password lama salah");

  const salahPassword = periksaPassword(baru);
  if (salahPassword) return salahPassword;
  if (baru === lama) return tolak(400, "Password baru harus berbeda dari password lama");

  const hash = await Bun.password.hash(baru);
  await db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, pengguna.id);
  return { ok: true, data: { id: pengguna.id } };
}
