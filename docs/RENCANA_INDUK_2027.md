# Rencana Induk Yas-Hub 2027 — YasHub · AnimeHub · AnimeData

Disusun 2 Januari 2027. Semua angka dasar diukur dari laporan status AnimeData
(`reports/status`, 14:06Z), query `jobs` langsung (13:35Z), dan audit kode
`yas-hub`/`AnimeData` (2 Januari 2027).

---

## 0. Tujuan & kondisi awal (terukur)

| Area | Target | Kondisi 14:06Z | Jarak |
|---|---|---|---|
| AnimeHub | >7.000 anime playable, full stream, up-to-date | **2.472 playable** | **−4.528** |
| AnimeData | >90 % verify berhasil & konsisten | attempt sukses ≈ **30–40 %**, throughput 0,88 job/dtk | −50 poin |
| AnimeData | Real-time episode OnGoing | siklus penuh **76 menit**, jadwal cocok 14 entri | perlu jalur cepat |
| YasHub | >1.000 pengguna aktif | belum ada instrumen ukur | perlu data + akuisisi |
| YasHub | aman, tanpa kebocoran data | Supabase + RLS ada, **header keamanan belum ada** | perlu hardening |

Angka katalog: total anime **11.140** (PLAYABLE 2.472 · HIDDEN 8.589 ·
COMING_SOON 79). Episode punya stream **29.823**, stream aktif 30.415 dari
32.567 (2.152 basi). Alasan HIDDEN: episode belum terverifikasi 5.231 · tanpa
episode 1.838 · tanpa judul/poster 795 · terblokir 567 · tanpa tipe 139 ·
belum tayang 19.

Antrean verify: animeindo 21.569 · kuramanime 32.307 · kuronime 20.710 ·
otakudesu 11.640 · oploverz 244 · samehadaku 187 → **±86.657 job**.

---

## 1. Diagnosis akar (bukan gejala)

### 1.1 Akar A — sumber mati ikut diklaim, jadi "verify" mustahil >90 %
Bukti `sourceHealth` (satu jendela): animeindo 1.663 selesai / 0 gagal;
otakudesu 1.041 / 267 gagal / 1.156 mengulang; kuramanime 66 / 1.303 gagal;
kuronime 64 / 4 / 200; oploverz 45 / 110 / 244; samehadaku 37 / 8 / 215.
Error terbanyak: kuronime "Server player belum tersedia" 2.238 & "fetch failed"
2.091; otakudesu 403 2.067 & 400 1.172; kuramanime "dinonaktifkan sementara"
1.141. **Sumber yang diblokir Cloudflare masih memakan kuota klaim** → rata-rata
keberhasilan jatuh. Aturan main: sumber yang breaker-nya terbuka harus
**dikeluarkan dari penjadwal** dan cek ulang berkala, bukan dihapus.

### 1.2 Akar B — throughput kecil karena job gagal lambat
Rata-rata satu job 44 detik (39 concurrency → 0.88 job/dtk). Sebelum timeout
dipercapat: 87 dtk/job. Sisa beban: retry 8× untuk kegagalan yang tidak akan
pulih. Sudah sebagian ditutup (kegagalan struktural → FAILED, timeout 20→10 dtk,
mirror sekali, breaker decay); efeknya +37 % throughput dalam satu siklus.

### 1.3 Akar C — cakupan sumber hidup belum digali habis
- Samehadaku: sitemap ≥1.259 URL, baru 723 tertaut (**+536 potensial**).
- Otakudesu: arsip `status=Completed` masih >250 halaman.
- Kuramanime 5.045 anime tertaut (57 % katalog) tetapi **diblokir**; 32.307
  verify menunggu di sana.

### 1.4 Akar D — "OnGoing real-time" belum ada jalur cepat
Satu siklus collect 76 menit (worker 70 m). Discovery halaman ongoing berbagi
antrean dengan 86 ribu job verify → episode baru bisa terlambat berjam-jam.
`schedule.json` hanya memuat 14 entri sehingga halaman Jadwal tipis.

