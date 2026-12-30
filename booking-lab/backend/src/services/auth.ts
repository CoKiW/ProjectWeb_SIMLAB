import { db } from "../db/connection";

export type Pengguna = {
  id: number;
  username: string;
  nama: string;
  peran: "mahasiswa" | "laboran";
};

export type HasilLogin =
  | { ok: true; pengguna: Pengguna }
  | { ok: false; status: 401 | 403; error: string };

// Memeriksa username dan password. Password dicek dulu agar status akun
// tidak bocor ke pihak yang salah menebak password.
export async function cekLogin(username: string, password: string): Promise<HasilLogin> {
  const user = (await db
    .query(
      "SELECT id, username, nama, peran, password_hash, aktif, menunggu_konfirmasi FROM users WHERE username = ?"
    )
    .get(username.trim())) as
    | (Pengguna & { password_hash: string; aktif: number; menunggu_konfirmasi: number })
    | null;

  if (!user) return { ok: false, status: 401, error: "Username atau password salah" };

  // Cocokkan password yang diketik dengan versi hash di database
  const cocok = await Bun.password.verify(password, user.password_hash);
  if (!cocok) return { ok: false, status: 401, error: "Username atau password salah" };

  if (user.menunggu_konfirmasi === 1) {
    return { ok: false, status: 403, error: "Akun masih menunggu konfirmasi laboran" };
  }
  if (user.aktif !== 1) {
    return { ok: false, status: 403, error: "Akun dinonaktifkan. Hubungi laboran" };
  }

  return {
    ok: true,
    pengguna: { id: user.id, username: user.username, nama: user.nama, peran: user.peran },
  };
}
