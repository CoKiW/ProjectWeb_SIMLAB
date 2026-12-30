// Skrip uji kelola barang, Kelola Akun, dan ubah password. Jalankan saat server sedang menyala.
import { db } from "../src/db/connection";
import { hariIni, tambahHari } from "../src/utils/tanggal";

const BASE = "http://localhost:3000";

async function masuk(username: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = (await res.json()) as any;
  return { status: res.status, token: data.token as string | undefined };
}
const ambilTiket = async (u: string, p: string) => (await masuk(u, p)).token!;

const barangIds: number[] = [];
let salah = 0;
const NIM_UJI = "452024619999";

async function kirim(metode: string, path: string, tiket?: string, body?: object) {
  const res = await fetch(`${BASE}${path}`, {
    method: metode,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(tiket ? { Authorization: `Bearer ${tiket}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as any };
}

function periksa(judul: string, benar: boolean, status: number, catatan = "") {
  if (!benar) salah++;
  console.log(`\n${benar ? "[OK]    " : "[SALAH] "}${judul}\n  Status ${status}${catatan ? ": " + catatan : ""}`);
}
const harapStatus = (judul: string, r: { status: number; data: any }, harapan: number) =>
  periksa(judul, r.status === harapan, r.status, r.data?.error ?? r.data?.pesan ?? (harapan !== r.status ? `(harusnya ${harapan})` : ""));

const naufal = await ambilTiket("452024611110", "Simlab#110");
const laboran = await ambilTiket("laboran", "Laboran#2026");
await db.query("DELETE FROM users WHERE username = ?").run(NIM_UJI); // sisa uji sebelumnya, kalau ada

try {
  // ================= BARANG =================
  const barangBaru = { nama: "Kabel HDMI Uji", kategori: "Aksesori", stok_total: 8 };
  harapStatus("Mahasiswa menambah barang", await kirim("POST", "/api/admin/barang", naufal, barangBaru), 403);
  harapStatus("Tambah barang tanpa tiket", await kirim("POST", "/api/admin/barang", undefined, barangBaru), 401);
  harapStatus("Nama barang kosong", await kirim("POST", "/api/admin/barang", laboran, { ...barangBaru, nama: "  " }), 400);
  harapStatus("Stok negatif", await kirim("POST", "/api/admin/barang", laboran, { ...barangBaru, stok_total: -1 }), 400);
  harapStatus("Stok pecahan", await kirim("POST", "/api/admin/barang", laboran, { ...barangBaru, stok_total: 1.5 }), 422);
  harapStatus("Lab tidak ada", await kirim("POST", "/api/admin/barang", laboran, { ...barangBaru, lab_id: 99 }), 404);

  const b = await kirim("POST", "/api/admin/barang", laboran, barangBaru);
  if (b.data.data?.id) barangIds.push(b.data.data.id);
  periksa("Laboran menambah barang", b.status === 201 && b.data.data.stok_total === 8, b.status, b.data.pesan ?? b.data.error);
  harapStatus("Nama barang kembar (huruf besar kecil beda)", await kirim("POST", "/api/admin/barang", laboran, { ...barangBaru, nama: "kabel hdmi uji" }), 409);

  const daftar = await kirim("GET", "/api/barang", naufal);
  const baris = daftar.data.find((x: any) => x.id === b.data.data.id);
  periksa("Barang baru tampil di daftar dengan stok tersedia", baris?.stok_tersedia === 8, daftar.status, `${baris?.nama}: tersedia ${baris?.stok_tersedia}`);

  const pinjam = await kirim("POST", "/api/peminjaman", naufal, { barang_id: b.data.data.id, jumlah: 5, tanggal_kembali: tambahHari(hariIni(), 3) });
  harapStatus("Naufal meminjam 5 Kabel HDMI", pinjam, 201);
  harapStatus("Stok total diturunkan di bawah yang dipakai (3 < 5)", await kirim("PUT", `/api/admin/barang/${b.data.data.id}`, laboran, { nama: "Kabel HDMI Uji", stok_total: 3 }), 409);
  const turun = await kirim("PUT", `/api/admin/barang/${b.data.data.id}`, laboran, { nama: "Kabel HDMI Uji 2", stok_total: 5 });
  periksa("Stok diturunkan tepat sebesar yang dipakai, nama diganti", turun.status === 200 && turun.data.data.stok_total === 5 && turun.data.data.nama === "Kabel HDMI Uji 2" && turun.data.data.kategori === "Aksesori",
    turun.status, `nama ${turun.data.data?.nama}, stok ${turun.data.data?.stok_total}, kategori tetap ${turun.data.data?.kategori}`);
  harapStatus("Mengubah barang yang tidak ada", await kirim("PUT", "/api/admin/barang/99999", laboran, { nama: "x", stok_total: 1 }), 404);

  harapStatus("Menghapus barang yang punya riwayat", await kirim("DELETE", `/api/admin/barang/${b.data.data.id}`, laboran), 409);
  const kosong = await kirim("POST", "/api/admin/barang", laboran, { nama: "Barang Tanpa Riwayat Uji", stok_total: 1 });
  if (kosong.data.data?.id) barangIds.push(kosong.data.data.id);
  harapStatus("Mahasiswa menghapus barang", await kirim("DELETE", `/api/admin/barang/${kosong.data.data.id}`, naufal), 403);
  harapStatus("Menghapus barang tanpa riwayat", await kirim("DELETE", `/api/admin/barang/${kosong.data.data.id}`, laboran), 200);
  harapStatus("Menghapus barang yang sudah terhapus", await kirim("DELETE", `/api/admin/barang/${kosong.data.data.id}`, laboran), 404);
  harapStatus("Nomor barang bukan angka", await kirim("DELETE", "/api/admin/barang/abc", laboran), 422);

  // ================= AKUN =================
  harapStatus("Mahasiswa melihat daftar akun", await kirim("GET", "/api/admin/akun", naufal), 403);
  harapStatus("Daftar akun tanpa tiket", await kirim("GET", "/api/admin/akun"), 401);
  const akun = await kirim("GET", "/api/admin/akun", laboran);
  periksa("Laboran melihat daftar akun tanpa password", akun.status === 200 && akun.data.length >= 3 && akun.data.every((x: any) => !("password_hash" in x)),
    akun.status, `${akun.data.length} akun, kolom: ${Object.keys(akun.data[0]).join(", ")}`);
  const cari = await kirim("GET", "/api/admin/akun?cari=asep", laboran);
  periksa("Pencarian akun berdasarkan nama", cari.data.length === 1 && cari.data[0].nama === "Asep Susesep", cari.status, `${cari.data.length} hasil`);
  const cariNim = await kirim("GET", "/api/admin/akun?cari=4520246111", laboran);
  periksa("Pencarian akun berdasarkan NIM", cariNim.data.length >= 1 && cariNim.data[0].username === "452024611110", cariNim.status, `${cariNim.data.length} hasil`);

  const baru = { username: NIM_UJI, nama: "Mahasiswa Uji", password: "Rahasia#99" };
  harapStatus("Mahasiswa menambah akun", await kirim("POST", "/api/admin/akun", naufal, baru), 403);
  harapStatus("NIM bukan angka", await kirim("POST", "/api/admin/akun", laboran, { ...baru, username: "abc 123" }), 400);
  harapStatus("NIM terlalu pendek", await kirim("POST", "/api/admin/akun", laboran, { ...baru, username: "123" }), 400);
  harapStatus("Nama akun kosong", await kirim("POST", "/api/admin/akun", laboran, { ...baru, nama: " " }), 400);
  harapStatus("Password terlalu pendek", await kirim("POST", "/api/admin/akun", laboran, { ...baru, password: "abc123" }), 400);
  harapStatus("NIM sudah terdaftar", await kirim("POST", "/api/admin/akun", laboran, { ...baru, username: "452024611110" }), 409);

  const tambah = await kirim("POST", "/api/admin/akun", laboran, baru);
  periksa("Laboran menambah akun mahasiswa", tambah.status === 201 && tambah.data.data.peran === "mahasiswa" && !("password_hash" in tambah.data.data),
    tambah.status, `${tambah.data.data?.username} (${tambah.data.data?.nama}), peran ${tambah.data.data?.peran}`);
  const idUji = tambah.data.data.id;

  const masukBaru = await masuk(NIM_UJI, "Rahasia#99");
  periksa("Akun baru bisa login", masukBaru.status === 200 && !!masukBaru.token, masukBaru.status);
  harapStatus("Login dengan password salah", { status: (await masuk(NIM_UJI, "salah")).status, data: {} }, 401);

  const ubahNama = await kirim("PUT", `/api/admin/akun/${idUji}`, laboran, { nama: "Mahasiswa Uji Baru" });
  periksa("Laboran mengganti nama akun", ubahNama.status === 200 && ubahNama.data.data.nama === "Mahasiswa Uji Baru", ubahNama.status, `nama: ${ubahNama.data.data?.nama}`);
  const saya = await kirim("GET", "/api/auth/saya", masukBaru.token);
  periksa("Nama baru langsung terlihat tanpa login ulang", saya.data.pengguna?.nama === "Mahasiswa Uji Baru", saya.status, `nama: ${saya.data.pengguna?.nama}`);

  harapStatus("Reset password terlalu pendek", await kirim("PUT", `/api/admin/akun/${idUji}/reset-password`, laboran, { password_baru: "pendek" }), 400);
  harapStatus("Reset password oleh laboran", await kirim("PUT", `/api/admin/akun/${idUji}/reset-password`, laboran, { password_baru: "PasswordBaru#1" }), 200);
  harapStatus("Login dengan password lama setelah reset", { status: (await masuk(NIM_UJI, "Rahasia#99")).status, data: {} }, 401);
  const masukReset = await masuk(NIM_UJI, "PasswordBaru#1");
  periksa("Login dengan password hasil reset", masukReset.status === 200, masukReset.status);

  // Nonaktifkan dan aktifkan
  harapStatus("Mahasiswa menonaktifkan akun", await kirim("PUT", `/api/admin/akun/${idUji}/aktif`, naufal, { aktif: false }), 403);
  harapStatus("Isian aktif bukan true atau false", await kirim("PUT", `/api/admin/akun/${idUji}/aktif`, laboran, { aktif: "ya" }), 422);
  const nonaktif = await kirim("PUT", `/api/admin/akun/${idUji}/aktif`, laboran, { aktif: false });
  periksa("Laboran menonaktifkan akun", nonaktif.status === 200 && nonaktif.data.data.aktif === 0, nonaktif.status, `aktif: ${nonaktif.data.data?.aktif}`);
  harapStatus("Login akun yang dinonaktifkan", { status: (await masuk(NIM_UJI, "PasswordBaru#1")).status, data: {} }, 401);
  harapStatus("Tiket lama akun nonaktif langsung tidak berlaku", await kirim("GET", "/api/labs", masukReset.token), 401);
  harapStatus("Laboran mengaktifkan akun lagi", await kirim("PUT", `/api/admin/akun/${idUji}/aktif`, laboran, { aktif: true }), 200);
  const masukLagi = await masuk(NIM_UJI, "PasswordBaru#1");
  periksa("Akun aktif bisa login lagi", masukLagi.status === 200, masukLagi.status);

  // Akun laboran dilindungi
  const idLaboran = akun.data.find((x: any) => x.username === "laboran").id;
  harapStatus("Menonaktifkan akun laboran sendiri", await kirim("PUT", `/api/admin/akun/${idLaboran}/aktif`, laboran, { aktif: false }), 403);
  harapStatus("Mereset password akun laboran", await kirim("PUT", `/api/admin/akun/${idLaboran}/reset-password`, laboran, { password_baru: "Peretas#12345" }), 403);
  harapStatus("Akun tidak ada", await kirim("PUT", "/api/admin/akun/99999", laboran, { nama: "x" }), 404);
  harapStatus("Nomor akun bukan angka", await kirim("PUT", "/api/admin/akun/abc/aktif", laboran, { aktif: true }), 422);

  // ================= UBAH PASSWORD SENDIRI =================
  const tiketUji = masukLagi.token!;
  harapStatus("Ubah password tanpa tiket", await kirim("PUT", "/api/akun/password", undefined, { password_lama: "a", password_baru: "b" }), 401);
  harapStatus("Password lama salah", await kirim("PUT", "/api/akun/password", tiketUji, { password_lama: "SalahBanget", password_baru: "BaruLagi#123" }), 400);
  harapStatus("Password baru terlalu pendek", await kirim("PUT", "/api/akun/password", tiketUji, { password_lama: "PasswordBaru#1", password_baru: "pendek" }), 400);
  harapStatus("Password baru sama dengan yang lama", await kirim("PUT", "/api/akun/password", tiketUji, { password_lama: "PasswordBaru#1", password_baru: "PasswordBaru#1" }), 400);
  harapStatus("Data ubah password tidak lengkap", await kirim("PUT", "/api/akun/password", tiketUji, { password_lama: "x" }), 422);
  harapStatus("Ubah password dengan benar", await kirim("PUT", "/api/akun/password", tiketUji, { password_lama: "PasswordBaru#1", password_baru: "BaruLagi#123" }), 200);
  harapStatus("Login dengan password sebelum diubah", { status: (await masuk(NIM_UJI, "PasswordBaru#1")).status, data: {} }, 401);
  periksa("Login dengan password yang baru diubah", (await masuk(NIM_UJI, "BaruLagi#123")).status === 200, 200);
} finally {
  await db.query("DELETE FROM peminjaman_barang WHERE barang_id IN (SELECT id FROM barang WHERE nama LIKE '%Uji%')").run();
  for (const id of barangIds) await db.query("DELETE FROM barang WHERE id = ?").run(id);
  await db.query("DELETE FROM users WHERE username = ?").run(NIM_UJI);
  console.log(`\n(${barangIds.length} barang dan 1 akun uji sudah dihapus lagi)`);
  console.log(salah === 0 ? "SEMUA PEMERIKSAAN LOLOS" : `ADA ${salah} PEMERIKSAAN YANG SALAH`);
}
