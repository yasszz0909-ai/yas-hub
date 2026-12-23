# Desain Perbaikan Tonton: Iklan, Anime Salah, Pilihan Server + Resolusi

Tanggal: 23 Desember 2026
Status: RANCANGAN (belum diimplementasikan)

## 1. Status Saat Ini

- Fitur drag mascot Umaru sudah ada di master (commit 2eb7b20).
- npm test 49/49 lulus, tsc --noEmit lulus.
- Streaming melalui resolver (Otakudesu, Samehadaku, Nimegami) + peta sumber terverifikasi VERIFIED_SOURCE_MAP.
- Server selector sederhana sudah ada di AnimePlayer.tsx, tetapi tanpa pengelompokan resolusi.
- Catatan "Iklan dari pihak ketiga dapat tetap muncul" muncul di WatchPage.tsx dan AnimePlayer.tsx.

## 2. Masalah yang Ditemukan

### 2.1 Anime yang salah tayang

Penyebab:
- VERIFIED_SOURCE_MAP memetakan banyak ID anime ke URL sumber yang sama (mis. beberapa ID Gundam ke gquuuuuux), sehingga anime berbeda memutar sumber yang sama.
- Jalur fallback (catalog-index, search) memakai titleSimilarity dengan threshold 0.55 yang terlalu longgar.
- Untuk provider non-AniList (Jikan/Kitsu), animeId tidak dikirim, sehingga jalur terverifikasi tidak dipakai.
- Tidak ada validasi bahwa matchedTitle cocok dengan judul yang diminta; matchedTitle tidak ditampilkan ke pengguna.

### 2.2 Iklan

- Sumber embed (iframe) pihak ketiga menampilkan iklan; stream langsung (MP4/HLS) lebih bersih.
- Catatan generik "Iklan dapat muncul" tidak membedakan sumber langsung vs embed.
- Tidak ada indikator apakah sumber bebas iklan.

### 2.3 Pilihan server dan resolusi

- Selector hanya menampilkan label "Server N [quality]".
- Tidak ada pengelompokan berdasarkan resolusi; tidak ada pemilihan kualitas terpisah dari server.
- Preferensi disimpan per judul (index + provider + quality), tetapi kualitas tidak bisa dipilih manual.
- Tidak ada fallback otomatis ke resolusi lebih rendah.

## 3. Tujuan

- G1: Tontonan selalu memutar anime yang diminta, atau gagal dengan pesan jelas (tidak memutar anime lain).
- G2: Kurangi iklan dengan memprioritaskan stream langsung (MP4/HLS) dan menandai sumber embed.
- G3: Pengguna dapat memilih server dan resolusi secara eksplisit; preferensi tersimpan.
- G4: Tidak melanggar kebijakan (tidak menambah scraper baru, menghormati region/embedding).

## 4. Desain Solusi

### 4.1 Perbaikan kecocokan anime (Wrong Anime)

A. Audit data VERIFIED_SOURCE_MAP
- Buat skrip audit offline yang membandingkan slug sumber dengan judul AniList; tandai entri yang slug-nya tidak cocok.
- Hapus atau perbaiki entri yang salah; untuk yang belum diverifikasi, jangan fallback ke sumber yang tidak cocok.
- Tambahkan field verifiedTitle (judul sumber) di map untuk validasi runtime.

B. Validasi runtime di resolver
- Setelah mendapat matchedTitle/source, hitung similarity antara matchedTitle dan queryTitles; jika di bawah 0.85, tolak kandidat dan lanjut ke adapter berikutnya.
- Untuk jalur terverifikasi, verifikasi similarity >= 0.9.
- Tambahkan matchedTitle dan matchScore ke result; frontend tampilkan "Sumber: matchedTitle" dan peringatan jika berbeda.

C. Provider non-AniList
- Kirim titles (sudah) dan tambahkan validasi similarity ketat.
- Opsional: tambahkan peta terverifikasi berbasis malId untuk Jikan.

D. Threshold dan season signature
- Naikkan MATCH_THRESHOLD fallback dari 0.55 ke 0.70.
- Jika seasonSig berbeda dan keduanya non-kosong, penalti 0.3 (bukan 0.45).
- Tolak match jika similarity di bawah threshold.

E. UX: konfirmasi sumber
- Tampilkan badge "Sumber: matchedTitle" di player.
- Jika matchedTitle != judul anime, tampilkan peringatan dan tombol "Coba sumber lain".
- Jangan auto-play jika confidence rendah; tampilkan pilihan manual.

