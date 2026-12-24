# 300 Saran Pengembangan, Fitur, dan MiniApp — Yas-Hub

Dokumen ini berisi 300 ide yang dikelompokkan per area. Setiap ide berdiri sendiri, jadi bisa dipilih dan dikerjakan satu per satu. Urutan di dalam tiap kelompok bukan prioritas.

## A. Platform dan Infrastruktur (1–30)

1. Tambah halaman roadmap publik di `/changelog` dengan kolom "Direncanakan", "Sedang Dikerjakan", dan "Selesai".
2. Tambah halaman status layanan yang menampilkan kesehatan Supabase, latensi API, dan waktu aktif terakhir.
3. Tambah sistem feature flag agar fitur baru bisa diaktifkan per pengguna atau beta tester.
4. Tambah pencarian global (Cmd/Ctrl+K) untuk mini-app, halaman, dan pengaturan.
5. Tambah antrean sinkronisasi offline untuk favorit dan status mini-app saat koneksi kembali.
6. Tambah versi API `/api/v1` yang terdokumentasi dengan OpenAPI dan halaman `/developer/docs`.
7. Tambah webhook keluar untuk admin (pengumuman baru, bug report baru, pengguna baru).
8. Tambah rate limit terpusat yang bisa diatur dari Admin Center tanpa deploy ulang.
9. Tambah job terjadwal untuk membersihkan analytics lama dan audit log kedaluwarsa.
10. Tambah cache layer untuk katalog publik dengan invalidasi otomatis saat manifest berubah.
11. Tambah dukungan multi-bahasa (Indonesia dan Inggris) dengan pemilih bahasa di pengaturan.
12. Tambah format tanggal, angka, dan mata uang yang mengikuti locale pengguna.
13. Tambah mode pemeliharaan yang menampilkan jadwal selesai dan notifikasi ke pengguna.
14. Tambah halaman `/admin/kesehatan` untuk memantau error rate, query lambat, dan ukuran bundel.
15. Tambah integrasi Sentry source map agar stack trace produksi terbaca.
16. Tambah skrip migrasi database yang idempoten dan tercatat di tabel `schema_migrations`.
17. Tambah backup otomatis harian untuk tabel favorit, pengumuman, dan status mini-app.
18. Tambah halaman `/admin/migrasi` yang menampilkan status migrasi tanpa akses SQL Editor.
19. Tambah dukungan PWA share target agar pengguna bisa mengirim file/teks langsung ke mini-app.
20. Tambah pintasan PWA (app shortcuts) ke AnimeHub, Favorit, dan Pengaturan.
21. Tambah halaman offline yang menampilkan konten terakhir yang tersimpan dan tombol coba lagi.
22. Tambah strategi caching Service Worker per rute (network-first untuk dinamis, cache-first untuk aset).
23. Tambah tombol "Perbarui aplikasi" saat Service Worker baru menunggu aktivasi.
24. Tambah log perubahan basis data (data diff) di Admin Center untuk audit perubahan konten.
25. Tambah peran admin bertingkat (super admin, moderator, analis) dengan izin berbeda.
26. Tambah sesi login perangkat yang bisa dilihat dan dicabut dari halaman `/akun`.
27. Tambah batas ukuran unggahan dan validasi tipe file di satu modul bersama untuk semua API.
28. Tambah wrapper `fetch` bersama dengan timeout, retry, dan penanganan error yang seragam.
29. Tambah pengujian kontrak untuk API (`/api/*`) agar perubahan bentuk respons cepat ketahuan.
30. Tambah dokumentasi arsitektur singkat (diagram alur Auth, mini-app, dan data) di `/developer`.

## B. Pengalaman Pengguna dan UI/UX (31–60)

