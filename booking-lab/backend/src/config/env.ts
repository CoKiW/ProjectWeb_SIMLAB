// Membaca pengaturan rahasia dari file .env
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET belum diatur di file .env (minimal 32 karakter)");
}

export const env = {
  JWT_SECRET,
};
