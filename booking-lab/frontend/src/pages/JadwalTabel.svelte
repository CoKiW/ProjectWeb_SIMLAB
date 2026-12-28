<script lang="ts">
  import { hariIniWib, tanggalLengkap, tanggalPendek } from "../lib/tanggal";
  import type { HariPekan, JadwalPekan, Pengguna } from "../lib/tipe";
  import SelJadwal from "./SelJadwal.svelte";

  let {
    data,
    pengguna,
    onPilihSlot,
  }: {
    data: JadwalPekan;
    pengguna: Pengguna;
    onPilihSlot?: (hari: HariPekan, slot: number) => void;
  } = $props();

  const hariIni = hariIniWib();
</script>

<div class="gulir">
  <table class="tabel-jadwal">
    <caption class="sr-saja">
      Jadwal {data.lab.nama}, {tanggalLengkap(data.awal_pekan)} sampai {tanggalLengkap(data.akhir_pekan)}
    </caption>
    <thead>
      <tr>
        <th scope="col" class="kolom-jam">Jam</th>
        {#each data.hari as h (h.tanggal)}
          <th scope="col" class={[h.tanggal === hariIni && "hari-ini", !h.tersedia && "hari-tutup"]}>
            {h.nama_hari}
            <small>{tanggalPendek(h.tanggal)}</small>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each data.slots as s (s.no)}
        <tr>
          <th scope="row" class="kolom-jam">
            Jam {s.no}
            <small>{s.mulai} - {s.selesai}</small>
          </th>
          {#each data.hari as h (h.tanggal)}
            <SelJadwal hari={h} slot={s.no} {pengguna} lampau={h.tanggal < hariIni} onPilih={onPilihSlot} />
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
