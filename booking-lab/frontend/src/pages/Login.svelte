<script lang="ts">
  import { ApiError } from "../lib/api";
  import { masuk } from "../lib/sesi.svelte";

  let username = $state("");
  let password = $state("");
  let tampilkanPassword = $state(false);
  let sedangProses = $state(false);
  let pesanError = $state("");
  let kesalahan = $state({ username: "", password: "" });

  // Pemeriksaan di sisi pengguna: murah dan cepat, sebelum apa pun dikirim ke server
  function periksaIsian() {
    kesalahan.username = username.trim() ? "" : "NIM atau username wajib diisi";
    kesalahan.password = password ? "" : "Password wajib diisi";
    return !kesalahan.username && !kesalahan.password;
  }

  async function kirim(e: SubmitEvent) {
    e.preventDefault();
    pesanError = "";
    if (!periksaIsian()) return;

    sedangProses = true;
    try {
      await masuk(username.trim(), password);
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

    {#if pesanError}
      <div class="peringatan" role="alert">{pesanError}</div>
    {/if}

    <div class="medan">
      <label for="username">NIM / Username</label>
      <input
        id="username"
        type="text"
        autocomplete="username"
        inputmode="text"
        bind:value={username}
        aria-invalid={kesalahan.username ? "true" : "false"}
        disabled={sedangProses}
      />
      {#if kesalahan.username}<span class="pesan-medan">{kesalahan.username}</span>{/if}
    </div>

    <div class="medan">
      <label for="password">Password</label>
      <input
        id="password"
        type={tampilkanPassword ? "text" : "password"}
        autocomplete="current-password"
        bind:value={password}
        aria-invalid={kesalahan.password ? "true" : "false"}
        disabled={sedangProses}
      />
      {#if kesalahan.password}<span class="pesan-medan">{kesalahan.password}</span>{/if}
    </div>

    <label class="centang">
      <input type="checkbox" bind:checked={tampilkanPassword} />
      Tampilkan password
    </label>

    <button class="tombol utama penuh" type="submit" disabled={sedangProses}>
      {sedangProses ? "Memproses..." : "Masuk"}
    </button>
  </form>
</main>
