<script lang="ts">
  import { onMount } from "svelte";
  import { rute } from "./lib/router.svelte";
  import { keluar, pulihkanSesi, sesi } from "./lib/sesi.svelte";
  import Barang from "./pages/Barang.svelte";
  import BookingSaya from "./pages/BookingSaya.svelte";
  import Jadwal from "./pages/Jadwal.svelte";
  import KelolaData from "./pages/KelolaData.svelte";
  import Login from "./pages/Login.svelte";
  import PeminjamanSaya from "./pages/PeminjamanSaya.svelte";
  import Persetujuan from "./pages/Persetujuan.svelte";
  import UbahPassword from "./pages/UbahPassword.svelte";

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
      {#if sesi.pengguna.peran === "mahasiswa"}
        <a href="#/booking-saya" class={[rute.path === "/booking-saya" && "aktif"]}>Booking Saya</a>
        <a href="#/barang" class={[rute.path === "/barang" && "aktif"]}>Barang</a>
        <a href="#/peminjaman-saya" class={[rute.path === "/peminjaman-saya" && "aktif"]}>Peminjaman Saya</a>
      {:else}
        <a href="#/persetujuan" class={[rute.path === "/persetujuan" && "aktif"]}>Persetujuan</a>
        <a href="#/kelola" class={[rute.path === "/kelola" && "aktif"]}>Data Master</a>
      {/if}
      <a href="#/password" class={[rute.path === "/password" && "aktif"]}>Password</a>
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
    {:else if rute.path === "/booking-saya"}
      {#if sesi.pengguna.peran === "mahasiswa"}
        <BookingSaya />
      {:else}
        <h2>Halaman khusus mahasiswa</h2>
        <p><a href="#/jadwal">Kembali ke jadwal</a></p>
      {/if}
    {:else if rute.path === "/barang"}
      {#if sesi.pengguna.peran === "mahasiswa"}
        <Barang />
      {:else}
        <h2>Halaman khusus mahasiswa</h2>
        <p><a href="#/jadwal">Kembali ke jadwal</a></p>
      {/if}
    {:else if rute.path === "/peminjaman-saya"}
      {#if sesi.pengguna.peran === "mahasiswa"}
        <PeminjamanSaya />
      {:else}
        <h2>Halaman khusus mahasiswa</h2>
        <p><a href="#/jadwal">Kembali ke jadwal</a></p>
      {/if}
    {:else if rute.path === "/persetujuan"}
      {#if sesi.pengguna.peran === "laboran"}
        <Persetujuan />
      {:else}
        <h2>Halaman khusus laboran</h2>
        <p><a href="#/jadwal">Kembali ke jadwal</a></p>
      {/if}
    {:else if rute.path === "/kelola"}
      {#if sesi.pengguna.peran === "laboran"}
        <KelolaData />
      {:else}
        <h2>Halaman khusus laboran</h2>
        <p><a href="#/jadwal">Kembali ke jadwal</a></p>
      {/if}
    {:else if rute.path === "/password"}
      <UbahPassword />
    {:else}
      <h2>Halaman tidak ditemukan</h2>
      <p><a href="#/jadwal">Kembali ke jadwal</a></p>
    {/if}
  </main>
{/if}
