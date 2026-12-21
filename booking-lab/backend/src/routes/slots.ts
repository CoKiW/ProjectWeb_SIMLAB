import { Elysia } from "elysia";
import { SLOTS } from "../config/slot";
import { authPlugin, wajibLogin } from "../middleware/auth";

export const slotsRoutes = new Elysia({ prefix: "/api/slots" })
  .use(authPlugin)
  // Daftar slot jam (harus login)
  .get("/", () => SLOTS, { beforeHandle: wajibLogin });
