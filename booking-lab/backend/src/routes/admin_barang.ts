import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import { hapusBarang, tambahBarang, ubahBarang } from "../services/barang_admin";
import { keId } from "../utils/angka";
import { jawabData, nomorSalah } from "../utils/jawab";

const hanyaLaboran = wajibPeran("laboran");

export const adminBarangRoutes = new Elysia({ prefix: "/api/admin/barang" })
  .use(authPlugin)

  .post("/", async ({ body, set }) => jawabData(await tambahBarang(body), set, "Barang ditambahkan", 201), {
    beforeHandle: hanyaLaboran,
    body: t.Object({
      nama: t.String(),
      kategori: t.Optional(t.String()),
      stok_total: t.Integer(),
      lab_id: t.Optional(t.Integer()),
    }),
  })

  .put(
    "/:id",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await ubahBarang(id, body), set, "Barang diubah");
    },
    {
      beforeHandle: hanyaLaboran,
      body: t.Object({ nama: t.String(), kategori: t.Optional(t.String()), stok_total: t.Integer() }),
    }
  )

  .delete(
    "/:id",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) return nomorSalah(set);
      return jawabData(await hapusBarang(id), set, "Barang dihapus");
    },
    { beforeHandle: hanyaLaboran }
  );
