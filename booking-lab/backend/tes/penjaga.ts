// Skrip uji penjaga login dan peran. Jalankan saat server sedang menyala.
const BASE = "http://localhost:3000";

async function ambilTiket(username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = (await res.json()) as { token: string };
  return data.token;
}

async function coba(judul: string, path: string, tiket?: string, harapan?: number) {
  const res = await fetch(`${BASE}${path}`, {
    headers: tiket ? { Authorization: `Bearer ${tiket}` } : {},
  });
  const hasil = await res.json();
  const tanda = harapan === undefined ? "" : res.status === harapan ? "  [OK]" : `  [SALAH, harusnya ${harapan}]`;
  console.log(`\n== ${judul}\nStatus: ${res.status}${tanda}`);
  console.log(hasil);
}

const mahasiswa = await ambilTiket("452024611110", "Simlab#110");
const laboran = await ambilTiket("laboran", "Laboran#2026");

await coba("Daftar lab tanpa tiket", "/api/labs", undefined, 401);
await coba("Daftar lab dengan tiket palsu", "/api/labs", "abc.def.ghi", 401);
await coba("Daftar lab sebagai mahasiswa", "/api/labs", mahasiswa, 200);
await coba("Area laboran sebagai mahasiswa", "/api/admin/ping", mahasiswa, 403);
await coba("Area laboran sebagai laboran", "/api/admin/ping", laboran, 200);
await coba("Area laboran tanpa tiket", "/api/admin/ping", undefined, 401);
