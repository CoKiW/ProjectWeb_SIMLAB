import { Elysia } from "elysia";
import { db } from "../db/connection";

export const jadwalRoutes = new Elysia({ prefix: "/api/jadwal" })
  // Jadwal kuliah satu lab
  .get("/", ({ query, set }) => {
    const labId = Number(query.lab_id);

    if (!labId) {
      set.status = 400;
      return { error: "lab_id wajib diisi, contoh: /api/jadwal?lab_id=1" };
    }

    return db
      .query("SELECT * FROM jadwal_kuliah WHERE lab_id = ? ORDER BY hari, slot")
      .all(labId);
  });