### 1.5 Akar E — YasHub belum punya instrumen pertumbuhan
Tidak ada funnel (kunjungan → daftar → kembali), tidak ada notifikasi episode
baru (hanya notifikasi dalam aplikasi), belum ada header keamanan global
(`Content-Security-Policy`, `X-Frame-Options`, `Referrer-Policy`, HSTS),
analitik kunjungan sudah ada tetapi belum ada dashboard aktif pengguna.

### 1.6 Akar F — animasi terasa "setengah-setengah"
1. `.yh-reveal` hanya dipakai di beberapa berkas (kartu AnimeHub, dashboard,
   katalog mini-app, Pengaturan). Halaman lain (changelog, notifikasi, akun,
   favorit, admin) **tidak beranimasi sama sekali**.
2. Bila JavaScript gagal/lambat, `.yh-reveal` beropacity 0 tanpa fallback.
3. Nilai gerakan awal terlalu kecil (12 px / 220 ms) — sudah dinaikkan ke
   18 px / 260 ms + kontrol kekuatan (`data-motion-gain`, 0,7–1,7×).

---

## 2. AnimeData — rencana mencapai >90 % verify konsisten

### 2.1 Definisi metrik (harus disepakati dulu)
Ukur per **percobaan job** per sumber per jendela 24 jam:
`sukses = DONE / (DONE + FAILED + RETRYING)`; dilaporkan hanya untuk sumber
yang **sehat** (breaker tertutup). Target: ≥90 % di semua sumber sehat, dan
≤5 % pekerjaan harian dibuang ke sumber tidak sehat.

### 2.2 Tahap A1 — karantina tegas (1–2 hari)
- Breaker: 3 kegagalan → karantina 30 menit, 6 → 2 jam, 12 → 24 jam; sukses
  pertama membuka setengah (probation 20 % job).
- Semua job milik sumber terkarantina **ditolak saat klaim** (sudah ada
  `NOT IN` di `claimJobs`; pastikan daftar karantina dihitung ulang tiap klaim).
- Hapus job mati lewat auto-repair: verify dengan error "dinonaktifkan
  sementara" (kuramanime 1.141 FAILED) dikembalikan ke QUEUED saat sumber
  kembali, bukan dibuang.

### 2.3 Tahap A2 — matikan retry yang sia-sia (1–2 hari)
- Klasifikasi error: struktural (tidak ada embed, episode belum ada) → FAILED;
  jaringan/blokir → tunda dengan backoff eksponensial 5m→20m→80m, maks 3;
  server 5xx → 15m.
- Setelah itu `maxAttempts` 8 tidak diperlukan lagi.
- Efek: antrean "retrying" (saat ini 3.400+) menyusut, throughput naik.

### 2.4 Tahap A3 — buka kembali sumber (3–7 hari)
- **kuramanime** (paling bernilai: 32.307 verify, 5.045 anime): uji domain baru,
  header Referer/Origin + cookie Cloudflare, atau proxy residensial gratis
  (mulai dari `probe-sources proxy=1`); bila tetap mati, jadikan "sumber arsip":
  data lama tetap dipakai, tapi tidak diklaim.
- **kuronime**: tambah header Referer/Origin per sumber; "server player belum
  tersedia" → periksa apakah player memakai iframe baru.
- **otakudesu**: 400 → perbaiki pembentuk URL/parameter; 403 → proxy.
- **samehadaku**: sitemap feed (`queue-sitemap-discovery.ts`) naikkan
  `SITEMAP_LIMIT` 600 → 1.500.
- **oploverz**: sehat; naikkan porsi klaim.

### 2.5 Tahap A4 — sumber baru (target 5, 1–4 minggu)
Kandidat diuji lewat `probe-sources`; aturan masuk: halaman daftar, halaman
episode, dan **1 stream terverifikasi worker** (bukan sekadar HTTP 200).
Kandidat: animepahe.su (200), animekai.to (JS challenge), animekuindo.com,
kusonime.com (403 — coba referral), anoboy.* (mati).
Setiap sumber baru = adapter + uji `probe-page` + allowlist + breaker otomatis.

