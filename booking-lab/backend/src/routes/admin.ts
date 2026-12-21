import { Elysia } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";

// Sementara hanya untuk mencoba penjaga peran. Nanti diisi fitur laboran.
export const adminRoutes = new Elysia({ prefix: "/api/admin" })
  .use(authPlugin)
  .get("/ping", ({ pengguna }) => ({ pesan: `Halo ${pengguna?.nama}, kamu laboran` }), {
    beforeHandle: wajibPeran("laboran"),
  });
