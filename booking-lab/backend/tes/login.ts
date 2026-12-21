// Skrip uji coba login. Jalankan saat server sedang menyala (di terminal lain).
const BASE = "http://localhost:3000";

async function coba(judul: string, username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data: any = await res.json();
  console.log(`\n== ${judul}`);
  console.log("Status:", res.status);
  // Token panjang, cukup tampilkan sebagian
  if (data.token) data.token = data.token.slice(0, 25) + "...";
  console.log(data);
  return res;
}

await coba("Mahasiswa, password benar", "452024611110", "Simlab#110");
await coba("Mahasiswa, password salah", "452024611110", "salah");
await coba("Username tidak ada", "999999", "apa-saja");

// Ambil tiket laboran, lalu pakai untuk memanggil /api/auth/saya
const login = await fetch(`${BASE}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: "laboran", password: "Laboran#2026" }),
});
const { token } = (await login.json()) as { token: string };

const saya = await fetch(`${BASE}/api/auth/saya`, {
  headers: { Authorization: `Bearer ${token}` },
});
console.log("\n== Cek /api/auth/saya dengan tiket laboran");
console.log("Status:", saya.status);
console.log(await saya.json());

const tanpa = await fetch(`${BASE}/api/auth/saya`);
console.log("\n== Cek /api/auth/saya tanpa tiket");
console.log("Status:", tanpa.status);
console.log(await tanpa.json());
