// Membaca pengaturan rahasia dari file .env
const JWT_SECRET = process.env.JWT_SECRET;
const TURSO_DATABASE_URL = process.env.TURSO_DATABASE_URL;
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET belum diatur di file .env (minimal 32 karakter)");
}

if (!TURSO_DATABASE_URL) {
  throw new Error("TURSO_DATABASE_URL belum diatur di file .env");
}

if (!TURSO_DATABASE_URL.startsWith("file:") && !TURSO_AUTH_TOKEN) {
  throw new Error("TURSO_AUTH_TOKEN belum diatur di file .env");
}

export const env = {
  JWT_SECRET,
  TURSO_DATABASE_URL,
  TURSO_AUTH_TOKEN,
};
