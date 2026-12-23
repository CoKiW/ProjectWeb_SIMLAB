// Bentuk jawaban standar dari fungsi-fungsi service:
// berhasil (ok: true) membawa datanya, gagal (ok: false) membawa kode dan pesan.
export type Hasil = { ok: true; booking: unknown } | { ok: false; status: number; error: string };

export const tolak = (status: number, error: string): Hasil => ({ ok: false, status, error });
