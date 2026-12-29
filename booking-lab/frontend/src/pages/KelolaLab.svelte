<script lang="ts">
  import { api, ApiError } from "../lib/api";
  import type { Lab } from "../lib/tipe";

  let daftar = $state<Lab[]>([]);
  let memuat = $state(true);
  let versi = $state(0);
  let galat = $state("");
  let pesanSukses = $state("");

  // State modal tambah / ubah
  let modalTerbuka = $state(false);
  let editId = $state<number | null>(null);
  let nama = $state("");
  let kapasitasTeks = $state("");
  let lokasi = $state("");
  let galatForm = $state("");
  let mengirim = $state(false);

  // State konfirmasi hapus
  let konfirmasiHapusId = $state<number | null>(null);
  let menghapusId = $state<number | null>(null);

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal.");

  $effect(() => {
    void versi;
    let batal = false;
    memuat = true;
    galat = "";

    api<Lab[]>("/api/labs")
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
    kapasitasTeks = "30";
    lokasi = "";
    modalTerbuka = true;
  }

  function bukaUbah(lab: Lab) {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    editId = lab.id;
    nama = lab.nama;
    kapasitasTeks = String(lab.kapasitas ?? 0);
    lokasi = lab.lokasi ?? "";
    modalTerbuka = true;
  }

  function tutupModal() {
    if (!mengirim) modalTerbuka = false;
  }

  async function simpan(e: SubmitEvent) {
    e.preventDefault();
    galatForm = "";

    const namaTrim = nama.trim();
    const lokasiTrim = lokasi.trim();
    const kapRaw = kapasitasTeks.trim();

    if (!namaTrim) {
      galatForm = "Nama laboratorium wajib diisi.";
      return;
    }
    if (namaTrim.length > 100) {
      galatForm = "Nama laboratorium maksimal 100 karakter.";
      return;
    }
    if (lokasiTrim.length > 100) {
      galatForm = "Lokasi maksimal 100 karakter.";
      return;
    }

    let kapasitas = 0;
    if (kapRaw !== "") {
      const angka = Number(kapRaw);
      if (!Number.isInteger(angka) || angka < 0 || angka > 1000) {
        galatForm = "Kapasitas harus bilangan bulat antara 0 sampai 1000.";
        return;
      }
      kapasitas = angka;
    }

    mengirim = true;
    try {
      const body = {
        nama: namaTrim,
        kapasitas,
        lokasi: lokasiTrim,
      };
      const hasil = editId !== null
        ? await api<{ pesan: string }>(`/api/admin/labs/${editId}`, { method: "PUT", body })
        : await api<{ pesan: string }>("/api/admin/labs", { method: "POST", body });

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
      const hasil = await api<{ pesan: string }>(`/api/admin/labs/${id}`, { method: "DELETE" });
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
  <p class="ringkas-jumlah">Total {daftar.length} laboratorium terdaftar.</p>
  <button type="button" class="tombol utama" onclick={bukaTambah}>+ Tambah Lab</button>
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
  <p class="memuat">Memuat daftar laboratorium...</p>
{:else if daftar.length === 0}
  <p class="kosong-daftar">Belum ada data laboratorium.</p>
{:else}
  <div class="gulir">
    <table class="tabel-data">
      <thead>
        <tr>
          <th scope="col">Nama Lab</th>
          <th scope="col">Kapasitas</th>
          <th scope="col">Lokasi</th>
          <th scope="col">Aksi</th>
        </tr>
      </thead>
      <tbody>
        {#each daftar as lab (lab.id)}
          <tr>
            <td><strong>{lab.nama}</strong></td>
            <td>{lab.kapasitas > 0 ? `${lab.kapasitas} orang` : "-"}</td>
            <td>{lab.lokasi || "-"}</td>
            <td>
              <div class="aksi-baris">
                {#if konfirmasiHapusId === lab.id}
                  <button
                    type="button"
                    class="tombol kecil bahaya-isi"
                    disabled={menghapusId === lab.id}
                    onclick={() => hapus(lab.id)}
                  >
                    {menghapusId === lab.id ? "Menghapus..." : "Yakin Hapus"}
                  </button>
                  <button
                    type="button"
                    class="tombol kecil"
                    disabled={menghapusId === lab.id}
                    onclick={() => (konfirmasiHapusId = null)}
                  >
                    Batal
                  </button>
                {:else}
                  <button type="button" class="tombol kecil" onclick={() => bukaUbah(lab)}>Ubah</button>
                  <button
                    type="button"
                    class="tombol kecil bahaya"
                    onclick={() => (konfirmasiHapusId = lab.id)}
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
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-modal-lab">
      <div class="kepala-modal">
        <h3 id="judul-modal-lab">{editId !== null ? "Ubah Laboratorium" : "Tambah Laboratorium"}</h3>
        <button type="button" class="tombol-tutup" aria-label="Tutup formulir" disabled={mengirim} onclick={tutupModal}>
          &times;
        </button>
      </div>

      {#if galatForm}
        <div class="peringatan" role="alert">{galatForm}</div>
      {/if}

      <form onsubmit={simpan} novalidate>
        <div class="medan">
          <label for="lab-nama">Nama laboratorium</label>
          <input
            id="lab-nama"
            type="text"
            maxlength="100"
            placeholder="Contoh: Lab Jaringan Komputer"
            bind:value={nama}
            disabled={mengirim}
          />
        </div>

        <div class="medan">
          <label for="lab-kapasitas">Kapasitas (opsional)</label>
          <input
            id="lab-kapasitas"
            type="text"
            inputmode="numeric"
            placeholder="0 - 1000"
            bind:value={kapasitasTeks}
            disabled={mengirim}
          />
        </div>

        <div class="medan">
          <label for="lab-lokasi">Lokasi (opsional)</label>
          <input
            id="lab-lokasi"
            type="text"
            maxlength="100"
            placeholder="Contoh: Gedung B Lantai 2"
            bind:value={lokasi}
            disabled={mengirim}
          />
        </div>

        <div class="aksi-modal-kanan">
          <button type="button" class="tombol" disabled={mengirim} onclick={tutupModal}>Batal</button>
          <button type="submit" class="tombol utama" disabled={mengirim}>
            {mengirim ? "Menyimpan..." : editId !== null ? "Simpan Perubahan" : "Tambah Lab"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
