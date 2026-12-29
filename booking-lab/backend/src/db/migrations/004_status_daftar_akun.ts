export default {
  nama: "004_status_daftar_akun",
  sql: `
ALTER TABLE users
ADD COLUMN menunggu_konfirmasi INTEGER NOT NULL DEFAULT 0 CHECK (menunggu_konfirmasi IN (0, 1));
`,
};
