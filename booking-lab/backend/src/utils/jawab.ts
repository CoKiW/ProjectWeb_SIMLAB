import type { HasilData } from "../services/hasil";

// Mengubah hasil service menjadi jawaban HTTP yang seragam
export function jawabData(hasil: HasilData, set: { status?: number | string }, pesan: string, kodeBerhasil = 200) {
  if (!hasil.ok) {
    set.status = hasil.status;
    return { error: hasil.error };
  }
  set.status = kodeBerhasil;
  return { pesan, data: hasil.data };
}

// Jawaban untuk nomor di alamat yang bukan angka
export function nomorSalah(set: { status?: number | string }) {
  set.status = 422;
  return { error: "Nomor harus berupa angka" };
}
