import { db } from "../db/connection";
import { MAKS_PANJANG_PASSWORD, MIN_PANJANG_PASSWORD } from "../config/aturan";
import type { Pengguna } from "./auth";
import { tolak, type Gagal, type HasilData } from "./hasil";

const KOLOM_AMAN = "id, username, nama, peran, aktif"; // sengaja tanpa password_hash

// Daftar akun, bisa dicari berdasarkan NIM atau nama
export function daftarAkun(cari?: string) {
  const kata = (cari ?? "").trim();
  if (!kata) return db.query(`SELECT ${KOLOM_AMAN} FROM users ORDER BY peran DESC, username`).all();

  const pola = `%${kata}%`;
  return db
    .query(`SELECT ${KOLOM_AMAN} FROM users WHERE username LIKE ? OR nama LIKE ? ORDER BY peran DESC, username`)
    .all(pola, pola);
}

function periksaPassword(password: string): Gagal | null {
  if (password.length < MIN_PANJANG_PASSWORD) return tolak(400, `Password minimal ${MIN_PANJANG_PASSWORD} karakter`);
  if (password.length > MAKS_PANJANG_PASSWORD) return tolak(400, `Password maksimal ${MAKS_PANJANG_PASSWORD} karakter`);
  return null;
}

// Hanya akun mahasiswa yang dikelola lewat fitur ini. Akun laboran dilindungi
// supaya laboran tidak bisa mengunci dirinya sendiri atau mengubah laboran lain.
function ambilMahasiswa(id: number): { akun: { id: number; nama: string } } | { gagal: Gagal } {
  const akun = db.query("SELECT id, nama, peran FROM users WHERE id = ?").get(id) as
    | { id: number; nama: string; peran: string }
    | null;
  if (!akun) return { gagal: tolak(404, "Akun tidak ditemukan") };
  if (akun.peran !== "mahasiswa") return { gagal: tolak(403, "Akun laboran tidak dikelola lewat fitur ini") };
  return { akun };
}

export async function tambahAkun(d: { username: string; nama: string; password: string }): Promise<HasilData> {
  const username = d.username.trim();
  const nama = d.nama.trim();

  if (!/^[0-9]{6,20}$/.test(username)) return tolak(400, "NIM harus berupa angka, 6 sampai 20 digit");
  if (!nama) return tolak(400, "Nama wajib diisi");
  if (nama.length > 100) return tolak(400, "Nama maksimal 100 karakter");
  const salahPassword = periksaPassword(d.password);
  if (salahPassword) return salahPassword;

  if (db.query("SELECT 1 FROM users WHERE username = ?").get(username)) return tolak(409, "NIM itu sudah terdaftar");

  const hash = await Bun.password.hash(d.password);
  const data = db
    .query(`INSERT INTO users (username, nama, password_hash, peran) VALUES (?, ?, ?, 'mahasiswa') RETURNING ${KOLOM_AMAN}`)
    .get(username, nama, hash);
  return { ok: true, data };
}

export function ubahNamaAkun(id: number, namaBaru: string): HasilData {
  const cek = ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const nama = namaBaru.trim();
  if (!nama) return tolak(400, "Nama wajib diisi");
  if (nama.length > 100) return tolak(400, "Nama maksimal 100 karakter");

  const data = db.query(`UPDATE users SET nama = ? WHERE id = ? RETURNING ${KOLOM_AMAN}`).get(nama, id);
  return { ok: true, data };
}

export async function resetPassword(id: number, passwordBaru: string): Promise<HasilData> {
  const cek = ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const salahPassword = periksaPassword(passwordBaru);
  if (salahPassword) return salahPassword;

  const hash = await Bun.password.hash(passwordBaru);
  db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, id);
  return { ok: true, data: { id } };
}

// Menonaktifkan akun: tidak bisa login lagi, tapi riwayatnya tetap utuh
export function aturAktif(id: number, aktif: boolean): HasilData {
  const cek = ambilMahasiswa(id);
  if ("gagal" in cek) return cek.gagal;

  const data = db.query(`UPDATE users SET aktif = ? WHERE id = ? RETURNING ${KOLOM_AMAN}`).get(aktif ? 1 : 0, id);
  return { ok: true, data };
}

// Mengubah password milik sendiri (semua peran)
export async function ubahPasswordSendiri(pengguna: Pengguna, lama: string, baru: string): Promise<HasilData> {
  const user = db.query("SELECT password_hash FROM users WHERE id = ?").get(pengguna.id) as { password_hash: string } | null;
  if (!user) return tolak(404, "Akun tidak ditemukan");

  if (!(await Bun.password.verify(lama, user.password_hash))) return tolak(400, "Password lama salah");

  const salahPassword = periksaPassword(baru);
  if (salahPassword) return salahPassword;
  if (baru === lama) return tolak(400, "Password baru harus berbeda dari password lama");

  const hash = await Bun.password.hash(baru);
  db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, pengguna.id);
  return { ok: true, data: { id: pengguna.id } };
}
