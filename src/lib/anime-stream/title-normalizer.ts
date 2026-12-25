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
