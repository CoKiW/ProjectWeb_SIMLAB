<script lang="ts">
  import { api, ApiError } from "../lib/api";
  import { hariIniWib, tanggalLengkap } from "../lib/tanggal";
  import type { HariPekan, Lab, Slot } from "../lib/tipe";

  let {
    daftarLab,
    labId,
    hari,
    slots,
    slotAwal,
    onTutup,
    onBerhasil,
  }: {
    daftarLab: Lab[];
    labId: number;
    hari: HariPekan;
    slots: Slot[];
    slotAwal: number;
    onTutup: () => void;
    onBerhasil: (pesan: string) => void;
  } = $props();

  const DAFTAR_HARI = [
    { nilai: 1, nama: "Senin" },
    { nilai: 2, nama: "Selasa" },
    { nilai: 3, nama: "Rabu" },
    { nilai: 4, nama: "Kamis" },
    { nilai: 5, nama: "Jumat" },
    { nilai: 6, nama: "Sabtu" },
    { nilai: 7, nama: "Minggu" },
  ];

  const kuliah = $derived(hari.kuliah.find((k) => k.slot === slotAwal) ?? null);
  const bookingAktif = $derived(
    hari.booking.find((b) => slotAwal >= b.slot_mulai && slotAwal <= b.slot_selesai) ?? null,
  );
  const lampau = $derived(hari.tanggal < hariIniWib());
  const infoSlotAwal = $derived(slots.find((s) => s.no === slotAwal));
  const namaLabAwal = $derived(daftarLab.find((l) => l.id === labId)?.nama ?? "Lab");

  // Isian jadwal kuliah rutin (diisi otomatis saat modal dibuka)
  let targetLabId = $state(0);
  let targetHari = $state(1);
  let targetSlot = $state(1);
  let mataKuliah = $state("");
  let kelas = $state("");
  let dosen = $state("");
  let semesterTeks = $state("");

  $effect(() => {
    targetLabId = labId;
    targetHari = hari.hari;
    targetSlot = slotAwal;
    mataKuliah = kuliah?.mata_kuliah ?? "";
    kelas = kuliah?.kelas ?? "";
    dosen = kuliah?.dosen ?? "";
    semesterTeks = kuliah?.semester != null ? String(kuliah.semester) : "";
  });

  // Isian libur khusus tanggal terpilih
  let keteranganLibur = $state("");

  let galat = $state("");
  let mengirim = $state(false);
  let konfirmasiHapus = $state(false);

  const pesanGalat = (e: unknown) => (e instanceof ApiError ? e.message : "Terjadi kesalahan yang tidak dikenal.");

  function tutup() {
    if (!mengirim) onTutup();
  }

  async function simpanKuliah(e: SubmitEvent) {
    e.preventDefault();
    galat = "";

    const mk = mataKuliah.trim();
    const kls = kelas.trim();
    const dsn = dosen.trim();
    const semRaw = semesterTeks.trim();

    if (!mk) {
      galat = "Nama mata kuliah wajib diisi.";
      return;
    }
    if (mk.length > 100) {
      galat = "Nama mata kuliah maksimal 100 karakter.";
      return;
    }
    if (kls.length > 30) {
      galat = "Kelas maksimal 30 karakter.";
      return;
    }
    if (dsn.length > 100) {
      galat = "Nama dosen maksimal 100 karakter.";
      return;
    }

    let semester: number | null = null;
    if (semRaw !== "") {
      const angka = Number(semRaw);
      if (!Number.isInteger(angka) || angka < 1 || angka > 14) {
        galat = "Semester harus bilangan bulat antara 1 sampai 14.";
        return;
      }
      semester = angka;
    }

    const body = {
      lab_id: Number(targetLabId),
      hari: Number(targetHari),
      slot: Number(targetSlot),
      mata_kuliah: mk,
      kelas: kls,
      dosen: dsn,
      semester,
    };

    mengirim = true;
    try {
      const hasil = kuliah
        ? await api<{ pesan: string }>(`/api/admin/jadwal-kuliah/${kuliah.id}`, { method: "PUT", body })
        : await api<{ pesan: string }>("/api/admin/jadwal-kuliah", { method: "POST", body });
      onBerhasil(hasil.pesan);
    } catch (err) {
      galat = pesanGalat(err);
    } finally {
      mengirim = false;
    }
  }

  async function hapusKuliah() {
    if (!kuliah) return;
    galat = "";
    mengirim = true;
    try {
      const hasil = await api<{ pesan: string }>(`/api/admin/jadwal-kuliah/${kuliah.id}`, {
        method: "DELETE",
      });
      onBerhasil(hasil.pesan);
    } catch (err) {
      galat = pesanGalat(err);
      konfirmasiHapus = false;
    } finally {
      mengirim = false;
    }
  }

  async function tandaiLibur() {
    if (!kuliah) return;
    galat = "";

    const ket = keteranganLibur.trim();
    if (ket.length > 200) {
      galat = "Keterangan libur maksimal 200 karakter.";
      return;
    }

    mengirim = true;
    try {
      const hasil = await api<{ pesan: string }>("/api/admin/libur", {
        method: "POST",
        body: {
          jadwal_id: kuliah.id,
          tanggal: hari.tanggal,
          keterangan: ket,
        },
      });
      onBerhasil(hasil.pesan);
    } catch (err) {
      galat = pesanGalat(err);
    } finally {
      mengirim = false;
    }
  }

  async function batalkanLibur() {
    if (!kuliah?.libur_id) return;
    galat = "";
    mengirim = true;
    try {
      const hasil = await api<{ pesan: string }>(`/api/admin/libur/${kuliah.libur_id}`, {
        method: "DELETE",
      });
      onBerhasil(hasil.pesan);
    } catch (err) {
      galat = pesanGalat(err);
    } finally {
      mengirim = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape") tutup();
  }}
