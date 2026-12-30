import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { authRoutes } from "./routes/auth";
import { adminRoutes } from "./routes/admin";
import { labsRoutes } from "./routes/labs";
import { slotsRoutes } from "./routes/slots";
import { jadwalRoutes } from "./routes/jadwal";
import { bookingRoutes } from "./routes/bookings";
import { barangRoutes } from "./routes/barang";
import { peminjamanRoutes } from "./routes/peminjaman";
import { adminPeminjamanRoutes } from "./routes/admin_peminjaman";
import { adminJadwalRoutes } from "./routes/admin_jadwal";
import { adminBarangRoutes } from "./routes/admin_barang";
import { adminAkunRoutes } from "./routes/admin_akun";
import { akunRoutes } from "./routes/akun";
import { adminLabRoutes } from "./routes/admin_lab";

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((u) => u.trim()).filter(Boolean)
  : true;

const app = new Elysia()
  .use(cors({ origin: allowedOrigins }))

  // Penanganan kesalahan terpusat: jawaban selalu berbentuk JSON yang rapi
  .onError({ as: "global" }, ({ code, error, set }) => {
    if (code === "VALIDATION") {
      set.status = 422;
      return { error: "Data yang dikirim tidak lengkap atau tidak valid" };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { error: "Alamat tidak ditemukan" };
    }
    console.error(error);
    set.status = 500;
    return { error: "Terjadi kesalahan pada server" };
  })

  .get("/", () => ({ app: "SIMLAB API", status: "ok" }))
  .use(authRoutes)
  .use(adminRoutes)
  .use(labsRoutes)
  .use(slotsRoutes)
  .use(jadwalRoutes)
  .use(bookingRoutes)
  .use(barangRoutes)
  .use(peminjamanRoutes)
  .use(adminPeminjamanRoutes)
  .use(adminJadwalRoutes)
  .use(adminLabRoutes)
  .use(adminBarangRoutes)
  .use(adminAkunRoutes)
  .use(akunRoutes);

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port);
  console.log(`Server jalan di http://localhost:${app.server?.port}`);
}

export default app;
