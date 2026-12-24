// Bentuk jawaban standar dari fungsi-fungsi service:
// berhasil (ok: true) membawa datanya, gagal (ok: false) membawa kode dan pesan.
export type Gagal = { ok: false; status: number; error: string };
export type Hasil = { ok: true; booking: unknown } | Gagal;
export type HasilPinjam = { ok: true; peminjaman: unknown } | Gagal;
export type HasilData = { ok: true; data: unknown } | Gagal;

export const tolak = (status: number, error: string): Gagal => ({ ok: false, status, error });
