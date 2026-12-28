<script lang="ts">
  import { onMount } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { tanggalLengkap } from "../lib/tanggal";
  import type { PeminjamanSaya, StatusPeminjaman } from "../lib/tipe";

  type FilterStatus = "semua" | StatusPeminjaman;
  type AksiKonfirmasi = { jenis: "batal" | "kembali"; item: PeminjamanSaya };

  const LABEL_STATUS: Record<StatusPeminjaman, string> = {
    menunggu: "Menunggu",
    dipinjam: "Dipinjam",
    dikembalikan: "Dikembalikan",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
  };

  const PILIHAN_FILTER: { nilai: FilterStatus; label: string }[] = [
    { nilai: "semua", label: "Semua" },
    { nilai: "menunggu", label: "Menunggu" },
    { nilai: "dipinjam", label: "Dipinjam" },
    { nilai: "dikembalikan", label: "Dikembalikan" },
    { nilai: "ditolak", label: "Ditolak" },
    { nilai: "dibatalkan", label: "Dibatalkan" },
  ];

  let daftar = $state<PeminjamanSaya[]>([]);
  let filter = $state<FilterStatus>("semua");
  let memuat = $state(true);
  let galat = $state("");
  let pesanSukses = $state("");

  let konfirmasi = $state<AksiKonfirmasi | null>(null);
  let memproses = $state(false);
  let galatAksi = $state("");

  const daftarTampil = $derived(filter === "semua" ? daftar : daftar.filter((p) => p.status === filter));

  async function muatData() {
    memuat = true;
    galat = "";
    try {
      daftar = await api<PeminjamanSaya[]>("/api/peminjaman/saya");
    } catch (e) {
      galat = e instanceof ApiError ? e.message : "Gagal memuat riwayat peminjaman.";
    } finally {
      memuat = false;
    }
  }

  onMount(muatData);

  function bukaKonfirmasi(jenis: "batal" | "kembali", item: PeminjamanSaya) {
    galatAksi = "";
    pesanSukses = "";
    konfirmasi = { jenis, item };
  }

  async function jalankanAksi() {
    if (!konfirmasi) return;
    memproses = true;
    galatAksi = "";
    try {
      const { jenis, item } = konfirmasi;
      const hasil =
        jenis === "batal"
          ? await api<{ pesan: string }>(`/api/peminjaman/${item.id}`, { method: "DELETE" })
          : await api<{ pesan: string }>(`/api/peminjaman/${item.id}/kembali`, { method: "PUT" });

      konfirmasi = null;
      pesanSukses = hasil.pesan;
      await muatData();
    } catch (e) {
      galatAksi = e instanceof ApiError ? e.message : "Aksi gagal dijalankan.";
    } finally {
      memproses = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && konfirmasi && !memproses) konfirmasi = null;
  }}
/>

<section>
  <div class="kepala-halaman">
    <h2>Peminjaman Saya</h2>
    <a href="#/barang" class="tombol utama">+ Pinjam Barang</a>
  </div>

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

  {#if memuat}
    <p class="memuat">Memuat riwayat peminjaman...</p>
  {:else if daftar.length === 0}
    <div class="kartu kosong-kotak">
      <p>Belum ada riwayat peminjaman barang.</p>
      <a href="#/barang" class="tombol utama">Lihat Daftar Barang</a>
    </div>
  {:else}
    <div class="filter-status" role="group" aria-label="Saring berdasarkan status">
      {#each PILIHAN_FILTER as p (p.nilai)}
        <button
          type="button"
          class={["tombol kecil", filter === p.nilai && "utama"]}
          onclick={() => (filter = p.nilai)}
        >
          {p.label}
        </button>
      {/each}
    </div>

    {#if daftarTampil.length === 0}
      <div class="kartu kosong-kotak">
        <p>Tidak ada peminjaman dengan status ini.</p>
      </div>
    {:else}
      <div class="daftar-kartu">
        {#each daftarTampil as p (p.id)}
          <article class="kartu kartu-item">
            <div class="kepala-item">
              <div>
                <h3 class="judul-item">{p.barang} &times; {p.jumlah} unit</h3>
                <p class="meta-item">
                  Diajukan: {tanggalLengkap(p.tanggal_pinjam)} &middot;
                  Rencana kembali: {tanggalLengkap(p.tanggal_kembali_rencana)}
                </p>
              </div>
              <div class="grup-lencana">
                {#if p.terlambat}
                  <span class="lencana-status terlambat">Terlambat</span>
                {/if}
                <span class={["lencana-status", p.status]}>{LABEL_STATUS[p.status]}</span>
              </div>
            </div>

            {#if p.tanggal_kembali_aktual}
              <p class="isi-item">
                <strong>Dikembalikan pada:</strong> {tanggalLengkap(p.tanggal_kembali_aktual)}
              </p>
            {/if}

            {#if p.catatan_admin}
              <div class="catatan-tolak">
                <strong>{p.status === "ditolak" ? "Alasan penolakan:" : "Catatan laboran:"}</strong>
                {p.catatan_admin}
              </div>
            {/if}

            {#if p.status === "menunggu" || p.status === "dipinjam"}
              <div class="aksi-item">
                {#if p.status === "menunggu"}
                  <button type="button" class="tombol kecil bahaya" onclick={() => bukaKonfirmasi("batal", p)}>
                    Batalkan Pengajuan
                  </button>
                {:else if p.status === "dipinjam"}
                  <button type="button" class="tombol kecil utama" onclick={() => bukaKonfirmasi("kembali", p)}>
                    Kembalikan Barang
                  </button>
                {/if}
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  {/if}
</section>

{#if konfirmasi}
  <div
    class="latar-modal"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget && !memproses) konfirmasi = null;
    }}
  >
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-aksi-pinjam">
      <div class="kepala-modal">
        <h3 id="judul-aksi-pinjam">
          {konfirmasi.jenis === "batal" ? "Batalkan Peminjaman?" : "Konfirmasi Pengembalian"}
        </h3>
        <button
          type="button"
          class="tombol-tutup"
          aria-label="Tutup dialog"
          disabled={memproses}
          onclick={() => (konfirmasi = null)}
        >
          &times;
        </button>
      </div>

      <p class="teks-konfirmasi">
        {#if konfirmasi.jenis === "batal"}
          Pengajuan peminjaman akan dibatalkan dan stok barang langsung kembali tersedia.
        {:else}
          Pastikan barang sudah dikembalikan ke laboratorium dalam kondisi baik. Stok akan langsung diperbarui.
        {/if}
      </p>

      <div class="ringkasan-booking">
        <div><strong>Barang:</strong> {konfirmasi.item.barang} ({konfirmasi.item.jumlah} unit)</div>
        <div><strong>Rencana kembali:</strong> {tanggalLengkap(konfirmasi.item.tanggal_kembali_rencana)}</div>
      </div>

      {#if galatAksi}
        <div class="peringatan" role="alert">{galatAksi}</div>
      {/if}

      <div class="aksi-modal">
        <button type="button" class="tombol" disabled={memproses} onclick={() => (konfirmasi = null)}>
          Tutup
        </button>
        <button
          type="button"
          class={["tombol", konfirmasi.jenis === "batal" ? "bahaya-isi" : "utama"]}
          disabled={memproses}
          onclick={jalankanAksi}
        >
          {#if memproses}
            Memproses...
          {:else if konfirmasi.jenis === "batal"}
            Ya, Batalkan
          {:else}
            Ya, Sudah Dikembalikan
          {/if}
        </button>
      </div>
    </div>
  </div>
{/if}