### 2.6 Tahap A5 — jalur cepat OnGoing (paling penting untuk AnimeHub)
- **Hot lane** terpisah: setiap 15 menit, discover halaman 1–2 (status ongoing)
  untuk sumber sehat → bandingkan `latestEpisodeLabel` → bila baru, enqueue
  `detail` + `verify` dengan **prioritas 0** (masuk sebelum apa pun).
- Worker hot lane memakai batas concurrency kecil (4) supaya tidak diserbu.
- `sync-schedule` dijalankan setiap 3 jam + dipicu hot lane; `schedule.json`
  di-publish per run.
- Notifikasi ke pengguna (lihat §4.4) dihitung dari event hot lane ini.

### 2.7 Tahap A6 — metadata & kelengkapan
- 795 HIDDEN "tanpa judul/poster": isi dari AniList/Jikan saat detail.
- 139 "tanpa tipe": turunkan dari status/format.
- 1.838 "tanpa episode": jalankan ulang detail (antrean sudah ada 4.358).
- Enrich AniList: jadwalkan ulang judul yang belum punya `airing_at`.

### 2.8 Tahap A7 — panel operasional (dashboard)
Satu halaman `/admin/animehub-health` (data dari `animehub-status.json`):
kartu PLAYABLE, laju per jam, verify sukses %, sumber terkarantina, job gagal
teratas, umur antrean. Plus alert otomatis (issue GitHub) bila sukses <80 %
atau antrean >100 bin.

---

## 3. AnimeHub — rencana >7.000 playable, lengkap, up-to-date, lancar

### 3.1 Hitungan jalur (perlu +4.528 playable)
| Jalur | Potensi | Syarat |
|---|---:|---|
| Verifikasi HIDDEN "episode belum terverifikasi" | 5.231 | sumber sehat, throughput 3× |
| Relink HIDDEN ke sumber hidup (cocokkan judul) | ±1.000 | skrip pencocokan |
| Samehadaku sitemap (+536) | 500 | `SITEMAP_LIMIT` |
| Otakudesu arsip 250 halaman | 1.000–2.000 | discovery mendalam |
| Kuramanime pulih | 3.000+ | buka blokir (§2.4) |
| 5 sumber baru | 1.500–3.000 | adapter |

### 3.2 Urutan
1. **Hari 1–3**: pastikan antrean animeindo/oploverz/samehadaku terverifikasi
   cepat (rotasi klaim + timeout) → target 3.000 playable.
2. **Hari 3–7**: relink judul + sitemap samehadaku + arsip otakudesu →
   target 4.000–4.500.
3. **Minggu 2–4**: buka kuramanime atau 2 sumber baru → 7.000+.
4. Setelah tercapai: **katalog beku, laju fokus ke hot-lane OnGoing** +
   pemeliharaan (hapus stream basi >30 hari, verify ulang episode lama).

### 3.3 Kualitas tampilan
- **Full stream**: `embed` 30.415 aktif; 2.152 basi → verifikasi ulang otomatis
  tiap 72 jam; fallback cepat ke mirror/stream lain.
- **Kelengkapan**: tampilkan penghitung episode, penanda episode baru ≤15 menit
  setelah dirilis, status OnGoing/Tamat dari AniList.
- **Lancar**: poster lewat proxy gambar (sudah), skeleton loading, preconnect,
  snapshot machine-readable untuk pencarian.
- **Pencarian**: indeks FTS sudah ada; tambah sinonim judul (judul Indonesia,
  romaji, Inggris) dan pencarian "ongoing hari ini".

---

## 4. YasHub — rencana 1.000+ pengguna aktif, aman, betah, berpenghasilan

### 4.1 Instrumen (mulai hari 1)
- Definisikan **pengguna aktif = daftar akun yang membuka ≥1 halaman dalam 7
  hari**; simpan harian ke Supabase (`analytics_daily`).
- Funnel: kunjungan → daftar → favorit → kembali → tonton → notifikasi.
- Dashboard admin: DAU/WAU, retensi 7 hari, halaman terpopuler, judul terpopuler.

