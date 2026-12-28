<script lang="ts">
  import { onMount } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { hariIniWib, tambahHari, tanggalLengkap } from "../lib/tanggal";
  import type { Barang } from "../lib/tipe";

  const MAKS_HARI_PINJAM = 30;
  const hariIni = hariIniWib();
  const batasKembali = tambahHari(hariIni, MAKS_HARI_PINJAM);

  let daftar = $state<Barang[]>([]);
  let memuat = $state(true);
  let galat = $state("");
  let pesanSukses = $state("");

  // State formulir pinjam (modal)
  let dipilih = $state<Barang | null>(null);
  let jumlah = $state(1);
  let tanggalKembali = $state(tambahHari(hariIni, 3));
  let galatForm = $state("");
  let mengirim = $state(false);

  async function muatBarang() {
    memuat = true;
    galat = "";
    try {
      daftar = await api<Barang[]>("/api/barang");
    } catch (e) {
      galat = e instanceof ApiError ? e.message : "Gagal memuat daftar barang.";
    } finally {
      memuat = false;
    }
  }

  onMount(muatBarang);

  function bukaPinjam(barang: Barang) {
    pesanSukses = "";
    galatForm = "";
    dipilih = barang;
    jumlah = 1;
    tanggalKembali = tambahHari(hariIni, 3);
  }

  function tutupPinjam() {
    if (!mengirim) dipilih = null;
  }

  function validasi(): string {
    if (!dipilih) return "Barang belum dipilih.";
    if (typeof jumlah !== "number" || !Number.isInteger(jumlah) || jumlah < 1) {
      return "Jumlah pinjam harus bilangan bulat minimal 1.";
    }
    if (jumlah > dipilih.stok_tersedia) {
      return `Stok tersedia hanya ${dipilih.stok_tersedia} unit.`;
    }
    if (!tanggalKembali) return "Tanggal kembali wajib diisi.";
    if (tanggalKembali < hariIni) return "Tanggal kembali tidak boleh sudah lewat.";
    if (tanggalKembali > batasKembali) {
      return `Lama peminjaman maksimal ${MAKS_HARI_PINJAM} hari (sampai ${tanggalLengkap(batasKembali)}).`;
    }
    return "";
  }

  async function kirimPinjam(e: SubmitEvent) {
    e.preventDefault();
    galatForm = validasi();
    if (galatForm || !dipilih) return;

    mengirim = true;
    try {
      const hasil = await api<{ pesan: string }>("/api/peminjaman", {
        method: "POST",
        body: {
          barang_id: dipilih.id,
          jumlah,
          tanggal_kembali: tanggalKembali,
        },
      });
      dipilih = null;
      pesanSukses = hasil.pesan;
      await muatBarang();
    } catch (err) {
      galatForm = err instanceof ApiError ? err.message : "Gagal mengajukan peminjaman.";
    } finally {
      mengirim = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && dipilih) tutupPinjam();
  }}
/>

<section>
  <div class="kepala-halaman">
    <h2>Daftar Barang Lab</h2>
    <a href="#/peminjaman-saya" class="tombol">Lihat Peminjaman Saya</a>
  </div>

  <p class="petunjuk">
    Stok tersedia dihitung otomatis dari stok total dikurangi barang yang sedang diajukan atau dipinjam.
  </p>

  {#if pesanSukses}
    <div class="sukses" role="status">
      <span>
        {pesanSukses} — <a href="#/peminjaman-saya" class="tautan-sukses">Cek di Peminjaman Saya</a>
      </span>
      <button type="button" class="tombol-tutup" aria-label="Tutup pesan" onclick={() => (pesanSukses = "")}>
        &times;
      </button>
    </div>
  {/if}

  {#if galat}
    <div class="peringatan" role="alert">{galat}</div>
  {/if}

  {#if memuat}
    <p class="memuat">Memuat daftar barang...</p>
  {:else if daftar.length === 0}
    <div class="kartu kosong-kotak">
      <p>Belum ada barang laboratorium yang terdaftar.</p>
    </div>
  {:else}
    <div class="grid-barang">
      {#each daftar as b (b.id)}
        <article class="kartu kartu-barang">
          <div>
            <div class="kepala-item">
              <h3 class="judul-item">{b.nama}</h3>
              {#if b.kategori}
                <span class="lencana-kategori">{b.kategori}</span>
              {/if}
            </div>
            <p class={["stok-info", b.stok_tersedia === 0 && "habis"]}>
              Tersedia: <strong>{b.stok_tersedia}</strong> / {b.stok_total} unit
            </p>
          </div>

          <button
            type="button"
            class="tombol utama penuh"
            disabled={b.stok_tersedia < 1}
            onclick={() => bukaPinjam(b)}
          >
            {b.stok_tersedia < 1 ? "Stok Habis" : "Pinjam Barang"}
          </button>
        </article>
      {/each}
    </div>
  {/if}
</section>

{#if dipilih}
  <div
    class="latar-modal"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) tutupPinjam();
    }}
  >
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-pinjam">
      <div class="kepala-modal">
        <h3 id="judul-pinjam">Ajukan Peminjaman Barang</h3>
        <button type="button" class="tombol-tutup" aria-label="Tutup formulir" disabled={mengirim} onclick={tutupPinjam}>
          &times;
        </button>
      </div>

      <div class="ringkasan-booking">
        <div><strong>Barang:</strong> {dipilih.nama}</div>
        <div><strong>Stok tersedia:</strong> {dipilih.stok_tersedia} unit</div>
      </div>

      {#if galatForm}
        <div class="peringatan" role="alert">{galatForm}</div>
      {/if}

      <form onsubmit={kirimPinjam} novalidate>
        <div class="medan">
          <label for="jumlah-pinjam">Jumlah unit</label>
          <input
            id="jumlah-pinjam"
            type="number"
            min="1"
            max={dipilih.stok_tersedia}
            step="1"
            bind:value={jumlah}
            disabled={mengirim}
          />
        </div>

        <div class="medan">
          <label for="tgl-kembali">Rencana tanggal kembali</label>
          <input
            id="tgl-kembali"
            type="date"
            min={hariIni}
            max={batasKembali}
            bind:value={tanggalKembali}
            disabled={mengirim}
          />
          <small class="hitung-karakter">Maksimal 30 hari ({tanggalLengkap(batasKembali)})</small>
        </div>

        <div class="aksi-modal">
          <button type="button" class="tombol" disabled={mengirim} onclick={tutupPinjam}>Batal</button>
          <button type="submit" class="tombol utama" disabled={mengirim}>
            {mengirim ? "Memproses..." : "Kirim Pengajuan"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
