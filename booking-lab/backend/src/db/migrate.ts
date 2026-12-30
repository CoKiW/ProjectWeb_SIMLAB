import { db } from "./connection";
import tabelAwal from "./migrations/001_tabel_awal";
import tabelUsers from "./migrations/002_tabel_users";
import bookingPakaiUser from "./migrations/003_booking_pakai_user";
import statusDaftarAkun from "./migrations/004_status_daftar_akun";

// Daftar migrasi, dijalankan berurutan. Migrasi baru tinggal ditambahkan di sini.
const daftarMigrasi = [tabelAwal, tabelUsers, bookingPakaiUser, statusDaftarAkun];

// Tabel pencatat: migrasi mana saja yang sudah pernah dijalankan
await db.exec(`
CREATE TABLE IF NOT EXISTS migrasi (
  nama TEXT PRIMARY KEY,
  dijalankan_pada TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

for (const m of daftarMigrasi) {
  const sudah = await db.query("SELECT 1 FROM migrasi WHERE nama = ?").get(m.nama);
  if (sudah) {
    console.log("Dilewati (sudah pernah dijalankan):", m.nama);
    continue;
  }
  await db.transaction(async () => {
    await db.exec(m.sql);
    await db.query("INSERT INTO migrasi (nama) VALUES (?)").run(m.nama);
  })();
  console.log("Dijalankan:", m.nama);
}

console.log("Migrasi selesai");