31. Tambah pengaturan ukuran teks (kecil, sedang, besar) di Appearance Studio.
32. Tambah opsi kontras tinggi yang memenuhi WCAG AA di Appearance Studio.
33. Tambah opsi mengurangi transparansi/kaca pada gaya Glass untuk perangkat lemah.
34. Tambah pratinjau langsung tema di halaman Pengaturan sebelum disimpan.
35. Tambah tombol "Kembalikan ke bawaan" per bagian (tema, maskot, notifikasi).
36. Tambah toast yang bisa diurungkan (undo) untuk hapus favorit dan aksi destruktif lain.
37. Tambah dialog konfirmasi yang seragam untuk semua aksi hapus.
38. Tambah kerangka pemuatan (skeleton) khusus untuk kartu anime, tabel admin, dan pengaturan.
39. Tambah transisi halaman halus yang menghormati `prefers-reduced-motion`.
40. Tambah navigasi bawah khusus ponsel untuk Beranda, MiniApp, Favorit, dan Pengaturan.
41. Tambah gestur geser untuk kembali di halaman detail (ponsel).
42. Tambah posisi gulir yang dipulihkan saat kembali dari halaman detail ke daftar.
43. Tambah filter dan urutan yang tersimpan di URL agar bisa dibagikan.
44. Tambah halaman 404 yang menyarankan mini-app dan halaman populer.
45. Tambah halaman error yang menampilkan kode kejadian untuk dilaporkan ke admin.
46. Tambah formulir bug report dengan lampiran tangkapan layar dan info perangkat otomatis.
47. Tambah pusat notifikasi dalam aplikasi (lonceng) yang menyatukan pengumuman dan balasan bug report.
48. Tambah penanda "baru" pada mini-app dan fitur yang baru dirilis.
49. Tambah tur pengenalan singkat (3–4 langkah) untuk pengguna baru.
50. Tambah halaman bantuan/FAQ dengan pencarian.
51. Tambah tombol pintasan keyboard untuk aksi umum (`?` membuka daftar pintasan).
52. Tambah fokus yang terlihat jelas pada semua elemen interaktif.
53. Tambah label ARIA pada tombol ikon (maskot, tutup, salin, unduh).
54. Tambah pengumuman pembaca layar saat aksi berhasil (aria-live).
55. Tambah ukuran target sentuh minimal 44x44 px di semua kontrol.
56. Tambah pengaturan lebar konten (nyaman/besar) untuk layar lebar.
57. Tambah mode fokus di pemutar yang menyembunyikan elemen lain.
58. Tambah indikator koneksi luring di bagian atas saat `navigator.onLine` false.
59. Tambah indikator progres unggah/unduh untuk aksi yang memerlukan waktu.
60. Tambah halaman `/akun` yang merangkum favorit, riwayat, izin, dan sesi dalam satu tempat.

## C. AnimeHub — Fitur Pengguna (61–90)

61. Tambah daftar tonton (watchlist) terpisah dari favorit dengan status "Ingin ditonton" dan "Sedang ditonton".
62. Tambah riwayat tontonan dengan posisi episode terakhir dan tombol "Lanjutkan".
63. Tambah penanda episode yang sudah ditonton per judul.
64. Tambah rekomendasi "Karena Anda menonton…" berdasarkan riwayat lokal.
65. Tambah bagian "Lanjut menonton" di bagian atas beranda.
66. Tambah pencarian dengan riwayat pencarian dan saran judul.
67. Tambah filter lanjutan: tahun, status tayang, jumlah episode, dan genre ganda.
68. Tambah pengurutan berdasarkan popularitas, terbaru, skor, dan abjad.
69. Tambah tampilan daftar (list view) selain kisi kartu.
70. Tambah ukuran kartu yang bisa diatur (ringkas/normal/besar).
71. Tambah halaman koleksi/daftar buatan pengguna (misal "Nonton bareng akhir pekan").
72. Tambah ekspor/impor favorit dan riwayat dalam berkas JSON.
73. Tambah tautan bagikan judul dengan kartu pratinjau (Open Graph) yang rapi.
74. Tambah pengingat jadwal rilis episode baru (notifikasi browser, opsional).
75. Tambah kalender rilis mingguan untuk judul yang sedang tayang.
76. Tambah bagian "Populer minggu ini" dan "Sedang trending" yang terpisah.
77. Tambah badge status tayang (Tamat, Sedang Tayang, Akan Datang) di kartu.
78. Tambah halaman studio dan daftar judul dari studio yang sama.
79. Tambah halaman genre dengan deskripsi singkat.
80. Tambah daftar "Judul serupa" di halaman detail.
81. Tambah catatan pribadi per judul (tersimpan lokal).
82. Tambah penilaian bintang pribadi per judul.
83. Tambah pemilih episode yang lebih ringkas (lompat ke episode) di halaman tonton.
84. Tambah tombol episode berikutnya otomatis setelah hitung mundur singkat.
85. Tambah mode maraton dengan daftar putar episode berurutan.
86. Tambah pengaturan kecepatan pemutaran yang diingat per pengguna.
87. Tambah pintasan keyboard di pemutar (spasi, panah kiri/kanan, F, M).
88. Tambah kontrol volume dan tombol bisukan yang diingat.
89. Tambah tombol Picture-in-Picture di pemutar.
90. Tambah penanda waktu (timestamp) pribadi di episode untuk kembali ke momen tertentu.

