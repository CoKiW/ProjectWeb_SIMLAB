import { Elysia } from "elysia";
import { db } from "../db/connection";
import { authPlugin, wajibLogin } from "../middleware/auth";
import { jadwalPekan } from "../services/jadwal";
import { hariIni, tanggalValid } from "../utils/tanggal";

export const jadwalRoutes = new Elysia({ prefix: "/api/jadwal" })
  .use(authPlugin)

  // Daftar jadwal kuliah mentah satu lab (harus login)
  .get(
    "/",
    async ({ query, set }) => {
      const labId = Number(query.lab_id);

      if (!labId) {
        set.status = 400;
        return { error: "lab_id wajib diisi, contoh: /api/jadwal?lab_id=1" };
      }

      return await db
        .query("SELECT * FROM jadwal_kuliah WHERE lab_id = ? ORDER BY hari, slot")
        .all(labId);
    },
    { beforeHandle: wajibLogin }
  )

  // Jadwal satu pekan: kuliah + libur + booking (harus login)
  .get(
    "/pekan",
    async ({ query, set, pengguna }) => {
      const labId = Number(query.lab_id);
      const tanggal = query.tanggal ?? hariIni();

      if (!labId || !tanggalValid(tanggal)) {
        set.status = 400;
        return { error: "lab_id wajib diisi dan tanggal harus berformat YYYY-MM-DD" };
      }

      const hasil = await jadwalPekan(labId, tanggal, pengguna!);
      if (!hasil) {
        set.status = 404;
        return { error: "Lab tidak ditemukan" };
      }
      return hasil;
    },
    { beforeHandle: wajibLogin }
  );
