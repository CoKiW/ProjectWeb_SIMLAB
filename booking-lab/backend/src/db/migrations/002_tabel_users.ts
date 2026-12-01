export default {
  nama: "002_tabel_users",
  sql: `
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  peran TEXT NOT NULL CHECK (peran IN ('mahasiswa', 'laboran')),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0, 1))
);
`,
};