### 4.2 Perbaikan iklan (Ads)

A. Prioritas dan penandaan sumber
- typePriority yang ada dipertahankan: mp4/hls direct (0) > archive (2) > proxy (3) > youtube (4) > embed (5).
- Tambahkan field hasAds (boolean) pada StreamCandidate: true jika type === "embed".
- Tampilkan badge "Tanpa iklan" untuk direct, "Mungkin ada iklan" untuk embed.
- Urutkan daftar server: direct dulu, embed di akhir.

B. Hindari embed jika ada direct
- Jika ada kandidat direct, sembunyikan embed dari pilihan default; sediakan toggle "Tampilkan sumber embed" (opt-in).
- Ganti catatan generik dengan indikator per-sumber.

C. Kebijakan
- Tidak memblokir iklan dengan cara yang melanggar ToS; hanya memprioritaskan sumber langsung dan memberi informasi.

### 4.3 Pilihan server + resolusi

A. Model data
- StreamCandidate sudah punya quality (string, mis. "720p"). Tambahkan field resolution (number, mis. 720) dan serverGroup (provider).
- Pengelompokan di UI: Server 1 [Otakudesu] dengan resolusi tersedia 1080p/720p/480p.

B. UI selector
- Ganti selector horizontal sederhana dengan dropdown "Server" + dropdown "Resolusi".
- Daftar server unik (berdasarkan provider); resolusi yang tersedia untuk server aktif.
- Tampilkan status (active/failed/loading) dan badge ads.
- Tombol "Coba lagi" per server.

C. Logika pemilihan
- switchSource(index) tetap; tambahkan switchServerAndQuality(serverId, resolution) yang mencari source matching.
- Auto-failover: jika server gagal, coba server lain dengan resolusi sama atau terdekat.
- Auto quality: jika resolusi tinggi gagal buffer, fallback ke resolusi lebih rendah (opsional, fase 2).

D. Preferensi
- Simpan preferred server (provider + quality) per judul (sudah). Tambahkan preferred resolution terpisah.
- Saat membuka judul, pilih source dengan provider + quality + resolution terdekat.

E. Tampilan resolusi
- Label: "Server 1 - Otakudesu (1080p)".
- Tampilkan resolusi aktif di overlay player (badge kecil).

## 5. Perubahan File yang Direncanakan (belum diimplementasikan)

- src/lib/anime-stream/types.ts: tambah hasAds, resolution, matchScore (opsional).
- src/lib/anime-stream/resolver.ts: validasi similarity, threshold, matchedTitle.
- src/lib/anime-stream/verified-sources.ts: audit dan perbaikan mapping, tambah verifiedTitle.
- src/mini-apps/anime-hub/components/AnimePlayer.tsx: selector server + resolusi, badge ads, pengelompokan.
- src/mini-apps/anime-hub/pages/WatchPage.tsx: tampilkan matchedTitle dan peringatan.
- scripts/audit-verified-sources.mjs (baru): audit mapping offline.
- tests: tambah test untuk similarity threshold, matchScore, ads flag, selector.

## 6. Risiko dan Mitigasi

- Audit mapping besar (ribuan entri) butuh waktu; lakukan bertahap, prioritaskan anime populer.
- Threshold lebih ketat dapat mengurangi jumlah anime yang bisa ditonton; komunikasikan ke pengguna.
- Auto-failover dapat menyembunyikan error; log matchedTitle untuk debug.

## 7. Urutan Implementasi (fase)

Fase 1 (keamanan kebenaran): validasi similarity + tampilkan matchedTitle + peringatan.
Fase 2 (iklan): penandaan ads + prioritas direct + toggle embed.
Fase 3 (server + resolusi): selector baru + pengelompokan + preferensi.
Fase 4 (audit data): perbaikan VERIFIED_SOURCE_MAP bertahap.

## 8. Yang Tidak Diubah

- Tidak menambah scraper baru.
- Tidak mengubah kebijakan region/embedding.
- Tidak menghapus fitur yang ada (drag mascot tetap).

## 9. Kriteria Penerimaan

- AC1: Untuk 20 anime populer yang diuji, matchedTitle == judul yang diminta (atau gagal dengan pesan).
- AC2: Tidak ada auto-play anime berbeda; jika confidence < 0.85, tampilkan pilihan manual.
- AC3: Player menampilkan badge ads per sumber dan memprioritaskan direct.
- AC4: Pengguna dapat memilih server dan resolusi dari dropdown; preferensi tersimpan.
- AC5: Tests existing tetap lulus; tambah test baru untuk validasi.
