<script lang="ts">
  import { ApiError } from "../lib/api";
  import { daftar, masuk } from "../lib/sesi.svelte";

  const MIN_PASSWORD = 8;
  const MAKS_PASSWORD = 72;

  let mode = $state<"masuk" | "daftar">("masuk");

  let username = $state("");
  let nama = $state("");
  let password = $state("");
  let konfirmasiPassword = $state("");
  let tampilkanPassword = $state(false);
  let sedangProses = $state(false);
  let pesanError = $state("");
  let pesanSukses = $state("");

  let kesalahanMasuk = $state({ username: "", password: "" });
  let kesalahanDaftar = $state({ username: "", nama: "", password: "", konfirmasi: "" });

  function gantiMode(tujuan: "masuk" | "daftar") {
    if (sedangProses || mode === tujuan) return;
    mode = tujuan;
    pesanError = "";
    pesanSukses = "";
    password = "";
    konfirmasiPassword = "";
    tampilkanPassword = false;
    kesalahanMasuk = { username: "", password: "" };
    kesalahanDaftar = { username: "", nama: "", password: "", konfirmasi: "" };
  }

  function periksaMasuk() {
    kesalahanMasuk.username = username.trim() ? "" : "NIM atau username wajib diisi";
    kesalahanMasuk.password = password ? "" : "Password wajib diisi";
    return !kesalahanMasuk.username && !kesalahanMasuk.password;
  }

  function periksaDaftar() {
    const nim = username.trim();
    const namaTrim = nama.trim();

    kesalahanDaftar.username = !nim
      ? "NIM wajib diisi"
      : !/^[0-9]{6,20}$/.test(nim)
        ? "NIM harus berupa angka, 6 sampai 20 digit"
        : "";
    kesalahanDaftar.nama = !namaTrim
      ? "Nama lengkap wajib diisi"
      : namaTrim.length > 100
        ? "Nama maksimal 100 karakter"
        : "";
    kesalahanDaftar.password = !password
      ? "Password wajib diisi"
      : password.length < MIN_PASSWORD
        ? `Password minimal ${MIN_PASSWORD} karakter`
        : password.length > MAKS_PASSWORD
          ? `Password maksimal ${MAKS_PASSWORD} karakter`
          : "";
    kesalahanDaftar.konfirmasi = !konfirmasiPassword
      ? "Konfirmasi password wajib diisi"
      : konfirmasiPassword !== password
        ? "Konfirmasi password tidak cocok"
        : "";

    return (
      !kesalahanDaftar.username &&
      !kesalahanDaftar.nama &&
      !kesalahanDaftar.password &&
      !kesalahanDaftar.konfirmasi
    );
  }

  async function kirim(e: SubmitEvent) {
    e.preventDefault();
    pesanError = "";
    pesanSukses = "";

    if (mode === "masuk") {
      if (!periksaMasuk()) return;
      sedangProses = true;
      try {
        await masuk(username.trim(), password);
      } catch (err) {
        pesanError = err instanceof ApiError ? err.message : "Terjadi kesalahan yang tidak dikenal";
      } finally {
        sedangProses = false;
      }
      return;
    }

    if (!periksaDaftar()) return;
    sedangProses = true;
    try {
      const nim = username.trim();
      const hasil = await daftar(nim, nama.trim(), password);
      username = nim;
      nama = "";
      password = "";
      konfirmasiPassword = "";
      tampilkanPassword = false;
      mode = "masuk";
      pesanSukses = hasil.pesan;
    } catch (err) {
      pesanError = err instanceof ApiError ? err.message : "Terjadi kesalahan yang tidak dikenal";
    } finally {
      sedangProses = false;
    }
  }
</script>

