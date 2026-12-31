export interface AiSkill {
  id: string;
  name: string;
  category: string;
  summary: string;
  steps: string[];
  prompt: string;
}

export const SKILL_CATEGORIES = [
  "Riset & Verifikasi",
  "Menulis & Konten",
  "Coding",
  "Belajar",
  "Bisnis",
  "Video & Animasi",
  "Produktivitas",
  "Data",
] as const;

export const AI_SKILLS: AiSkill[] = [
  {
    id: "riset-verifikasi",
    name: "Riset & verifikasi sumber",
    category: "Riset & Verifikasi",
    summary: "Menjawab pertanyaan dengan bukti dan sumber yang bisa dicek, bukan ingatan semata.",
    steps: [
      "Pecah pertanyaan menjadi sub-pertanyaan yang spesifik.",
      "Cari 3-5 sumber berbeda (utamakan sumber primer).",
      "Catat fakta, tanggal, dan tautan untuk setiap klaim.",
      "Tandai klaim yang saling bertentangan dan cari sebabnya.",
      "Tulis jawaban dengan kutipan; pisahkan fakta, tafsiran, dan ketidakpastian.",
    ],
    prompt: `Riset pertanyaan berikut dengan cara yang bisa diverifikasi: {{pertanyaan}}.
Untuk setiap klaim, sertakan sumber dan tanggal. Tandai bagian yang belum pasti atau kontroversial.
Akhiri dengan daftar tautan sumber.`,
  },
  {
    id: "riset-pembanding",
    name: "Perbandingan objektif",
    category: "Riset & Verifikasi",
    summary: "Membandingkan pilihan secara adil berdasarkan kriteria yang terukur.",
    steps: [
      "Tentukan kriteria dan bobotnya bersama pengguna.",
      "Isi tabel dengan data per kriteria untuk tiap pilihan.",
      "Tandai data yang belum tersedia.",
      "Buat rekomendasi sesuai bobot, sebutkan kondisi saat pilihan lain lebih baik.",
    ],
    prompt: `Bandingkan {{pilihan}} berdasarkan kriteria {{kriteria}} dengan bobot {{bobot}}.
Tampilkan tabel skor 1-5, lalu berikan rekomendasi beserta alasan dan kondisi kapan pilihan lain lebih unggul.
Tandai data yang tidak tersedia.`,
  },
  {
    id: "menulis-artikel",
    name: "Pipeline artikel dari riset sampai terbit",
    category: "Menulis & Konten",
    summary: "Menghasilkan artikel utuh lewat tahapan riset, kerangka, draf, dan editing.",
    steps: [
      "Riset singkat: audiens, kata kunci, 3 sumber tepercaya.",
      "Susun kerangka dengan satu gagasan utama per bagian.",
      "Tulis draf kasar tanpa menyunting dulu.",
      "Edit: potong kalimat bertele-tele, tambah contoh dan data.",
      "Periksa: judul, meta description, tautan internal, dan ajakan bertindak.",
    ],
    prompt: `Kerjakan artikel tentang {{topik}} untuk {{audiens}}.
Tahap 1: daftar pertanyaan yang akan dijawab artikel.
Tahap 2: kerangka bagian dengan satu gagasan utama per bagian.
Tahap 3: tulis draf lengkap.
Tahap 4: perbaiki agar ringkas dan sebutkan apa yang diubah.`,
  },
  {
    id: "menulis-edit",
    name: "Editing berlapis",
    category: "Menulis & Konten",
    summary: "Memperbaiki tulisan lewat beberapa putaran terpisah agar hasilnya lebih tajam.",
    steps: [
      "Putaran 1: struktur dan alur argumen.",
      "Putaran 2: kejelasan kalimat dan panjang paragraf.",
      "Putaran 3: tata bahasa, ejaan, dan format.",
      "Putaran 4: suara/karakter tulisan tetap konsisten.",
    ],
    prompt: `Sunting teks berikut dalam 4 putaran dan tampilkan ringkasan perubahan tiap putaran.
Putaran 1: struktur. Putaran 2: kejelasan kalimat. Putaran 3: tata bahasa. Putaran 4: konsistensi gaya.
Teks:
{{teks}}`,
  },
  {
    id: "menulis-konten-pendek",
    name: "Alur konten pendek",
    category: "Menulis & Konten",
    summary: "Membuat konten media sosial yang kuat dari ide sampai teks siap unggah.",
    steps: [
      "Tentukan audiens dan satu pesan utama.",
      "Tulis hook 3 detik pertama.",
      "Isi: satu gagasan per baris, kalimat pendek.",
      "Penutup: ajakan bertindak yang jelas.",
      "Tambahkan 5-8 hashtag relevan, bukan berulang.",
    ],
    prompt: `Buat konten {{platform}} tentang {{topik}} untuk {{audiens}}.
Sertakan 3 pilihan hook, isi maksimal 100 kata dengan kalimat pendek,
dan penutup berupa ajakan yang spesifik. Akhiri dengan 6 hashtag.`,
  },
  {
    id: "coding-debug",
    name: "Debug sistematis",
    category: "Coding",
    summary: "Menemukan akar masalah sebelum menambal gejala.",
    steps: [
      "Reproduksi bug dengan langkah terkecil yang konsisten.",
      "Baca pesan error dan tunjukkan baris yang relevan.",
      "Isolasi: matikan bagian kode sampai penyebabnya tersisa.",
      "Ajukan hipotesis dan uji satu per satu.",
      "Perbaiki, lalu tulis tes agar bug itu tidak kembali.",
    ],
    prompt: `Bantu aku men-debug masalah ini secara sistematis:
Gejala: {{gejala}}
Langkah reproduksi: {{langkah}}
Pesan error: {{error}}
Kode terkait: {{kode}}

Urutkan: 3 hipotesis penyebab, cara menguji tiap hipotesis, lalu perbaikan terkecil yang disarankan.`,
  },
  {
    id: "coding-refactor",
    name: "Refactor aman",
    category: "Coding",
    summary: "Merapikan kode tanpa mengubah perilaku yang sudah berjalan.",
    steps: [
      "Pastikan ada tes atau contoh keluaran sebelum mengubah.",
      "Pecah fungsi besar berdasarkan tanggung jawab.",
      "Hapus duplikasi dan beri nama sesuai maksud.",
      "Jalankan tes setelah setiap langkah kecil.",
    ],
    prompt: `Refactor kode berikut langkah demi langkah tanpa mengubah perilaku.
Untuk setiap langkah sebutkan apa yang diubah, kenapa, dan risiko regresinya.
Kode:
{{kode}}`,
  },
  {
    id: "coding-tes",
    name: "Menulis pengujian menyeluruh",
    category: "Coding",
    summary: "Membuat tes yang menangkap kesalahan nyata, bukan hanya menaikkan cakupan.",
    steps: [
      "Daftar perilaku yang harus benar.",
      "Tulis kasus normal, batas, dan tidak valid.",
      "Uji input kosong, nilai ekstrem, dan urutan yang salah.",
      "Pastikan tes gagal saat kode dirusak (uji mutasi manual).",
    ],
    prompt: `Tulis pengujian untuk kode berikut menggunakan {{framework}}.
Cakup: kasus normal, kasus batas, input tidak valid, dan kondisi terjadi bersamaan.
Sertakan alasan tiap kasus dan kasus apa yang sengaja tidak diuji.
Kode:
{{kode}}`,
  },
  {
    id: "coding-review",
    name: "Review kode terstruktur",
    category: "Coding",
    summary: "Memberi masukan kode berdasarkan prioritas, bukan selera.",
    steps: [
      "Cari bug dan masalah keamanan dulu.",
      "Lalu kinerja, lalu keterbacaan, terakhir gaya.",
      "Setiap catatan menyertakan lokasi dan saran perbaikan konkret.",
      "Pisahkan saran wajib dari saran opsional.",
    ],
    prompt: `Review kode berikut. Kelompokkan temuan mu:
1) bug/keamanan, 2) kinerja, 3) keterbacaan, 4) gaya.
Setiap temuan sebutkan lokasi baris, dampak, dan saran perbaikan. Terakhir, versi kode yang sudah diperbaiki.
Kode:
{{kode}}`,
  },
  {
    id: "belajar-topic",
    name: "Belajar topik baru dengan cepat",
    category: "Belajar",
    summary: "Memahami topik asing lewat jalur belajar yang bertahap.",
    steps: [
      "Tulis apa yang sudah diketahui dan tujuan belajar.",
      "Pahami 5 konsep inti dan hubungannya.",
      "Kerjakan 3 latihan diterapkan.",
      "Ajukan pertanyaan uji diri tanpa melihat catatan.",
      "Catat yang masih keliru dan ulangi besok.",
    ],
    prompt: `Aku ingin belajar {{topik}} dalam {{waktu}} untuk tujuan {{tujuan}} dengan pengetahuan awal {{pengetahuan_awal}}.
Buat: 5 konsep inti beserta analogi sederhana, urutan belajar, 3 latihan diterapkan,
dan 5 pertanyaan uji diri beserta kunci jawabannya.`,
  },
  {
    id: "belajar-feynman",
    name: "Teknik Feynman",
    category: "Belajar",
    summary: "Menguji pemahaman dengan menjelaskan ulang secara sederhana.",
    steps: [
      "Tulis penjelasan versi sederhana tanpa istilah teknis.",
      "Tandai bagian yang membuatmu ragu.",
      "Kembali ke sumber untuk bagian itu.",
      "Perbaiki penjelasan sampai runtut dan contohnya tepat.",
    ],
    prompt: `Ajak aku menguji pemahaman tentang {{topik}} dengan teknik Feynman.
Minta aku menjelaskannya dalam 4 kalimat sederhana, lalu tunjukkan celah yang belum aku pahami
dan satu pertanyaan untuk menguji bagian itu.`,
  },
  {
    id: "bisnis-validasi",
    name: "Validasi ide bisnis",
    category: "Bisnis",
    summary: "Menguji kelayakan ide dengan eksperimen murah sebelum modal keluar.",
    steps: [
      "Rumuskan masalah dan siapa yang paling merasakannya.",
      "Tulis asumsi berisiko paling besar.",
      "Rancang 3 eksperimen murah untuk menguji asumsi itu.",
      "Tentukan kriteria berhasil yang terukur.",
    ],
    prompt: `Bantu memvalidasi ide berikut: {{ide}} untuk {{target_pasar}}.
Daftar 5 asumsi paling berisiko, lalu untuk 3 terbesar berikan eksperimen maksimal 7 hari
dengan biaya serendah mungkin, kriteria berhasil, dan cara mengukur respons.`,
  },
  {
    id: "bisnis-riset-pasar",
    name: "Riset pasar ringkas",
    category: "Bisnis",
    summary: "Memahami pasar sasaran sebelum menawarkan produk.",
    steps: [
      "Definisikan segmen dan ukuran pasar dengan sumber.",
      "Petakan 3-5 pesaing dan posisi mereka.",
      "Temukan celah yang belum dilayani.",
      "Rumuskan satu hipotesis penawaran yang berbeda.",
    ],
    prompt: `Buat riset pasar ringkas untuk {{bisnis}} di {{wilayah}}.
Isi: ukuran pasar (sebut sumber), 3-5 pesaing utama dan posisinya, celah pasar,
serta satu hipotesis penawaran yang membedakan. Tandai data yang perlu diverifikasi.`,
  },
  {
    id: "bisnis-pitch",
    name: "Menyusun pitch yang jelas",
    category: "Bisnis",
    summary: "Menceritakan usaha dalam satu alur yang meyakinkan.",
    steps: [
      "Mulai dengan masalah yang nyata dan contoh nyata.",
      "Jelaskan solusi dan kenapa sekarang.",
      "Tunjukkan bukti (angka, pengguna, testimoni).",
      "Sebutkan permintaan yang spesifik dan dampaknya.",
    ],
    prompt: `Susun pitch {{durasi}} menit untuk {{usaha}} kepada {{audiens}}.
Alur: masalah, solusi, kenapa sekarang, bukti, tim/kemampuan, dan permintaan spesifik.
Beri juga satu kalimat pembuka dan satu kalimat penutup yang mudah diingat.`,
  },
  {
    id: "video-storyboard",
    name: "Storyboard dari naskah",
    category: "Video & Animasi",
    summary: "Mengubah cerita menjadi adegan yang siap diproduksi.",
    steps: [
      "Tentukan satu tujuan untuk seluruh video.",
      "Bagi naskah menjadi adegan yang masing-masing punya perubahan.",
      "Tulis ukuran shot, gerakan kamera, dan durasi.",
      "Cek kontinuitas karakter dan latar antaradegan.",
    ],
    prompt: `Ubah naskah berikut menjadi storyboard {{jumlah_adegan}} adegan.
Untuk setiap adegan tuliskan: lokasi, karakter, aksi, ukuran shot, gerakan kamera,
durasi, suara/efek. Jaga kontinuitas antaradegan.
Naskah:
{{naskah}}`,
  },
  {
    id: "video-prompt-konsisten",
    name: "Prompt video yang konsisten",
    category: "Video & Animasi",
    summary: "Menjaga karakter dan gaya tetap sama di banyak adegan AI.",
    steps: [
      "Tulis lembar karakter: ciri fisik, pakaian, gaya bahasa.",
      "Tetapkan gaya visual, pencahayaan, dan lensa yang sama.",
      "Buat satu prompt per adegan memakai template yang sama.",
      "Hindari kata positif-negatif yang ambigu; tulis apa yang diinginkan.",
    ],
    prompt: `Buat lembar karakter dan template prompt untuk video AI tentang {{cerita}}.
Template harus sama untuk semua adegan: subjek + aksi + latar + gaya visual + pencahayaan + kamera.
Lalu tulis {{jumlah_adegan}} prompt adegan berdasarkan template tersebut.`,
  },
  {
    id: "video-narasi",
    name: "Narasi + takarir video",
    category: "Video & Animasi",
    summary: "Menyiapkan suara dan teks layar yang enak diikuti.",
    steps: [
      "Tulis narasi dengan kalimat pendek dan berirama.",
      "Pecah menjadi baris takarir maksimal 12 kata.",
      "Pastikan waktu baca sesuai durasi adegan.",
      "Ganti kata yang sulit diucapkan suara sintetis.",
    ],
    prompt: `Untuk video {{tema}} berdurasi {{durasi}} detik, tulis narasi dan takarir terpisah.
Narasi memakai kalimat pendek dan mudah diucapkan.
Takarir: tabel nomor, waktu, dan teks (maksimal 12 kata per baris).`,
  },
  {
    id: "produktivitas-prioritas",
    name: "Menetapkan prioritas",
    category: "Produktivitas",
    summary: "Memilih 3 hal yang benar-benar penting sebelum bekerja.",
    steps: [
      "Tulis semua tugas yang membebani pikiran.",
      "Nilai dengan matriks penting/mendesak.",
      "Pilih 3 prioritas utama hari ini.",
      "Jadwalkan sisanya atau tolak dengan jelas.",
    ],
    prompt: `Dari daftar tugas berikut, pilih 3 prioritas yang paling penting, jelaskan alasannya,
lalu letakkan sisanya di matriks penting/mendesak. Beri saran apa yang bisa ditunda dan apa yang harus didelegasikan.
Daftar:
{{daftar_tugas}}`,
  },
  {
    id: "produktivitas-sop",
    name: "Membuat SOP",
    category: "Produktivitas",
    summary: "Menulis prosedur yang bisa diikuti orang lain tanpa bertanya.",
    steps: [
      "Tentukan hasil akhir dan siapa pelaksananya.",
      "Uraikan langkah dalam urutan yang benar.",
      "Tulis kriteria selesai untuk setiap langkah.",
      "Tambahkan penanganan kesalahan umum.",
    ],
    prompt: `Tulis SOP untuk {{proses}}.
Struktur: tujuan, alat/bahan, langkah bernomor dengan kriteria selesai,
kesalahan umum dan cara mengatasinya, serta dokumen/akhir hasil yang dihasilkan.`,
  },
  {
    id: "produktivitas-postmortem",
    name: "Post-mortem tanpa menyalahkan",
    category: "Produktivitas",
    summary: "Belajar dari kegagalan dengan fokus pada proses, bukan orang.",
    steps: [
      "Susun kronologi kejadian berdasarkan fakta.",
      "Sebutkan dampak nyata dan lama gangguan.",
      "Cari penyebab sistemik, bukan nama orang.",
      "Tulis tindakan perbaikan lengkap dengan penanggung jawab dan tenggat.",
    ],
    prompt: `Buat post-mortem untuk insiden {{insiden}} berdasarkan data berikut: {{data}}.
Struktur: ringkasan, kronologi, dampak, akar penyebab, tindakan perbaikan
(dengan penanggung jawab dan tenggat), serta langkah pencegahan. Hindari bahasa menyalahkan.`,
  },
  {
    id: "data-eda",
    name: "Analisis data eksploratif",
    category: "Data",
    summary: "Mengenali pola dan masalah data sebelum menyimpulkan.",
    steps: [
      "Periksa ukuran data, tipe kolom, dan nilai kosong.",
      "Hitung ringkasan statistik dan deteksi anomali.",
      "Cari pola per kelompok dan tren waktu.",
      "Pisahkan temuan dari dugaan penyebab.",
    ],
    prompt: `Lakukan analisis data eksploratif untuk data berikut: {{data}}.
Tampilkan: ringkasan per kolom, nilai kosong, anomali, 3 temuan utama, dan 3 pertanyaan lanjutan.
Jangan mengklaim sebab-akibat dari data ini.`,
  },
  {
    id: "data-bersih",
    name: "Bersihkan data kotor",
    category: "Data",
    summary: "Menyiapkan data agar siap dianalisis dengan asumsi yang tercatat.",
    steps: [
      "Cek duplikat dan format yang tidak konsisten.",
      "Ubah ke format standar (tanggal, angka, teks).",
      "Putuskan penanganan nilai kosong secara eksplisit.",
      "Catat setiap asumsi dan catat hasil akhir.",
    ],
    prompt: `Rapikan data berikut menjadi tabel bersih.
Langkah: cek duplikat, samakan format tanggal (YYYY-MM-DD), samakan huruf dan spasi,
serta tentukan penanganan nilai kosong. Sertakan asumsi yang dipakai dan hasil akhir dalam CSV.
Data:
{{data}}`,
  },
  {
    id: "data-laporan",
    name: "Ringkasan untuk pengambil keputusan",
    category: "Data",
    summary: "Mengubah angka dan tabel menjadi ringkasan yang bisa langsung dipakai.",
    steps: [
      "Ketahui keputusan apa yang akan diambil pembaca.",
      "Tulis kesimpulan lebih dulu, lalu bukti pendukung.",
      "Pakai angka yang relevan saja dan sertakan satuannya.",
      "Tutup dengan rekomendasi yang bisa ditindaklanjuti.",
    ],
    prompt: `Ringkas data berikut untuk {{pembaca}} yang perlu mengambil keputusan tentang {{keputusan}}.
Struktur: kesimpulan utama, 3 bukti angka, risiko, dan rekomendasi.
Maksimal 150 kata dan hindari istilah teknis tanpa penjelasan.
Data:
{{data}}`,
  },
];
