/**
 * Pengaman konten AnimeHub.
 *
 * Aplikasi ini hanya menampilkan anime non-dewasa. Filter ini sengaja
 * konservatif: genre ecchi/erotica, rating "mild nudity", dan judul yang
 * jelas mengandung kata dewasa ikut diblokir agar tidak lolos ke katalog.
 */

export interface ContentSafetySubject {
  title?: string | null;
  genres?: readonly string[] | null;
  rating?: string | null;
  isAdult?: boolean | null;
}

const BLOCKED_GENRE_TOKENS = new Set([
  "hentai",
  "erotica",
  "ecchi",
  "adult",
  "nsfw",
  "pornography",
  "porn",
  "r18",
  "r-18",
  "18+",
  "bokep",
  "dewasa",
  "softcore",
  "hardcore",
]);

const BLOCKED_RATING_PATTERNS: readonly RegExp[] = [
  /\bhentai\b/i,
  /\bmild\s+nudity\b/i,
  /\bnsfw\b/i,
  /\badult\b/i,
  /\br-?18\b/i,
  /\br\+(?:\s|$)/i,
];

const BLOCKED_TITLE_PATTERNS: readonly RegExp[] = [
  /\bhentai\b/i,
  /\bbokep\b/i,
  /\br-?18\b/i,
  /\b18\+/i,
  /\buncensored\b/i,
];

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .split(/[^a-z0-9+]+/)
    .filter(Boolean);
}

/**
 * True jika metadata menunjukkan konten dewasa/NSFW.
 * Filter ini tidak mengandalkan judul saja; genre dan rating juga diperiksa.
 */
export function isAdultOrExplicitContent(subject: ContentSafetySubject): boolean {
  if (subject.isAdult === true) return true;

  const rating = subject.rating?.trim() ?? "";
  if (rating && BLOCKED_RATING_PATTERNS.some((pattern) => pattern.test(rating))) {
    return true;
  }

  for (const genre of subject.genres ?? []) {
    if (tokenize(genre).some((token) => BLOCKED_GENRE_TOKENS.has(token))) {
      return true;
    }
  }

  const title = subject.title?.trim() ?? "";
  return title.length > 0 && BLOCKED_TITLE_PATTERNS.some((pattern) => pattern.test(title));
}

export function filterSafeContent<T extends ContentSafetySubject>(
  items: readonly T[] | null | undefined
): T[] {
  return (items ?? []).filter((item) => !isAdultOrExplicitContent(item));
}

const BLOCKED_REVIEW_TOKENS = new Set([
  "porn",
  "porno",
  "bokep",
  "hentai",
  "nsfw",
  "sex",
  "seks",
  "nude",
  "nudity",
  "orgasm",
  "penis",
  "vagina",
  "kontol",
  "memek",
  "jembut",
  "colmek",
  "ngewe",
  "bokep",
]);

/**
 * Penyaring teks ulasan pengguna. Sengaja menolak istilah eksplisit umum,
 * bukan menghapus kata di dalam ulasan, agar pengguna bisa memperbaikinya.
 */
export function containsExplicitReviewText(text: string): boolean {
  return tokenize(text).some((token) => BLOCKED_REVIEW_TOKENS.has(token));
}
