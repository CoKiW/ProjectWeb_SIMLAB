<script lang="ts">
  import { api, ApiError } from "../lib/api";
  import type { AkunAdmin } from "../lib/tipe";

  type StatusFilter = "semua" | "menunggu" | "aktif" | "nonaktif";
  type ModalAkun =
    | { jenis: "tambah" }
    | { jenis: "ubah"; akun: AkunAdmin }
    | { jenis: "reset"; akun: AkunAdmin };

  let daftar = $state<AkunAdmin[]>([]);
  let memuat = $state(true);
  let versi = $state(0);
  let galat = $state("");
  let pesanSukses = $state("");

  // Pencarian & filter status
  let cariInput = $state("");
  let cariAktif = $state("");
  let filterStatus = $state<StatusFilter>("semua");

  // Modal & isian
  let modal = $state<ModalAkun | null>(null);
  let username = $state("");
  let nama = $state("");
  let passwordBaru = $state("");
  let konfirmasiPassword = $state("");
  let tampilPassword = $state(false);
  let galatForm = $state("");
  let mengirim = $state(false);

  // Loading & konfirmasi aksi per baris
  let prosesId = $state<number | null>(null);
  let konfirmasiTolakId = $state<number | null>(null);

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal.");
  const statusAkun = (a: AkunAdmin): "menunggu" | "aktif" | "nonaktif" => {
    if (Boolean(a.menunggu_konfirmasi)) return "menunggu";
    if (Boolean(a.aktif)) return "aktif";
    return "nonaktif";
  };

  const jumlahMenunggu = $derived(daftar.filter((a) => statusAkun(a) === "menunggu").length);
  const daftarTampil = $derived(
    filterStatus === "semua" ? daftar : daftar.filter((a) => statusAkun(a) === filterStatus),
  );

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
    konfirmasiTolakId = null;
    cariAktif = cariInput.trim();
  }

  function resetCari() {
    cariInput = "";
    cariAktif = "";
    filterStatus = "semua";
    konfirmasiTolakId = null;
    pesanSukses = "";
  }

  function bukaTambah() {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    konfirmasiTolakId = null;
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
    konfirmasiTolakId = null;
    nama = akun.nama;
    modal = { jenis: "ubah", akun };
  }

  function bukaReset(akun: AkunAdmin) {
    pesanSukses = "";
    galat = "";
    galatForm = "";
    konfirmasiTolakId = null;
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

  async function setujui(akun: AkunAdmin) {
    galat = "";
    pesanSukses = "";
    konfirmasiTolakId = null;
    prosesId = akun.id;
    try {
      const hasil = await api<{ pesan: string }>(`/api/admin/akun/${akun.id}/setujui`, {
        method: "PUT",
      });
      pesanSukses = `${hasil.pesan}: ${akun.nama} (${akun.username}).`;
      versi += 1;
    } catch (err) {
      galat = pesanGalat(err);
    } finally {
      prosesId = null;
    }
  }

  async function tolak(akun: AkunAdmin) {
    galat = "";
    pesanSukses = "";
    prosesId = akun.id;
    try {
      const hasil = await api<{ pesan: string }>(`/api/admin/akun/${akun.id}/tolak`, {
        method: "DELETE",
      });
      konfirmasiTolakId = null;
      pesanSukses = `${hasil.pesan}: ${akun.nama} (${akun.username}).`;
      versi += 1;
    } catch (err) {
      galat = pesanGalat(err);
      konfirmasiTolakId = null;
    } finally {
      prosesId = null;
    }
  }

  async function ubahStatusAktif(akun: AkunAdmin) {
    galat = "";
    pesanSukses = "";
    konfirmasiTolakId = null;
    prosesId = akun.id;
    try {
      const targetAktif = statusAkun(akun) !== "aktif";
      const hasil = await api<{ pesan: string }>(`/api/admin/akun/${akun.id}/aktif`, {
        method: "PUT",
        body: { aktif: targetAktif },
      });
      pesanSukses = `${hasil.pesan} (${akun.nama}).`;
      versi += 1;
    } catch (err) {
      galat = pesanGalat(err);
    } finally {
      prosesId = null;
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
    {#if cariAktif || filterStatus !== "semua"}
      <button type="button" class="tombol" onclick={resetCari}>Reset</button>
    {/if}
  </form>

  <button type="button" class="tombol utama" onclick={bukaTambah}>+ Tambah Mahasiswa</button>
</div>

<div class="filter-status" role="group" aria-label="Filter status akun">
  <button
    type="button"
    class={["tombol kecil", filterStatus === "semua" && "utama"]}
    onclick={() => (filterStatus = "semua")}
  >
    Semua
  </button>
  <button
    type="button"
    class={["tombol kecil", filterStatus === "menunggu" && "utama"]}
    onclick={() => (filterStatus = "menunggu")}
  >
    Menunggu
    {#if jumlahMenunggu > 0}
      <span class="badge-hitung">{jumlahMenunggu}</span>
    {/if}
  </button>
  <button
    type="button"
    class={["tombol kecil", filterStatus === "aktif" && "utama"]}
    onclick={() => (filterStatus = "aktif")}
  >
    Aktif
  </button>
  <button
    type="button"
    class={["tombol kecil", filterStatus === "nonaktif" && "utama"]}
    onclick={() => (filterStatus = "nonaktif")}
  >
    Nonaktif
  </button>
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
{:else if daftarTampil.length === 0}
  <p class="kosong-daftar">
    {#if filterStatus === "menunggu"}
      Tidak ada pengajuan akun yang menunggu konfirmasi.
    {:else if cariAktif}
      Tidak ada akun yang cocok dengan "{cariAktif}".
    {:else}
      Belum ada data akun pada filter ini.
    {/if}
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
        {#each daftarTampil as a (a.id)}
          <tr>
            <td><code>{a.username}</code></td>
            <td><strong>{a.nama}</strong></td>
            <td><span class="lencana lencana-peran">{a.peran}</span></td>
            <td>
              {#if statusAkun(a) === "menunggu"}
                <span class="lencana lencana-menunggu">Menunggu</span>
              {:else if statusAkun(a) === "aktif"}
                <span class="lencana lencana-aktif">Aktif</span>
              {:else}
                <span class="lencana lencana-nonaktif">Nonaktif</span>
              {/if}
            </td>
            <td>
              {#if a.peran === "laboran"}
                <span class="teks-redup">Dilindungi</span>
              {:else if statusAkun(a) === "menunggu"}
                <div class="aksi-baris">
                  {#if konfirmasiTolakId === a.id}
                    <button
                      type="button"
                      class="tombol kecil bahaya-isi"
                      disabled={prosesId === a.id}
                      onclick={() => tolak(a)}
                    >
                      {prosesId === a.id ? "Memproses..." : "Yakin Tolak"}
                    </button>
                    <button
                      type="button"
                      class="tombol kecil"
                      disabled={prosesId === a.id}
                      onclick={() => (konfirmasiTolakId = null)}
                    >
                      Batal
                    </button>
                  {:else}
                    <button
                      type="button"
                      class="tombol kecil utama"
                      disabled={prosesId === a.id}
                      onclick={() => setujui(a)}
                    >
                      {prosesId === a.id ? "Memproses..." : "Setujui"}
                    </button>
                    <button
                      type="button"
                      class="tombol kecil bahaya"
                      disabled={prosesId === a.id}
                      onclick={() => (konfirmasiTolakId = a.id)}
                    >
                      Tolak
                    </button>
                  {/if}
                </div>
              {:else}
                <div class="aksi-baris">
                  <button type="button" class="tombol kecil" onclick={() => bukaUbah(a)}>Ubah Nama</button>
                  <button type="button" class="tombol kecil" onclick={() => bukaReset(a)}>Reset Password</button>
                  <button
                    type="button"
                    class={["tombol kecil", statusAkun(a) === "aktif" && "bahaya"]}
                    disabled={prosesId === a.id}
                    onclick={() => ubahStatusAktif(a)}
                  >
                    {prosesId === a.id
                      ? "Memproses..."
                      : statusAkun(a) === "aktif"
                        ? "Nonaktifkan"
                        : "Aktifkan"}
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
