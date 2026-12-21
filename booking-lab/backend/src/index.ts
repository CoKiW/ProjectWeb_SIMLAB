import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { authRoutes } from "./routes/auth";
import { adminRoutes } from "./routes/admin";
import { labsRoutes } from "./routes/labs";
import { slotsRoutes } from "./routes/slots";
import { jadwalRoutes } from "./routes/jadwal";

const app = new Elysia()
  .use(cors())
  .get("/", () => ({ app: "SIMLAB API", status: "ok" }))
  .use(authRoutes)
  .use(adminRoutes)
  .use(labsRoutes)
  .use(slotsRoutes)
  .use(jadwalRoutes)
  .listen(3000);

console.log(`Server jalan di http://localhost:${app.server?.port}`);
