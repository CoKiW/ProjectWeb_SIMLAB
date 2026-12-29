<script lang="ts">
  import { onMount } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { sesi } from "../lib/sesi.svelte";
  import { hariIniWib, tambahHari, tanggalLengkap } from "../lib/tanggal";
  import type { HariPekan, JadwalPekan, Lab } from "../lib/tipe";
  import FormBooking from "./FormBooking.svelte";
  import FormJadwalAdmin from "./FormJadwalAdmin.svelte";
  import JadwalTabel from "./JadwalTabel.svelte";

  let daftarLab = $state<Lab[]>([]);
  let labId = $state<number | null>(null);
  let tanggal = $state(hariIniWib()); // tanggal acuan; pekan yang tampil adalah pekan yang memuatnya
  let data = $state<JadwalPekan | null>(null);
  let memuat = $state(true);
  let galat = $state("");
  let versi = $state(0); // dinaikkan agar jadwal diambil ulang setelah perubahan berhasil

  let pilihan = $state<{ hari: HariPekan; slot: number } | null>(null);
  let pesanSukses = $state("");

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

  // Setiap kali lab, tanggal, atau versi berubah, ambil ulang jadwalnya.
  $effect(() => {
    const lab = labId;
    const tgl = tanggal;
    void versi;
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

  const geser = (hari: number) => {
    pesanSukses = "";
    tanggal = tambahHari(tanggal, hari);
  };

  const bukaForm = (hari: HariPekan, slot: number) => {
    pesanSukses = "";
    pilihan = { hari, slot };
  };

  const setelahAksi = (pesan: string) => {
    pilihan = null;
    pesanSukses = pesan;
    versi += 1;
  };
</script>

<section>
  <h2>Jadwal Laboratorium</h2>

  <div class="kontrol-jadwal">
    <div class="medan-baris">
      <label for="lab">Laboratorium</label>
      <select
        id="lab"
        bind:value={labId}
        disabled={daftarLab.length < 2}
        onchange={() => (pesanSukses = "")}
      >
        {#each daftarLab as lab (lab.id)}
          <option value={lab.id}>{lab.nama}</option>
        {/each}
      </select>
    </div>

    <div class="pindah-pekan">
      <button class="tombol" onclick={() => geser(-7)}>&larr; Pekan lalu</button>
      <button
        class="tombol"
        onclick={() => {
          pesanSukses = "";
          tanggal = hariIniWib();
        }}
      >
        Pekan ini
      </button>
      <button class="tombol" onclick={() => geser(7)}>Pekan depan &rarr;</button>
    </div>
  </div>

  {#if data}
    <p class="rentang" aria-live="polite">
      {tanggalLengkap(data.awal_pekan)} sampai {tanggalLengkap(data.akhir_pekan)}
    </p>
  {/if}

  {#if sesi.pengguna?.peran === "mahasiswa"}
    <p class="petunjuk">
      Klik kotak <strong>Kosong</strong> atau kuliah <strong>Libur</strong> (hari ini ke depan) untuk mengajukan booking.
    </p>
  {:else if sesi.pengguna?.peran === "laboran"}
    <p class="petunjuk">
      Klik kotak mana saja (selain hari tutup) untuk menambah, mengubah, menghapus jadwal kuliah, atau menandai libur.
    </p>
  {/if}

  {#if pesanSukses}
    <div class="sukses" role="status">
      <span>{pesanSukses}</span>
      <button type="button" class="tombol-tutup" aria-label="Tutup pesan" onclick={() => (pesanSukses = "")}>
        &times;
      </button>
    </div>
  {/if}

  {#if galat}
    <div class="peringatan" role="alert">{galat}</div>
  {/if}

  {#if data && sesi.pengguna}
    <div class={[memuat && "sedang-memuat"]}>
      <JadwalTabel {data} pengguna={sesi.pengguna} onPilihSlot={bukaForm} />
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

{#if pilihan && data && labId !== null && sesi.pengguna}
  {#if sesi.pengguna.peran === "mahasiswa"}
    <FormBooking
      {labId}
      namaLab={data.lab.nama}
      hari={pilihan.hari}
      slots={data.slots}
      slotAwal={pilihan.slot}
      onTutup={() => (pilihan = null)}
      onBerhasil={setelahAksi}
    />
  {:else}
    <FormJadwalAdmin
      {daftarLab}
      {labId}
      hari={pilihan.hari}
      slots={data.slots}
      slotAwal={pilihan.slot}
      onTutup={() => (pilihan = null)}
      onBerhasil={setelahAksi}
    />
  {/if}
{/if}
