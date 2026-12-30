import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import {
  ajukanPeminjaman,
  batalkanPeminjaman,
  daftarPeminjamanSaya,
  kembalikanBarang,
} from "../services/barang";
import type { HasilPinjam } from "../services/hasil";
import { keId } from "../utils/angka";

const hanyaMahasiswa = wajibPeran("mahasiswa");

// Mengubah hasil service menjadi jawaban HTTP
function jawab(hasil: HasilPinjam, set: any, pesan: string) {
  if (!hasil.ok) {
    set.status = hasil.status;
    return { error: hasil.error };
  }
  return { pesan, peminjaman: hasil.peminjaman };
}

export const peminjamanRoutes = new Elysia({ prefix: "/api/peminjaman" })
  .use(authPlugin)

  // Ajukan peminjaman barang (hanya mahasiswa)
  .post(
    "/",
    async ({ body, set, pengguna }) => {
      const hasil = await ajukanPeminjaman(pengguna!, body);
      if (hasil.ok) set.status = 201;
      return jawab(hasil, set, "Pengajuan terkirim, menunggu persetujuan laboran");
    },
    {
      beforeHandle: hanyaMahasiswa,
      body: t.Object({ barang_id: t.Integer(), jumlah: t.Integer(), tanggal_kembali: t.String() }),
    }
  )

  // Riwayat peminjaman milik sendiri
  .get("/saya", async ({ pengguna }) => await daftarPeminjamanSaya(pengguna!.id), { beforeHandle: hanyaMahasiswa })

  // Batalkan pengajuan (selama masih menunggu)
  .delete(
    "/:id",
    async ({ params, set, pengguna }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor peminjaman harus berupa angka" };
      }
      return jawab(await batalkanPeminjaman(pengguna!, id), set, "Pengajuan dibatalkan");
    },
    { beforeHandle: hanyaMahasiswa }
  )

  // Kembalikan barang yang sedang dipinjam
  .put(
    "/:id/kembali",
    async ({ params, set, pengguna }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor peminjaman harus berupa angka" };
      }
      return jawab(await kembalikanBarang(pengguna!, id), set, "Barang dikembalikan, terima kasih");
    },
    { beforeHandle: hanyaMahasiswa }
  );
