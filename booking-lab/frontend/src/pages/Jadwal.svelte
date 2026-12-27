<script lang="ts">
  import { onMount } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { sesi } from "../lib/sesi.svelte";
  import { hariIniWib, tambahHari, tanggalLengkap } from "../lib/tanggal";
  import type { JadwalPekan, Lab } from "../lib/tipe";
  import JadwalTabel from "./JadwalTabel.svelte";

  let daftarLab = $state<Lab[]>([]);
  let labId = $state<number | null>(null);
  let tanggal = $state(hariIniWib()); // tanggal acuan; pekan yang tampil adalah pekan yang memuatnya
  let data = $state<JadwalPekan | null>(null);
  let memuat = $state(true);
  let galat = $state("");

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal");

  onMount(async () => {
    try {
      daftarLab = await api<Lab[]>("/api/labs");
      labId = daftarLab[0]?.id ?? null;
      if (labId === null) {
        memuat = false;
        galat = "Belum ada laboratorium yang terdaftar.";
      }
    } catch (e) {
      memuat = false;
      galat = pesanGalat(e);
    }
  });

  // Setiap kali lab atau tanggal berubah, ambil ulang jadwalnya.
  // Tanda "batal" mencegah jawaban lama menimpa jawaban yang lebih baru kalau pengguna berpindah cepat.
  $effect(() => {
    const lab = labId;
    const tgl = tanggal;
    if (lab === null) return;

    let batal = false;
    memuat = true;
    galat = "";

    api<JadwalPekan>(`/api/jadwal/pekan?lab_id=${lab}&tanggal=${tgl}`)
      .then((hasil) => {
        if (!batal) data = hasil;
      })
      .catch((e) => {
        if (!batal) galat = pesanGalat(e);
      })
      .finally(() => {
        if (!batal) memuat = false;
      });

    return () => {
      batal = true;
    };
  });

  const geser = (hari: number) => (tanggal = tambahHari(tanggal, hari));
</script>

<section>
  <h2>Jadwal Laboratorium</h2>

  <div class="kontrol-jadwal">
    <div class="medan-baris">
      <label for="lab">Laboratorium</label>
      <select id="lab" bind:value={labId} disabled={daftarLab.length < 2}>
        {#each daftarLab as lab (lab.id)}
          <option value={lab.id}>{lab.nama}</option>
        {/each}
      </select>
    </div>

    <div class="pindah-pekan">
      <button class="tombol" onclick={() => geser(-7)}>&larr; Pekan lalu</button>
      <button class="tombol" onclick={() => (tanggal = hariIniWib())}>Pekan ini</button>
      <button class="tombol" onclick={() => geser(7)}>Pekan depan &rarr;</button>
    </div>
  </div>

  {#if data}
    <p class="rentang" aria-live="polite">
      {tanggalLengkap(data.awal_pekan)} sampai {tanggalLengkap(data.akhir_pekan)}
    </p>
  {/if}

  {#if galat}
    <div class="peringatan" role="alert">{galat}</div>
  {/if}

  {#if data && sesi.pengguna}
    <div class={[memuat && "sedang-memuat"]}>
      <JadwalTabel {data} pengguna={sesi.pengguna} />
    </div>
  {:else if memuat}
    <p class="memuat">Memuat jadwal...</p>
  {/if}

  <ul class="legenda" aria-label="Keterangan warna">
    <li><span class="contoh kuliah sem4"></span> Kuliah semester 4</li>
    <li><span class="contoh kuliah sem6"></span> Kuliah semester 6</li>
    <li><span class="contoh kuliah sem8"></span> Kuliah semester 8</li>
    <li><span class="contoh kuliah maba"></span> Mahasiswa baru</li>
    <li><span class="contoh libur"></span> Kuliah libur</li>
    <li><span class="contoh booking menunggu"></span> Booking menunggu</li>
    <li><span class="contoh booking disetujui"></span> Booking disetujui</li>
    <li><span class="contoh kosong"></span> Kosong</li>
  </ul>
</section>
