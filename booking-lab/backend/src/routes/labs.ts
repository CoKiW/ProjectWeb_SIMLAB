import { Elysia } from "elysia";
import { db } from "../db/connection";
import { authPlugin, wajibLogin } from "../middleware/auth";

export const labsRoutes = new Elysia({ prefix: "/api/labs" })
  .use(authPlugin)
  // Daftar semua lab (harus login)
  .get(
    "/",
    async () => {
      return await db.query("SELECT * FROM labs ORDER BY id").all();
    },
    { beforeHandle: wajibLogin }
  );
