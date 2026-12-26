/**
 * Kamus normalisasi judul: romaji, Inggris, dan sinonim umum.
 * Dipakai untuk memperluas kandidat judul sebelum mencocokkan sumber.
 * Semua fungsi murni dan aman dipakai di server maupun saat pengujian.
 */

export const TITLE_ALIASES: Readonly<Record<string, readonly string[]>> = Object.freeze({
  "attack on titan": ["shingeki no kyojin", "serangan titan"],
  "shingeki no kyojin": ["attack on titan", "serangan titan"],
  "demon slayer": ["kimetsu no yaiba", "pembasmi iblis"],
  "kimetsu no yaiba": ["demon slayer", "pembasmi iblis"],
  "my hero academia": ["boku no hero academia", "akademia pahlawanku"],
  "boku no hero academia": ["my hero academia", "akademia pahlawanku"],
  "spy x family": ["spy family", "keluarga mata-mata"],
  "one piece": ["episode one piece"],
  "jujutsu kaisen": ["sorcery fight"],
  "fullmetal alchemist brotherhood": ["fullmetal alchemist: brotherhood", "fma brotherhood"],
  "sword art online": ["sao"],
  "tokyo ghoul": ["toukyou guuru"],
  "hunter x hunter": ["hunter hunter"],
  "steins gate": ["steins;gate", "シュタインズ・ゲート"],
  "code geass": ["code geass: lelouch of the rebellion"],
  "neon genesis evangelion": ["evangelion", "shinseiki evangelion"],
  "cowboy bebop": ["kaubooi bibappu"],
  "death note": ["desu noto"],
  "naruto shippuden": ["naruto: shippuuden"],
  "dragon ball z": ["dragonball z", "dbz"],
});

/**
 * Ubah penanda musim/bagian ke bentuk baku supaya "S2", "Season 2",
 * "2nd Season", dan "Musim 2" dianggap sama saat dicari di sumber.
 */
export function normalizeSeasonMarker(value: string): string {
  return value
    .replace(/\bseason\s*(\d+)\b/gi, "season $1")
    .replace(/\b(\d+)(?:st|nd|rd|th)\s+season\b/gi, "season $1")
    .replace(/\bmusim\s+(\d+)\b/gi, "season $1")
    .replace(/\bs(\d{1,2})\b/gi, "season $1")
    .replace(/\b(\d+)(?:st|nd|rd|th)\s+cour\b/gi, "cour $1")
    .replace(/\bfinal\s+season\b/gi, "final season");
}

/**
 * Varian judul untuk pencarian di sumber: bentuk baku musim, bentuk tanpa
 * penanda, dan bentuk dengan penanda dipisah spasi ("season2" -> "season 2").
 */
