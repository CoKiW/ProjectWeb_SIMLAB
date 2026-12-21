import { Elysia } from "elysia";
import { db } from "../db/connection";
import { authPlugin, wajibLogin } from "../middleware/auth";

export const jadwalRoutes = new Elysia({ prefix: "/api/jadwal" })
  .use(authPlugin)
  // Jadwal kuliah satu lab (harus login)
  .get(
    "/",
    ({ query, set }) => {
      const labId = Number(query.lab_id);

      if (!labId) {
        set.status = 400;
        return { error: "lab_id wajib diisi, contoh: /api/jadwal?lab_id=1" };
      }

      return db
        .query("SELECT * FROM jadwal_kuliah WHERE lab_id = ? ORDER BY hari, slot")
        .all(labId);
    },
    { beforeHandle: wajibLogin }
  );
