# Analisis & Rencana Besar Yas-Hub — 2 Januari 2027

Sumber angka: query langsung ke database AnimeHub (branch `db-backup`),
API produksi `https://yas-hub.web.id`, dan probe host dari runner GitHub
(`probe-sources.yml`). Semua angka diukur pada 2 Jan 2027 sekitar 07:40–08:00 UTC.

## 1. Kondisi terukur

### Katalog publik

| Ukuran | Nilai |
|---|---:|
| `ALL` (publik + segera tayang) | 2.445 |
| `PLAYABLE` | 2.366 |
| `COMING_SOON` | 79 |
| Target | **>5.000 playable** |

### Database AnimeData

| Tabel / status | Jumlah |
|---|---:|
| Anime total | 8.530 |
| Anime `PLAYABLE` | 2.366 |
| Anime `HIDDEN` | 6.085 |
| Anime `COMING_SOON` | 79 |
| Episode `VERIFIED` | 29.835 |
| Episode `PENDING` | 68.352 |
| Episode `FAILED` | 0 |

### Sebaran per sumber

| Sumber | Tautan anime | Anime HIDDEN | Episode PENDING | Kondisi host |
|---|---:|---:|---:|---|
| kuramanime | 5.045 | 3.130 | 145.886 | mati untuk cloud (403) |
| kuronime | 2.528 | 1.725 | 34.832 | mati untuk cloud |
| oploverz | 1.027 | 193 | 3.394 | hidup, tapi API tanpa stream |
| otakudesu | 1.929 | 1.567 | 9.047 | **hidup** |
| samehadaku | 723 | 114 | 5.251 | **hidup** |

Catatan: jumlah anime HIDDEN per sumber bisa tumpang tindih bila satu judul
tertaut ke beberapa sumber.

### Cakupan katalog sumber hidup (baru diukur hari ini)

- Samehadaku `/anime/page/100/` → **404**. Listing hanya mencakup sebagian
  katalog. `anime-sitemap.xml` (205 KB) memuat **≥1.259 URL anime** — baru
  723 yang tertaut di database.
- Otakudesu `/series/?status=Completed&page=200` → **200 OK**; arsip seri
  jauh melampaui 40 halaman yang selama ini dipindai.
- Kandidat sumber baru (probe runner): `animekuindo.com` 114 byte (mati),
  `anoboy.fit` tidak tersambung, `kusonime.com` 403 Cloudflare,
  `animepahe.su` 200 (6.990 byte), `animekai.to` 200 (990 byte, kemungkinan
  JS challenge).

## 2. Bug & perbaikan hari ini

| # | Masalah | Perbaikan |
|---|---|---|
| 1 | `probe-sources.yml` berhenti total bila halaman tanpa `<title>` (grep gagal + `set -e -o pipefail`) | `|| true` pada pipeline grep — terbukti: probe berikutnya sukses dan mencetak hasil |
| 2 | Katalog Samehadaku tidak bisa dijangkau lewat halaman listing (404 setelah halaman awal) | Skrip baru `scripts/queue-sitemap-discovery.ts` membaca sitemap lalu mengantrekan job `detail` untuk slug yang belum tertaut; dipasang di `collect-db.yml` (`SITEMAP_LIMIT=600`) |
| 3 | Pemindaian mendalam Otakudesu berhenti di 40 halaman | `GAP_DEEP_PAGES: "250"` di workflow collect |
| 4 | Kartu pratinjau gaya animasi di halaman Pengaturan tampak kosong saat diam (opacity 0, hanya muncul saat hover kecil) | `motion.css`: pratinjau terlihat (opacity .45) dan beranimasi saat kartu di-hover/difokus |
| 5 | Pengaturan Maskot hilang | Dikembalikan lewat `MascotSettings.tsx` (commit `55e0808`, sudah ter-deploy) |

## 3. Rencana mencapai >5.000 judul playable

Tiga jalur, dijalankan paralel:

1. **Sitemap Samehadaku** (jalan otomatis tiap collect)
   - +≥500 slug → detail → episode → verifikasi.
   - Harapan realistis: +300–600 judul playable.
2. **Arsip Otakudesu 250 halaman** (otomatis mingguan)
   - Seri lama masuk, slug benar (bukan `-sub-indo`), detail berhasil.
   - Harapan: +1.000–2.000 judul playable.
3. **Relink judul HIDDEN sumber mati** ke sumber hidup
   - 5.048 anime HIDDEN hanya menempel di kuramanime/kuronime/oploverz.
   - Cocokkan judul ternormalisasi (buang "sub indo", season, punya tanda baca)
     terhadap katalog samehadaku/otakudesu → suntik tautan sumber → detail +
     verifikasi.
   - Harapan: +500–1.500 judul.

Bila ketiganya belum cukup, tambah **adapter baru** dari `animepahe.su`
(perlu riset struktur + stream; ini pekerjaan tersendiri).

## 4. Rencana >90% keberhasilan AnimeData

- Ukur ulang collect setelah allowlist 2 sumber hidup selesai.
- Kanker utama sisa: slug Otakudesu basi (sudah ditangani discovery mendalam)
  dan halaman detail yang berubah (guard error memberi sinyal jelas).
- Tambah metrik: success rate per sumber per run disimpan ke status report
  agar bisa dibandingkan antar minggu.
- Perkuat Auto:
  - Auto-repair tidak boleh membuang waktu untuk sumber di luar allowlist.
  - Prune verify jobs untuk sumber mati agar antrean bersih.
  - Jadwalkan sumber mati dicek ulang berkala (bukan dihapus) agar bisa hidup lagi.

## 5. OnGoing up-to-date

- Discovery halaman 1–2 ongoing (sudah ada) + verifikasi episode baru.
- Sinkron jadwal rilis (`sync-schedule.ts`) dan penanda rilis berubah.
- Pastikan tiap run collect memeriksa halaman ongoing dan mengantrekan episode
  baru setelah tayang.

## 6. Animasi UI

- Pratinjau gaya animasi terlihat & beranimasi (sudah).
- Audit elemen `.yh-reveal` yang tidak pernah ter-trigger (observer).
- Cek bobot animasi (durasi, will-change) agar tidak memukul perangkat lemah.
- Pastikan `prefers-reduced-motion` mematikan semuanya.

## 7. Rencana pengembangan besar (roadmap)

| Fase | Fokus | Kriteria selesai |
|---|---|---|
| A | Katalog >3.000 | sitemap + arsip Otakudesu jalan |
| B | Relink HIDDEN | 5.048 judul sumber mati dicocokkan |
| C | >5.000 playable | target utama, buffer 5.250 |
| D | Kualitas | ≥98% health check playback, metadata lengkap |
| E | Produk | mini-app baru, pencarian, rekomendasi, dashboard operasional |
| F | Ketahanan | domain sumber berganti otomatis, multi-mirror |

## 8. Urutan kerja berikutnya

1. Tunggu collect berjalan selesai → baca `processed/failed` sebagai ukuran
   legitimat >90%.
2. Jalankan skrip sitemap (collect berikutnya) → cek `anime_sources` samehadaku
   naik dari 723.
3. Pastikan discovery mendalam Otakudesu (250 halaman) benar-benar mengantre.
4. Mulai relink HIDDEN → sumber hidup.
5. Audit animasi lanjutan + verifikasi deploy Vercel.