## D. AnimeHub — Data, Integrasi, dan Pemutar (91–120)

91. Tambah lapisan cache respons katalog dengan masa berlaku dan fallback ke data terakhir.
92. Tambah antrean pengambilan data agar batas laju API sumber tidak terlampaui.
93. Tambah tes regresi untuk pencocokan judul dan episode dari sumber.
94. Tambah panel admin untuk memeriksa judul yang gagal dicocokkan.
95. Tambah pelaporan sumber rusak dari pemutar (tombol "Laporkan episode ini").
96. Tambah status kesehatan sumber (sehat/lambat/mati) yang dihitung dari laporan.
97. Tambah pilihan kualitas dan server yang diingat per judul.
98. Tambah deteksi otomatis server yang gagal lalu pindah ke server cadangan.
99. Tambah pra-muat metadata episode berikutnya agar perpindahan terasa instan.
100. Tambah halaman jadwal pembaruan sumber di admin.
101. Tambah normalisasi judul (romaji, Inggris, sinonim) di kamus pencocokan.
102. Tambah dukungan judul alternatif yang dikirim pengguna sebagai koreksi (melalui moderasi).
103. Tambah statistik tontonan agregat anonim untuk bagian "Populer".
104. Tambah lapisan abstraksi sumber agar penambahan sumber baru cukup lewat konfigurasi.
105. Tambah uji coba sumber di lingkungan pratinjau sebelum diaktifkan.
106. Tambah batas percobaan ulang dan jeda eksponensial saat sumber gagal.
107. Tambah validasi URL video (protokol dan domain) sebelum diputar.
108. Tambah dukungan subtitle (WebVTT) jika tersedia dari sumber.
109. Tambah pengaturan kualitas bawaan (auto, 360p, 480p, 720p, 1080p).
110. Tambah penanda iklan/pop-up tidak diinginkan dan blokir pada lapisan iframe.
111. Tambah fallback pemutar HTML5 native jika pustaka pemutar gagal dimuat.
112. Tambah halaman detail episode dengan deskripsi dan daftar sumber.
113. Tambah dukungan deep link `/apps/anime-hub/watch/...` yang tetap bekerja setelah muat ulang.
114. Tambah tombol "Coba lagi" yang jelas saat pemutar gagal.
115. Tambah log error pemutar terstruktur (kode, sumber, episode, waktu) ke tabel admin.
116. Tambah pemantauan ukuran bundel halaman AnimeHub di pipeline CI.
117. Tambah gambar pengganti (placeholder) bila poster gagal dimuat.
118. Tambah pemuatan gambar bertahap dengan `loading="lazy"` dan ukuran eksplisit.
119. Tambah pilihan bahasa judul (romaji vs Inggris) di pengaturan AnimeHub.
120. Tambah ekspor katalog ke CSV di Admin Center untuk keperluan analisis.

## E. Maskot Live2D (121–150)

