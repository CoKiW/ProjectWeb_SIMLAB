<script lang="ts">
  import { api, ApiError } from "../lib/api";
  import type { Barang } from "../lib/tipe";

  let daftar = $state<Barang[]>([]);
  let memuat = $state(true);
  let versi = $state(0);
  let galat = $state("");
  let pesanSukses = $state("");

  // State modal tambah / ubah
  let modalTerbuka = $state(false);
  let editId = $state<number | null>(null);
  let nama = $state("");
  let kategori = $state("");
  let stokTeks = $state("0");
  let galatForm = $state("");
  let mengirim = $state(false);

  // State konfirmasi hapus baris
  let konfirmasiHapusId = $state<number | null>(null);
  let menghapusId = $state<number | null>(null);

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal.");

  $effect(() => {
    void versi;
    let batal = false;
    memuat = true;
    galat = "";

    api<Barang[]>("/api/barang")
      .then((hasil) => {
        if (!batal) daftar = hasil;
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

  function bukaTambah() {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    editId = null;
    nama = "";
    kategori = "";
    stokTeks = "1";
    modalTerbuka = true;
  }

  function bukaUbah(b: Barang) {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    editId = b.id;
    nama = b.nama;
    kategori = b.kategori ?? "";
    stokTeks = String(b.stok_total);
    modalTerbuka = true;
  }

  function tutupModal() {
    if (!mengirim) modalTerbuka = false;
  }

  async function simpan(e: SubmitEvent) {
    e.preventDefault();
    galatForm = "";

    const namaTrim = nama.trim();
    const kategoriTrim = kategori.trim();
    const stokRaw = stokTeks.trim();

    if (!namaTrim) {
      galatForm = "Nama barang wajib diisi.";
      return;
    }
    if (namaTrim.length > 100) {
      galatForm = "Nama barang maksimal 100 karakter.";
      return;
    }
    if (kategoriTrim.length > 50) {
      galatForm = "Kategori maksimal 50 karakter.";
      return;
    }

    const stok = Number(stokRaw);
    if (stokRaw === "" || !Number.isInteger(stok) || stok < 0 || stok > 10000) {
      galatForm = "Stok total harus bilangan bulat antara 0 sampai 10000.";
      return;
    }

    mengirim = true;
    try {
      const body = {
        nama: namaTrim,
        kategori: kategoriTrim,
        stok_total: stok,
      };
      const hasil =
        editId !== null
          ? await api<{ pesan: string }>(`/api/admin/barang/${editId}`, { method: "PUT", body })
          : await api<{ pesan: string }>("/api/admin/barang", { method: "POST", body });

      modalTerbuka = false;
      pesanSukses = hasil.pesan;
      versi += 1;
    } catch (err) {
      galatForm = pesanGalat(err);
    } finally {
      mengirim = false;
    }
  }

  async function hapus(id: number) {
    galat = "";
    pesanSukses = "";
    menghapusId = id;
    try {
      const hasil = await api<{ pesan: string }>(`/api/admin/barang/${id}`, { method: "DELETE" });
      konfirmasiHapusId = null;
      pesanSukses = hasil.pesan;
      versi += 1;
    } catch (err) {
      galat = pesanGalat(err);
      konfirmasiHapusId = null;
    } finally {
      menghapusId = null;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && modalTerbuka) tutupModal();
  }}
/>

<div class="bilah-alat">
  <p class="ringkas-jumlah">Total {daftar.length} barang terdaftar.</p>
  <button type="button" class="tombol utama" onclick={bukaTambah}>+ Tambah Barang</button>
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

{#if memuat && daftar.length === 0}
  <p class="memuat">Memuat daftar barang...</p>
{:else if daftar.length === 0}
  <p class="kosong-daftar">Belum ada data barang.</p>
{:else}
  <div class="gulir">
    <table class="tabel-data">
      <thead>
        <tr>
          <th scope="col">Nama Barang</th>
          <th scope="col">Kategori</th>
          <th scope="col">Stok Total</th>
          <th scope="col">Tersedia</th>
          <th scope="col">Dipakai</th>
          <th scope="col">Aksi</th>
        </tr>
      </thead>
      <tbody>
        {#each daftar as b (b.id)}
          <tr>
            <td><strong>{b.nama}</strong></td>
            <td>{b.kategori || "-"}</td>
            <td>{b.stok_total}</td>
            <td>{b.stok_tersedia}</td>
            <td>{Math.max(0, b.stok_total - b.stok_tersedia)}</td>
            <td>
              <div class="aksi-baris">
                {#if konfirmasiHapusId === b.id}
                  <button
                    type="button"
                    class="tombol kecil bahaya-isi"
                    disabled={menghapusId === b.id}
                    onclick={() => hapus(b.id)}
                  >
                    {menghapusId === b.id ? "Menghapus..." : "Yakin Hapus"}
                  </button>
                  <button
                    type="button"
                    class="tombol kecil"
                    disabled={menghapusId === b.id}
                    onclick={() => (konfirmasiHapusId = null)}
                  >
                    Batal
                  </button>
                {:else}
                  <button type="button" class="tombol kecil" onclick={() => bukaUbah(b)}>Ubah</button>
                  <button
                    type="button"
                    class="tombol kecil bahaya"
                    onclick={() => (konfirmasiHapusId = b.id)}
                  >
                    Hapus
                  </button>
                {/if}
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

{#if modalTerbuka}
  <div
    class="latar-modal"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) tutupModal();
    }}
  >
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-modal-barang">
      <div class="kepala-modal">
        <h3 id="judul-modal-barang">{editId !== null ? "Ubah Barang" : "Tambah Barang"}</h3>
        <button type="button" class="tombol-tutup" aria-label="Tutup formulir" disabled={mengirim} onclick={tutupModal}>
          &times;
        </button>
      </div>

      {#if galatForm}
        <div class="peringatan" role="alert">{galatForm}</div>
      {/if}

      <form onsubmit={simpan} novalidate>
        <div class="medan">
          <label for="brg-nama">Nama barang</label>
          <input
            id="brg-nama"
            type="text"
            maxlength="100"
            placeholder="Contoh: Proyektor Epson"
            bind:value={nama}
            disabled={mengirim}
          />
        </div>

        <div class="medan">
          <label for="brg-kategori">Kategori (opsional)</label>
          <input
            id="brg-kategori"
            type="text"
            maxlength="50"
            placeholder="Contoh: Elektronik / Jaringan"
            bind:value={kategori}
            disabled={mengirim}
          />
        </div>

        <div class="medan">
          <label for="brg-stok">Stok total</label>
          <input
            id="brg-stok"
            type="text"
            inputmode="numeric"
            placeholder="0 - 10000"
            bind:value={stokTeks}
            disabled={mengirim}
          />
        </div>

        <div class="aksi-modal-kanan">
          <button type="button" class="tombol" disabled={mengirim} onclick={tutupModal}>Batal</button>
          <button type="submit" class="tombol utama" disabled={mengirim}>
            {mengirim ? "Menyimpan..." : editId !== null ? "Simpan Perubahan" : "Tambah Barang"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
