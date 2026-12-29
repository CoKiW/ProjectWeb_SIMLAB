import { Elysia, t } from "elysia";
import { authPlugin, wajibLogin } from "../middleware/auth";
import { daftarMandiri } from "../services/akun";
import { cekLogin } from "../services/auth";
import { jawabData } from "../utils/jawab";

export const authRoutes = new Elysia({ prefix: "/api/auth" })
  .use(authPlugin)

  // Login: tukar username + password dengan tiket
  .post(
    "/login",
    async ({ body, jwt, set }) => {
      const hasil = await cekLogin(body.username, body.password);

      if (!hasil.ok) {
        set.status = hasil.status;
        return { error: hasil.error };
      }

      const user = hasil.pengguna;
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

  // Pendaftaran mandiri mahasiswa (menunggu konfirmasi laboran)
  .post(
    "/daftar",
    async ({ body, set }) =>
      jawabData(
        await daftarMandiri(body),
        set,
        "Pengajuan akun berhasil dikirim. Silakan tunggu konfirmasi laboran.",
        201
      ),
    { body: t.Object({ username: t.String(), nama: t.String(), password: t.String() }) }
  )

  // Siapa saya? Hanya untuk yang sudah login
  .get("/saya", ({ pengguna }) => ({ pengguna }), { beforeHandle: wajibLogin });