121. Tambah suasana hati maskot (senang, mengantuk, terkejut) yang berubah sesuai aksi.
122. Tambah reaksi maskot saat pengguna berhasil menambahkan favorit (animasi kecil).
123. Tambah reaksi maskot saat terjadi error (ekspresi bingung).
124. Tambah pengaturan ukuran maskot (kecil, sedang, besar) di `/pengaturan`.
125. Tambah pengaturan kecepatan tidur (berapa menit diam sebelum tidur).
126. Tambah pengaturan jam tidur (misal tidur setelah pukul 22.00).
127. Tambah mode "Jangan ganggu" yang menyembunyikan gelembung obrolan sementara.
128. Tambah tombol cepat di halaman Pengaturan untuk menguji setiap gerakan maskot.
129. Tambah animasi transisi halus saat maskot dikembalikan ke posisi bawaan.
130. Tambah dukungan beberapa pose tidur acak agar tidak monoton.
131. Tambah reaksi saat maskot digoyang kuat (pusing/tertawa).
132. Tambah suara langkah/klik halus yang bisa dimatikan.
133. Tambah pilihan suara maskot (sedikit saja, misal 2–3 karakter).
134. Tambah balon obrolan yang menghormati ukuran layar kecil dan tidak menutupi tombol penting.
135. Tambah antrean pesan agar obrolan tidak saling menumpuk.
136. Tambah konten obrolan kontekstual (berbeda di beranda, pengaturan, dan pemutar).
137. Tambah larangan obrolan saat pengguna sedang mengetik di bidang input.
138. Tambah opsi obrolan hanya saat pengguna diam (sudah ada) dengan pengaturan interval.
139. Tambah gegar halus (haptic) di ponsel saat maskot ditepuk (jika didukung).
140. Tambah penanda zona tepi saat menyeret agar snap lebih jelas.
141. Tambah dukungan keyboard penuh: Tab untuk memilih maskot, panah untuk memindahkan, Enter untuk menepuk.
142. Tambah pengaturan posisi lewat tombol arah di `/pengaturan` sebagai alternatif seret.
143. Tambah opsi agar maskot tidak menutupi pemutar video (otomatis pindah sudut).
144. Tambah penyimpanan preferensi maskot di akun (bukan hanya peramban) saat login.
145. Tambah sinkronisasi posisi antar-tab yang sudah terbuka.
146. Tambah animasi masuk/keluar maskot (muncul perlahan, tidak tiba-tiba).
147. Tambah mode hemat daya yang menonaktifkan render Live2D saat baterai rendah.
148. Tambah pemuatan model secara tertunda (idle) agar tidak memperlambat muat awal.
149. Tambah tes untuk klasifikasi ketukan/tekan lama dan batas posisi.
150. Tambah halaman pratinjau maskot di `/developer/maskot` untuk menguji model baru.

## F. Peningkatan MiniApp yang Sudah Ada (151–180)

