import { db } from "../db/connection";

export type Pengguna = {
  id: number;
  username: string;
  nama: string;
  peran: "mahasiswa" | "laboran";
};

// Memeriksa username dan password. Mengembalikan data pengguna, atau null kalau salah.
export async function cekLogin(username: string, password: string): Promise<Pengguna | null> {
  const user = db
    .query("SELECT id, username, nama, peran, password_hash, aktif FROM users WHERE username = ?")
    .get(username.trim()) as (Pengguna & { password_hash: string; aktif: number }) | null;

  // Username tidak ada atau akun dinonaktifkan: tolak
  if (!user || user.aktif !== 1) return null;

  // Cocokkan password yang diketik dengan versi acak di database
  const cocok = await Bun.password.verify(password, user.password_hash);
  if (!cocok) return null;

  return { id: user.id, username: user.username, nama: user.nama, peran: user.peran };
}
