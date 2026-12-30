import { Elysia, t } from "elysia";
import { authPlugin, wajibPeran } from "../middleware/auth";
import { STATUS_BOOKING, daftarBookingAdmin, setujuiBooking, tolakBooking } from "../services/persetujuan";
import { keId } from "../utils/angka";

const hanyaLaboran = wajibPeran("laboran");

export const adminRoutes = new Elysia({ prefix: "/api/admin" })
  .use(authPlugin)

  // Sementara untuk mencoba penjaga peran
  .get("/ping", ({ pengguna }) => ({ pesan: `Halo ${pengguna?.nama}, kamu laboran` }), {
    beforeHandle: hanyaLaboran,
  })

  // Daftar booking. Bawaan: yang menunggu persetujuan. Pilihan: ?status=semua
  .get(
    "/bookings",
    async ({ query, set }) => {
      const status = query.status ?? "menunggu";

      if (status !== "semua" && !(STATUS_BOOKING as readonly string[]).includes(status)) {
        set.status = 400;
        return { error: `Status harus salah satu dari: ${STATUS_BOOKING.join(", ")}, semua` };
      }
      return await daftarBookingAdmin(status);
    },
    { beforeHandle: hanyaLaboran }
  )

  // Setujui booking
  .put(
    "/bookings/:id/setujui",
    async ({ params, set }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor booking harus berupa angka" };
      }

      const hasil = await setujuiBooking(id);
      if (!hasil.ok) {
        set.status = hasil.status;
        return { error: hasil.error };
      }
      return { pesan: "Booking disetujui", booking: hasil.booking };
    },
    { beforeHandle: hanyaLaboran }
  )

  // Tolak booking (alasan wajib)
  .put(
    "/bookings/:id/tolak",
    async ({ params, body, set }) => {
      const id = keId(params.id);
      if (!id) {
        set.status = 422;
        return { error: "Nomor booking harus berupa angka" };
      }

      const hasil = await tolakBooking(id, body.alasan);
      if (!hasil.ok) {
        set.status = hasil.status;
        return { error: hasil.error };
      }
      return { pesan: "Booking ditolak", booking: hasil.booking };
    },
    { beforeHandle: hanyaLaboran, body: t.Object({ alasan: t.String() }) }
  );
