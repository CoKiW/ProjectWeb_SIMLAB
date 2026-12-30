import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import {
  aturAktif,
  daftarAkun,
  resetPassword,
  setujuiAkun,
  tambahAkun,
  tolakAkun,
  ubahNamaAkun,
} from "../services/akun";
import { keId } from "../utils/angka";
import { jawabData, nomorSalah } from "../utils/jawab";

const hanyaLaboran = wajibPeran("laboran");

export const adminAkunRoutes = new Elysia({ prefix: "/api/admin/akun" })
  .use(authPlugin)

  // Daftar akun, bisa dicari: ?cari=asep
  .get("/", async ({ query }) => await daftarAkun(query.cari), { beforeHandle: hanyaLaboran })

  // Tambah akun mahasiswa (langsung aktif)
  .post(
    "/",
    async ({ body, set }) => jawabData(await tambahAkun(body), set, "Akun ditambahkan", 201),
    {
      beforeHandle: hanyaLaboran,
      body: t.Object({ username: t.String(), nama: t.String(), password: t.String() }),
    }
  )

  // Ubah nama
  .put(
    "/:id",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await ubahNamaAkun(id, body.nama), set, "Nama akun diubah");
    },
    { beforeHandle: hanyaLaboran, body: t.Object({ nama: t.String() }) }
  )

  // Reset password mahasiswa yang lupa
  .put(
    "/:id/reset-password",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await resetPassword(id, body.password_baru), set, "Password direset");
    },
    { beforeHandle: hanyaLaboran, body: t.Object({ password_baru: t.String() }) }
  )

  // Setujui pengajuan akun baru
  .put(
    "/:id/setujui",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await setujuiAkun(id), set, "Pengajuan akun disetujui");
    },
    { beforeHandle: hanyaLaboran }
  )

  // Tolak dan hapus pengajuan akun baru
  .delete(
    "/:id/tolak",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await tolakAkun(id), set, "Pengajuan akun ditolak dan dihapus");
    },
    { beforeHandle: hanyaLaboran }
  )

  // Aktifkan atau nonaktifkan akun
  .put(
    "/:id/aktif",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await aturAktif(id, body.aktif), set, body.aktif ? "Akun diaktifkan" : "Akun dinonaktifkan");
    },
    { beforeHandle: hanyaLaboran, body: t.Object({ aktif: t.Boolean() }) }
  );
