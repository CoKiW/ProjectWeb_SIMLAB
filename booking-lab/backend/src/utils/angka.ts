// Nomor di alamat (misalnya /bookings/5) datang sebagai teks.
// Mengubahnya jadi angka bulat positif, atau null kalau bukan angka yang benar.
export function keId(teks: string): number | null {
  const n = Number(teks);
  return Number.isInteger(n) && n > 0 ? n : null;
}
