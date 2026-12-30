// Satu-satunya tempat frontend berbicara dengan backend.
// Semua halaman memanggil fungsi api() ini, jadi urusan alamat server,
// tiket login, dan pesan kesalahan cukup diatur di sini.

export const KUNCI_TOKEN = "simlab_token";
export const EVENT_SESI_HABIS = "simlab:sesi-habis";

const ALAMAT_SERVER: string = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;

  constructor(status: number, pesan: string) {
    super(pesan);
    this.status = status;
  }
}

type Opsi = { method?: string; body?: unknown };

export async function api<T = unknown>(path: string, opsi: Opsi = {}): Promise<T> {
  const token = localStorage.getItem(KUNCI_TOKEN);

  let res: Response;
  try {
    res = await fetch(ALAMAT_SERVER + path, {
      method: opsi.method ?? "GET",
      headers: {
        ...(opsi.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opsi.body !== undefined ? JSON.stringify(opsi.body) : undefined,
    });
  } catch {
    // Server mati, atau alamatnya salah
    throw new ApiError(0, "Tidak bisa terhubung ke server. Pastikan backend sudah menyala.");
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // Jawaban bukan JSON, biarkan kosong
  }

  if (!res.ok) {
    // Tiket ditolak padahal kita punya tiket: sesi sudah habis, minta aplikasi logout
    if (res.status === 401 && token) window.dispatchEvent(new Event(EVENT_SESI_HABIS));
    throw new ApiError(res.status, data?.error ?? `Terjadi kesalahan (${res.status})`);
  }

  return data as T;
}
