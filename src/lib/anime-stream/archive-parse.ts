/**
 * Parser untuk sumber Internet Archive (archive.org).
 *
 * Modul murni (tanpa impor lain) agar mudah diuji. Tidak ada scraping HTML:
 * archive.org punya API JSON resmi (advancedsearch + metadata).
 *
 * Satu anime biasanya tersebar menjadi beberapa item ("Judul Episode 8"),
 * atau satu item berisi banyak file ("Judul lengkap"). Kedua bentuk diubah
 * menjadi daftar episode bernomor.
 */

export interface ArchiveDoc {
  identifier: string;
  title?: string;
  year?: string | number;
}

export interface ArchiveFile {
  name: string;
  format?: string;
  size?: string;
  length?: string;
}

export interface ArchiveSeriesItem {
  identifier: string;
  title: string;
  episode?: number;
}

export interface ArchiveSeriesGroup {
  title: string;
  items: ArchiveSeriesItem[];
}

/** Format file video yang diterima dari metadata archive.org. */
const VIDEO_FORMATS = new Set([
  "h.264",
  "h.264 ia",
  "hires mpeg4",
  "hd mpeg4",
  "512kb mpeg4",
  "mpeg4",
  "mpeg2",
  "mpeg1",
  "matroska",
  "webm",
  "ogg video",
  "quicktime",
]);

const VIDEO_EXT = /\.(mp4|m4v|mkv|webm|ogv|avi|mov)$/i;

/** Kata kunci yang menandai judul file video, bukan thumbnail atau teks. */
const NON_VIDEO_NAME = /(?:^|[._-])(?:thumb|thumbnail|poster|cover|screenshot|sample)(?:[._-]|$)/i;

const QUALITY_TAG = /\b(2160p|1440p|1080p|720p|576p|480p|360p)\b/i;

export function normalizeArchiveKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Buang penanda episode/musim dan tag media dari judul item, sehingga
 * "Cowboy Bebop Episode 8" dan "Cowboy Bebop Ep 3 1080p" sama-sama menjadi
 * "Cowboy Bebop".
 */
/** Kata rilis yang sering menempel di akhir judul item archive.org. */
const RELEASE_WORDS = new Set([
  "bd",
  "bdrip",
  "bluray",
  "blu",
  "ray",
  "dub",
  "dubbed",
  "sub",
  "subbed",
  "subs",
  "raw",
  "raws",
  "latino",
  "castellano",
  "espanol",
  "english",
  "ingles",
  "japanese",
  "japonés",
  "hd",
  "sd",
  "dvd",
  "fulll",
]);

export function seriesTitleFromArchiveTitle(title: string): string {
  let value = (title || "")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[._]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // "S01E02", "S 01 E 02", "Season 1 Episode 2".
  value = value.replace(
    /\b(?:season|s)[\s-]*\d{1,2}[\s-]*(?:e|ep|episode)[\s-]*\d{1,4}\b.*$/i,
    ""
  );
  // "Episode 8", "Ep. 8", "E08".
  value = value.replace(/\b(?:episode|ep|e)[\s.-]*\d{1,4}\b.*$/i, "");
  // "07 of 26".
  value = value.replace(/\b\d{1,4}\s*of\s*\d{1,4}\b.*$/i, "");
  // "Judul - 05" atau "Judul | 05" (pemisah wajib, agar angka judul tetap aman).
  value = value.replace(/\s*[-–|]\s*\d{1,4}\s*$/, "");
  // Tag rilis setelah judul, mis. "1080p", "BDRip x265".
  value = value.replace(
    /\b(?:2160p|1440p|1080p|720p|576p|480p|360p|blu-?ray|bd-?rip|web-?dl|webrip|hdtv|dvd-?rip|x265|x264|hevc|hdr|10bit|aac|flac)\b.*$/i,
    ""
  );
  value = value.replace(/[\s._-]+$/, "").replace(/^[\s._-]+/, "");
  // Tahun rilis di akhir judul, mis. "Astro Boy 2003".
  value = value.replace(/\s+(?:19|20)\d{2}$/, "");
  // Kata rilis di akhir, mis. "Cowboy Bebop Movie BD Latino".
  let words = value.split(/\s+/).filter(Boolean);
  while (words.length > 1) {
    const last = words[words.length - 1].toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!RELEASE_WORDS.has(last)) break;
    words = words.slice(0, -1);
  }
  return words.join(" ").replace(/[\s._-]+$/, "").trim();
}

