/**
 * Definisi tur tutorial.
 * `target` adalah nilai atribut `data-tour="..."` pada elemen yang disorot.
 * Bila elemen tidak ditemukan, langkah tetap tampil sebagai dialog biasa.
 */

export const TOUR_STORAGE_KEY = "yas-hub:tutorial:v2";
export const INTRO_TOUR_ID = "intro";

export interface TourStep {
  id: string;
  title: string;
  body: string;
  target?: string;
}

export interface Tour {
  id: string;
  title: string;
  appSlug?: string;
  steps: TourStep[];
}

export const TOURS: Record<string, Tour> = {
  intro: {
    id: "intro",
    title: "Pengenalan Yas-Hub",
    steps: [
      {
        id: "apps",
        title: "Jelajahi MiniApp",
        body: "Semua alat dan permainan ada di katalog MiniApp. Buka menu Aplikasi untuk melihat semuanya.",
        target: "nav-apps",
      },
      {
        id: "favorites",
        title: "Simpan favorit",
        body: "Tekan ikon hati pada kartu MiniApp. Favorit tersimpan di akun dan bisa dibuka dari menu Favorit.",
        target: "nav-favorit",
      },
      {
        id: "theme",
        title: "Tema permanen per MiniApp",
        body: "Setiap MiniApp punya tema sendiri — AnimeHub bertema anime, Weather bertema langit, dan seterusnya. Anda hanya perlu memilih mode terang atau gelap di Pengaturan.",
        target: "nav-pengaturan",
      },
      {
        id: "help",
        title: "Butuh bantuan lagi?",
        body: "Tekan tombol tanda tanya di pojok MiniApp untuk memutar ulang panduannya kapan saja.",
      },
    ],
  },
  "anime-hub": {
    id: "anime-hub",
    title: "Panduan AnimeHub",
    appSlug: "anime-hub",
    steps: [
      {
        id: "search",
        title: "Cari anime",
        body: "Ketik judul anime di kolom pencarian. Hasil muncul otomatis.",
        target: "anime-search",
      },
      {
        id: "tabs",
        title: "Filter ketersediaan",
        body: "Pilih Semua, Siap Ditonton, atau Segera Tayang untuk menyaring katalog.",
        target: "anime-tabs",
      },
      {
        id: "filters",
        title: "Genre dan Tipe",
        body: "Gunakan filter Genre dan Tipe untuk mempersempit pilihan.",
        target: "anime-filters",
      },
      {
        id: "schedule",
        title: "Jadwal Rilis",
        body: "Tombol ini menampilkan jadwal rilis per hari dalam WIB.",
        target: "anime-schedule",
      },
      {
        id: "detail",
        title: "Detail dan trailer",
        body: "Buka kartu anime untuk melihat sinopsis, trailer, dan daftar episode.",
      },
    ],
  },
  esloader: {
    id: "esloader",
    title: "Panduan ESLoader",
    appSlug: "esloader",
    steps: [
      {
        id: "link",
        title: "Tempel tautan",
        body: "Tempel tautan video dari platform yang didukung.",
      },
      {
        id: "process",
        title: "Proses dan unduh",
        body: "Pilih format, tunggu selesai, lalu unduh berkasnya.",
      },
    ],
  },
  "file-converter": {
    id: "file-converter",
    title: "Panduan File Converter",
    appSlug: "file-converter",
    steps: [
      {
        id: "pick",
        title: "Pilih berkas",
        body: "Pilih berkas yang ingin dikonversi dari perangkat.",
      },
      {
        id: "format",
        title: "Pilih format tujuan",
        body: "Tentukan format keluaran lalu mulai konversi.",
      },
    ],
  },
  "pdf-tools": {
    id: "pdf-tools",
    title: "Panduan PDF Tools",
    appSlug: "pdf-tools",
    steps: [
      {
        id: "upload",
        title: "Unggah PDF",
        body: "Pilih berkas PDF yang ingin diolah.",
      },
      {
        id: "tool",
        title: "Pilih alat",
        body: "Gabung, pisah, atau putar halaman sesuai kebutuhan.",
      },
    ],
  },
  "qr-generator": {
    id: "qr-generator",
    title: "Panduan QR Generator",
    appSlug: "qr-generator",
    steps: [
      {
        id: "content",
        title: "Isi konten",
        body: "Masukkan teks atau tautan yang akan dijadikan QR.",
      },
      {
        id: "download",
        title: "Unduh QR",
        body: "Atur ukuran lalu unduh gambar QR-nya.",
      },
    ],
  },
  weather: {
    id: "weather",
    title: "Panduan Weather",
    appSlug: "weather",
    steps: [
      {
        id: "city",
        title: "Cari kota",
        body: "Ketik nama kota untuk melihat cuaca saat ini dan prakiraannya.",
      },
      {
        id: "save",
        title: "Simpan lokasi",
        body: "Simpan kota favorit supaya cepat dibuka lain waktu.",
      },
    ],
  },
  shell: {
    id: "shell",
    title: "Panduan Shell",
    appSlug: "shell",
    steps: [
      {
        id: "command",
        title: "Jalankan perintah",
        body: "Ketik perintah di baris input lalu tekan Enter.",
      },
      {
        id: "history",
        title: "Riwayat",
        body: "Gunakan tombol panah atas untuk mengulang perintah sebelumnya.",
      },
    ],
  },
};

/** Tour id untuk slug mini app, atau null bila belum ada panduannya. */
export function tourIdForSlug(slug: string | null | undefined): string | null {
  if (!slug) return null;
  for (const tour of Object.values(TOURS)) {
    if (tour.appSlug === slug) return tour.id;
  }
  return null;
}
