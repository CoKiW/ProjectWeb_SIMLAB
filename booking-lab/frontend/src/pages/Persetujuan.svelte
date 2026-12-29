<script lang="ts">
  import { onMount } from "svelte";
  import { api, ApiError } from "../lib/api";
  import { tanggalLengkap } from "../lib/tanggal";
  import type { BookingAdmin, PeminjamanAdmin, Slot, StatusBooking, StatusPeminjaman } from "../lib/tipe";

  type Tab = "booking" | "peminjaman";
  type FilterBooking = "semua" | StatusBooking;
  type FilterPinjam = "semua" | StatusPeminjaman;
  type AksiModal =
    | { jenis: "tolak-booking"; item: BookingAdmin }
    | { jenis: "tolak-pinjam"; item: PeminjamanAdmin }
    | { jenis: "kembali-pinjam"; item: PeminjamanAdmin };

  const MAKS_ALASAN = 200;

  const LABEL_BOOKING: Record<StatusBooking, string> = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
  };

  const LABEL_PINJAM: Record<StatusPeminjaman, string> = {
    menunggu: "Menunggu",
    dipinjam: "Dipinjam",
    dikembalikan: "Dikembalikan",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
  };

  const FILTER_BOOKING: { nilai: FilterBooking; label: string }[] = [
    { nilai: "menunggu", label: "Menunggu" },
    { nilai: "disetujui", label: "Disetujui" },
    { nilai: "ditolak", label: "Ditolak" },
    { nilai: "dibatalkan", label: "Dibatalkan" },
    { nilai: "semua", label: "Semua" },
  ];

  const FILTER_PINJAM: { nilai: FilterPinjam; label: string }[] = [
    { nilai: "menunggu", label: "Menunggu" },
    { nilai: "dipinjam", label: "Dipinjam" },
    { nilai: "dikembalikan", label: "Dikembalikan" },
    { nilai: "ditolak", label: "Ditolak" },
    { nilai: "dibatalkan", label: "Dibatalkan" },
    { nilai: "semua", label: "Semua" },
  ];

  let tab = $state<Tab>("booking");
  let filterBooking = $state<FilterBooking>("menunggu");
  let filterPinjam = $state<FilterPinjam>("menunggu");
  let versi = $state(0);

  let daftarBooking = $state<BookingAdmin[]>([]);
  let daftarPinjam = $state<PeminjamanAdmin[]>([]);
  let slots = $state<Slot[]>([]);
  let memuat = $state(true);
  let galat = $state("");
  let pesanSukses = $state("");

  let memprosesId = $state<number | null>(null);
  let aksi = $state<AksiModal | null>(null);
  let alasan = $state("");
  let galatModal = $state("");
  let mengirimModal = $state(false);

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal.");

  onMount(async () => {
    try {
      slots = await api<Slot[]>("/api/slots");
    } catch {
      // Kalau slot gagal dimuat, tampilan tetap jalan memakai teks "Jam X"
    }
  });

  $effect(() => {
    const t = tab;
    void versi;

    let batal = false;
    memuat = true;
    galat = "";

    if (t === "booking") {
      const f = filterBooking;
      api<BookingAdmin[]>(`/api/admin/bookings?status=${f}`)
        .then((hasil) => {
          if (!batal) daftarBooking = hasil;
        })
        .catch((e) => {
          if (!batal) galat = pesanGalat(e);
        })
        .finally(() => {
          if (!batal) memuat = false;
        });
    } else {
      const f = filterPinjam;
      api<PeminjamanAdmin[]>(`/api/admin/peminjaman?status=${f}`)
        .then((hasil) => {
          if (!batal) daftarPinjam = hasil;
        })
        .catch((e) => {
          if (!batal) galat = pesanGalat(e);
        })
        .finally(() => {
          if (!batal) memuat = false;
        });
    }

    return () => {
      batal = true;
    };
  });

  function formatJam(mulai: number, selesai: number): string {
    const sMulai = slots.find((s) => s.no === mulai);
    const sSelesai = slots.find((s) => s.no === selesai);
    const labelSlot = mulai === selesai ? `Jam ${mulai}` : `Jam ${mulai}-${selesai}`;
    if (sMulai && sSelesai) return `${labelSlot} (${sMulai.mulai} - ${sSelesai.selesai})`;
    return labelSlot;
  }

  function gantiTab(baru: Tab) {
    pesanSukses = "";
    tab = baru;
  }

  function bukaModal(baru: AksiModal) {
    pesanSukses = "";
    galatModal = "";
    alasan = "";
    aksi = baru;
  }

  function tutupModal() {
    if (!mengirimModal) aksi = null;
  }

  async function setujui(jenis: Tab, id: number) {
    memprosesId = id;
    galat = "";
    pesanSukses = "";
    try {
      const url = jenis === "booking" ? `/api/admin/bookings/${id}/setujui` : `/api/admin/peminjaman/${id}/setujui`;
      const hasil = await api<{ pesan: string }>(url, { method: "PUT" });
      pesanSukses = hasil.pesan;
      versi += 1;
    } catch (e) {
      galat = pesanGalat(e);
    } finally {
      memprosesId = null;
    }
  }

  async function kirimModal(e: SubmitEvent) {
    e.preventDefault();
    if (!aksi) return;

    const butuhAlasan = aksi.jenis === "tolak-booking" || aksi.jenis === "tolak-pinjam";
    const teksAlasan = alasan.trim();

    if (butuhAlasan) {
      if (!teksAlasan) {
        galatModal = "Alasan penolakan wajib diisi.";
        return;
      }
      if (teksAlasan.length > MAKS_ALASAN) {
        galatModal = `Alasan maksimal ${MAKS_ALASAN} karakter.`;
        return;
      }
    }

    mengirimModal = true;
    galatModal = "";
    try {
      let hasil: { pesan: string };
      if (aksi.jenis === "tolak-booking") {
        hasil = await api<{ pesan: string }>(`/api/admin/bookings/${aksi.item.id}/tolak`, {
          method: "PUT",
          body: { alasan: teksAlasan },
        });
      } else if (aksi.jenis === "tolak-pinjam") {
        hasil = await api<{ pesan: string }>(`/api/admin/peminjaman/${aksi.item.id}/tolak`, {
          method: "PUT",
          body: { alasan: teksAlasan },
        });
      } else {
        hasil = await api<{ pesan: string }>(`/api/admin/peminjaman/${aksi.item.id}/kembali`, {
          method: "PUT",
        });
      }
      aksi = null;
      pesanSukses = hasil.pesan;
      versi += 1;
    } catch (err) {
      galatModal = pesanGalat(err);
    } finally {
      mengirimModal = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && aksi) tutupModal();
  }}