<main class="halaman-login">
  <form class="kartu form-login" onsubmit={kirim} novalidate>
    <div class="judul-login">
      <h1>SIMLAB</h1>
      <p>Sistem Informasi Manajemen Laboratorium</p>
    </div>

    <div class="tab-login" role="tablist" aria-label="Pilih masuk atau daftar akun">
      <button
        type="button"
        role="tab"
        aria-selected={mode === "masuk"}
        class={["tombol", mode === "masuk" && "utama"]}
        disabled={sedangProses}
        onclick={() => gantiMode("masuk")}
      >
        Masuk
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === "daftar"}
        class={["tombol", mode === "daftar" && "utama"]}
        disabled={sedangProses}
        onclick={() => gantiMode("daftar")}
      >
        Daftar Akun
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

    {#if pesanError}
      <div class="peringatan" role="alert">{pesanError}</div>
    {/if}

    {#if mode === "masuk"}
      <div class="medan">
        <label for="username">NIM / Username</label>
        <input
          id="username"
          type="text"
          autocomplete="username"
          inputmode="text"
          bind:value={username}
          aria-invalid={kesalahanMasuk.username ? "true" : "false"}
          disabled={sedangProses}
        />
        {#if kesalahanMasuk.username}<span class="pesan-medan">{kesalahanMasuk.username}</span>{/if}
      </div>

      <div class="medan">
        <label for="password">Password</label>
        <input
          id="password"
          type={tampilkanPassword ? "text" : "password"}
          autocomplete="current-password"
          bind:value={password}
          aria-invalid={kesalahanMasuk.password ? "true" : "false"}
          disabled={sedangProses}
        />
        {#if kesalahanMasuk.password}<span class="pesan-medan">{kesalahanMasuk.password}</span>{/if}
      </div>

      <label class="centang">
        <input type="checkbox" bind:checked={tampilkanPassword} disabled={sedangProses} />
        Tampilkan password
      </label>

      <button class="tombol utama penuh" type="submit" disabled={sedangProses}>
        {sedangProses ? "Memproses..." : "Masuk"}
      </button>
    {:else}
      <p class="catatan-daftar">
        NIM dipakai sebagai username login. Akun baru dapat digunakan setelah dikonfirmasi oleh laboran.
      </p>

      <div class="medan">
        <label for="reg-nim">NIM (6 - 20 digit angka)</label>
        <input
          id="reg-nim"
          type="text"
          inputmode="numeric"
          maxlength="20"
          autocomplete="username"
          placeholder="Contoh: 24051204001"
          bind:value={username}
          aria-invalid={kesalahanDaftar.username ? "true" : "false"}
          disabled={sedangProses}
        />
        {#if kesalahanDaftar.username}<span class="pesan-medan">{kesalahanDaftar.username}</span>{/if}
      </div>

      <div class="medan">
        <label for="reg-nama">Nama lengkap</label>
        <input
          id="reg-nama"
          type="text"
          maxlength="100"
          autocomplete="name"
          placeholder="Contoh: Siti Rahmawati"
          bind:value={nama}
          aria-invalid={kesalahanDaftar.nama ? "true" : "false"}
          disabled={sedangProses}
        />
        {#if kesalahanDaftar.nama}<span class="pesan-medan">{kesalahanDaftar.nama}</span>{/if}
      </div>

      <div class="medan">
        <label for="reg-password">Password (minimal {MIN_PASSWORD} karakter)</label>
        <input
          id="reg-password"
          type={tampilkanPassword ? "text" : "password"}
          autocomplete="new-password"
          bind:value={password}
          aria-invalid={kesalahanDaftar.password ? "true" : "false"}
          disabled={sedangProses}
        />
        {#if kesalahanDaftar.password}<span class="pesan-medan">{kesalahanDaftar.password}</span>{/if}
      </div>

      <div class="medan">
        <label for="reg-konfirmasi">Ulangi password</label>
        <input
          id="reg-konfirmasi"
          type={tampilkanPassword ? "text" : "password"}
          autocomplete="new-password"
          bind:value={konfirmasiPassword}
          aria-invalid={kesalahanDaftar.konfirmasi ? "true" : "false"}
          disabled={sedangProses}
        />
        {#if kesalahanDaftar.konfirmasi}<span class="pesan-medan">{kesalahanDaftar.konfirmasi}</span>{/if}
      </div>

      <label class="centang">
        <input type="checkbox" bind:checked={tampilkanPassword} disabled={sedangProses} />
        Tampilkan password
      </label>

      <button class="tombol utama penuh" type="submit" disabled={sedangProses}>
        {sedangProses ? "Mengirim pengajuan..." : "Ajukan Akun"}
      </button>
    {/if}
  </form>
</main>
