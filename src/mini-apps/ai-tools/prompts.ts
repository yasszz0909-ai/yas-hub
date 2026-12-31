export interface AiPrompt {
  id: string;
  title: string;
  category: string;
  use: string;
  prompt: string;
}

export const PROMPT_CATEGORIES = [
  "Menulis",
  "Belajar",
  "Coding",
  "Bisnis & Marketing",
  "Video & Animasi",
  "Produktivitas",
  "Data & Analisis",
] as const;

export const AI_PROMPTS: AiPrompt[] = [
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
];