/** Nomor episode dari judul item atau nama file, bila ada. */
export function episodeNumberFromArchiveTitle(title: string): number | undefined {
  const value = (title || "").replace(/[._]+/g, " ").replace(/\s+/g, " ").trim();
  if (!value) return undefined;
  const accept = (raw?: string): number | undefined => {
    if (!raw) return undefined;
    const num = Number(raw);
    if (!Number.isInteger(num) || num <= 0 || num > 5000) return undefined;
    // 1900-2100 hampir selalu tahun, bukan nomor episode.
    if (num >= 1900 && num <= 2100) return undefined;
    return num;
  };
  const patterns: RegExp[] = [
    /\b(?:season|s)[\s-]*\d{1,2}[\s-]*(?:e|ep|episode)[\s-]*(\d{1,4})\b/i,
    /\b(?:episode|ep|e)[\s.-]*(\d{1,4})\b/i,
    /\b(\d{1,4})\s*of\s*\d{1,4}\b/i,
    /\s[-–|]\s*(\d{1,4})\s*(?:\[|\(|$)/,
    /[\s._-](\d{1,4})\s*(?:\[|\(|$)/,
  ];
  for (const pattern of patterns) {
    const match = value.match(pattern);
    const num = accept(match?.[1]);
    if (num) return num;
  }
  return undefined;
}

/** Resolusi dari nama file, mis. "...1080p....mp4" menjadi "1080p". */
export function qualityFromArchiveName(name: string): string | undefined {
  const match = (name || "").match(QUALITY_TAG);
  return match ? match[1].toLowerCase() : undefined;
}

export function isArchiveVideoFile(file: ArchiveFile): boolean {
  const name = file.name || "";
  if (!name || name.startsWith("__ia_thumb")) return false;
  if (NON_VIDEO_NAME.test(name)) return false;
  if (VIDEO_EXT.test(name)) return true;
  const format = (file.format || "").toLowerCase().trim();
  return VIDEO_FORMATS.has(format);
}

const EXT_RANK: Array<[RegExp, number]> = [
  [/\.mp4$/i, 0],
  [/\.m4v$/i, 1],
  [/\.mkv$/i, 2],
  [/\.webm$/i, 3],
  [/\.(ogv|avi|mov)$/i, 4],
];

function extensionRank(name: string): number {
  for (const [pattern, rank] of EXT_RANK) {
    if (pattern.test(name)) return rank;
  }
  return 5;
}

/**
 * Pilih file video yang bisa diputar. Satu item sering punya beberapa format
 * (mp4, ogv, mkv); urutkan mp4 lebih dulu lalu ukuran terbesar.
 */
export function pickArchiveVideoFiles(files: readonly ArchiveFile[]): ArchiveFile[] {
  // Satu video bisa tersedia dalam beberapa format (mp4, ogv, mkv).
  // Simpan yang formatnya paling mudah diputar.
  const best = new Map<string, ArchiveFile>();
  for (const file of files) {
    if (!isArchiveVideoFile(file)) continue;
    const key = normalizeArchiveKey(file.name.replace(/\.[a-z0-9]+$/i, ""));
    if (!key) continue;
    const current = best.get(key);
    if (!current || extensionRank(file.name) < extensionRank(current.name)) {
      best.set(key, file);
    }
  }
  const videos = Array.from(best.values());
  return videos.sort((a, b) => {
    const rankDiff = extensionRank(a.name) - extensionRank(b.name);
    if (rankDiff !== 0) return rankDiff;
    return Number(b.size ?? 0) - Number(a.size ?? 0);
  });
}

/** URL unduh langsung: https://archive.org/download/{id}/{file}. */
export function buildArchiveDownloadUrl(
  baseUrl: string,
  identifier: string,
  fileName: string
): string {
  const base = (baseUrl || "https://archive.org").replace(/\/+$/, "");
  const id = encodeURIComponent(identifier);
  const path = fileName
    .split("/")
    .filter(Boolean)
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${base}/download/${id}/${path}`;
}

/** Query API pencarian archive.org untuk satu judul. */
export function buildArchiveSearchQuery(title: string): string {
  const clean = (title || "").replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "mediatype:movies";
  return `title:("${clean}") AND mediatype:movies`;
}

/**
 * Kelompokkan item archive.org menjadi seri. Item dengan judul yang sama
 * setelah penanda episode dibuang masuk ke grup yang sama.
 */
export function groupArchiveDocs(docs: readonly ArchiveDoc[]): ArchiveSeriesGroup[] {
  const groups = new Map<string, ArchiveSeriesGroup>();
  for (const doc of docs) {
    const identifier = (doc.identifier || "").trim();
    const title = (doc.title || "").trim();
    if (!identifier || !title) continue;
    const series = seriesTitleFromArchiveTitle(title);
    const key = normalizeArchiveKey(series);
    if (!key) continue;
    const group = groups.get(key) ?? { title: series, items: [] };
    group.items.push({
      identifier,
      title,
      episode: episodeNumberFromArchiveTitle(title),
    });
    groups.set(key, group);
  }
  return Array.from(groups.values());
}

/** Subtitle WebVTT yang namanya sepadan dengan file video. */
export function findArchiveSubtitles(
  files: readonly ArchiveFile[],
  videoName: string
): ArchiveFile[] {
  const stem = normalizeArchiveKey(
    (videoName || "").replace(/\.[a-z0-9]+$/i, "").replace(QUALITY_TAG, "")
  );
  if (!stem) return [];
  return files.filter((file) => {
    if (!/\.vtt$/i.test(file.name || "")) return false;
    const subStem = normalizeArchiveKey(
      file.name.replace(/\.[a-z0-9]+$/i, "").replace(QUALITY_TAG, "")
    );
    if (!subStem) return false;
    return subStem === stem || subStem.startsWith(stem) || stem.startsWith(subStem);
  });
}
