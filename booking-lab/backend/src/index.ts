import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { db } from "./db";
import { SLOTS } from "./util";

const app = new Elysia()
  .use(cors())
  .get("/", () => ({ app: "SIMLAB API", status: "ok" }))

  // Jendela 1: daftar lab
  .get("/api/labs", () => {
    return db.query("SELECT * FROM labs ORDER BY id").all();
  })

  // Jendela 2: daftar slot jam
  .get("/api/slots", () => SLOTS)

  // Jendela 3: jadwal kuliah satu lab
  .get("/api/jadwal", ({ query, set }) => {
    const labId = Number(query.lab_id);

    if (!labId) {
      set.status = 400;
      return { error: "lab_id wajib diisi, contoh: /api/jadwal?lab_id=1" };
    }

    return db
      .query("SELECT * FROM jadwal_kuliah WHERE lab_id = ? ORDER BY hari, slot")
      .all(labId);
  })

  .listen(3000);

console.log(`Server jalan di http://localhost:${app.server?.port}`);
