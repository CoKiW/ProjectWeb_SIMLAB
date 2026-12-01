import { Elysia } from "elysia";
import { db } from "../db/connection";

export const labsRoutes = new Elysia({ prefix: "/api/labs" })
  // Daftar semua lab
  .get("/", () => {
    return db.query("SELECT * FROM labs ORDER BY id").all();
  });
