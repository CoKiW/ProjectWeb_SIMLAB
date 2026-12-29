// Status login pengguna. File berakhiran .svelte.ts boleh memakai $state,
// sehingga setiap tampilan yang membacanya otomatis ikut berubah.
import { api, ApiError, EVENT_SESI_HABIS, KUNCI_TOKEN } from "./api";
import type { Pengguna } from "./tipe";

export const sesi = $state({
  pengguna: null as Pengguna | null,
  memuat: true, // true selama aplikasi memeriksa apakah tiket lama masih berlaku
});

// Dipanggil sekali saat aplikasi dibuka: kalau ada tiket tersimpan, cek apakah masih sah
export async function pulihkanSesi() {
  if (!localStorage.getItem(KUNCI_TOKEN)) {
    sesi.memuat = false;
    return;
  }

  try {
    const hasil = await api<{ pengguna: Pengguna }>("/api/auth/saya");
    sesi.pengguna = hasil.pengguna;
  } catch (e) {
    // Tiket ditolak server: buang. Kalau servernya yang mati (status 0), tiket dibiarkan.
    if (e instanceof ApiError && e.status !== 0) localStorage.removeItem(KUNCI_TOKEN);
  } finally {
    sesi.memuat = false;
  }
}

export async function masuk(username: string, password: string) {
  const hasil = await api<{ token: string; pengguna: Pengguna }>("/api/auth/login", {
    method: "POST",
    body: { username, password },
  });
  localStorage.setItem(KUNCI_TOKEN, hasil.token);
  sesi.pengguna = hasil.pengguna;
}

export async function daftar(username: string, nama: string, password: string) {
  return api<{ pesan: string }>("/api/auth/daftar", {
    method: "POST",
    body: { username, nama, password },
  });
}

export function keluar() {
  localStorage.removeItem(KUNCI_TOKEN);
  sesi.pengguna = null;
}

// Kalau di tengah pemakaian server menolak tiket, otomatis keluar
window.addEventListener(EVENT_SESI_HABIS, keluar);
