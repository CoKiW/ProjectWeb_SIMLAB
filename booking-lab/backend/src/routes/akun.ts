import { Elysia, t } from "elysia";
import { authPlugin, wajibLogin } from "../middleware/auth";
import { ubahPasswordSendiri } from "../services/akun";
import { jawabData } from "../utils/jawab";

export const akunRoutes = new Elysia({ prefix: "/api/akun" })
  .use(authPlugin)

  // Ubah password milik sendiri (semua peran)
  .put(
    "/password",
    async ({ body, set, pengguna }) =>
      jawabData(await ubahPasswordSendiri(pengguna!, body.password_lama, body.password_baru), set, "Password diubah"),
    {
      beforeHandle: wajibLogin,
      body: t.Object({ password_lama: t.String(), password_baru: t.String() }),
    }
  );
