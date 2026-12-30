import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import type { HasilPinjam } from "../services/hasil";
import {
  STATUS_PEMINJAMAN,
  daftarPeminjamanAdmin,
  setujuiPeminjaman,
  tandaiDikembalikan,
  tolakPeminjaman,
} from "../services/persetujuan_barang";
import { keId } from "../utils/angka";

const hanyaLaboran = wajibPeran("laboran");

function jawab(hasil: HasilPinjam, set: any, pesan: string) {
  if (!hasil.ok) {
    set.status = hasil.status;
    return { error: hasil.error };
  }
  return { pesan, peminjaman: hasil.peminjaman };
}

export const adminPeminjamanRoutes = new Elysia({ prefix: "/api/admin/peminjaman" })
  .use(authPlugin)

  // Daftar peminjaman. Bawaan: yang menunggu persetujuan. Pilihan: ?status=dipinjam, semua, dst.
  .get(
    "/",
    async ({ query, set }) => {
      const status = query.status ?? "menunggu";

      if (status !== "semua" && !(STATUS_PEMINJAMAN as readonly string[]).includes(status)) {
        set.status = 400;
        return { error: `Status harus salah satu dari: ${STATUS_PEMINJAMAN.join(", ")}, semua` };
      }
      return await daftarPeminjamanAdmin(status);
    },
    { beforeHandle: hanyaLaboran }
  )

  .put(
    "/:id/setujui",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor peminjaman harus berupa angka" };
      }
      return jawab(await setujuiPeminjaman(id), set, "Peminjaman disetujui");
    },
    { beforeHandle: hanyaLaboran }
  )

  .put(
    "/:id/tolak",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor peminjaman harus berupa angka" };
      }
      return jawab(await tolakPeminjaman(id, body.alasan), set, "Peminjaman ditolak");
    },
    { beforeHandle: hanyaLaboran, body: t.Object({ alasan: t.String() }) }
  )

  // Koreksi: tandai barang sudah dikembalikan
  .put(
    "/:id/kembali",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor peminjaman harus berupa angka" };
      }
      return jawab(await tandaiDikembalikan(id), set, "Barang ditandai sudah dikembalikan");
    },
    { beforeHandle: hanyaLaboran }
  );
