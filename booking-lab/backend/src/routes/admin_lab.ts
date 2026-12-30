import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import { hapusLab, tambahLab, ubahLab } from "../services/lab_admin";
import { keId } from "../utils/angka";
import { jawabData, nomorSalah } from "../utils/jawab";

const hanyaLaboran = wajibPeran("laboran");

const bentukLab = t.Object({
  nama: t.String(),
  kapasitas: t.Optional(t.Integer()),
  lokasi: t.Optional(t.String()),
});

export const adminLabRoutes = new Elysia({ prefix: "/api/admin/labs" })
  .use(authPlugin)

  .post("/", async ({ body, set }) => jawabData(await tambahLab(body), set, "Lab ditambahkan", 201), {
    beforeHandle: hanyaLaboran,
    body: bentukLab,
  })

  // Ubah nama lab (kapasitas dan lokasi boleh ikut diubah)
  .put(
    "/:id",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await ubahLab(id, body), set, "Lab diubah");
    },
    { beforeHandle: hanyaLaboran, body: bentukLab }
  )

  .delete(
    "/:id",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await hapusLab(id), set, "Lab dihapus");
    },
    { beforeHandle: hanyaLaboran }
  );
