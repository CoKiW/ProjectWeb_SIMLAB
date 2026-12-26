<script lang="ts">
  import { onMount } from "svelte";
  import { keluar, pulihkanSesi, sesi } from "./lib/sesi.svelte";
  import Login from "./pages/Login.svelte";

  onMount(pulihkanSesi);
</script>

{#if sesi.memuat}
  <p class="memuat">Memuat...</p>
{:else if !sesi.pengguna}
  <Login />
{:else}
  <header class="bilah-atas">
    <strong class="merek">SIMLAB</strong>
    <div class="info-pengguna">
      <span>{sesi.pengguna.nama}</span>
      <span class="lencana">{sesi.pengguna.peran}</span>
      <button class="tombol" onclick={keluar}>Keluar</button>
    </div>
  </header>

  <main class="isi">
    <h2>Halo, {sesi.pengguna.nama}</h2>
    <p>Login berhasil. Halaman jadwal lab akan dibuat di langkah berikutnya.</p>
  </main>
{/if}
