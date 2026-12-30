import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import type { HasilData } from "../services/hasil";
import { batalkanLibur, hapusKuliah, tambahKuliah, tandaiLibur, ubahKuliah } from "../services/jadwal_admin";
import { keId } from "../utils/angka";

const hanyaLaboran = wajibPeran("laboran");

const bentukKuliah = t.Object({
  lab_id: t.Integer(),
  hari: t.Integer(),
  slot: t.Integer(),
  mata_kuliah: t.String(),
  kelas: t.Optional(t.String()),
  dosen: t.Optional(t.String()),
  semester: t.Optional(t.Union([t.Number(), t.Null()])),
});

function jawab(hasil: HasilData, set: any, pesan: string, kodeBerhasil = 200) {
  if (!hasil.ok) {
    set.status = hasil.status;
    return { error: hasil.error };
  }
  set.status = kodeBerhasil;
  return { pesan, data: hasil.data };
}

const idSalah = (set: any) => {
  set.status = 422;
  return { error: "Nomor harus berupa angka" };
};

export const adminJadwalRoutes = new Elysia({ prefix: "/api/admin" })
  .use(authPlugin)

  // ---- Jadwal kuliah ----
  .post("/jadwal-kuliah", async ({ body, set }) => jawab(await tambahKuliah(body), set, "Jadwal kuliah ditambahkan", 201), {
    beforeHandle: hanyaLaboran,
    body: bentukKuliah,
  })

  .put(
    "/jadwal-kuliah/:id",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) return idSalah(set);
      return jawab(await ubahKuliah(id, body), set, "Jadwal kuliah diubah");
    },
    { beforeHandle: hanyaLaboran, body: bentukKuliah }
  )

  .delete(
    "/jadwal-kuliah/:id",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) return idSalah(set);
      return jawab(await hapusKuliah(id), set, "Jadwal kuliah dihapus");
    },
    { beforeHandle: hanyaLaboran }
  )

  // ---- Libur kuliah ----
  .post(
    "/libur",
    async ({ body, set, pengguna }) => jawab(await tandaiLibur(pengguna!, body), set, "Kuliah ditandai libur", 201),
    {
      beforeHandle: hanyaLaboran,
      body: t.Object({ jadwal_id: t.Integer(), tanggal: t.String(), keterangan: t.Optional(t.String()) }),
    }
  )

  .delete(
    "/libur/:id",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) return idSalah(set);
      return jawab(await batalkanLibur(id), set, "Libur dibatalkan");
    },
    { beforeHandle: hanyaLaboran }
  );
