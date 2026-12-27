<script lang="ts">
  import { onMount } from "svelte";
  import { rute } from "./lib/router.svelte";
  import { keluar, pulihkanSesi, sesi } from "./lib/sesi.svelte";
  import Jadwal from "./pages/Jadwal.svelte";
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

    <nav aria-label="Menu utama">
      <a href="#/jadwal" class={[rute.path === "/jadwal" && "aktif"]}>Jadwal Lab</a>
    </nav>

    <div class="info-pengguna">
      <span>{sesi.pengguna.nama}</span>
      <span class="lencana">{sesi.pengguna.peran}</span>
      <button class="tombol" onclick={keluar}>Keluar</button>
    </div>
  </header>

  <main class="isi">
    {#if rute.path === "/jadwal"}
      <Jadwal />
    {:else}
      <h2>Halaman tidak ditemukan</h2>
      <p><a href="#/jadwal">Kembali ke jadwal</a></p>
    {/if}
  </main>
{/if}
