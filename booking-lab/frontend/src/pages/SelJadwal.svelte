<script lang="ts">
  import { isiSel } from "../lib/jadwal";
  import { tanggalPendek } from "../lib/tanggal";
  import type { HariPekan, Pengguna } from "../lib/tipe";

  // Satu kotak di tabel jadwal (satu hari, satu slot)
  let {
    hari,
    slot,
    pengguna,
    lampau,
    onPilih,
  }: {
    hari: HariPekan;
    slot: number;
    pengguna: Pengguna;
    lampau: boolean;
    onPilih?: (hari: HariPekan, slot: number) => void;
  } = $props();

  // $derived: dihitung ulang otomatis kalau salah satu masukannya berubah
  const sel = $derived(isiSel(hari, slot, pengguna));
  const bisaKlik = $derived(
    Boolean(onPilih) &&
      pengguna.peran === "mahasiswa" &&
      !lampau &&
      hari.tersedia &&
      (sel.jenis === "kosong" || sel.jenis === "libur"),
  );
</script>

<td class={["sel", sel.gaya, lampau && "lampau", bisaKlik && "bisa-klik"]}>
  {#if bisaKlik}
    <button
      type="button"
      class="tombol-sel"
      aria-label={`Ajukan booking ${hari.nama_hari} ${tanggalPendek(hari.tanggal)} jam ${slot}`}
      onclick={() => onPilih?.(hari, slot)}
    >
      <strong>{sel.judul}</strong>
      {#if sel.rincian}<small>{sel.rincian}</small>{/if}
      <small class="ajakan">+ Ajukan</small>
    </button>
  {:else}
    <strong>{sel.judul}</strong>
    {#if sel.rincian}<small>{sel.rincian}</small>{/if}
  {/if}
</td>
