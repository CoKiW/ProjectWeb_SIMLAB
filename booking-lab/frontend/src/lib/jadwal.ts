// Menentukan apa yang tampil di satu kotak jadwal (satu hari, satu slot).
import type { HariPekan, Pengguna } from "./tipe";

export type Sel = {
  jenis: "kuliah" | "libur" | "booking" | "kosong" | "tutup";
  gaya: string; // nama kelas CSS untuk pewarnaan
  judul: string;
  rincian: string;
};

const SEMESTER_KELAS = (semester: number | null) => {
  if (semester === 4) return "sem4";
  if (semester === 6) return "sem6";
  if (semester === 8) return "sem8";
  if (semester !== null && semester <= 2) return "maba";
  return "semlain";
};

export function isiSel(hari: HariPekan, slot: number, pengguna: Pengguna): Sel {
  const kuliah = hari.kuliah.find((k) => k.slot === slot);
  const booking = hari.booking.find((b) => slot >= b.slot_mulai && slot <= b.slot_selesai);

  // 1) Kuliah yang berlangsung
  if (kuliah && !kuliah.libur) {
    return {
      jenis: "kuliah",
      gaya: `kuliah ${SEMESTER_KELAS(kuliah.semester)}`,
      judul: kuliah.mata_kuliah,
      rincian: [kuliah.kelas, kuliah.dosen].filter(Boolean).join(" · "),
    };
  }

  // 2) Booking (termasuk booking di slot kuliah yang sedang libur)
  if (booking) {
    const label = booking.status === "menunggu" ? "Menunggu persetujuan" : "Disetujui";
    if (booking.milik_saya) {
      return { jenis: "booking", gaya: `booking ${booking.status} saya`, judul: "Booking saya", rincian: label };
    }
    if (pengguna.peran === "laboran") {
      return {
        jenis: "booking",
        gaya: `booking ${booking.status}`,
        judul: booking.nama ?? "Dipesan",
        rincian: `${booking.keperluan ?? ""} · ${label}`.replace(/^ · /, ""),
      };
    }
    return { jenis: "booking", gaya: `booking ${booking.status}`, judul: "Dipesan", rincian: "" };
  }

  // 3) Kuliah yang diliburkan, slotnya kosong
  if (kuliah && kuliah.libur) {
    return {
      jenis: "libur",
      gaya: "libur",
      judul: kuliah.mata_kuliah,
      rincian: kuliah.keterangan_libur ? `Libur: ${kuliah.keterangan_libur}` : "Libur",
    };
  }

  // 4) Hari yang lab tidak tersedia, atau slot kosong
  if (!hari.tersedia) return { jenis: "tutup", gaya: "tutup", judul: "Tidak tersedia", rincian: "" };
  return { jenis: "kosong", gaya: "kosong", judul: "Kosong", rincian: "" };
}
