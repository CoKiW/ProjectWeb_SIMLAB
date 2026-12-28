<script lang="ts">
  import { untrack } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { hariIniWib, tambahHari, tanggalLengkap } from "../lib/tanggal";
  import type { HariPekan, Slot } from "../lib/tipe";

  const MAKS_SLOT = 3;
  const MAKS_HARI_DEPAN = 14;
  const MAKS_KEPERLUAN = 200;

  let {
    labId,
    namaLab,
    hari,
    slots,
    slotAwal,
    onTutup,
    onBerhasil,
  }: {
    labId: number;
    namaLab: string;
    hari: HariPekan;
    slots: Slot[];
    slotAwal: number;
    onTutup: () => void;
    onBerhasil: (pesan: string) => void;
  } = $props();

  const hariIni = hariIniWib();
  const batasTanggal = tambahHari(hariIni, MAKS_HARI_DEPAN);

  let slotMulai = $state(untrack(() => slotAwal));
  let slotSelesai = $state(untrack(() => slotAwal));
  let keperluan = $state("");
  let galat = $state("");
  let mengirim = $state(false);

  const jumlahSlot = $derived(slotSelesai - slotMulai + 1);
  const diLuarBatas = $derived(hari.tanggal > batasTanggal);

  const saatUbahMulai = () => {
    if (slotSelesai < slotMulai) slotSelesai = slotMulai;
  };

  function validasi(): string {
    if (!hari.tersedia) return "Hari ini laboratorium tidak tersedia untuk booking.";
    if (hari.tanggal < hariIni) return "Tanggal sudah lewat. Pilih hari ini atau hari berikutnya.";
    if (diLuarBatas) return `Booking maksimal ${MAKS_HARI_DEPAN} hari ke depan.`;
    if (slotSelesai < slotMulai) return "Slot selesai tidak boleh sebelum slot mulai.";
    if (jumlahSlot > MAKS_SLOT) return `Booking maksimal ${MAKS_SLOT} slot per pengajuan.`;

    const teks = keperluan.trim();
    if (!teks) return "Keperluan wajib diisi.";
    if (teks.length > MAKS_KEPERLUAN) return `Keperluan maksimal ${MAKS_KEPERLUAN} karakter.`;
    return "";
  }

  async function kirim(e: SubmitEvent) {
    e.preventDefault();
    galat = validasi();
    if (galat) return;

    mengirim = true;
    try {
      const hasil = await api<{ pesan: string }>("/api/bookings", {
        method: "POST",
        body: {
          lab_id: labId,
          tanggal: hari.tanggal,
          slot_mulai: slotMulai,
          slot_selesai: slotSelesai,
          keperluan: keperluan.trim(),
        },
      });
      onBerhasil(hasil.pesan);
    } catch (err) {
      galat = err instanceof ApiError ? err.message : "Gagal mengirim pengajuan booking.";
    } finally {
      mengirim = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && !mengirim) onTutup();
  }}
/>

<div
  class="latar-modal"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget && !mengirim) onTutup();
  }}
>
  <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-booking">
    <div class="kepala-modal">
      <h3 id="judul-booking">Ajukan Booking Lab</h3>
      <button type="button" class="tombol-tutup" aria-label="Tutup formulir" disabled={mengirim} onclick={onTutup}>
        &times;
      </button>
    </div>

    <div class="ringkasan-booking">
      <div><strong>Lab:</strong> {namaLab}</div>
      <div><strong>Tanggal:</strong> {hari.nama_hari}, {tanggalLengkap(hari.tanggal)}</div>
    </div>

    {#if galat}
      <div class="peringatan" role="alert">{galat}</div>
    {/if}

    <form onsubmit={kirim} novalidate>
      <div class="baris-dua">
        <div class="medan">
          <label for="slot-mulai">Jam mulai</label>
          <select id="slot-mulai" bind:value={slotMulai} onchange={saatUbahMulai} disabled={mengirim}>
            {#each slots as s (s.no)}
              <option value={s.no}>Jam {s.no} ({s.mulai} - {s.selesai})</option>
            {/each}
          </select>
        </div>

        <div class="medan">
          <label for="slot-selesai">Jam selesai</label>
          <select id="slot-selesai" bind:value={slotSelesai} disabled={mengirim}>
            {#each slots as s (s.no)}
              <option value={s.no} disabled={s.no < slotMulai}>Jam {s.no} ({s.mulai} - {s.selesai})</option>
            {/each}
          </select>
        </div>
      </div>

      <p class={["info-slot", jumlahSlot > MAKS_SLOT && "pesan-medan"]}>
        Dipilih: <strong>{jumlahSlot} slot</strong> (maksimal {MAKS_SLOT} slot, paling jauh {tanggalLengkap(batasTanggal)}).
      </p>

      <div class="medan">
        <label for="keperluan">Keperluan</label>
        <textarea
          id="keperluan"
          rows="3"
          maxlength={MAKS_KEPERLUAN}
          placeholder="Contoh: Praktikum tambahan jaringan komputer"
          bind:value={keperluan}
          disabled={mengirim}
        ></textarea>
        <small class="hitung-karakter">{keperluan.length}/{MAKS_KEPERLUAN} karakter</small>
      </div>

      <div class="aksi-modal">
        <button type="button" class="tombol" disabled={mengirim} onclick={onTutup}>Batal</button>
        <button type="submit" class="tombol utama" disabled={mengirim}>
          {mengirim ? "Memproses..." : "Kirim Pengajuan"}
        </button>
      </div>
    </form>
  </div>
</div>
