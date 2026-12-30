import { db } from "../connection";

// Akun contoh. Password ditulis di sini hanya untuk data awal;
// yang disimpan ke database adalah versi acaknya (hash).
const AKUN = [
  { username: "452024611110", nama: "Naufal Razzaq Mu'afa", password: "Simlab#110", peran: "mahasiswa" },
  { username: "452024612345", nama: "Asep Susesep", password: "Simlab#345", peran: "mahasiswa" },
  { username: "laboran", nama: "Laboran Lab TI", password: "Laboran#2026", peran: "laboran" },
];

export default async function seedUsers() {
  // Isi hanya kalau tabel users masih kosong, supaya tidak dobel
  if (await db.query("SELECT 1 FROM users LIMIT 1").get()) {
    console.log("Dilewati: akun sudah terisi");
    return;
  }

  const tambah = db.query(
    "INSERT INTO users (username, nama, password_hash, peran) VALUES (?, ?, ?, ?)"
  );

  for (const a of AKUN) {
    // Bun.password.hash mengacak password dengan algoritma yang aman
    const hash = await Bun.password.hash(a.password);
    await tambah.run(a.username, a.nama, hash, a.peran);
  }

  console.log("Seeder akun selesai:", AKUN.length, "akun");
}
