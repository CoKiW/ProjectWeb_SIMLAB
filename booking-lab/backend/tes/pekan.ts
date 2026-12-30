// Skrip uji jadwal satu pekan. Jalankan saat server sedang menyala.
import { db } from "../src/db/connection";

const BASE = "http://localhost:3000";

async function ambilTiket(username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return ((await res.json()) as { token: string }).token;
}

async function ambilPekan(tiket: string, tanggal?: string) {
  const q = tanggal ? `&tanggal=${tanggal}` : "";
  const res = await fetch(`${BASE}/api/jadwal/pekan?lab_id=1${q}`, {
    headers: { Authorization: `Bearer ${tiket}` },
  });
  return { status: res.status, data: (await res.json()) as any };
}

// Mencetak jadwal seperti tabel di foto: baris = hari, kolom = jam ke-1 sampai 7
function cetak(data: any) {
  console.log(`\nPekan ${data.awal_pekan} sampai ${data.akhir_pekan}  (${data.lab.nama})`);
  console.log("Hari / Tanggal".padEnd(22) + [1, 2, 3, 4, 5, 6, 7].map((n) => `Jam ${n}`.padEnd(15)).join(""));
  for (const h of data.hari) {
    const sel = (slot: number) => {
      const k = h.kuliah.find((x: any) => x.slot === slot);
      if (k) return k.libur ? "LIBUR" : k.mata_kuliah.slice(0, 13);
      const b = h.booking.find((x: any) => slot >= x.slot_mulai && slot <= x.slot_selesai);
      if (b) return b.milik_saya ? `SAYA(${b.status})`.slice(0, 13) : "DIPESAN";
      return h.tersedia ? "kosong" : "x";
    };
    const baris = [1, 2, 3, 4, 5, 6, 7].map((n) => sel(n).padEnd(15)).join("");
    console.log(`${h.nama_hari} ${h.tanggal}`.padEnd(22) + baris);
  }
}

const mahasiswa = await ambilTiket("452024611110", "Simlab#110");
const mahasiswa2 = await ambilTiket("452024612345", "Simlab#345");
const laboran = await ambilTiket("laboran", "Laboran#2026");

// 1) Jadwal apa adanya
const awal = await ambilPekan(mahasiswa);
console.log("Status:", awal.status);
cetak(awal.data);

// 2) Data uji sementara: libur Senin Jam 1, booking milik Naufal (Selasa Jam 7)
//    dan booking milik Asep (Kamis Jam 4 sampai 5). Semua dihapus lagi di akhir.
const senin = awal.data.hari.find((h: any) => h.hari === 1);
const selasa = awal.data.hari.find((h: any) => h.hari === 2);
const kamis = awal.data.hari.find((h: any) => h.hari === 4);
const jadwalSenin1 = (await db.query("SELECT id FROM jadwal_kuliah WHERE lab_id = 1 AND hari = 1 AND slot = 1").get()) as { id: number };

const liburId = (await db
  .query("INSERT INTO libur_kuliah (jadwal_id, tanggal, keterangan) VALUES (?, ?, ?) RETURNING id")
  .get(jadwalSenin1.id, senin.tanggal, "Dosen sakit (data uji)")) as { id: number };
const tambahBooking = db.query(
  "INSERT INTO bookings (user_id, lab_id, keperluan, tanggal, slot_mulai, slot_selesai, status) VALUES (?, 1, ?, ?, ?, ?, ?) RETURNING id"
);
const b1 = (await tambahBooking.get(1, "Rapat himpunan", selasa.tanggal, 7, 7, "menunggu")) as { id: number };
const b2 = (await tambahBooking.get(2, "Belajar kelompok", kamis.tanggal, 4, 5, "disetujui")) as { id: number };

try {
  const sebagaiNaufal = await ambilPekan(mahasiswa);
  console.log("\n=== Dilihat oleh Naufal (mahasiswa) ===");
  cetak(sebagaiNaufal.data);
  const bookingAsepDiMataNaufal = sebagaiNaufal.data.hari.find((h: any) => h.hari === 4).booking[0];
  console.log("\nBooking Asep di mata Naufal (nama tidak boleh muncul):", bookingAsepDiMataNaufal);

  const sebagaiLaboran = await ambilPekan(laboran);
  const bookingAsepDiMataLaboran = sebagaiLaboran.data.hari.find((h: any) => h.hari === 4).booking[0];
  console.log("Booking Asep di mata laboran (nama terlihat):", bookingAsepDiMataLaboran);

  // 3) Penanganan salah input
  const tanpa = await fetch(`${BASE}/api/jadwal/pekan?lab_id=1`);
  console.log("\nTanpa tiket:", tanpa.status);
  console.log("Tanggal ngawur:", (await ambilPekan(mahasiswa, "2026-13-45")).status);
  console.log("Lab tidak ada:", (await fetch(`${BASE}/api/jadwal/pekan?lab_id=99`, { headers: { Authorization: `Bearer ${mahasiswa2}` } })).status);
} finally {
  await db.query("DELETE FROM libur_kuliah WHERE id = ?").run(liburId.id);
  await db.query("DELETE FROM bookings WHERE id IN (?, ?)").run(b1.id, b2.id);
  console.log("\n(Data uji sementara sudah dihapus lagi)");
}
