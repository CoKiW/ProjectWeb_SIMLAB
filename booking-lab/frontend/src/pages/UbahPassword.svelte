<script lang="ts">
  import { api, ApiError } from "../lib/api";

  const MIN_PASSWORD = 8;
  const MAKS_PASSWORD = 72;

  let passwordLama = $state("");
  let passwordBaru = $state("");
  let konfirmasi = $state("");
  let tampilkan = $state(false);
  let galat = $state("");
  let pesanSukses = $state("");
  let mengirim = $state(false);

  const tipeInput = $derived(tampilkan ? "text" : "password");

  function validasi(): string {
    if (!passwordLama) return "Password lama wajib diisi.";
    if (passwordBaru.length < MIN_PASSWORD || passwordBaru.length > MAKS_PASSWORD) {
      return `Password baru harus ${MIN_PASSWORD} sampai ${MAKS_PASSWORD} karakter.`;
    }
    if (passwordBaru !== konfirmasi) return "Konfirmasi password baru tidak sama.";
    return "";
  }

  async function simpan(e: SubmitEvent) {
    e.preventDefault();
    pesanSukses = "";
    galat = validasi();
    if (galat) return;

    mengirim = true;
    try {
      const hasil = await api<{ pesan: string }>("/api/akun/password", {
        method: "PUT",
        body: {
          password_lama: passwordLama,
          password_baru: passwordBaru,
        },
      });
      pesanSukses = hasil.pesan;
      passwordLama = "";
      passwordBaru = "";
      konfirmasi = "";
    } catch (err) {
      galat = err instanceof ApiError ? err.message : "Gagal mengubah password.";
    } finally {
      mengirim = false;
    }
  }
</script>

<section class="form-sempit">
  <h2>Ubah Password</h2>
  <p class="petunjuk">Password baru harus {MIN_PASSWORD} sampai {MAKS_PASSWORD} karakter.</p>

  <div class="kartu">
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

    <form onsubmit={simpan} novalidate>
      <div class="medan">
        <label for="pw-lama">Password lama</label>
        <input
          id="pw-lama"
          type={tipeInput}
          autocomplete="current-password"
          bind:value={passwordLama}
          disabled={mengirim}
        />
      </div>

      <div class="medan">
        <label for="pw-baru">Password baru</label>
        <input
          id="pw-baru"
          type={tipeInput}
          autocomplete="new-password"
          bind:value={passwordBaru}
          disabled={mengirim}
        />
      </div>

      <div class="medan">
        <label for="pw-konfirmasi">Ulangi password baru</label>
        <input
          id="pw-konfirmasi"
          type={tipeInput}
          autocomplete="new-password"
          bind:value={konfirmasi}
          disabled={mengirim}
        />
      </div>

      <label class="centang">
        <input type="checkbox" bind:checked={tampilkan} />
        Tampilkan password
      </label>

      <button type="submit" class="tombol utama penuh" disabled={mengirim}>
        {mengirim ? "Memproses..." : "Simpan Password Baru"}
      </button>
    </form>
  </div>
</section>
