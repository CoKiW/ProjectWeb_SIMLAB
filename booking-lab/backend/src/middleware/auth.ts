import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { env } from "../config/env";
import { db } from "../db/connection";
import type { Pengguna } from "../services/auth";

// Plugin "pemeriksa gelang": membaca tiket di setiap permintaan dan
// menyediakan data `pengguna` (atau null kalau tidak ada tiket yang sah).
export const authPlugin = new Elysia({ name: "auth-plugin" })
  .use(jwt({ name: "jwt", secret: env.JWT_SECRET, exp: "8h" }))
  .derive({ as: "scoped" }, async ({ jwt, headers }) => {
    const token = (headers.authorization ?? "").replace(/^Bearer\s+/i, "");
    const data = token ? await jwt.verify(token) : false;
    if (!data) return { pengguna: null as Pengguna | null };

    // Cek ulang ke database: akun masih ada dan masih aktif?
    // Peran diambil dari database, bukan dari isi tiket.
    const user = (await db
      .query("SELECT id, username, nama, peran FROM users WHERE id = ? AND aktif = 1")
      .get(Number(data.id))) as Pengguna | null;

    return { pengguna: user };
  });

// Penjaga 1: harus sudah login
export const wajibLogin = ({ pengguna, set }: { pengguna: Pengguna | null; set: any }) => {
  if (!pengguna) {
    set.status = 401;
    return { error: "Perlu login" };
  }
};

// Penjaga 2: harus login DAN perannya sesuai
export const wajibPeran =
  (...perannya: Pengguna["peran"][]) =>
  ({ pengguna, set }: { pengguna: Pengguna | null; set: any }) => {
    if (!pengguna) {
      set.status = 401;
      return { error: "Perlu login" };
    }
    if (!perannya.includes(pengguna.peran)) {
      set.status = 403;
      return { error: "Kamu tidak punya izin untuk ini" };
    }
  };
