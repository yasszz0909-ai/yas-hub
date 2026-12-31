import { AI_PROMPT_LIBRARY } from "./prompts-library";

export interface AiPrompt {
  id: string;
  title: string;
  category: string;
  use: string;
  prompt: string;
  sourceUrl?: string;
  sourceLabel?: string;
}

export const PROMPT_CATEGORIES = [
  "Menulis",
  "Belajar",
  "Coding",
  "Bisnis & Marketing",
  "Video & Animasi",
  "Gambar & Desain",
  "Produktivitas",
  "Data & Analisis",
  "Penjualan",
  "Karier & HR",
  "Properti",
  "Layanan Pelanggan",
] as const;

const CORE_PROMPTS: AiPrompt[] = [
  {
    id: "menulis-artikel-seo",
    title: "Artikel blog SEO",
    category: "Menulis",
    use: "Menulis artikel blog yang ramah mesin pencari dengan struktur rapi.",
    prompt: `Tulis artikel blog tentang {{topik}} untuk pembaca {{audiens}}.
Gunakan kata kunci utama "{{kata_kunci}}" secara alami.
Struktur: judul menarik, pembuka 2 paragraf, 4-6 subjudul H2, kesimpulan, dan ajakan bertindak.
Panjang sekitar {{jumlah_kata}} kata, bahasa Indonesia yang jelas dan tidak berlebihan.`,
  },
  {
    id: "menulis-ringkas",
    title: "Ringkas jadi poin",
    category: "Menulis",
    use: "Merangkum teks panjang menjadi poin-poin penting.",
    prompt: `Ringkas teks berikut menjadi maksimal 7 poin penting.
Setiap poin satu kalimat, tanpa opini tambahan, lalu tambahkan satu kalimat "Inti pesan".
Teks:
{{teks}}`,
  },
  {
    id: "menulis-email",
    title: "Balas email profesional",
    category: "Menulis",
    use: "Membalas email kerja dengan nada sopan dan jelas.",
    prompt: `Tulis balasan email profesional untuk pesan berikut.
Nada: {{nada}}, tujuan: {{tujuan}}.
Sertakan salam, isi singkat, langkah berikutnya, dan penutup.
Pesan yang dibalas:
{{email}}`,
  },
  {
    id: "menulis-cerita",
    title: "Cerita pendek bergaya",
    category: "Menulis",
    use: "Membuat cerita pendek dengan gaya dan tokoh tertentu.",
    prompt: `Tulis cerita pendek 500 kata dengan genre {{genre}} dan gaya bahasa {{gaya}}.
Tokoh utama: {{tokoh}}. Konflik: {{konflik}}.
Tunjukkan, jangan ceritakan (show, don't tell), dan akhiri dengan akhir yang tak terduga.`,
  },
  {
    id: "menulis-koreksi",
    title: "Perbaiki tata bahasa",
    category: "Menulis",
    use: "Mengoreksi ejaan, tata bahasa, dan gaya tanpa mengubah maksud.",
    prompt: `Perbaiki teks berikut agar ejaan dan tata bahasanya benar sesuai PUEBI.
Jangan mengubah maksud. Tampilkan versi revisi, lalu daftar perubahan utama.
Teks:
{{teks}}`,
  },
  {
    id: "belajar-elu",
    title: "Jelaskan seperti anak 10 tahun",
    category: "Belajar",
    use: "Menyederhanakan konsep sulit untuk pemula.",
    prompt: `Jelaskan konsep {{konsep}} seperti kepada anak berusia 10 tahun.
Gunakan analogi sehari-hari, hindari istilah teknis, lalu tutup dengan 3 kalimat ringkasan.
Setelah itu, sebutkan satu kesalahpahaman umum tentang konsep ini.`,
  },
  {
    id: "belajar-rencana",
    title: "Rencana belajar 30 hari",
    category: "Belajar",
    use: "Menyusun jadwal belajar bertahap menuju tujuan.",
    prompt: `Buat rencana belajar 30 hari untuk memahami {{topik}} dari tingkat {{level_awal}}.
Bagi per minggu (minggu 1-4), tiap hari maksimal 45 menit.
Untuk setiap minggu: tujuan, materi utama, latihan, dan cara mengukur kemajuan.`,
  },
  {
    id: "belajar-kuis",
    title: "Buat kuis latihan",
    category: "Belajar",
    use: "Membuat soal latihan beserta kunci jawabannya.",
    prompt: `Buat {{jumlah_soal}} soal pilihan ganda tentang {{topik}} tingkat {{tingkat}}.
Sertakan 4 pilihan (A-D), kunci jawaban, dan penjelasan singkat tiap jawaban.
Susun dari yang mudah ke sulit.`,
  },
  {
    id: "belajar-peta",
    title: "Peta konsep",
    category: "Belajar",
    use: "Mengetahui urutan konsep dasar sampai lanjutan.",
    prompt: `Buat peta konsep tentang {{topik}} dalam bentuk daftar bertingkat.
Urutkan dari konsep dasar, menengah, ke lanjutan. Untuk tiap konsep beri satu kalimat penjelasan
dan sebutkan prasyarat konsep tersebut.`,
  },
  {
    id: "belajar-tutor",
    title: "Tutor Socrates",
    category: "Belajar",
    use: "Belajar lewat tanya-jawab bertahap, bukan langsung diberi jawaban.",
    prompt: `Jadilah tutor yang mengajar dengan metode Socrates tentang {{topik}}.
Ajukan satu pertanyaan pada satu waktu, tunggu jawabanku, lalu sesuaikan tingkat kesulitan.
Jangan memberi jawaban akhir kecuali aku bertanya langsung.`,
  },
  {
    id: "coding-review",
    title: "Review kode",
    category: "Coding",
    use: "Mencari bug, risiko, dan saran perbaikan sebuah kode.",
    prompt: `Review kode {{bahasa}} berikut.
Tampilkan: (1) daftar masalah urut prioritas dengan barisnya, (2) saran perbaikan konkret,
(3) potensi bug atau celah keamanan, (4) versi kode yang sudah diperbaiki.
Kode:
{{kode}}`,
  },
  {
    id: "coding-debug",
    title: "Debug pesan error",
    category: "Coding",
    use: "Memahami penyebab error dan cara mengatasinya.",
    prompt: `Aku mendapat error berikut saat menjalankan {{konteks}}:
{{error}}

Jelaskan penyebab paling mungkin, cara memastikannya, lalu 2-3 solusi
yang diurutkan dari paling sederhana. Sertakan contoh kode perbaikan.`,
  },
  {
    id: "coding-refactor",
    title: "Refactor kode",
    category: "Coding",
    use: "Merapikan struktur kode tanpa mengubah perilakunya.",
    prompt: `Refactor kode berikut agar lebih mudah dibaca dan dirawat, tanpa mengubah perilaku.
Pecah menjadi fungsi kecil bila perlu dan jelaskan alasan setiap perubahan.
Kode:
{{kode}}`,
  },
  {
    id: "coding-test",
    title: "Tulis unit test",
    category: "Coding",
    use: "Membuat pengujian otomatis untuk fungsi yang sudah ada.",
    prompt: `Tulis unit test untuk kode berikut memakai {{framework}}.
Cakup kasus normal, kasus batas, dan input tidak valid. Sertakan nama test yang menjelaskan perilaku.
Kode:
{{kode}}`,
  },
  {
    id: "coding-jelaskan",
    title: "Jelaskan kode baris per baris",
    category: "Coding",
    use: "Belajar memahami kode yang belum dikenal.",
    prompt: `Jelaskan kode berikut baris per baris dengan bahasa sederhana.
Setelah itu rangkum alur eksekusinya dalam 3 kalimat dan sebutkan bagian yang paling penting.
Kode:
{{kode}}`,
  },
  {
    id: "bisnis-pesaing",
    title: "Analisis pesaing",
    category: "Bisnis & Marketing",
    use: "Membandingkan pesaing dan mencari celah pasar.",
    prompt: `Analisis pesaing di bidang {{bidang}} untuk usaha {{usaha}}.
Buat tabel: nama, kekuatan, kelemahan, harga (jika umum), dan peluang yang belum mereka isi.
Tutup dengan 3 rekomendasi pembeda yang realistis.`,
  },
  {
    id: "bisnis-caption",
    title: "Caption media sosial",
    category: "Bisnis & Marketing",
    use: "Membuat caption dan hashtag untuk konten promosi.",
    prompt: `Buat 5 pilihan caption untuk konten {{platform}} tentang {{topik}}.
Variasikan gaya: informatif, lucu, persuasif, bertanya, dan singkat.
Setiap caption maksimal 2 kalimat dan sertakan 5 hashtag relevan.`,
  },
  {
    id: "bisnis-pitch",
    title: "Susun pitch deck",
    category: "Bisnis & Marketing",
    use: "Kerangka presentasi untuk investor atau klien.",
    prompt: `Susun kerangka pitch deck 10 slide untuk {{usaha}}.
Setiap slide: judul, 3 poin isi, dan satu kalimat pesan utama.
Tutup dengan slide ajakan yang menjelaskan permintaan dana atau kerja sama.`,
  },
  {
    id: "bisnis-nama",
    title: "Ide nama brand",
    category: "Bisnis & Marketing",
    use: "Mencari nama usaha beserta alasan dan domainnya.",
    prompt: `Buat 20 ide nama brand untuk {{usaha}} dengan rasa {{kesan}}.
Kelompokkan per gaya (deskriptif, abstrak, gabungan kata).
Untuk 5 terbaik, jelaskan maknanya dan usulkan 2 alternatif domain .com.`,
  },
  {
    id: "bisnis-validasi",
    title: "Validasi ide bisnis",
    category: "Bisnis & Marketing",
    use: "Menilai kelayakan ide sebelum dijalankan.",
    prompt: `Nilai ide bisnis berikut: {{ide}}.
Gunakan kerangka SWOT singkat, perkiraan pelanggan awal, biaya masuk yang realistis,
risiko terbesar, dan 3 eksperimen murah untuk mengujinya dalam 7 hari.`,
  },
  {
    id: "video-naskah",
    title: "Naskah video pendek",
    category: "Video & Animasi",
    use: "Menulis naskah video 60 detik dengan hook di awal.",
    prompt: `Tulis naskah video pendek 60 detik tentang {{topik}} untuk {{platform}}.
Format tabel: waktu (detik), visual, narasi, teks di layar.
Letakkan hook terkuat di 3 detik pertama dan akhiri dengan ajakan jelas.`,
  },
  {
    id: "video-storyboard",
    title: "Storyboard per adegan",
    category: "Video & Animasi",
    use: "Membagi cerita menjadi adegan yang siap diproduksi.",
    prompt: `Buat storyboard {{jumlah_adegan}} adegan untuk cerita {{cerita}}.
Untuk setiap adegan tuliskan: lokasi, karakter, aksi, kamera, durasi, dan suara/efek.
Jaga kontinuitas karakter antaradegan.`,
  },
  {
    id: "video-prompt",
    title: "Prompt video AI",
    category: "Video & Animasi",
    use: "Membuat prompt teks-ke-video yang deskriptif dan konsisten.",
    prompt: `Tulis satu prompt teks-ke-video (bahasa Inggris) untuk model video AI.
Subjek: {{subjek}}. Gaya: {{gaya}}. Gerakan kamera: {{gerakan_kamera}}.
Durasi {{durasi}} detik, rasio {{rasio}}.
Sertakan detail pencahayaan, suasana, dan komposisi; akhiri dengan kata "no text, no watermark".`,
  },
  {
    id: "video-karakter",
    title: "Konsistensi karakter",
    category: "Video & Animasi",
    use: "Menjaga tokoh tetap sama di banyak adegan.",
    prompt: `Buat lembar karakter untuk {{nama_karakter}}.
Isi: ciri fisik untuk diulang setiap adegan, pakaian, sifat, cara bicara, dan 3 contoh aksi khas.
Setelah itu tulis template prompt 60 kata yang bisa dipakai di semua adegan untuk karakter ini.`,
  },
  {
    id: "video-hook",
    title: "Hook 3 detik pertama",
    category: "Video & Animasi",
    use: "Meningkatkan daya tarik awal video pendek.",
    prompt: `Buat 10 pilihan hook 3 detik pertama untuk video bertema {{topik}}.
Variasikan jenis: pertanyaan, angka mengejutkan, pernyataan kontroversial, cerita singkat,
dan visual mengejutkan. Setiap hook maksimal 12 kata.`,
  },
  {
    id: "produktivitas-harian",
    title: "Rencana harian prioritas",
    category: "Produktivitas",
    use: "Menyusun jadwal hari dengan prioritas yang jelas.",
    prompt: `Susun rencana harianku dari pukul {{jam_mulai}} sampai {{jam_selesai}}.
Tugas yang harus selesai: {{daftar_tugas}}. Energi tertinggi pada {{waktu_energi}}.
Bagi per blok waktu, letakkan tugas tersulit di jam energi tertinggi, sisipkan istirahat, dan isi maksimal 3 prioritas.`,
  },
  {
    id: "produktivitas-rapat",
    title: "Ringkas rapat jadi keputusan",
    category: "Produktivitas",
    use: "Mengubah catatan rapat menjadi keputusan dan tugas.",
    prompt: `Ringkas catatan rapat berikut menjadi tiga bagian: keputusan, tugas (dengan penanggung jawab
dan tenggat), dan hal yang belum selesai. Jangan menambah informasi baru.
Catatan:
{{catatan}}`,
  },
  {
    id: "produktivitas-proyek",
    title: "Pecah proyek jadi tugas",
    category: "Produktivitas",
    use: "Membagi proyek besar menjadi langkah kecil yang bisa dikerjakan.",
    prompt: `Pecah proyek {{proyek}} menjadi daftar tugas berurutan.
Setiap tugas maksimal 2 jam, sebutkan hasil akhirnya, dan tandai tugas yang memblokir tugas lain.
Tampilkan dalam tabel dengan kolom nomor, tugas, hasil, dan prasyarat.`,
  },
  {
    id: "data-analisis",
    title: "Analisis tabel data",
    category: "Data & Analisis",
    use: "Mendapat insight dari data yang ditempel.",
    prompt: `Analisis data berikut:
{{data}}

Tampilkan: ringkasan statistik, 3 temuan paling penting, anomali yang perlu dicek,
dan 2 pertanyaan lanjutan untuk menggali lebih dalam.
Jangan menyimpulkan korelasi sebagai sebab-akibat.`,
  },
  {
    id: "data-bersih",
    title: "Bersihkan data kotor",
    category: "Data & Analisis",
    use: "Merapikan data yang formatnya tidak konsisten.",
    prompt: `Rapikan data berikut menjadi tabel bersih (CSV) dengan kolom yang konsisten:
{{data}}

Buat baris header yang jelas, ubah format tanggal ke YYYY-MM-DD, hapus spasi berlebih,
lalu sebutkan asumsi yang kamu pakai untuk mengisi nilai kosong.`,
  },
  {
    id: "data-ringkas-laporan",
    title: "Ringkas laporan jadi wawasan",
    category: "Data & Analisis",
    use: "Mengubah laporan panjang menjadi ringkasan untuk pengambil keputusan.",
    prompt: `Ringkas laporan berikut untuk {{pembaca}}.
Struktur: 3 kesimpulan utama, data pendukung tiap kesimpulan, risiko utama, dan rekomendasi singkat.
Gunakan bahasa yang lugas dan hindari istilah teknis yang tidak perlu.
Laporan:
{{laporan}}`,
  },
  {
    id: "menulis-parafrase",
    title: "Parafrase tanpa mengubah makna",
    category: "Menulis",
    use: "Menyusun ulang kalimat agar tidak monoton atau terhindar dari plagiat.",
    prompt: `Parafrase teks berikut sebanyak 3 versi dengan makna yang sama.
Variasikan pilihan kata dan struktur kalimat; jangan menambah informasi baru.
Teks:
{{teks}}`,
  },
  {
    id: "menulis-judul",
    title: "10 ide judul menarik",
    category: "Menulis",
    use: "Mencari judul yang menarik untuk artikel, video, atau konten.",
    prompt: `Buat 10 ide judul untuk konten tentang {{topik}}.
Campurkan gaya: angka, pertanyaan, panduan langkah, dan rasa ingin tahu.
Untuk tiap judul sebutkan gaya yang dipakai.`,
  },
  {
    id: "menulis-deskripsi-produk",
    title: "Deskripsi produk",
    category: "Menulis",
    use: "Menulis deskripsi produk yang menjual untuk marketplace.",
    prompt: `Tulis deskripsi produk untuk {{produk}}.
Isi: judul singkat, 3 manfaat utama (bukan sekadar fitur), spesifikasi ringkas, dan satu kalimat penutup.
Gunakan bahasa {{bahasa}} dan maksimal 150 kata.`,
  },
  {
    id: "menulis-lamaran",
    title: "Surat lamaran kerja",
    category: "Menulis",
    use: "Membuat surat lamaran yang disesuaikan dengan lowongan.",
    prompt: `Tulis surat lamaran untuk posisi {{posisi}} di {{perusahaan}}.
Sesuaikan dengan pengalaman berikut: {{pengalaman}}.
Struktur: pembuka singkat, keunggulan yang relevan (2 paragraf), dan penutup dengan harapan wawancara. Maksimal 250 kata.`,
  },
  {
    id: "menulis-thread",
    title: "Thread media sosial",
    category: "Menulis",
    use: "Mengubah satu topik menjadi rangkaian thread yang enak dibaca.",
    prompt: `Ubah topik {{topik}} menjadi thread {{jumlah_tweet}} bagian untuk {{platform}}.
Bagian pertama berisi hook, tiap bagian maksimal 2 kalimat, dan bagian akhir berisi kesimpulan + ajakan.
Letakkan satu gagasan utama per bagian.`,
  },
  {
    id: "menulis-pidato",
    title: "Naskah pidato singkat",
    category: "Menulis",
    use: "Menyiapkan naskah pidato untuk acara formal atau informal.",
    prompt: `Tulis naskah pidato {{durasi}} menit untuk acara {{acara}} dengan tema {{tema}}.
Nada: {{nada}}. Sertakan salam pembuka, 3 poin isi dengan contoh, dan penutup yang berkesan.`,
  },
  {
    id: "belajar-flashcard",
    title: "Flashcard dari materi",
    category: "Belajar",
    use: "Mengubah catatan pelajaran menjadi kartu hafalan tanya-jawab.",
    prompt: `Buat {{jumlah}} flashcard dari materi berikut dalam format "Pertanyaan | Jawaban singkat".
Urutkan dari konsep dasar ke lanjutan, lalu tandai 3 kartu yang paling penting.
Materi:
{{materi}}`,
  },
  {
    id: "belajar-soal-hots",
    title: "Soal HOTS",
    category: "Belajar",
    use: "Membuat soal yang melatih analisis, bukan sekadar hafalan.",
    prompt: `Buat {{jumlah}} soal HOTS tentang {{topik}} untuk tingkat {{tingkat}}.
Sertakan stimulus singkat, pertanyaan, pedoman jawaban, dan penjelasan level kognitifnya (C4-C6).`,
  },
  {
    id: "belajar-koreksi-esai",
    title: "Koreksi esai",
    category: "Belajar",
    use: "Mendapat umpan balik untuk esai atau tugas sekolah.",
    prompt: `Nilai esai berikut untuk bagian {{bagian}}.
Beri skor 1-10 per aspek (isi, struktur, bahasa, ejaan), komentar per aspek,
dan 3 saran perbaikan yang konkret. Jangan menulis ulang seluruh esai.
Esai:
{{esai}}`,
  },
  {
    id: "belajar-bandingkan",
    title: "Bandingkan dua konsep",
    category: "Belajar",
    use: "Memahami perbedaan dua konsep yang mirip.",
    prompt: `Bandingkan {{konsep_a}} dan {{konsep_b}} dalam tabel: definisi, cara kerja, kelebihan, kekurangan,
dan contoh penggunaan. Tutup dengan 2 kalimat: kapan masing-masing lebih cocok dipakai.`,
  },
  {
    id: "belajar-presentasi",
    title: "Rencana presentasi kelas",
    category: "Belajar",
    use: "Menyiapkan presentasi yang runtut dan interaktif.",
    prompt: `Buat rencana presentasi {{durasi}} menit tentang {{topik}}.
Bagi per slide: judul, 3 poin utama, ilustrasi yang disarankan. Tambahkan 2 pertanyaan diskusi untuk audiens di akhir.`,
  },
  {
    id: "belajar-daftar-istilah",
    title: "Kamus istilah topik",
    category: "Belajar",
    use: "Memahami istilah asing di bidang tertentu.",
    prompt: `Buat daftar {{jumlah}} istilah penting dalam {{topik}} beserta arti sederhananya dalam bahasa Indonesia.
Urutkan alfabetis dan beri contoh pemakaian satu kalimat untuk tiap istilah.`,
  },
  {
    id: "coding-regex",
    title: "Buat regex",
    category: "Coding",
    use: "Menyusun pola pencarian teks untuk validasi atau ekstraksi.",
    prompt: `Buat pola regex untuk {{tujuan}}.
Jelaskan tiap bagian polanya, sertakan 5 contoh yang cocok dan 5 yang tidak,
lalu tulis contoh penggunaannya di {{bahasa}}.`,
  },
  {
    id: "coding-sql",
    title: "Tulis query SQL",
    category: "Coding",
    use: "Membuat query untuk laporan atau analisis data.",
    prompt: `Tulis query SQL untuk {{tujuan}}.
Tabel yang tersedia: {{skema_tabel}}.
Gunakan {{dialek_sql}}, tambahkan komentar pada bagian yang rumit, dan jelaskan hasil yang diharapkan.`,
  },
  {
    id: "coding-pr",
    title: "Pesan commit & deskripsi PR",
    category: "Coding",
    use: "Merapikan catatan perubahan untuk pull request.",
    prompt: `Buat judul commit gaya Conventional Commits dan deskripsi pull request
dari perubahan berikut. Deskripsi berisi ringkasan, daftar perubahan, dan cara menguji.
Perubahan:
{{diff}}`,
  },
  {
    id: "coding-konversi",
    title: "Konversi bahasa pemrograman",
    category: "Coding",
    use: "Memindahkan kode dari satu bahasa ke bahasa lain.",
    prompt: `Ubah kode {{bahasa_asal}} berikut ke {{bahasa_tujuan}}.
Pertahankan perilaku yang sama, gunakan idiom khas bahasa tujuan, lalu sebutkan perbedaan penting yang perlu diperhatikan.
Kode:
{{kode}}`,
  },
  {
    id: "coding-docker",
    title: "Dockerfile minimal",
    category: "Coding",
    use: "Membuat image Docker kecil dan aman.",
    prompt: `Buat Dockerfile untuk aplikasi {{jenis_aplikasi}} dengan {{bahasa}}.
Gunakan multi-stage build bila berguna, jalankan sebagai pengguna non-root,
dan jelaskan alasan tiap instruksi utama.`,
  },
  {
    id: "coding-jelaskan-error",
    title: "Baca stack trace",
    category: "Coding",
    use: "Memahami bagian terpenting dari pesan error yang panjang.",
    prompt: `Untuk stack trace berikut, sebutkan baris yang paling mungkin menjadi penyebab,
jelaskan alurnya dalam bahasa sederhana, dan berikan langkah perbaikan.
Stack trace:
{{stack_trace}}`,
  },
  {
    id: "bisnis-kata-kunci",
    title: "Riset kata kunci konten",
    category: "Bisnis & Marketing",
    use: "Menemukan topik yang dicari audiens.",
    prompt: `Buat daftar {{jumlah}} kata kunci untuk topik {{topik}} yang dikelompokkan menjadi:
kata kunci utama, turunan (long-tail), dan pertanyaan yang sering dicari.
Sertakan perkiraan niat pencarian (informasi, transaksi, navigasi) untuk tiap grup.`,
  },
  {
    id: "bisnis-proposal",
    title: "Proposal penawaran",
    category: "Bisnis & Marketing",
    use: "Menyusun penawaran kerja sama untuk klien.",
    prompt: `Tulis proposal penawaran untuk {{layanan}} kepada {{klien}}.
Isi: masalah klien, solusi, ruang lingkup, estimasi waktu, dan 3 pilihan harga (hemat, standar, lengkap).
Gunakan bahasa yang sopan dan meyakinkan.`,
  },
  {
    id: "bisnis-email-penawaran",
    title: "Email penawaran dingin",
    category: "Bisnis & Marketing",
    use: "Sapaan awal ke calon pelanggan.",
    prompt: `Tulis email penawaran dingin maksimal 120 kata untuk {{produk}} kepada {{target}}.
Gunakan struktur: sapaan singkat, masalah yang mereka alami, solusi, dan ajakan bertemu.
Sertakan 4 variasi baris subjek.`,
  },
  {
    id: "bisnis-roadmap-konten",
    title: "Roadmap konten 30 hari",
    category: "Bisnis & Marketing",
    use: "Menyusun kalender konten selama sebulan.",
    prompt: `Susun roadmap konten 30 hari untuk {{bisnis}} di {{platform}}.
Tampilkan tabel: hari, topik, format (video/carousel/teks), tujuan (awareness/engagement/penjualan),
dan ajakan setiap konten.`,
  },
  {
    id: "bisnis-faq",
    title: "FAQ dari keluhan pelanggan",
    category: "Bisnis & Marketing",
    use: "Menjawab pertanyaan yang sering muncul secara konsisten.",
    prompt: `Dari daftar keluhan pelanggan berikut, buat {{jumlah}} FAQ beserta jawabannya.
Jawaban harus ramah, jujur, dan menyebut langkah yang bisa dilakukan pelanggan.
Keluhan:
{{keluhan}}`,
  },
  {
    id: "bisnis-swot",
    title: "Analisis SWOT ringkas",
    category: "Bisnis & Marketing",
    use: "Menilai kondisi usaha atau ide secara cepat.",
    prompt: `Buat analisis SWOT untuk {{usaha}} dalam bentuk tabel 2x2 berisi masing-masing 3 poin.
Setelah itu berikan 2 strategi yang memanfaatkan kekuatan dan 2 strategi untuk menutup kelemahan.`,
  },
  {
    id: "video-ide-konten",
    title: "30 ide konten video",
    category: "Video & Animasi",
    use: "Memiliki kalender ide siap produksi.",
    prompt: `Buat 30 ide konten video pendek untuk niche {{niche}} dan audiens {{audiens}}.
Tampilkan tabel: nomor, ide, hook singkat, dan format pengambilan.
Variasikan antara edukasi, hiburan, cerita, dan tren.`,
  },
  {
    id: "video-srt",
    title: "Subtitle format SRT",
    category: "Video & Animasi",
    use: "Membuat subtitle dari naskah secara manual.",
    prompt: `Buat subtitle format SRT dari teks berikut.
Pecah menjadi potongan maksimal 12 kata, beri nomor dan rentang waktu.
Apabila durasi total diketahui ({{durasi}} detik), bagi waktunya secara proporsional.
Teks:
{{teks}}`,
  },
  {
    id: "video-voiceover",
    title: "Naskah voiceover",
    category: "Video & Animasi",
    use: "Menulis narasi suara yang enak didengar.",
    prompt: `Tulis naskah voiceover {{durasi}} detik untuk video {{tema}}.
Nada: {{nada}}. Gunakan kalimat pendek, jeda yang jelas, dan hindari kata yang sulit diucapkan secara alami.
Tandai bagian jeda dengan "[jeda]".`,
  },
  {
    id: "video-thumbnail",
    title: "Brief thumbnail",
    category: "Video & Animasi",
    use: "Merancang thumbnail yang menarik tanpa banyak teks.",
    prompt: `Buat brief desain thumbnail untuk video {{judul_video}}.
Isi: ide visual utama, teks maksimal 4 kata, warna dominan, posisi subjek, ekspresi yang disarankan,
dan hal yang harus dihindari. Beri 3 alternatif.`,
  },
  {
    id: "video-prompt-gambar",
    title: "Prompt gambar per adegan",
    category: "Video & Animasi",
    use: "Membuat deskripsi gambar yang konsisten untuk tiap adegan.",
    prompt: `Ubah naskah berikut menjadi {{jumlah}} prompt gambar (bahasa Inggris) untuk generator gambar AI.
Setiap prompt maksimal 35 kata dan memakai gaya, pencahayaan, dan karakter yang sama antaradegan.
Naskah:
{{naskah}}`,
  },
  {
    id: "video-efek-sfx",
    title: "Daftar efek suara",
    category: "Video & Animasi",
    use: "Merencanakan efek suara untuk tiap adegan.",
    prompt: `Dari storyboard berikut, buat daftar efek suara dan musik yang dibutuhkan per adegan.
Sebutkan jenis suara, momen masuk, dan intensitas (rendah/sedang/tinggi).
Storyboard:
{{storyboard}}`,
  },
  {
    id: "produktivitas-eisenhower",
    title: "Prioritas Eisenhower",
    category: "Produktivitas",
    use: "Memilih tugas mana yang dikerjakan lebih dulu.",
    prompt: `Kelompokkan daftar tugas berikut ke dalam matriks Eisenhower (mendesak/tidak, penting/tidak).
Setelah itu tentukan 3 tugas yang harus dikerjakan hari ini dan alasan singkatnya.
Daftar tugas:
{{daftar_tugas}}`,
  },
  {
    id: "produktivitas-agenda",
    title: "Agenda rapat",
    category: "Produktivitas",
    use: "Menyiapkan rapat agar berjalan singkat dan fokus.",
    prompt: `Buat agenda rapat {{durasi}} menit dengan tujuan {{tujuan}}.
Tabelkan: waktu, topik, pemimpin diskusi, dan hasil yang diharapkan tiap poin.
Tambahkan aturan singkat untuk menjaga rapat tetap on-track.`,
  },
  {
    id: "produktivitas-retro",
    title: "Retrospektif tim",
    category: "Produktivitas",
    use: "Mengevaluasi proyek bersama tim secara sehat.",
    prompt: `Susun format retrospektif untuk proyek {{proyek}} dengan empat bagian: apa yang berjalan baik,
apa yang tidak, apa yang dipelajari, dan apa yang akan diubah.
Beri 3 pertanyaan pemandu per bagian.`,
  },
  {
    id: "produktivitas-notulen",
    title: "Template notulen rapat",
    category: "Produktivitas",
    use: "Mencatat rapat dengan format yang konsisten.",
    prompt: `Buat template notulen untuk rapat {{jenis_rapat}}.
Sertakan bagian: tanggal/peserta, tujuan, poin diskusi, keputusan, tugas (penanggung jawab + tenggat),
dan hal yang ditunda. Tampilkan sebagai kerangka kosong yang siap diisi.`,
  },
  {
    id: "produktivitas-delegasi",
    title: "Rencana delegasi tugas",
    category: "Produktivitas",
    use: "Membagi tugas ke tim dengan jelas.",
    prompt: `Dari daftar tugas berikut, buat rencana delegasi: tugas, orang yang paling cocok beserta alasannya,
tenggat, dan informasi yang perlu diberikan sebelum mulai.
Daftar tugas dan anggota tim:
{{data}}`,
  },
  {
    id: "data-formula-excel",
    title: "Rumus spreadsheet",
    category: "Data & Analisis",
    use: "Membuat formula Excel/Google Sheets untuk kasus tertentu.",
    prompt: `Buat rumus {{aplikasi}} untuk {{tujuan}}.
Tunjukkan struktur data (kolom dan contoh baris), tulis rumusnya,
lalu jelaskan cara kerjanya dan kemungkinan kesalahan yang perlu dihindari.`,
  },
  {
    id: "data-interpretasi-grafik",
    title: "Interpretasi grafik",
    category: "Data & Analisis",
    use: "Menjelaskan arti sebuah grafik atau tren data.",
    prompt: `Jelaskan data berikut dalam 3 poin: tren utama, titik perubahan, dan hal yang mencolok.
Lalu sebutkan 2 kemungkinan penjelasan yang perlu diverifikasi — jangan menyimpulkan sebab-akibat tanpa bukti.
Data:
{{data}}`,
  },
  {
    id: "data-pertanyaan-survei",
    title: "Pertanyaan survei",
    category: "Data & Analisis",
    use: "Menyusun kuesioner yang netral dan tidak menggiring.",
    prompt: `Buat {{jumlah}} pertanyaan survei tentang {{topik}} untuk {{responden}}.
Campurkan pertanyaan tertutup dan terbuka, hindari pertanyaan menggiring,
dan sertakan pilihan jawaban untuk pertanyaan tertutup.`,
  },
  {
    id: "data-ringkasan-eksekutif",
    title: "Ringkasan eksekutif dari tabel",
    category: "Data & Analisis",
    use: "Menyajikan data ke atasan atau klien secara singkat.",
    prompt: `Buat ringkasan eksekutif maksimal 150 kata dari data berikut.
Struktur: temuan utama, angka pendukung, risiko, dan rekomendasi.
Hindari istilah teknis kecuali dijelaskan dalam satu kalimat.
Data:
{{data}}`,
  },
  {
    id: "data-ab-test",
    title: "Rencana uji A/B",
    category: "Data & Analisis",
    use: "Merancang eksperimen yang bisa diukur.",
    prompt: `Rancang rencana uji A/B untuk {{tujuan}}.
Tentukan: hipotesis, dua varian, metrik utama, ukuran sampel minimum,
durasi pengujian, dan kapan hasil dianggap signifikan.`,
  },
];

// Gabungan: prompt inti (bahasa Indonesia) + pustaka komunitas hasil generator.
export const AI_PROMPTS: AiPrompt[] = [...CORE_PROMPTS, ...AI_PROMPT_LIBRARY];