151. File Converter: tambah konversi batch dengan antrean dan bilah kemajuan.
152. File Converter: tambah pratinjau sebelum/sesudah untuk gambar.
153. File Converter: tambah pilihan kualitas dan ukuran maksimum hasil.
154. File Converter: tambah pengaturan nama berkas hasil (pola, akhiran, nomor urut).
155. File Converter: tambah dukungan konversi teks (CSV ↔ JSON ↔ YAML).
156. File Converter: tambah kompresi gambar ke WebP/AVIF.
157. File Converter: tambah penggabungan beberapa gambar menjadi PDF.
158. File Converter: tambah pemrosesan di Web Worker agar antarmuka tetap responsif.
159. File Converter: tambah riwayat konversi terakhir (hanya metadata, tetap lokal).
160. PDF Tools: tambah pratinjau halaman sebelum digabung/dipecah.
161. PDF Tools: tambah pengaturan urutan dan rotasi halaman.
162. PDF Tools: tambah kompresi PDF dengan pilihan tingkat.
163. PDF Tools: tambah ekstraksi teks dan gambar dari PDF.
164. PDF Tools: tambah penambahan nomor halaman dan tanda air.
165. PDF Tools: tambah perlindungan kata sandi (enkripsi) bila memungkinkan di sisi klien.
166. PDF Tools: tambah penanganan berkas besar tanpa membekukan peramban (Worker + potongan).
167. QR Generator: tambah desain QR (warna, bentuk, logo tengah).
168. QR Generator: tambah koreksi galat (L/M/Q/H) yang bisa dipilih.
169. QR Generator: tambah mode vCard, acara kalender, dan pesan SMS.
170. QR Generator: tambah riwayat QR yang pernah dibuat (lokal).
171. QR Generator: tambah unduh dalam ukuran cetak (300 dpi) dan format PDF.
172. QR Generator: tambah pemindai QR sederhana lewat kamera (lokal, tanpa unggah).
173. Cuaca: siapkan koneksi ke penyedia berlisensi dengan lapisan abstraksi.
174. Cuaca: tambah pencarian lokasi dan simpan lokasi favorit.
175. Cuaca: tambah prakiraan per jam dan grafik suhu sederhana.
176. Cuaca: tambah peringatan cuaca ekstrem yang bisa diatur.
177. Cuaca: tambah cache hasil terakhir agar bisa dibuka saat luring.
178. Semua MiniApp: tambah header aksi mini-app yang seragam (riwayat, pengaturan, bantuan).
179. Semua MiniApp: tambah tombol "Bagikan hasil" memakai Web Share API.
180. Semua MiniApp: tambah pengujian unit untuk logika inti masing-masing.

## G. MiniApp Baru — Produktivitas dan Utilitas (181–215)

181. Catatan cepat (Quick Notes) dengan pencarian dan tag, tersimpan lokal.
182. Daftar tugas (To-Do) dengan subtugas, tenggat, dan tampilan kanban.
183. Kalkulator ilmiah dengan riwayat perhitungan.
184. Konverter satuan (panjang, berat, suhu, data, mata uang statis).
185. Stopwatch dan pengatur waktu dengan suara notifikasi.
186. Pembuat sandi acak dengan penilaian kekuatan dan opsi panjang/karakter.
187. Generator UUID dan hash teks (MD5, SHA-1, SHA-256) secara lokal.
188. Penguji regex interaktif dengan penjelasan pola.
189. Pemformat JSON/CSV/XML dengan validasi dan perapian.
190. Pembanding teks (diff) dua versi dengan sorotan per baris.
191. Konverter zona waktu dan penghitung selisih tanggal.
192. Pembuat kartu nama digital dengan ekspor PNG/vCard.
193. Papan klip tersimpan (riwayat teks) dengan PIN opsional.
194. Pengatur nada dan metronom sederhana (Web Audio).
195. Perekam suara singkat dengan pemangkasan dasar (tetap lokal).
196. Pemindai dokumen: foto → luruskan → PDF (semua di peramban).
197. Pembaca kode batang dan QR dari kamera (lokal).
198. Pembuat tanda tangan gambar dengan ekspor PNG transparan.
199. Kalkulator cicilan, bunga, dan tabungan sederhana.
200. Kalkulator persentase, diskon, dan pembagian tagihan.
201. Pengacak undian/daftar nama dengan animasi ringan.
202. Pembuat rencana perjalanan sederhana dengan daftar barang bawaan.
203. Pencatat kebiasaan harian dengan kalender panas.
204. Pengatur jadwal belajar (Pomodoro) dengan statistik lokal.
205. Pembuat kuitansi/invoice sederhana yang bisa dicetak.
206. Pengonversi angka menjadi kata (untuk kuitansi) dalam bahasa Indonesia.
207. Pembuat kata sandi acak berbasis frasa (passphrase).
208. Pemeriksa kekuatan dan kebocoran pola kata sandi (lokal, tanpa jaringan).
209. Pembuat QR untuk kartu nama/vCard terintegrasi dengan mini-app kontak.
210. Papan sketsa cepat (kanvas) dengan ekspor PNG.
211. Pembuat diagram alur sederhana dengan ekspor SVG.
212. Pembuat tabel perbandingan dari teks (teks → tabel).
213. Pembersih teks: hapus duplikat baris, rapikan spasi, ubah huruf.
214. Penghitung kata dan karakter untuk penulis.
215. Pembuat daftar putar tautan (link list) yang bisa diekspor HTML.

