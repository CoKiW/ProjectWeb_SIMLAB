import { Elysia } from "elysia";
import { SLOTS } from "../config/slot";

export const slotsRoutes = new Elysia({ prefix: "/api/slots" })
  // Daftar slot jam
  .get("/", () => SLOTS);
