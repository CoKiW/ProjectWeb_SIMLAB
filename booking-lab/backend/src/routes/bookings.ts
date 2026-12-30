import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import { ajukanBooking, batalkanBooking, daftarBookingSaya } from "../services/booking";

export const bookingRoutes = new Elysia({ prefix: "/api/bookings" })
  .use(authPlugin)

  // Ajukan booking lab (hanya mahasiswa)
  .post(
    "/",
    async ({ body, set, pengguna }) => {
      const hasil = await ajukanBooking(pengguna!, body);

      if (!hasil.ok) {
        set.status = hasil.status;
        return { error: hasil.error };
      }

      set.status = 201;
      return { pesan: "Pengajuan terkirim, menunggu persetujuan laboran", booking: hasil.booking };
    },
    {
      beforeHandle: wajibPeran("mahasiswa"),
      body: t.Object({
        lab_id: t.Integer(),
        tanggal: t.String(),
        slot_mulai: t.Integer(),
        slot_selesai: t.Integer(),
        keperluan: t.String(),
      }),
    }
  )

  // Riwayat booking milik sendiri
  .get("/saya", async ({ pengguna }) => await daftarBookingSaya(pengguna!.id), {
    beforeHandle: wajibPeran("mahasiswa"),
  })

  // Batalkan booking milik sendiri
  .delete(
    "/:id",
    async ({ params, set, pengguna }) => {
      // Nomor di alamat selalu datang sebagai teks, jadi diperiksa dan diubah jadi angka di sini
      const id = Number(params.id);
      if (!Number.isInteger(id) || id < 1) {
        set.status = 422;
        return { error: "Nomor booking harus berupa angka" };
      }

      const hasil = await batalkanBooking(pengguna!, id);

      if (!hasil.ok) {
        set.status = hasil.status;
        return { error: hasil.error };
      }
      return { pesan: "Booking dibatalkan", booking: hasil.booking };
    },
    { beforeHandle: wajibPeran("mahasiswa") }
  );
