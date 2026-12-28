<script lang="ts">
  import { onMount } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { tanggalLengkap } from "../lib/tanggal";
  import type { BookingSaya, Slot, StatusBooking } from "../lib/tipe";

  type FilterStatus = "semua" | StatusBooking;

  const LABEL_STATUS: Record<StatusBooking, string> = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
  };

  const PILIHAN_FILTER: { nilai: FilterStatus; label: string }[] = [
    { nilai: "semua", label: "Semua" },
    { nilai: "menunggu", label: "Menunggu" },
    { nilai: "disetujui", label: "Disetujui" },
    { nilai: "ditolak", label: "Ditolak" },
    { nilai: "dibatalkan", label: "Dibatalkan" },
  ];

  let daftar = $state<BookingSaya[]>([]);
  let slots = $state<Slot[]>([]);
  let filter = $state<FilterStatus>("semua");
  let memuat = $state(true);
  let galat = $state("");
  let pesanSukses = $state("");

  // Menyimpan booking yang sedang diminta konfirmasi pembatalannya
  let akanBatal = $state<BookingSaya | null>(null);
  let membatalkan = $state(false);
  let galatBatal = $state("");

  const daftarTampil = $derived(filter === "semua" ? daftar : daftar.filter((b) => b.status === filter));

  function formatJam(mulai: number, selesai: number): string {
    const sMulai = slots.find((s) => s.no === mulai);
    const sSelesai = slots.find((s) => s.no === selesai);
    const labelSlot = mulai === selesai ? `Jam ${mulai}` : `Jam ${mulai}-${selesai}`;
    if (sMulai && sSelesai) return `${labelSlot} (${sMulai.mulai} - ${sSelesai.selesai})`;
    return labelSlot;
  }

  async function muatData() {
    memuat = true;
    galat = "";
    try {
      const [hasilBooking, hasilSlots] = await Promise.all([
        api<BookingSaya[]>("/api/bookings/saya"),
        api<Slot[]>("/api/slots"),
      ]);
      daftar = hasilBooking;
      slots = hasilSlots;
    } catch (e) {
      galat = e instanceof ApiError ? e.message : "Gagal memuat riwayat booking.";
    } finally {
      memuat = false;
    }
  }

  onMount(muatData);

  const bukaKonfirmasi = (booking: BookingSaya) => {
    galatBatal = "";
    pesanSukses = "";
    akanBatal = booking;
  };

  async function konfirmasiBatal() {
    if (!akanBatal) return;
    membatalkan = true;
    galatBatal = "";
    try {
      const hasil = await api<{ pesan: string }>(`/api/bookings/${akanBatal.id}`, {
        method: "DELETE",
      });
      akanBatal = null;
      pesanSukses = hasil.pesan;
      await muatData();
    } catch (e) {
      galatBatal = e instanceof ApiError ? e.message : "Gagal membatalkan booking.";
    } finally {
      membatalkan = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && akanBatal && !membatalkan) akanBatal = null;
  }}
/>

<section>
  <div class="kepala-halaman">
    <h2>Booking Saya</h2>
    <a href="#/jadwal" class="tombol utama">+ Ajukan di Jadwal</a>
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

  {#if memuat}
    <p class="memuat">Memuat riwayat booking...</p>
  {:else if daftar.length === 0}
    <div class="kartu kosong-kotak">
      <p>Belum ada pengajuan booking laboratorium.</p>
      <a href="#/jadwal" class="tombol utama">Lihat Jadwal Lab</a>
    </div>
  {:else}
    <div class="filter-status" role="group" aria-label="Saring berdasarkan status">
      {#each PILIHAN_FILTER as p (p.nilai)}
        <button
          type="button"
          class={["tombol kecil", filter === p.nilai && "utama"]}
          onclick={() => (filter = p.nilai)}
        >
          {p.label}
        </button>
      {/each}
    </div>

    {#if daftarTampil.length === 0}
      <div class="kartu kosong-kotak">
        <p>Tidak ada booking dengan status ini.</p>
      </div>
    {:else}
      <div class="daftar-kartu">
        {#each daftarTampil as b (b.id)}
          <article class="kartu kartu-item">
            <div class="kepala-item">
              <div>
                <h3 class="judul-item">{b.lab}</h3>
                <p class="meta-item">{tanggalLengkap(b.tanggal)} &middot; {formatJam(b.slot_mulai, b.slot_selesai)}</p>
              </div>
              <span class={["lencana-status", b.status]}>{LABEL_STATUS[b.status]}</span>
            </div>

            <p class="isi-item"><strong>Keperluan:</strong> {b.keperluan}</p>

            {#if b.catatan_admin}
              <div class="catatan-tolak">
                <strong>{b.status === "ditolak" ? "Alasan penolakan:" : "Catatan laboran:"}</strong>
                {b.catatan_admin}
              </div>
            {/if}

            {#if b.status === "menunggu" || b.status === "disetujui"}
              <div class="aksi-item">
                <button type="button" class="tombol kecil bahaya" onclick={() => bukaKonfirmasi(b)}>
                  Batalkan Booking
                </button>
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  {/if}
</section>

{#if akanBatal}
  <div
    class="latar-modal"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget && !membatalkan) akanBatal = null;
    }}
  >
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-batal">
      <div class="kepala-modal">
        <h3 id="judul-batal">Batalkan Booking?</h3>
        <button
          type="button"
          class="tombol-tutup"
          aria-label="Tutup dialog"
          disabled={membatalkan}
          onclick={() => (akanBatal = null)}
        >
          &times;
        </button>
      </div>

      <p class="teks-konfirmasi">
        Slot yang sudah kamu pesan akan langsung dilepas dan bisa dipakai mahasiswa lain.
      </p>

      <div class="ringkasan-booking">
        <div><strong>Lab:</strong> {akanBatal.lab}</div>
        <div>
          <strong>Waktu:</strong>
          {tanggalLengkap(akanBatal.tanggal)}, {formatJam(akanBatal.slot_mulai, akanBatal.slot_selesai)}
        </div>
        <div><strong>Keperluan:</strong> {akanBatal.keperluan}</div>
      </div>

      {#if galatBatal}
        <div class="peringatan" role="alert">{galatBatal}</div>
      {/if}

      <div class="aksi-modal">
        <button type="button" class="tombol" disabled={membatalkan} onclick={() => (akanBatal = null)}>
          Tidak Jadi
        </button>
        <button type="button" class="tombol bahaya-isi" disabled={membatalkan} onclick={konfirmasiBatal}>
          {membatalkan ? "Memproses..." : "Ya, Batalkan"}
        </button>
      </div>
    </div>
  </div>
{/if}
