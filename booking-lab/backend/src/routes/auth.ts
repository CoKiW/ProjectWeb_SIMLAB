import { Elysia, t } from "elysia";
import { authPlugin, wajibLogin } from "../middleware/auth";
import { cekLogin } from "../services/auth";

export const authRoutes = new Elysia({ prefix: "/api/auth" })
  .use(authPlugin)

  // Login: tukar username + password dengan tiket
  .post(
    "/login",
    async ({ body, jwt, set }) => {
      const user = await cekLogin(body.username, body.password);

      if (!user) {
        set.status = 401;
        return { error: "Username atau password salah" };
      }

      const token = await jwt.sign({
        id: user.id,
        username: user.username,
        nama: user.nama,
        peran: user.peran,
      });

      return { token, pengguna: user };
    },
    { body: t.Object({ username: t.String(), password: t.String() }) }
  )

  // Siapa saya? Hanya untuk yang sudah login
  .get("/saya", ({ pengguna }) => ({ pengguna }), { beforeHandle: wajibLogin });