## H. MiniApp Baru — Media, Kreatif, Developer, dan Edukasi (216–250)

216. Editor gambar ringan: potong, putar, atur warna, ekspor (lokal).
217. Pemampat gambar massal dengan pratinjau ukuran sebelum/sesudah.
218. Alat palet warna: ambil warna dari gambar, buat palet, salin HEX.
219. Pemeriksa kontras warna untuk aksesibilitas (WCAG AA/AAA).
220. Pembuat gradien CSS dengan pratinjau dan salin kode.
221. Pembuat bayangan dan sudut membulat CSS (visual builder).
222. Pemformat dan validator HTML/CSS/SQL.
223. Pengubah teks ke markdown dan pratinjau langsung.
224. Pembuat tangkapan kode (code snippet → gambar) dengan tema.
225. Penguji API sederhana (kirim permintaan HTTP dari sisi klien, dengan peringatan CORS).
226. Pengubah JSON ke tipe TypeScript/Go/Java.
227. Pembuat `.gitignore` dan `LICENSE` berdasarkan pilihan.
228. Pembuat berkas konfigurasi (Docker Compose, ESLint, tsconfig) berbasis formulir.
229. Pengonversi warna (HEX ↔ RGB ↔ HSL ↔ OKLCH).
230. Penguji ekspresi cron dengan penjelasan waktu berikutnya.
231. Pemeriksa header keamanan dan sintaks URL.
232. Kalkulator subnet IP.
233. Pembuat dan pembaca JWT (lokal, tanpa mengirim token).
234. Papan tulis kolaboratif lokal (satu peramban, multi-tab) untuk sketsa.
235. Pemutar musik lokal dengan daftar putar dari berkas pengguna.
236. Visualisator audio sederhana (spektrum) untuk berkas lokal.
237. Pembuat kartu ucapan sederhana dengan teks dan gambar, ekspor PNG.
238. Alat pemotong klip video singkat berbasis WebCodecs (opsional, bertahap).
239. Pengonversi audio dasar (misal WAV ↔ MP3 bila lisensi memungkinkan).
240. Pembuat tangkapan layar halaman web sederhana (opsional, lewat API server).
241. Kartu belajar (flashcard) dengan pengulangan berjeda sederhana.
242. Pembuat kuis dari daftar pertanyaan dan ekspor CSV.
243. Papan ketik braille/aksara dasar untuk belajar (edukasi).
244. Kalkulator ilmiah grafik fungsi sederhana.
245. Pembuat jadwal pelajaran mingguan yang bisa dicetak.
246. Alat latihan mengetik cepat dengan teks Indonesia.
247. Pembaca dokumen teks dengan mode fokus dan ukuran huruf.
248. Pembuat ringkasan catatan (ekstrak poin) secara lokal dengan aturan sederhana.
249. Penerjemah cepat antarkamus istilah teknis statis (tanpa layanan luar).
250. Pembuat template dokumen (surat lamaran, proposal) yang bisa diisi dan dicetak.

## I. Keamanan, Privasi, dan Kepatuhan (251–275)

