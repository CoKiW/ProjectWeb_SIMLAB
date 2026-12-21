import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { env } from "../config/env";
import { cekLogin } from "../services/auth";

export const authRoutes = new Elysia({ prefix: "/api/auth" })
  // "Mesin pembuat dan pemeriksa tiket" (token), berlaku 8 jam
  .use(jwt({ name: "jwt", secret: env.JWT_SECRET, exp: "8h" }))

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

  // Siapa saya? Periksa tiket yang dikirim lewat header Authorization
  .get("/saya", async ({ jwt, headers, set }) => {
    const token = (headers.authorization ?? "").replace(/^Bearer\s+/i, "");
    const data = token ? await jwt.verify(token) : false;

    if (!data) {
      set.status = 401;
      return { error: "Belum login atau tiket sudah tidak berlaku" };
    }

    return { pengguna: data };
  });
