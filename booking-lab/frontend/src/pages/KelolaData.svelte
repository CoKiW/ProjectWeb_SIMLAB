<script lang="ts">
  import KelolaAkun from "./KelolaAkun.svelte";
  import KelolaBarang from "./KelolaBarang.svelte";
  import KelolaLab from "./KelolaLab.svelte";

  type TabMaster = "barang" | "akun" | "lab";
  let tab = $state<TabMaster>("barang");
</script>

<section>
  <h2>Kelola Data Master</h2>

  <div class="tab-master" role="tablist" aria-label="Kategori data master">
    <button
      type="button"
      role="tab"
      aria-selected={tab === "barang"}
      class={["tombol", tab === "barang" && "utama"]}
      onclick={() => (tab = "barang")}
    >
      Barang
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={tab === "akun"}
      class={["tombol", tab === "akun" && "utama"]}
      onclick={() => (tab = "akun")}
    >
      Akun Mahasiswa
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={tab === "lab"}
      class={["tombol", tab === "lab" && "utama"]}
      onclick={() => (tab = "lab")}
    >
      Laboratorium
    </button>
  </div>

  {#if tab === "barang"}
    <KelolaBarang />
  {:else if tab === "akun"}
    <KelolaAkun />
  {:else}
    <KelolaLab />
  {/if}
</section>