export function seasonTitleVariants(title: string): string[] {
  const normalized = normalizeSeasonMarker(title).replace(/\s+/g, " ").trim();
  const out = [normalized];
  const spaced = normalized.replace(/\bseason\s*(\d+)/gi, "season $1");
  if (spaced !== normalized) out.push(spaced);
  const withoutMarker = normalized
    .replace(/\b(?:season|cour|part)\s*\d+\b/gi, "")
    .replace(/\bfinal season\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (withoutMarker && withoutMarker !== normalized) out.push(withoutMarker);
  return out;
}

/**
 * Kata tambahan yang sering ditempel sumber pada judul, mis. "houseki no kuni tv"
 * atau "... bd sub". Kata ini tidak membedakan anime, jadi dibuang sebelum
 * skor dihitung.
 */
export const SOURCE_QUALIFIER_TOKENS: ReadonlySet<string> = new Set([
  "tv",
  "movie",
  "film",
  "bd",
  "bluray",
  "blu",
  "sub",
  "subs",
  "dub",
  "indo",
  "indonesia",
  "batch",
  "ova",
  "ona",
  "special",
  "spesial",
  "complete",
  "lengkap",
  "uncensored",
  "uncen",
]);

/**
 * Kata yang menunjukkan jenis karya (film, OVA, special). Bila hanya satu
 * judul yang punya kata ini, pasangan itu serial vs film dan skornya dibatasi
 * di bawah ambang 0,9.
 */
export const KIND_QUALIFIER_TOKENS: ReadonlySet<string> = new Set([
  "movie",
  "film",
  "ova",
  "ona",
  "special",
  "spesial",
]);

/** Skor maksimum bila jenis karyanya berbeda (serial vs film/OVA/special). */
export const KIND_MISMATCH_MAX_SCORE = 0.6;

export function hasKindQualifier(value: string): boolean {
  return value.split(" ").some((token) => KIND_QUALIFIER_TOKENS.has(token));
}

/**
 * Buang kata tambahan sumber dari judul yang sudah dinormalisasi.
 * Hasil kosong dikembalikan ke bentuk awal supaya judul tidak hilang.
 */
export function stripSourceQualifiers(value: string): {
  text: string;
  removed: boolean;
} {
  const tokens = value.split(" ").filter(Boolean);
  const kept = tokens.filter((token) => !SOURCE_QUALIFIER_TOKENS.has(token));
  if (!kept.length) return { text: value, removed: false };
  return { text: kept.join(" "), removed: kept.length !== tokens.length };
}

function bigramCounts(value: string): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < value.length - 1; i++) {
    const key = value.slice(i, i + 2);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

/**
 * Skor kemiripan judul (0..1) memakai Dice coefficient atas bigram.
 * Kata tambahan sumber (tv, bd sub) dibuang lebih dulu. Bila hanya satu judul
 * yang punya kata itu, skor dikali 0.95. Bila kata yang berbeda menunjukkan
 * jenis karya (movie, film, ova, special), skor dibatasi 0.6 supaya serial dan
 * filmnya tidak lolos ambang 0.9.
 */
export function titleSimilarity(a: string, b: string): number {
  const rawA = normalizeTitleKey(a);
  const rawB = normalizeTitleKey(b);
  if (!rawA || !rawB) return 0;
  const strippedA = stripSourceQualifiers(rawA);
  const strippedB = stripSourceQualifiers(rawB);
  const na = strippedA.text;
  const nb = strippedB.text;
  const qualifierFactor = strippedA.removed === strippedB.removed ? 1 : 0.95;
  const kindMismatch = hasKindQualifier(rawA) !== hasKindQualifier(rawB);
  const cap = (score: number) =>
    kindMismatch ? Math.min(score, KIND_MISMATCH_MAX_SCORE) : score;
  if (!na || !nb) return 0;
  if (na === nb) return cap(qualifierFactor);
  // Tolak pasangan yang tidak memiliki token kata yang sama (mencegah false positive).
  const STOP = new Set(["no", "the", "of", "to", "and", "a", "an", "in", "on", "for", "is", "wa", "ga", "ni", "wo"]);
  const wordsA = na.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  const wordsB = nb.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  if (wordsA.length > 0 && wordsB.length > 0) {
    const setB = new Set(wordsB);
    if (!wordsA.some((w) => setB.has(w))) return 0;
  }
  if (na.length < 2 || nb.length < 2) return na === nb ? 1 : 0;
  const ba = bigramCounts(na);
  const bb = bigramCounts(nb);
  let overlap = 0;
  let totalA = 0;
  let totalB = 0;
  for (const count of ba.values()) totalA += count;
  for (const [key, count] of bb) {
    totalB += count;
    overlap += Math.min(ba.get(key) ?? 0, count);
  }
  const dice = (2 * overlap) / (totalA + totalB);
  // Bonus bila salah satu judul memuat judul lainnya secara utuh.
  const containment = na.includes(nb) || nb.includes(na) ? 0.1 : 0;
  return cap(Math.min(1, (dice * 0.9 + containment) * qualifierFactor));
}

/** Normalisasi dasar: huruf kecil, hanya a-z dan 0-9, spasi tunggal. */
export function normalizeTitleKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Buah daftar judul unik: judul asli, padanan dari kamus, dan padanan yang
 * mempertahankan tahun/musim. Batas `limit` mencegah permintaan berlebihan.
 */
export function expandTitleVariants(titles: readonly string[], limit = 8): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  const add = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const key = normalizeTitleKey(trimmed);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(trimmed);
  };

  for (const title of titles) {
    add(title);
    const key = normalizeTitleKey(title);
    const aliases = TITLE_ALIASES[key];
    if (aliases) for (const alias of aliases) add(alias);

    // Bentuk baku musim ("S2" -> "Season 2") dan bentuk tanpa penanda
    // musim agar sumber yang menulis judul berbeda tetap cocok.
    for (const variant of seasonTitleVariants(title)) add(variant);
  }

  return out.slice(0, limit);
}

/** Pilih judul tampilan sesuai preferensi bahasa pengguna. */
export function getDisplayTitle(
  anime: { title: string; titleEnglish?: string },
  language: "romaji" | "english"
): string {
  if (language === "english" && anime.titleEnglish?.trim()) {
    return anime.titleEnglish.trim();
  }
  return anime.title;
}