/>

<section>
  <div class="kepala-halaman">
    <h2>Persetujuan Pengajuan</h2>
  </div>

  <div class="tab-halaman" role="tablist" aria-label="Jenis persetujuan">
    <button
      type="button"
      role="tab"
      aria-selected={tab === "booking"}
      class={["tab-tombol", tab === "booking" && "aktif"]}
      onclick={() => gantiTab("booking")}
    >
      Booking Lab
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={tab === "peminjaman"}
      class={["tab-tombol", tab === "peminjaman" && "aktif"]}
      onclick={() => gantiTab("peminjaman")}
    >
      Peminjaman Barang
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

  {#if tab === "booking"}
    <div class="filter-status" role="group" aria-label="Saring status booking">
      {#each FILTER_BOOKING as p (p.nilai)}
        <button
          type="button"
          class={["tombol kecil", filterBooking === p.nilai && "utama"]}
          onclick={() => (filterBooking = p.nilai)}
        >
          {p.label}
        </button>
      {/each}
    </div>

    {#if memuat}
      <p class="memuat">Memuat pengajuan booking...</p>
    {:else if daftarBooking.length === 0}
      <div class="kartu kosong-kotak">
        <p>Tidak ada pengajuan booking untuk filter ini.</p>
      </div>
    {:else}
      <div class="daftar-kartu">
        {#each daftarBooking as b (b.id)}
          <article class="kartu kartu-item">
            <div class="kepala-item">
              <div>
                <h3 class="judul-item">{b.lab}</h3>
                <p class="meta-item">
                  {tanggalLengkap(b.tanggal)} &middot; {formatJam(b.slot_mulai, b.slot_selesai)}
                </p>
                <p class="meta-item">
                  Pemohon: <strong>{b.pemohon}</strong> ({b.nim})
                </p>
              </div>
              <span class={["lencana-status", b.status]}>{LABEL_BOOKING[b.status]}</span>
            </div>

            <p class="isi-item"><strong>Keperluan:</strong> {b.keperluan}</p>

            {#if b.catatan_admin}
              <div class="catatan-tolak">
                <strong>{b.status === "ditolak" ? "Alasan penolakan:" : "Catatan:"}</strong>
                {b.catatan_admin}
              </div>
            {/if}

            {#if b.status === "menunggu"}
              <div class="aksi-item">
                <button
                  type="button"
                  class="tombol kecil utama"
                  disabled={memprosesId !== null}
                  onclick={() => setujui("booking", b.id)}
                >
                  {memprosesId === b.id ? "Memproses..." : "Setujui"}
                </button>
                <button
                  type="button"
                  class="tombol kecil bahaya"
                  disabled={memprosesId !== null}
                  onclick={() => bukaModal({ jenis: "tolak-booking", item: b })}
                >
                  Tolak
                </button>
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  {:else}
    <div class="filter-status" role="group" aria-label="Saring status peminjaman">
      {#each FILTER_PINJAM as p (p.nilai)}
        <button
          type="button"
          class={["tombol kecil", filterPinjam === p.nilai && "utama"]}
          onclick={() => (filterPinjam = p.nilai)}
        >
          {p.label}
        </button>
      {/each}
    </div>

    {#if memuat}
      <p class="memuat">Memuat pengajuan peminjaman...</p>
    {:else if daftarPinjam.length === 0}
      <div class="kartu kosong-kotak">
        <p>Tidak ada pengajuan peminjaman untuk filter ini.</p>
      </div>
    {:else}
      <div class="daftar-kartu">
        {#each daftarPinjam as p (p.id)}
          <article class="kartu kartu-item">
            <div class="kepala-item">
              <div>
                <h3 class="judul-item">{p.barang} &times; {p.jumlah} unit</h3>
                <p class="meta-item">
                  Diajukan: {tanggalLengkap(p.tanggal_pinjam)} &middot;
                  Rencana kembali: {tanggalLengkap(p.tanggal_kembali_rencana)}
                </p>
                <p class="meta-item">
                  Pemohon: <strong>{p.pemohon}</strong> ({p.nim})
                </p>
              </div>
              <div class="grup-lencana">
                {#if p.terlambat}
                  <span class="lencana-status terlambat">Terlambat</span>
                {/if}
                <span class={["lencana-status", p.status]}>{LABEL_PINJAM[p.status]}</span>
              </div>
            </div>

            {#if p.tanggal_kembali_aktual}
              <p class="isi-item">
                <strong>Dikembalikan pada:</strong> {tanggalLengkap(p.tanggal_kembali_aktual)}
              </p>
            {/if}

            {#if p.catatan_admin}
              <div class="catatan-tolak">
                <strong>{p.status === "ditolak" ? "Alasan penolakan:" : "Catatan:"}</strong>
                {p.catatan_admin}
              </div>
            {/if}

            {#if p.status === "menunggu" || p.status === "dipinjam"}
              <div class="aksi-item">
                {#if p.status === "menunggu"}
                  <button
                    type="button"
                    class="tombol kecil utama"
                    disabled={memprosesId !== null}
                    onclick={() => setujui("peminjaman", p.id)}
                  >
                    {memprosesId === p.id ? "Memproses..." : "Setujui"}
                  </button>
                  <button
                    type="button"
                    class="tombol kecil bahaya"
                    disabled={memprosesId !== null}
                    onclick={() => bukaModal({ jenis: "tolak-pinjam", item: p })}
                  >
                    Tolak
                  </button>
                {:else if p.status === "dipinjam"}
                  <button
                    type="button"
                    class="tombol kecil utama"
                    disabled={memprosesId !== null}
                    onclick={() => bukaModal({ jenis: "kembali-pinjam", item: p })}
                  >
                    Tandai Dikembalikan
                  </button>
                {/if}
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  {/if}
</section>

{#if aksi}
  <div
    class="latar-modal"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) tutupModal();
    }}
  >
    <div class="kartu modal" role="dialog" aria-modal="true" aria-labelledby="judul-aksi-admin">
      <div class="kepala-modal">
        <h3 id="judul-aksi-admin">
          {#if aksi.jenis === "tolak-booking"}
            Tolak Booking Lab
          {:else if aksi.jenis === "tolak-pinjam"}
            Tolak Peminjaman Barang
          {:else}
            Tandai Barang Dikembalikan?
          {/if}
        </h3>
        <button type="button" class="tombol-tutup" aria-label="Tutup dialog" disabled={mengirimModal} onclick={tutupModal}>
          &times;
        </button>
      </div>

      <div class="ringkasan-booking">
        {#if aksi.jenis === "tolak-booking"}
          <div><strong>Lab:</strong> {aksi.item.lab}</div>
          <div>
            <strong>Waktu:</strong>
            {tanggalLengkap(aksi.item.tanggal)}, {formatJam(aksi.item.slot_mulai, aksi.item.slot_selesai)}
          </div>
          <div><strong>Pemohon:</strong> {aksi.item.pemohon} ({aksi.item.nim})</div>
          <div><strong>Keperluan:</strong> {aksi.item.keperluan}</div>
        {:else}
          <div><strong>Barang:</strong> {aksi.item.barang} ({aksi.item.jumlah} unit)</div>
          <div><strong>Pemohon:</strong> {aksi.item.pemohon} ({aksi.item.nim})</div>
          <div><strong>Rencana kembali:</strong> {tanggalLengkap(aksi.item.tanggal_kembali_rencana)}</div>
        {/if}
      </div>

      {#if galatModal}
        <div class="peringatan" role="alert">{galatModal}</div>
      {/if}

      <form onsubmit={kirimModal} novalidate>
        {#if aksi.jenis === "tolak-booking" || aksi.jenis === "tolak-pinjam"}
          <div class="medan">
            <label for="alasan-tolak">Alasan penolakan</label>
            <textarea
              id="alasan-tolak"
              rows="3"
              maxlength={MAKS_ALASAN}
              placeholder="Contoh: Lab sedang dipakai perawatan jaringan"
              bind:value={alasan}
              disabled={mengirimModal}
            ></textarea>
            <small class="hitung-karakter">{alasan.length}/{MAKS_ALASAN} karakter</small>
          </div>
        {:else}
          <p class="teks-konfirmasi">
            Gunakan tombol ini untuk mencatat atau mengoreksi pengembalian barang. Stok akan langsung kembali tersedia.
          </p>
        {/if}

        <div class="aksi-modal">
          <button type="button" class="tombol" disabled={mengirimModal} onclick={tutupModal}>Batal</button>
          <button
            type="submit"
            class={["tombol", aksi.jenis === "kembali-pinjam" ? "utama" : "bahaya-isi"]}
            disabled={mengirimModal}
          >
            {#if mengirimModal}
              Memproses...
            {:else if aksi.jenis === "kembali-pinjam"}
              Ya, Tandai Dikembalikan
            {:else}
              Tolak Pengajuan
            {/if}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
