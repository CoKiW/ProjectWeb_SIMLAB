// Penunjuk halaman sederhana berbasis bagian setelah tanda # di alamat,
// misalnya http://localhost:5173/#/jadwal. Mengganti halaman tidak memuat ulang peramban.
const HALAMAN_AWAL = "/jadwal";

const ambilPath = () => location.hash.slice(1) || HALAMAN_AWAL;

export const rute = $state({ path: ambilPath() });

window.addEventListener("hashchange", () => {
  rute.path = ambilPath();
});