### 4.2 Keamanan (wajib sebelum promosi)
- Header global lewat `next.config.js`: CSP (kecuali domain sumber video),
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy`, HSTS di Vercel, `poweredByHeader: false`.
- Audit RLS semua tabel Supabase (profiles, favorites, analytics, stories):
  baris hanya terlihat pemiliknya; `service_role` hanya di server.
- Rate limit API publik (`/api/analytics/visit`, `/api/animehub/search`,
  `/api/stories/upload`) per IP + per user; tolak payload besar.
- Validasi input dengan schema (zod) di semua route POST.
- `npm audit` rutin; tidak menyimpan token di localStorage kecuali perlu.
- Cek kebocoran: tidak ada `NEXT_PUBLIC_` berisi secret; `git log` bersih.

### 4.3 Akuisisi (200 → 1.000 pengguna)
- **SEO**: 7.000+ halaman anime terindeks — sitemap dinamis, `robots.txt` sudah
  ada, tambahkan `structured data` (TVSeries + Episode), URL kanonis, halaman
  jadwal mingguan, artikel/blog ringan (changelog → konten). Sudah ada
  `indexnow.yml` di AnimeData — pakai juga untuk yas-hub.
- **Konten**: changelog mingguan otomatis ("Episode X rilis, judul Y masuk").
- **Komunitas**: fitur Stories sudah ada; dorong lewat tour dan tombol bagikan.
- **Referral**: kode ajakan sederhana di halaman akun.
- **PWA**: install prompt, offline page (sudah ada). Tambah manifest shortcuts.

### 4.4 Retensi (pengunjung betah)
- **Notifikasi episode baru**: halaman `/notifikasi` sudah ada; tambahkan tombol
  "Ikuti judul ini" di setiap anime → saat hot-lane mendeteksi episode,
  buat notifikasi. PWA push (service worker sudah ada) untuk yang mengizinkan.
- **Lanjut tonton**: simpan posisi episode terakhir di localStorage (tanpa
  data pribadi).
- **Jadwal pribadi**: filter "judul yang saya ikuti" di halaman Jadwal.
- **Tour** (sudah ada) di trigger pertama kunjungan.

### 4.5 Penghasilan (bertahap, tanpa merusak pengalaman)
Penting: menghosting/streaming konten pihak ketiga membawa risiko hukum &
kebijakan iklan. Jalankan hanya yang tidak melanggar: 
| Tahap | Bentuk | Catatan |
|---|---|---|
| 1 | **Hibah / traktir** (Saweria, Ko-fi, GitHub Sponsors) tombol di footer | paling aman, tanpa syarat |
| 2 | **Iklan kampanye sendiri** (banner mini-app/jasa) | jual slot langsung |
| 3 | **Mitra afiliasi** (toko buku/manga resmi, merchandise) | tautan afiliasi |
| 4 | **Yas-Hub Premium**: tanpa iklan, preferensi lebih banyak, sinkron favorit antarperangkat | jelas legal |
| 5 | Jaringan iklan otomatis (AdSense dkk.) | **hanya setelah** review legal; risiko penolakan tinggi untuk situs streaming |

Target realistis: 1.000 pengguna aktif → 1–2 % konversi donasi/premium =
20–40 pendukung/bulan; ini bisa menutup biaya domain + Vercel.

### 4.6 Semua fitur lancar
- Anggaran performa: LCP <2,5 s, CLS <0,1, INP <200 ms di 3G cepat.
- Ukur dengan Vercel Speed Insights (gratis) atau `web-vitals` DIY.
- Audit bundle: mini-app dimuat lazy (sudah), gambar lewat proxy optimasi.
- Error monitoring: tangkap error klien → /api/errors (buffer lokal).

---

## 5. Animasi "penuh", bukan setengah-setengah

Prinsip: **jemput semua gerakan dalam satu sistem.**
1. Token: `--motion-duration`, `--motion-ease`, `--motion-gain` di
   `motion.css` (sudah ada).
2. Kelas dasar: `.yh-reveal` (masuk dari bawah), `.yh-hover-lift` (kartu),
   `.yh-press` (tombol), `.yh-stagger` (daftar berjeda), `.yh-enter-item`
   (tab/hari berganti).
3. **Semua halaman** memakai `Reveal` untuk blok utama (Pengaturan sudah;
   lanjut: changelog, notifikasi, akun, favorit, admin, anime-hub detail).
4. **Fallback**: `@media (scripting: none) { .yh-reveal { opacity:1; transform:none } }`
   dan `data-revealed` dari hook yang sudah ada — supaya tidak ada elemen "masih
   tak terlihat" saat JS gagal.
5. **Transisi halaman**: `View Transitions` (template.tsx) + fallback
   `.yh-route-enter` bila browser tidak mendukung.
6. Pengguna bisa memilih gaya (12) dan kekuatan (3); default Sedang.
7. Verifikasi: build + periksa HTML/CSS produksi; tidak ada lagi halaman tanpa
   animasi.

---

## 6. Peta jalan (0–12 minggu)

| Minggu | Fokus | Ukuran selesai |
|---|---|---|
| 0 (sekarang) | Rencana induk, metrik terdefinisi | dokumen ini |
| 1 | Karantina sumber + retry pintar + hot lane | verify sehat ≥70 %; satu episode baru muncul ≤15 m |
| 2 | animeindo/hot-lane penuh: 3.000 playable | PLAYABLE ≥3.000 |
| 3 | sitemap samehadaku + relink + arsip otakudesu | PLAYABLE ≥4.500 |
| 4 | buka kuramanime atau 2 sumber baru | PLAYABLE ≥5.500 |
| 5–6 | lanjutkan pengejaran, kualitas stream, jadwal | PLAYABLE ≥7.000; jadwal ≥100 entri |
| 7 | keamanan + performa YasHub | header keamanan, rate limit, LCP <2,5 s |
| 8 | SEO + notifikasi episode + lanjut tonton | 100 halaman terindeks, notifikasi aktif |
| 9–10 | donasi/premium + halaman pendukung | tombol donasi, premium ladder |
| 11–12 | pengukuran akhir, stabilisasi | 1.000 pengguna aktif (definisi §4.1) |

Yang sudah dikerjakan sampai 2 Jan (commit di AnimeData): 9 perbaikan
(breaker, rotasi, mirror, timeout, judul sampah, struktural, autopilot,
autopilot per siklus, pencocokan judul lunak) — lihat
`docs/RENCANA_PERBAIKAN_SEMUA_SUMBER_2027-01.md` dan `docs/ANIMEHUB_V3_5000_ROADMAP.md`.

---

## 7. Pengukuran tiap masa
```
PLAYABLE / HIDDEN / COMING_SOON
verify sukses % = DONE / (DONE + FAILED + RETRYING) per sumber sehat
throughput = (DONE+FAILED) / detik
antrean verify & detail per sumber
umur job tertua (p95)
jumlah sumber sehat / karantina
episode baru terdeteksi → tampil di AnimeHub (target <15 menit)
jadwal entri per minggu
DAU/WAU, retensi 7 hari, funnel, penghasilan bulanan, LCP
```

---

## 8. Estimasi waktu: kapan HIDDEN menjadi PLAYABLE?

Angka dasar 14:06Z: HIDDEN **8.589**, PLAYABLE 2.472. Laju worker diukur
3.892 job / 4.449 s = **0,875 job/dtk**. Sukses satu jendela
`sourceHealth`: **63,3 %** dari yang selesai (DONE/(DONE+FAILED)),
**43,1 %** bila retrying dihitung. Antrean = 86.657 verify + 5.944 detail +
103 discover = **92.614 job**.

### 8.1 Tidak semua HIDDEN bisa jadi PLAYABLE

| Alasan HIDDEN | Jumlah | Bisa dipulihkan? |
|---|---:|---|
| episode belum terverifikasi | 5.231 | **ya**, langsung (§8.2) |
| tanpa episode | 1.838 | ya, setelah detail diulang; sebagian sumber mati |
| tanpa judul/poster | 795 | ya, setelah metadata diisi |
| terblokir | 567 | hanya bila sumber hidup kembali |
| tanpa tipe | 139 | ya, setelah metadata |
| belum tayang | 19 | ya, saat jadwal tayangnya tiba |

Plafon teoretis = 8.589. Realistis yang **bisa** dipulihkan ≈ **6.500–7.000**
(sisa ~15–20 % bergantung sumber yang diblokir permanen / tidak punya episode).

### 8.2 Tuas tercepat: jalur "episode pertama" (wajib ditambahkan ke worker)

Aturan PLAYABLE = ≥1 episode VERIFIED. Saat ini yang diklaim lebih dulu adalah
episode sejak awal, tetapi antrean berisi **semua** episode (86.657 job untuk
±5.231 anime). Tambahkan **lane khusus HIDDEN**: hanya episode paling awal dari
anime HIDDEN yang belum punya episode VERIFIED, prioritas 0, batas 1 job per
anime. Dengan begitu satu anime cukup 1 verifikasi untuk berubah PLAYABLE.

Perhitungan: 5.231 job × 1 percobaan ÷ 2 job/dtk ≈ **44 menit kerja**.
Ditambah overhead gagal/antrean ±3× → **±2–4 jam kerja** (±1 siklus penuh).

### 8.3 Tiga skenario waktu

| Skenario | Syarat | Laju | Sampai PLAYABLE 7.000 | Sampai HIDDEN habis dipulihkan |
|---|---|---:|---|---|
| **A. Tanpa perbaikan** (status hari ini) | sumber mati tetap diklaim | 0,875 job/dtk, 43 % | **tidak tercapai** — antrean tumbuh lebih cepat dari penyelesaian | tidak tercapai |
| **B. Rencana jalan (target)** | karantina + retry pintar + lane episode pertama + sitemap/arsip | 2–3 job/dtk, ≥85 % | **2–4 hari** setelah perbaikan aktif | **4–8 minggu** (sisanya bergantung sumber diblokir) |
| **C. Dengan sumber diblokir pulih** (kuramanime 32.307 verify ikut hidup) | buka blokir §2.4 | 3 job/dtk, ≥90 % | **1–2 hari** | **2–3 minggu** |

Catatan: skenario B adalah dasar peta jalan §6; target 7.000 dicapai jauh lebih
cepat daripada "semua HIDDEN habis" karena 7.000 hanya butuh **+4.528** dari
5.231 yang sudah menunggu satu verifikasi.

### 8.4 Ekor yang tidak bisa dikejar
- **19 belum tayang** — menunggu jadwal aslinya (bisa berbulan-bulan).
- **567 terblokir** — terkunci di sumber mati; baru bisa setelah §2.4 berhasil.
- **≈1.000–1.500 tanpa episode/judul** — hanya bisa setelah detail/metadata
  berhasil ditarik; sebagian akan tetap kosong.
Itu sebabnya target resmi ditulis "**semua HIDDEN yang dapat dipulihkan**",
bukan 100 % HIDDEN.

### 8.5 Supaya estimasi tetap jujur — diukur tiap siklus
Simpan ke `animehub-status.json` lalu hitung ETA otomatis:
```
konversi_harian   = HIDDEN→PLAYABLE per 24 jam (dari riwayat status)
sisa_pulihkan     = HIDDEN di 4 kelompok "bisa" (tabel 8.1)
ETA               = sisa_pulihkan / konversi_harian
laju_konversi     = jumlah anime HIDDEN dengan episode pertama VERIFIED / siklus
```
Alert bila `laju_konversi` < 100/jam (berarti lane macet) atau sukses < 80 %.
ETA dilaporkan ulang setiap minggu; tidak boleh dijanjikan sebagai tanggal
tetap selama syarat §8.3 belum semua aktif.

---

## 9. Mengisi judul yang "tanpa episode" & "tanpa judul/poster"

Sisa HIDDEN 14:06Z: **1.838 tanpa episode**, **795 tanpa judul/poster**,
**139 tanpa tipe**. Ini bukan satu penyakit — penanganannya dibedakan:

### 9.1 Penyebab yang mungkin (urut dari terbanyak)
1. **Slug basi/mati** — halaman detail 404/403 → tidak ada episode terbaca.
2. **Detail belum pernah sukses** — masih QUEUED (5.944 detail menunggu).
3. **Judul/poster gagal diambil** — markup detail berubah → `title`/`poster`
   kosong; atau anime berasal dari metadata tanpa tautan sumber.
4. **Sumber tidak punya episode** (film yang hanya trailer, seri ditarik).

### 9.2 Perbaikan berurutan
| # | Tindakan | Menutup |
|---|---|---|
| 1 | Perbesar laju antrean detail: jalur tersendiri prioritas 1, tanpa berbagi queri dengan verify | 5.944 detail |
| 2 | **Perbaikan slug**: bila detail 404 → cari judul ternormalisasi di sumber hidup (pakai `keysAreSimilar` ≥0,8 yang sudah ada), pakai URL benar lalu detail ulang | slug basi |
| 3 | **Rantai metadata 4 penyedia yang sudah ada** (AniList → Jikan → Kitsu → Shikimori, plus anime-offline-database): isi judul, poster, tipe, tanggal tayang | 795 judul/poster + 139 tipe |
| 4 | **Tipe cadangan**: bila metadata kosong turunkan dari jumlah episode/format (1 episode + durasi ≥60 m → MOVIE; airing aktif → TV) | 139 tipe |
| 5 | **Relink judul HIDDEN** ke sumber hidup lain dengan judul ternormalisasi | anime tanpa episode dari sumber mati |
| 6 | **Siklus coba ulang 7 hari** sekali untuk judul "tanpa episode" agar tidak menumpuk selamanya; simpan `nextRetryAt` | mencegah sampah permanen |
| 7 | Penanda `needs_review` bila judul diambil dari slug, supaya terlihat di dashboard | kualitas data |

### 9.3 Sasaran
- `no episodes` 1.838 → **≤500** dalam 2 minggu (sisanya memang tak punya episode).
- `no title/poster` 795 → **≤100**; `no type` 139 → **0**.
- Alasan HIDDEN tidak boleh lagi berisi "tanpa judul" tanpa nama — dashboard harus
  bisa menunjuk anime mana.

---

## 10. Memperbanyak sumber: stream sampai 10, metadata sampai 6

### 10.1 Sumber stream sekarang (6)
animeindo (hidup — `anime-indo.lol`, terbukti 200 / 23 KB / struktur cocok:
halaman `/anime-list/`, detail `/anime/<slug>/`, `/...-episode-N/`),
samehadaku, oploverz, otakudesu, kuronime, kuramanime.

### 10.2 Hasil probe kandidat (2 Jan, runner)
| Kandidat | Hasil | Keputusan |
|---|---|---|
| `anime-indo.lol` | **200, 23 KB**, judul "Animeindo" | sudah jadi sumber hidup → **rajin dicek**
| `animepahe.su` | 200, 7 KB (halaman JS) | kandidat kuat → riset API/adapter |
| `animekai.to` | 200, 990 B (JS challenge) | kandidat → riset API |
| `kusonime.com` | 403 Cloudflare | tunggu / proxy |
| `animekita.org` | 200, 11 B | mati |
| `anichin.vip`, `nontonanimeid.com`, `animesaku.id`, `animevibe.tv`, `animefren.com` | 000 / tidak tersambung | coret |

### 10.3 Target 10 sumber stream
Tambah **4 sumber baru** berurutan (1 sumber = 1 adapter + probe + 1 stream
terverifikasi worker + breaker + allowlist):
1. **animepahe.su** (EN, katalog besar, ada API JSON).
2. **animekai.to** (EN, butuh API/bypass JS challenge).
3. **hianime / aniwatch** family (CDN m3u8; perlu riset).
4. **gogoanime mirror** (arsip klasik; perlu mirror hidup).
Cadangan: kusonime (bila CF lewat), AnimeSchedule API untuk jadwal.

Aturan masuk (tidak boleh dilonggarkan):
- Halaman daftar + detail + episode terbaca di runner (bukan hanya 200).
- ≥1 stream lolos verifikasi worker.
- Sumber masuk `sourceAllowlist` + `sourceHealth` + breaker; kalau mati
  otomatis keluar dari rotasi (bukan dihapus).

### 10.4 Metadata: dari 4 ke 6 penyedia
Sudah ada: **AniList, Jikan (MAL), Kitsu, Shikimori, anime-offline-database**.
Tambah:
- **AnimeSchedule.net** → jadwal rilis real-time (jam tayang WIB) untuk OnGoing.
- **TMDB** → poster/backdrop cadangan bila AniList/
  Jikan kosong.
Aturan: rantai berurutan, tiap bidang (judul, poster, tipe, sinopsis, score,
status airing) punya cadangan; hasil disimpan dengan sumbernya supaya bisa diaudit.

---

## 11. Rencana lengkap perbaikan AnimeData (daftar kerja)

| # | Masalah | Perbaikan | Status |
|---|---|---|---|
| 1 | Sumber mati tetap diklaim | karantina ditegakkan saat klaim + probation 20 % pada pemulihan | rencana |
| 2 | Retry sia-sia | klasifikasi error + backoff 5→20→80 m, max 3 (struktural = FAILED) | sebagian sudah |
| 3 | HiDden tak cepat PLAYABLE | **lane episode pertama** (prioritas 0, 1 job/anime) | rencana |
| 4 | Slug basi / detail 404 | perbaikan slug via judul ternormalisasi | rencana |
| 5 | Discovery kurang | sitemap samehadaku (limit 1.500), arsip otakudesu 250 halaman | sebagian sudah |
| 6 | OnGoing terlambat | **hot lane 15 menit** (discover halaman 1–2 → detail+verify prioritas 0) | rencana |
| 7 | Jadwal tipis | sync-schedule tiap 3 jam + dipicu hot lane; target ≥100 entri | sebagian sudah |
| 8 | Sumber baru | §10.3 (4 stream, 2 metadata) | rencana |
| 9 | Streaming basi | 2.152 stream stale → verifikasi ulang 72 jam, buang setelah 30 hari | rencana |
| 10 | Judul sampah | guard adapter + worker (sudah di-push) | **selesai** |
| 11 | Throughput rendah | timeout 20→10 s, mirror sekali, breaker decay | **selesai** |
| 12 | Metadata kosong | §9.2 rantai metadata + tipe cadangan | rencana |
| 13 | Antrean menumpuk | auto-repair prunes job mati, hapus dari sumber non-allowlist | sebagian sudah |
| 14 | Observability | metrik per sumber + ETA + alert (issue GitHub) di status report | rencana |
| 15 | Publish ke AnimeHub | snapshot + schedule.json tiap siklus; cache revalidate 300 s | sudah |
| 16 | Backup | backup harian + restore test (sudah ada workflow) | **selesai** |
| 17 | Autopilot | dispatch setelah collect, retrying masuk penyebut, metrik per sumber | sebagian sudah |

---

## 12. Anime belum tayang: tetap di katalog, stream menyusul otomatis

Sesuai keinginan: **jangan sembunyikan** judul yang belum tayang.
- Status `COMING_SOON` (79) — tetap tampil di Katalog "Semua", punya halaman
  sendiri (detail + poster + sinopsis), ditandai "Segera tayang" + tanggal.
- 19 HIDDEN "upcoming" dipindah ke `COMING_SOON` begitu punya `airingAt`.
- Halaman **Jadwal** mengambil dari `schedule.json` (14 → target ≥100 entri)
  sehingga judul belum tayang ikut tampil per hari.
- **Otomatis saat rilis**: hot lane (15 m) memeriksa halaman ongoing; begitu
  episode 1 terbaca → detail + verify → status naik `PLAYABLE` tanpa tangan.
  Tidak perlu job khusus "tunggu rilis", cukup jadwal tayang + hot lane.
- Kriteria selesai: judul COMING_SOON tidak pernah HIDDEN hanya karena
  belum tayang; munculnya episode 1 → tampil di AnimeHub ≤15 menit.
