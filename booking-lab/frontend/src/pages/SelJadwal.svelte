<script lang="ts">
  import { isiSel } from "../lib/jadwal";
  import type { HariPekan, Pengguna } from "../lib/tipe";

  // Satu kotak di tabel jadwal (satu hari, satu slot)
  let { hari, slot, pengguna, lampau }: { hari: HariPekan; slot: number; pengguna: Pengguna; lampau: boolean } = $props();

  // $derived: dihitung ulang otomatis kalau salah satu masukannya berubah
  const sel = $derived(isiSel(hari, slot, pengguna));
</script>

<td class={["sel", sel.gaya, lampau && "lampau"]}>
  <strong>{sel.judul}</strong>
  {#if sel.rincian}<small>{sel.rincian}</small>{/if}
</td>