251. Tambah header keamanan (CSP, X-Frame-Options, Referrer-Policy) di `next.config`.
252. Tambah CSP yang mengizinkan domain pemutar hanya bila diperlukan.
253. Tambah audit izin mini-app: tampilkan daftar izin yang diminta sebelum mengaktifkan.
254. Tambah halaman "Privasi saya" yang menjelaskan data apa saja yang disimpan.
255. Tambah tombol "Hapus semua data saya" di `/akun` (favorit, riwayat, pengaturan lokal).
256. Tambah persetujuan (consent) untuk analytics yang bisa ditolak.
257. Tambah anonimisasi IP di analytics dan audit log.
258. Tambah masa simpan data yang bisa diatur untuk analytics dan laporan bug.
259. Tambah validasi skema (Zod) untuk semua input API.
260. Tambah perlindungan CSRF untuk rute mutasi yang memakai cookie.
261. Tambah pemeriksaan RLS pada setiap tabel baru lewat tes migrasi.
262. Tambah tes otomatis yang memastikan anon key tidak bisa membaca data sensitif.
263. Tambah pembatasan percobaan login dan deteksi penyalahgunaan.
264. Tambah log akses admin yang tidak bisa diubah (append-only).
265. Tambah rotasi kunci API dan petunjuk rotasi di dokumentasi.
266. Tambah pemeriksaan dependensi rentan di CI (`npm audit` dengan ambang wajar).
267. Tambah kebijakan lisensi otomatis yang memeriksa setiap dependensi baru.
268. Tambah daftar atribusi sumber terbuka yang dibuat otomatis di `/developer/lisensi`.
269. Tambah pemeriksaan berkas unggahan (ukuran, tipe MIME, ekstensi) di klien dan server.
270. Tambah pengaturan sandbox untuk iframe pemutar (`sandbox`, `referrerpolicy`).
271. Tambah penghapusan metadata EXIF dari gambar sebelum diunggah/dibagikan.
272. Tambah peringatan bila tautan keluar mengarah ke domain tidak dikenal.
273. Tambah halaman kebijakan privasi dan ketentuan layanan yang mudah ditemukan.
274. Tambah mekanisme laporan konten dan alur tindak lanjut di admin.
275. Tambah latihan pemulihan bencana: dokumen langkah restore dari backup.

## J. Performa, Aksesibilitas, Kualitas, dan Pertumbuhan (276–300)

276. Tambah anggaran performa (LCP, CLS, INP) dan gagalkan CI bila melewati batas.
277. Tambah analisis bundel per rute dan peringatan bila ukuran bertambah >10%.
278. Tambah `next/dynamic` untuk komponen berat (Live2D, pustaka PDF, QR).
279. Tambah konversi gambar ke AVIF/WebP otomatis untuk poster anime.
280. Tambah prefetch cerdas hanya untuk tautan yang terlihat di layar.
281. Tambah audit aksesibilitas otomatis (axe) di tes komponen utama.
282. Tambah pengujian navigasi keyboard untuk alur kritis: masuk, favorit, pemutar.
283. Tambah tes ujung-ke-ujung untuk alur login Google (dengan tiruan penyedia).
284. Tambah tangkapan layar visual regresi untuk beranda, anime hub, dan pengaturan.
285. Tambah data uji (fixture) katalog anime agar tes tidak bergantung jaringan.
286. Tambah laporan cakupan tes dan target minimal untuk modul inti.
287. Tambah template laporan bug di repositori dan panduan kontribusi yang diperbarui.
288. Tambah changelog otomatis dari judul commit atau label PR.
289. Tambah halaman `/changelog` yang bisa disaring per mini-app.
290. Tambah formulir saran fitur yang masuk ke papan publik dengan voting.
291. Tambah pengumuman dalam aplikasi untuk rilis besar dengan tautan changelog.
292. Tambah statistik penggunaan mini-app (anonim) di Admin Center.
293. Tambah survei kepuasan singkat setelah pengguna memakai mini-app 3 kali.
294. Tambah halaman "MiniApp populer" berdasarkan penggunaan dan favorit.
295. Tambah koleksi mini-app bertema (misal "Alat Belajar", "Alat Developer").
296. Tambah kemampuan berbagi tautan mini-app dengan parameter awal (prefill input).
297. Tambah dokumentasi cara membuat mini-app baru dengan contoh folder siap pakai.
298. Tambah generator kerangka mini-app (`npm run create:miniapp`) yang membuat manifest, halaman, dan tes.
299. Tambah program beta: penanda "Beta" pada mini-app dan formulir umpan balik khusus.
300. Tambah papan pencapaian ringan (misal "Mencoba 5 mini-app") untuk meningkatkan penjelajahan.