/>

<div
  class="latar-modal"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget) tutup();
  }}
>
  <div class="kartu modal modal-lebar" role="dialog" aria-modal="true" aria-labelledby="judul-jadwal-admin">
    <div class="kepala-modal">
      <h3 id="judul-jadwal-admin">{kuliah ? "Kelola Jadwal Kuliah" : "Tambah Jadwal Kuliah"}</h3>
      <button type="button" class="tombol-tutup" aria-label="Tutup formulir" disabled={mengirim} onclick={tutup}>
        &times;
      </button>
    </div>

    <div class="ringkasan-booking">
      <div><strong>Lab:</strong> {namaLabAwal}</div>
      <div>
        <strong>Slot dipilih:</strong>
        {hari.nama_hari}, {tanggalLengkap(hari.tanggal)} &middot; Jam {slotAwal}
        {#if infoSlotAwal}({infoSlotAwal.mulai} - {infoSlotAwal.selesai}){/if}
      </div>
      {#if bookingAktif}
        <div>
          <strong>Booking aktif di tanggal ini:</strong>
          {bookingAktif.nama ?? "Mahasiswa"} ({bookingAktif.status})
        </div>
      {/if}
    </div>

    {#if galat}
      <div class="peringatan" role="alert">{galat}</div>
    {/if}

    {#if kuliah}
      <div class="kotak-libur">
        <h4 class="subjudul-modal">Status Libur ({hari.nama_hari}, {tanggalLengkap(hari.tanggal)})</h4>

        {#if kuliah.libur}
          <p class="teks-konfirmasi">
            Kuliah <strong>{kuliah.mata_kuliah}</strong> sedang ditandai <strong>Libur</strong> pada tanggal ini.
            {#if kuliah.keterangan_libur}
              <br />Keterangan: {kuliah.keterangan_libur}
            {/if}
          </p>
          {#if kuliah.libur_id}
            <button type="button" class="tombol kecil" disabled={mengirim} onclick={batalkanLibur}>
              {mengirim ? "Memproses..." : "Batalkan Libur"}
            </button>
          {/if}
        {:else if lampau}
          <p class="teks-konfirmasi">Tanggal ini sudah lewat; libur hanya bisa ditandai untuk hari ini ke depan.</p>
        {:else}
          <div class="medan">
            <label for="ket-libur">Keterangan libur (opsional)</label>
            <input
              id="ket-libur"
              type="text"
              maxlength="200"
              placeholder="Contoh: Dosen berhalangan hadir / Tanggal merah"
              bind:value={keteranganLibur}
              disabled={mengirim}
            />
          </div>
          <button type="button" class="tombol kecil" disabled={mengirim} onclick={tandaiLibur}>
            {mengirim ? "Memproses..." : "Tandai Libur Tanggal Ini"}
          </button>
        {/if}
      </div>
    {/if}

    <form onsubmit={simpanKuliah} novalidate>
      {#if kuliah}
        <h4 class="subjudul-modal">Detail Jadwal Rutin (Berlaku Setiap Pekan)</h4>
      {/if}

      <div class="medan">
        <label for="mk-nama">Mata kuliah</label>
        <input
          id="mk-nama"
          type="text"
          maxlength="100"
          placeholder="Contoh: Pemrograman Web"
          bind:value={mataKuliah}
          disabled={mengirim}
        />
      </div>

      <div class="grid-dua">
        <div class="medan">
          <label for="mk-kelas">Kelas (opsional)</label>
          <input
            id="mk-kelas"
            type="text"
            maxlength="30"
            placeholder="Contoh: TI-4A"
            bind:value={kelas}
            disabled={mengirim}
          />
        </div>

        <div class="medan">
          <label for="mk-semester">Semester (opsional)</label>
          <input
            id="mk-semester"
            type="text"
            inputmode="numeric"
            placeholder="1 - 14"
            bind:value={semesterTeks}
            disabled={mengirim}
          />
        </div>
      </div>

      <div class="medan">
        <label for="mk-dosen">Dosen (opsional)</label>
        <input
          id="mk-dosen"
          type="text"
          maxlength="100"
          placeholder="Contoh: Dr. Budi Santoso"
          bind:value={dosen}
          disabled={mengirim}
        />
      </div>

      {#if kuliah}
        <div class="grid-tiga">
          <div class="medan">
            <label for="mk-lab">Lab</label>
            <select id="mk-lab" bind:value={targetLabId} disabled={mengirim}>
              {#each daftarLab as lab (lab.id)}
                <option value={lab.id}>{lab.nama}</option>
              {/each}
            </select>
          </div>

          <div class="medan">
            <label for="mk-hari">Hari</label>
            <select id="mk-hari" bind:value={targetHari} disabled={mengirim}>
              {#each DAFTAR_HARI as h (h.nilai)}
                <option value={h.nilai}>{h.nama}</option>
              {/each}
            </select>
          </div>

          <div class="medan">
            <label for="mk-slot">Jam</label>
            <select id="mk-slot" bind:value={targetSlot} disabled={mengirim}>
              {#each slots as s (s.no)}
                <option value={s.no}>Jam {s.no} ({s.mulai})</option>
              {/each}
            </select>
          </div>
        </div>
      {/if}

      <div class="aksi-modal-pisah">
        <div>
          {#if kuliah}
            {#if konfirmasiHapus}
              <div class="grup-konfirmasi-hapus">
                <button type="button" class="tombol kecil bahaya-isi" disabled={mengirim} onclick={hapusKuliah}>
                  {mengirim ? "Menghapus..." : "Yakin Hapus"}
                </button>
                <button
                  type="button"
                  class="tombol kecil"
                  disabled={mengirim}
                  onclick={() => (konfirmasiHapus = false)}
                >
                  Batal
                </button>
              </div>
            {:else}
              <button
                type="button"
                class="tombol kecil bahaya"
                disabled={mengirim}
                onclick={() => (konfirmasiHapus = true)}
              >
                Hapus Kuliah
              </button>
            {/if}
          {/if}
        </div>

        <div class="aksi-modal-kanan">
          <button type="button" class="tombol" disabled={mengirim} onclick={tutup}>Tutup</button>
          <button type="submit" class="tombol utama" disabled={mengirim}>
            {mengirim ? "Menyimpan..." : kuliah ? "Simpan Perubahan" : "Tambah Kuliah"}
          </button>
        </div>
      </div>
    </form>
  </div>
</div>
