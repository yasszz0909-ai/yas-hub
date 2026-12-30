# Rencana Upgrade UI Yas Hub 2027

Sudut pandang: design director. Dokumen ini audit + arah desain + rencana
eksekusi bertahap. Semua ikon memakai ikon garis (Lucide / AppIcon), **tidak ada
emoji** di UI.

---

## 1. Audit singkat kondisi sekarang

**Yang sudah bagus**
- Sistem token `--yh-*` sudah ada (~293 variabel): warna, radius, shadow, blur.
- Animasi masuk (`.yh-reveal`, `.yh-stagger`), dukungan reduced-motion, dark mode.
- Katalog MiniApp sudah dinamis (Supabase), ikon aplikasi memakai SVG garis.

**Yang membuat terasa "polos"**
1. **Semua permukaan setara.** Kartu, panel, section memakai border + bg + shadow
   yang sama. Tidak ada titik fokus; mata tidak tahu harus melihat ke mana.
2. **Tidak ada skala tipografi.** Heading 2xl bold di mana-mana, body 14px,
   tidak ada display type / eyebrow / caption yang membangun hierarki.
3. **Aksen datar.** Teal/violet dipakai sebagai warna solid tanpa gradien,
   glow, atau "spotlight" — padahal itu yang membuat kesan modern.
4. **Ritme spasi belum konsisten.** Campuran `mb-2`, `space-y-4`, `gap-3`;
   beberapa halaman `max-w-6xl`, beberapa `max-w-3xl` tanpa alasan.
5. **Komponen dasar belum seragam.** Tombol punya 4-5 gaya berbeda; input
   admin dan input pengguna bergaya beda; tabel admin belum punya zebra/sticky.
6. **Empty state, loading, error** masih polos (teks saja).
7. **Motion berhenti di fade-up.** Belum ada hover lift yang konsisten, transisi
   halaman, atau umpan balik saat menekan.
8. **Dark mode belum berlapis.** Semua surface hampir sama gelapnya, sehingga
   kartu "tenggelam".

---

## 2. Arah desain: "Studio Grade"

Karakter: bersih, tenang, presisi, sedikit "instrument" (seperti dashboard
profesional), tetap ramah. Inspirasi: Linear, Vercel dashboard, Raycast,
Arc — bukan situs anime yang ramai.

**Prinsip**
1. Satu titik fokus per layar (hero/CTA/kartu unggulan).
2. Skala 4pt untuk semua jarak; skala tipe 7 langkah.
3. Elevasi dibangun dengan *lapisan* (surface → raised → overlay) + hairline
   border, bukan shadow tebal.
4. Aksen teal→violet hanya untuk hal yang penting (CTA, active, highlight).
5. Ikon garis seragam: grid 24, stroke 1.75, `currentColor`.
6. Gerakan pendek, bermakna (≤ 320 ms), selalu dimatikan di reduced-motion.

---

## 3. Fondasi (Fase 1)

### 3.1 Skala tipografi
| Token | Ukuran / tinggi | Pakai |
|---|---|---|
| display | 34 / 40 | Judul hero |
| h1 | 28 / 34 | Judul halaman |
| h2 | 20 / 28 | Judul seksi |
| h3 | 16 / 24 | Judul kartu |
| body | 14 / 22 | Isi |
| caption | 12 / 16 | Meta, label |
| micro | 11 / 14 | Badge, eyebrow (tracking +0.06em) |

Font: satu keluarga (Plus Jakarta Sans / Inter) + weight 500/600/700 saja;
angka pakai `font-variant-numeric: tabular-nums`.

### 3.2 Warna & elevasi
- Netral 9 langkah (surface-0..surface-3) untuk light & dark. Dark harus
  memakai **surface-1 lebih terang** dari latar, bukan lebih gelap.
- Semantik: success / warning / danger / info (masing-masing `-soft` untuk latar).
- Elevasi: `raised`, `overlay`, `glow-accent` (glow hanya di CTA hover).
- Hairline: 1px `color-mix(in oklab, currentColor 12%, transparent)`.

### 3.3 Radius & gerak
- `radius-control: 10px`, `radius-card: 16px`, `radius-pill: 999px`.
- Durasi: 120 / 200 / 320 ms; easing standar `cubic-bezier(.2,.8,.2,1)`.
- Semua transisi harus punya padanan di `prefers-reduced-motion`.

