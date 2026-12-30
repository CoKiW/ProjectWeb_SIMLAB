import { Elysia } from "elysia";
import { authPlugin, wajibLogin } from "../middleware/auth";
import { daftarBarang } from "../services/barang";

export const barangRoutes = new Elysia({ prefix: "/api/barang" })
  .use(authPlugin)

  // Daftar barang beserta stok tersedia (harus login)
  .get("/", async () => await daftarBarang(), { beforeHandle: wajibLogin });
