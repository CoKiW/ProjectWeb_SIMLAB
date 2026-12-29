<script lang="ts">
  import { api, ApiError } from "../lib/api";
  import type { AkunAdmin } from "../lib/tipe";

  type ModalAkun =
    | { jenis: "tambah" }
    | { jenis: "ubah"; akun: AkunAdmin }
    | { jenis: "reset"; akun: AkunAdmin };

  let daftar = $state<AkunAdmin[]>([]);
  let memuat = $state(true);
  let versi = $state(0);
  let galat = $state("");
  let pesanSukses = $state("");

  // Pencarian
  let cariInput = $state("");
  let cariAktif = $state("");

  // Modal & isian
  let modal = $state<ModalAkun | null>(null);
  let username = $state("");
  let nama = $state("");
  let passwordBaru = $state("");
  let konfirmasiPassword = $state("");
  let tampilPassword = $state(false);
  let galatForm = $state("");
  let mengirim = $state(false);

  // Loading tombol aktif/nonaktif per baris
  let prosesAktifId = $state<number | null>(null);

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal.");
  const isAktif = (a: AkunAdmin) => Boolean(a.aktif);

  $effect(() => {
    const kata = cariAktif;
    void versi;
    let batal = false;
    memuat = true;
    galat = "";

    const url = kata ? `/api/admin/akun?cari=${encodeURIComponent(kata)}` : "/api/admin/akun";
    api<AkunAdmin[]>(url)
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

  function jalankanCari(e: SubmitEvent) {
    e.preventDefault();
    pesanSukses = "";
    cariAktif = cariInput.trim();
  }

  function resetCari() {
    cariInput = "";
    cariAktif = "";
    pesanSukses = "";
  }

  function bukaTambah() {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    username = "";
    nama = "";
    passwordBaru = "";
    konfirmasiPassword = "";
    tampilPassword = false;
    modal = { jenis: "tambah" };
  }

  function bukaUbah(akun: AkunAdmin) {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    nama = akun.nama;
    modal = { jenis: "ubah", akun };
  }

  function bukaReset(akun: AkunAdmin) {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    passwordBaru = "";
    konfirmasiPassword = "";
    tampilPassword = false;
    modal = { jenis: "reset", akun };
  }

  function tutupModal() {
    if (!mengirim) modal = null;
  }

  async function kirimForm(e: SubmitEvent) {
    e.preventDefault();
    if (!modal) return;
    galatForm = "";

    if (modal.jenis === "tambah") {
      const nim = username.trim();
      const namaTrim = nama.trim();
      if (!/^[0-9]{6,20}$/.test(nim)) {
        galatForm = "NIM harus berupa angka, 6 sampai 20 digit.";
        return;
      }
      if (!namaTrim) {
        galatForm = "Nama wajib diisi.";
        return;
      }
      if (namaTrim.length > 100) {
        galatForm = "Nama maksimal 100 karakter.";
        return;
      }
      if (!passwordBaru) {
        galatForm = "Password awal wajib diisi.";
        return;
      }
      if (passwordBaru !== konfirmasiPassword) {
        galatForm = "Konfirmasi password tidak cocok.";
        return;
      }

      mengirim = true;
      try {
        const hasil = await api<{ pesan: string }>("/api/admin/akun", {
          method: "POST",
          body: { username: nim, nama: namaTrim, password: passwordBaru },
        });
        modal = null;
        pesanSukses = hasil.pesan;
        versi += 1;
      } catch (err) {
        galatForm = pesanGalat(err);
      } finally {
        mengirim = false;
      }
      return;
    }

    if (modal.jenis === "ubah") {
      const namaTrim = nama.trim();
      if (!namaTrim) {
        galatForm = "Nama wajib diisi.";
        return;
      }
      if (namaTrim.length > 100) {
        galatForm = "Nama maksimal 100 karakter.";
        return;
      }

      const target = modal.akun;
      mengirim = true;
      try {
        const hasil = await api<{ pesan: string }>(`/api/admin/akun/${target.id}`, {
          method: "PUT",
          body: { nama: namaTrim },
        });
        modal = null;
        pesanSukses = hasil.pesan;
        versi += 1;
      } catch (err) {
        galatForm = pesanGalat(err);
      } finally {
        mengirim = false;
      }
      return;
    }

    if (modal.jenis === "reset") {
      if (!passwordBaru) {
        galatForm = "Password baru wajib diisi.";
        return;
      }
      if (passwordBaru !== konfirmasiPassword) {
        galatForm = "Konfirmasi password tidak cocok.";
        return;
      }

      const target = modal.akun;
      mengirim = true;
      try {
        const hasil = await api<{ pesan: string }>(`/api/admin/akun/${target.id}/reset-password`, {
          method: "PUT",
          body: { password_baru: passwordBaru },
        });
        modal = null;
        pesanSukses = `${hasil.pesan} untuk ${target.nama} (${target.username}).`;
      } catch (err) {
        galatForm = pesanGalat(err);
      } finally {
        mengirim = false;
      }
    }
  }

  async function ubahStatusAktif(akun: AkunAdmin) {
    galat = "";
    pesanSukses = "";
    prosesAktifId = akun.id;
    try {
      const targetAktif = !isAktif(akun);
      const hasil = await api<{ pesan: string }>(`/api/admin/akun/${akun.id}/aktif`, {
        method: "PUT",
        body: { aktif: targetAktif },
      });
      pesanSukses = `${hasil.pesan} (${akun.nama}).`;
      versi += 1;
    } catch (err) {
      galat = pesanGalat(err);
    } finally {
      prosesAktifId = null;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && modal) tutupModal();
  }}
/>

<div class="bilah-alat">
  <form class="form-cari" onsubmit={jalankanCari}>
    <input
      type="search"
      aria-label="Cari akun berdasarkan NIM atau nama"
      placeholder="Cari NIM atau nama..."
      bind:value={cariInput}
    />
    <button type="submit" class="tombol">Cari</button>
    {#if cariAktif}
      <button type="button" class="tombol" onclick={resetCari}>Reset</button>
    {/if}
  </form>

  <button type="button" class="tombol utama" onclick={bukaTambah}>+ Tambah Mahasiswa</button>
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
  <p class="memuat">Memuat daftar akun...</p>
{:else if daftar.length === 0}
  <p class="kosong-daftar">
    {cariAktif ? `Tidak ada akun yang cocok dengan "${cariAktif}".` : "Belum ada data akun."}
  </p>
{:else}
  <div class="gulir">
    <table class="tabel-data">
      <thead>
        <tr>
          <th scope="col">NIM / Username</th>
          <th scope="col">Nama</th>
          <th scope="col">Peran</th>
          <th scope="col">Status</th>
          <th scope="col">Aksi</th>
        </tr>
      </thead>
      <tbody>
        {#each daftar as a (a.id)}
          <tr>
            <td><code>{a.username}</code></td>
            <td><strong>{a.nama}</strong></td>
            <td><span class="lencana">{a.peran}</span></td>
            <td>
              <span class={["lencana", isAktif(a) ? "lencana-aktif" : "lencana-nonaktif"]}>
                {isAktif(a) ? "Aktif" : "Nonaktif"}
              </span>
            </td>
            <td>
              {#if a.peran === "laboran"}
                <span class="teks-redup">Dilindungi</span>
              {:else}
                <div class="aksi-baris">
                  <button type="button" class="tombol kecil" onclick={() => bukaUbah(a)}>Ubah Nama</button>
                  <button type="button" class="tombol kecil" onclick={() => bukaReset(a)}>Reset Password</button>
                  <button
                    type="button"
                    class={["tombol kecil", isAktif(a) && "bahaya"]}
                    disabled={prosesAktifId === a.id}
                    onclick={() => ubahStatusAktif(a)}
                  >
                    {prosesAktifId === a.id ? "Memproses..." : isAktif(a) ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </div>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

{#if modal}
  <div
    class="latar-modal"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) tutupModal();
    }}
  >
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-modal-akun">
      <div class="kepala-modal">
        <h3 id="judul-modal-akun">
          {#if modal.jenis === "tambah"}
            Tambah Akun Mahasiswa
          {:else if modal.jenis === "ubah"}
            Ubah Nama Mahasiswa
          {:else}
            Reset Password Mahasiswa
          {/if}
        </h3>
        <button type="button" class="tombol-tutup" aria-label="Tutup formulir" disabled={mengirim} onclick={tutupModal}>
          &times;
        </button>
      </div>

      {#if modal.jenis !== "tambah"}
        <div class="ringkasan-booking">
          <div><strong>NIM:</strong> {modal.akun.username}</div>
          <div><strong>Nama:</strong> {modal.akun.nama}</div>
        </div>
      {/if}

      {#if galatForm}
        <div class="peringatan" role="alert">{galatForm}</div>
      {/if}

      <form onsubmit={kirimForm} novalidate>
        {#if modal.jenis === "tambah"}
          <div class="medan">
            <label for="akun-nim">NIM (6 - 20 digit angka)</label>
            <input
              id="akun-nim"
              type="text"
              inputmode="numeric"
              maxlength="20"
              placeholder="Contoh: 23051204001"
              bind:value={username}
              disabled={mengirim}
            />
          </div>
        {/if}

        {#if modal.jenis === "tambah" || modal.jenis === "ubah"}
          <div class="medan">
            <label for="akun-nama">Nama lengkap</label>
            <input
              id="akun-nama"
              type="text"
              maxlength="100"
              placeholder="Contoh: Siti Rahmawati"
              bind:value={nama}
              disabled={mengirim}
            />
          </div>
        {/if}

        {#if modal.jenis === "tambah" || modal.jenis === "reset"}
          <div class="medan">
            <label for="akun-pass">{modal.jenis === "tambah" ? "Password awal" : "Password baru"}</label>
            <input
              id="akun-pass"
              type={tampilPassword ? "text" : "password"}
              autocomplete="new-password"
              bind:value={passwordBaru}
              disabled={mengirim}
            />
          </div>

          <div class="medan">
            <label for="akun-pass-konf">Ulangi password</label>
            <input
              id="akun-pass-konf"
              type={tampilPassword ? "text" : "password"}
              autocomplete="new-password"
              bind:value={konfirmasiPassword}
              disabled={mengirim}
            />
          </div>

          <label class="cek-tampil-sandi">
            <input type="checkbox" bind:checked={tampilPassword} disabled={mengirim} />
            Tampilkan password
          </label>
        {/if}

        <div class="aksi-modal-kanan">
          <button type="button" class="tombol" disabled={mengirim} onclick={tutupModal}>Batal</button>
          <button type="submit" class="tombol utama" disabled={mengirim}>
            {#if mengirim}
              Menyimpan...
            {:else if modal.jenis === "tambah"}
              Tambah Akun
            {:else if modal.jenis === "ubah"}
              Simpan Nama
            {:else}
              Reset Password
            {/if}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
