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

  const sel = $derived(isiSel(hari, slot, pengguna));
  const adaKuliah = $derived(hari.kuliah.some((k) => k.slot === slot));

  const bisaKlikMahasiswa = $derived(
    pengguna.peran === "mahasiswa" &&
      !lampau &&
      hari.tersedia &&
      (sel.jenis === "kosong" || sel.jenis === "libur"),
  );
  const bisaKlikLaboran = $derived(pengguna.peran === "laboran" && hari.tersedia);
  const bisaKlik = $derived(Boolean(onPilih) && (bisaKlikMahasiswa || bisaKlikLaboran));

  const teksAjakan = $derived(
    pengguna.peran === "laboran" ? (adaKuliah ? "Kelola" : "+ Tambah") : "+ Ajukan",
  );
  const labelAksi = $derived(
    pengguna.peran === "laboran"
      ? `Kelola jadwal ${hari.nama_hari} ${tanggalPendek(hari.tanggal)} jam ${slot}`
      : `Ajukan booking ${hari.nama_hari} ${tanggalPendek(hari.tanggal)} jam ${slot}`,
  );
</script>

<td class={["sel", sel.gaya, lampau && "lampau", bisaKlik && "bisa-klik"]}>
  {#if bisaKlik}
    <button
      type="button"
      class="tombol-sel"
      aria-label={labelAksi}
      onclick={() => onPilih?.(hari, slot)}
    >
      <strong>{sel.judul}</strong>
      {#if sel.rincian}<small>{sel.rincian}</small>{/if}
      <small class="ajakan">{teksAjakan}</small>
    </button>
  {:else}
    <strong>{sel.judul}</strong>
    {#if sel.rincian}<small>{sel.rincian}</small>{/if}
  {/if}
</td>
