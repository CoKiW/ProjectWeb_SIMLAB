// Skrip uji kelola lab (tambah, ubah nama, hapus) oleh laboran. Jalankan saat server sedang menyala.
import { db } from "../src/db/connection";
import { hariDariTanggal, hariIni, tambahHari } from "../src/utils/tanggal";

const BASE = "http://localhost:3000";

async function ambilTiket(username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return ((await res.json()) as { token: string }).token;
}

async function kirim(metode: string, path: string, tiket?: string, body?: object) {
  const res = await fetch(`${BASE}${path}`, {
    method: metode,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(tiket ? { Authorization: `Bearer ${tiket}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as any };
}

let salah = 0;
function periksa(judul: string, benar: boolean, status: number, catatan = "") {
  if (!benar) salah++;
  console.log(`\n${benar ? "[OK]    " : "[SALAH] "}${judul}\n  Status ${status}${catatan ? ": " + catatan : ""}`);
}
const harapStatus = (judul: string, r: { status: number; data: any }, harapan: number) =>
  periksa(judul, r.status === harapan, r.status, r.data?.error ?? r.data?.pesan ?? (harapan !== r.status ? `(harusnya ${harapan})` : ""));

function senenBerikut() {
  let t = tambahHari(hariIni(), 1);
  while (hariDariTanggal(t) !== 1) t = tambahHari(t, 1);
  return t;
}

const naufal = await ambilTiket("452024611110", "Simlab#110");
const laboran = await ambilTiket("laboran", "Laboran#2026");

const labAsli = (await kirim("GET", "/api/labs", naufal)).data as any[];
const lab2 = labAsli.find((l) => l.nama.includes("(329)"));
const namaLab2Asli: string = lab2.nama;
const labUjiIds: number[] = [];

try {
  periksa("Daftar lab hasil data awal", labAsli.length === 3, 200, labAsli.map((l) => l.nama).join(" | "));

  // ---- Tambah ----
  const baru = { nama: "Lab Uji Satu", kapasitas: 30, lokasi: "Gedung Uji" };
  harapStatus("Mahasiswa menambah lab", await kirim("POST", "/api/admin/labs", naufal, baru), 403);
  harapStatus("Tambah lab tanpa tiket", await kirim("POST", "/api/admin/labs", undefined, baru), 401);
  harapStatus("Nama lab kosong", await kirim("POST", "/api/admin/labs", laboran, { ...baru, nama: "  " }), 400);
  harapStatus("Nama lab terlalu panjang", await kirim("POST", "/api/admin/labs", laboran, { ...baru, nama: "x".repeat(101) }), 400);
  harapStatus("Kapasitas negatif", await kirim("POST", "/api/admin/labs", laboran, { ...baru, kapasitas: -1 }), 400);
  harapStatus("Kapasitas terlalu besar", await kirim("POST", "/api/admin/labs", laboran, { ...baru, kapasitas: 5000 }), 400);
  harapStatus("Kapasitas pecahan", await kirim("POST", "/api/admin/labs", laboran, { ...baru, kapasitas: 2.5 }), 422);
  harapStatus("Nama lab sudah dipakai (huruf besar kecil beda)", await kirim("POST", "/api/admin/labs", laboran, { ...baru, nama: "lab ti lantai 1 (121)" }), 409);

  const l1 = await kirim("POST", "/api/admin/labs", laboran, baru);
  if (l1.data.data?.id) labUjiIds.push(l1.data.data.id);
  periksa("Laboran menambah lab", l1.status === 201 && l1.data.data.kapasitas === 30, l1.status, `${l1.data.data?.nama}, kapasitas ${l1.data.data?.kapasitas}`);
  const daftar = await kirim("GET", "/api/labs", naufal);
  periksa("Lab baru tampil di daftar yang dilihat mahasiswa", daftar.data.length === 4, daftar.status, `${daftar.data.length} lab`);

  // ---- Ubah nama ----
  const id = l1.data.data.id;
  harapStatus("Mahasiswa mengubah nama lab", await kirim("PUT", `/api/admin/labs/${id}`, naufal, { nama: "Peretas" }), 403);
  harapStatus("Nama baru kosong", await kirim("PUT", `/api/admin/labs/${id}`, laboran, { nama: "" }), 400);
  const ganti = await kirim("PUT", `/api/admin/labs/${id}`, laboran, { nama: "Lab Uji Satu Baru", kapasitas: 35 });
  periksa("Laboran mengganti nama dan kapasitas", ganti.status === 200 && ganti.data.data.nama === "Lab Uji Satu Baru" && ganti.data.data.kapasitas === 35,
    ganti.status, `nama ${ganti.data.data?.nama}, kapasitas ${ganti.data.data?.kapasitas}`);
  const hanyaNama = await kirim("PUT", `/api/admin/labs/${id}`, laboran, { nama: "Lab Uji Satu Terbaru" });
  periksa("Mengubah nama saja, kapasitas dan lokasi tetap", hanyaNama.data.data.kapasitas === 35 && hanyaNama.data.data.lokasi === "Gedung Uji",
    hanyaNama.status, `kapasitas ${hanyaNama.data.data?.kapasitas}, lokasi ${hanyaNama.data.data?.lokasi}`);
  const pekan = await kirim("GET", `/api/jadwal/pekan?lab_id=${id}`, naufal);
  periksa("Nama baru langsung tampil di jadwal pekan", pekan.data.lab?.nama === "Lab Uji Satu Terbaru", pekan.status, `lab: ${pekan.data.lab?.nama}`);
  harapStatus("Nama sama dengan lab lain", await kirim("PUT", `/api/admin/labs/${id}`, laboran, { nama: namaLab2Asli }), 409);
  harapStatus("Nama sama dengan dirinya sendiri (hanya huruf berbeda)", await kirim("PUT", `/api/admin/labs/${id}`, laboran, { nama: "LAB UJI SATU TERBARU" }), 200);
  harapStatus("Mengubah lab yang tidak ada", await kirim("PUT", "/api/admin/labs/99999", laboran, { nama: "x" }), 404);
  harapStatus("Nomor lab bukan angka", await kirim("PUT", "/api/admin/labs/abc", laboran, { nama: "x" }), 422);

  // Mengganti nama lab asli lalu mengembalikannya
  const lab2Baru = await kirim("PUT", `/api/admin/labs/${lab2.id}`, laboran, { nama: "Lab TI Lantai 3 (329) - Renovasi" });
  const daftar2 = await kirim("GET", "/api/labs", naufal);
  periksa("Nama lab asli bisa diganti dan terlihat di daftar", lab2Baru.status === 200 && daftar2.data.some((l: any) => l.nama === "Lab TI Lantai 3 (329) - Renovasi"),
    lab2Baru.status, "diganti lalu akan dikembalikan");

  // ---- Hapus ----
  harapStatus("Mahasiswa menghapus lab", await kirim("DELETE", `/api/admin/labs/${id}`, naufal), 403);
  harapStatus("Menghapus lab yang punya jadwal kuliah", await kirim("DELETE", `/api/admin/labs/${labAsli[0].id}`, laboran), 409);
  const b = await kirim("POST", "/api/bookings", naufal, { lab_id: id, tanggal: senenBerikut(), slot_mulai: 5, slot_selesai: 5, keperluan: "Uji lab baru" });
  harapStatus("Booking di lab baru", b, 201);
  harapStatus("Menghapus lab yang punya riwayat booking", await kirim("DELETE", `/api/admin/labs/${id}`, laboran), 409);

  const l2 = await kirim("POST", "/api/admin/labs", laboran, { nama: "Lab Uji Kosong" });
  if (l2.data.data?.id) labUjiIds.push(l2.data.data.id);
  harapStatus("Menghapus lab yang masih kosong", await kirim("DELETE", `/api/admin/labs/${l2.data.data.id}`, laboran), 200);
  harapStatus("Menghapus lab yang sudah terhapus", await kirim("DELETE", `/api/admin/labs/${l2.data.data.id}`, laboran), 404);
  harapStatus("Nomor lab bukan angka (hapus)", await kirim("DELETE", "/api/admin/labs/abc", laboran), 422);
} finally {
  await kirim("PUT", `/api/admin/labs/${lab2.id}`, laboran, { nama: namaLab2Asli });
    for (const id of labUjiIds) {
      await db.query("DELETE FROM bookings WHERE lab_id = ?").run(id);
      await db.query("DELETE FROM labs WHERE id = ?").run(id);
    }
    const akhir = (await db.query("SELECT nama FROM labs WHERE id = ?").get(lab2.id)) as { nama: string };
  console.log(`\n(lab uji dihapus; nama lab asli dikembalikan: ${akhir.nama})`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