---

## 4. Komponen inti yang di-redesign (Fase 2)

| Komponen | Perubahan |
|---|---|
| `Button` | 4 varian: primary (gradien teal→violet), secondary (surface), ghost, danger; state loading (spinner garis), disabled, ukuran sm/md/lg. |
| `Card` | 3 varian: default, **feature** (kolom 2, ada sorotan gradient), compact. Hover: `translateY(-2px)` + border aksen. |
| `PageHeader` | eyebrow → h1 → deskripsi → aksi kanan. Dipakai semua halaman. |
| `Chip` / `Badge` | status dengan titik warna + latar soft; versi MiniApp; kategori. |
| `Input` | label + helper + error; ring fokus 2px aksen dengan offset; unit di kanan. |
| `Table` | header sticky, zebra halus, kolom angka rata kanan, status pakai dot + teks. |
| `Modal` | overlay blur, fokus terkunci, tombol tutup ikon X, animasi scale-in 160 ms. |
| `EmptyState` | mascot SVG (bukan emoji) + judul + 1 CTA. |
| `Skeleton` | shimmer (gradien bergerak) untuk grid katalog & halaman detail. |
| `Toast` | ikon semantik + progress waktu, sudut bawah kanan. |

---

## 5. Halaman demi halaman (Fase 3–4)

**Beranda**
1. Hero ringkas: sapaan + jumlah MiniApp + CTA "Jelajahi", latar gradient mesh
   halus yang bergerak 1 arah (dimatikan di reduced-motion).
2. Strip "Terakhir dibuka" (chip kecil).
3. "Rekomendasi" = 1 kartu feature (kolom 2) + 2 kartu standar.
4. Grid kategori dengan ikon garis.

**/apps (katalog)**
- Baris filter: chip kategori + sort; sticky di scroll.
- Grid 1/2/3 kolom; kartu menampilkan ikon, nama, deskripsi 2 baris, badge versi
  & status. Skeleton saat memuat, empty state bermascot.

**/apps/anime-hub**
- Poster 2:3 dengan overlay gradient, judul 2 baris, badge status (Playable).
- "Lanjut tonton" jadi rail horizontal dengan progress bar dan tombol lanjut.
- Detail: hero poster blur + judul + sinopsis lipat 3 baris + daftar episode
  bergrid (nomor besar, status verifikasi berbentuk dot).

**/favorit**
- Tab "MiniApp" dan "Anime"; kartu grid sama dengan katalog.

**/stories**
- Viewer layar penuh, kontrol tanpa teks (ikon garis), reaksi memakai ikon.

**/pengaturan**
- Kartu per grup: Tampilan (tema, kepadatan, gerak), Bahasa, Aksesibilitas.

**/admin**
- Tabel konsisten dengan `Table`; header halaman `PageHeader`; status dot.
- Status Katalog hanya di admin (sudah dipindahkan).

---

## 6. Aksesibilitas & performa
- Kontras teks ≥ 4.5:1; fokus selalu terlihat (ring 2px offset 2px).
- Semua ikon dekoratif `aria-hidden`, tombol ikon punya `aria-label`.
- `next/image` untuk poster (sizes + priority hanya di atas lipat).
- Font via `next/font` (display: swap, subset latin).
- Tidak ada animasi layout-shifting; skeleton ukuran sama dengan konten.

---

## 7. Urutan eksekusi
| Fase | Isi | Hasil |
|---|---|---|
| 1 | Token tipe/warna/elevasi + `PageHeader` | Semua halaman langsung lebih teratur |
| 2 | Button, Card, Chip, Input, Table, Modal, EmptyState, Skeleton | Komponen seragam |
| 3 | Beranda + /apps + /favorit | Halaman utama terlihat baru |
| 4 | AnimeHub detail & rail, Pengaturan, Admin tables | Konsistensi menyeluruh |
| 5 | Motion polish, QA a11y, screenshot mobile+desktop | Selesai |

**Definisi selesai**: tidak ada emoji sebagai ikon; semua halaman memakai
`PageHeader`; semua tombol/input memakai komponen dasar; terang & gelap lolos
cek kontras; reduced-motion aman; build + test hijau.
