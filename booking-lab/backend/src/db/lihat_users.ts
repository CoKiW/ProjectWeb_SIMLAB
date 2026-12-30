import { db } from "./connection";

// Menampilkan isi tabel users. Password hanya terlihat sebagian dari versi acaknya.
const rows = await db
  .query("SELECT id, username, nama, peran, aktif, substr(password_hash, 1, 25) AS hash_awal FROM users")
  .all();

console.table(rows);
