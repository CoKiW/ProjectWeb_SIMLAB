import { db } from "../db/connection";
import { HARI_TIDAK_TERSEDIA } from "../config/aturan";
import { SLOTS } from "../config/slot";
import { NAMA_HARI, awalPekan, hariDariTanggal, tambahHari } from "../utils/tanggal";
import type { Pengguna } from "./auth";

// Menyusun jadwal satu pekan (Sabtu sampai Jumat) untuk satu lab:
// kuliah (lengkap dengan penanda libur) dan booking yang sedang aktif.
export async function jadwalPekan(labId: number, tanggal: string, pengguna: Pengguna) {
  const lab = await db.query("SELECT * FROM labs WHERE id = ?").get(labId);
  if (!lab) return null;

  const awal = awalPekan(tanggal);
  const akhir = tambahHari(awal, 6);

  const kuliah = (await db
    .query("SELECT * FROM jadwal_kuliah WHERE lab_id = ? ORDER BY slot")
    .all(labId)) as any[];

  const libur = (await db
    .query(
      `SELECT l.* FROM libur_kuliah l
       JOIN jadwal_kuliah j ON j.id = l.jadwal_id
       WHERE j.lab_id = ? AND l.tanggal BETWEEN ? AND ?`
    )
    .all(labId, awal, akhir)) as any[];

  // Booking yang masih memegang slot: menunggu persetujuan atau sudah disetujui
  const booking = (await db
    .query(
      `SELECT b.id, b.user_id, b.tanggal, b.slot_mulai, b.slot_selesai, b.status, b.keperluan, u.nama
       FROM bookings b JOIN users u ON u.id = b.user_id
       WHERE b.lab_id = ? AND b.tanggal BETWEEN ? AND ? AND b.status IN ('menunggu', 'disetujui')
       ORDER BY b.slot_mulai`
    )
    .all(labId, awal, akhir)) as any[];

  const hari = Array.from({ length: 7 }, (_, i) => {
    const tgl = tambahHari(awal, i);
    const h = hariDariTanggal(tgl);

    return {
      tanggal: tgl,
      hari: h,
      nama_hari: NAMA_HARI[h],
      tersedia: !HARI_TIDAK_TERSEDIA.includes(h),
      kuliah: kuliah
        .filter((k) => k.hari === h)
        .map((k) => {
          const lb = libur.find((l) => l.jadwal_id === k.id && l.tanggal === tgl);
          return {
            ...k,
            libur: !!lb,
            libur_id: lb?.id ?? null,
            keterangan_libur: lb?.keterangan ?? null,
          };
        }),
      booking: booking
        .filter((b) => b.tanggal === tgl)
        .map((b) => {
          const milikSaya = b.user_id === pengguna.id;
          const boleh = milikSaya || pengguna.peran === "laboran";
          return {
            id: b.id,
            slot_mulai: b.slot_mulai,
            slot_selesai: b.slot_selesai,
            status: b.status,
            milik_saya: milikSaya,
            // Nama dan keperluan orang lain hanya terlihat oleh laboran
            ...(boleh ? { nama: b.nama, keperluan: b.keperluan } : {}),
          };
        }),
    };
  });

  return { lab, slots: SLOTS, awal_pekan: awal, akhir_pekan: akhir, hari };
}
