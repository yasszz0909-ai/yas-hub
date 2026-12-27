/**
 * Adapter AnimeSail (https://anisail.com).
 *
 * AdminCloudStream AnimeX masih memakai alamat IP lama, sedangkan situs
 * produksinya sekarang memakai domain anisail.com. Adapter ini membaca HTML
 * publik: hasil pencarian, detail anime, daftar episode, dan mirror stream.
 */

export interface AnimeSailSearchItem {
  title: string;
  slug: string;
}

export interface AnimeSailEpisode {
  episodeNumber: number;
  title: string;
  url: string;
}

export interface AnimeSailDetail {
  title: string;
  genres: string[];
  episodes: AnimeSailEpisode[];
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  hellip: "…",
  ldquo: "“",
  lsquo: "‘",
  lt: "<",
  mdash: "—",
  nbsp: " ",
  ndash: "–",
  quot: '"',
  rdquo: "”",
  rsquo: "’",
};

function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    let code: number | null = null;
    if (lower.startsWith("#x")) {
      code = Number.parseInt(lower.slice(2), 16);
    } else if (lower.startsWith("#")) {
      code = Number.parseInt(lower.slice(1), 10);
    } else if (lower in NAMED_ENTITIES) {
      return NAMED_ENTITIES[lower];
    }
    if (code !== null && Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
      return String.fromCodePoint(code);
    }
    return match;
  });
}

function stripTags(value: string): string {
  return decodeHtmlEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function stripSubtitleSuffix(title: string): string {
  return title.replace(/\s+subtitle\s+indonesia\s*$/i, "").trim();
}

function slugFromAnimeHref(href: string): string | null {
  const match = href.match(/\/anime\/([a-z0-9][a-z0-9-]*)\/?/i);
  return match ? match[1] : null;
}

function parseEpisodeNumber(title: string, fallback: number): number {
  const match = title.match(/\b(?:episode|eps?|e)\s*[-._]?\s*(\d{1,4})\b/i);
  if (match) {
    const parsed = Number(match[1]);
    if (parsed > 0) return parsed;
  }
  return fallback;
}

/**
 * Parser hasil pencarian AnimeSail. Hanya kartu di dalam blok listupd yang
 * dibaca, sehingga tautan sidebar tidak ikut menjadi kandidat.
 */
export function parseAnimeSailSearchResults(html: string): AnimeSailSearchItem[] {
  const start = html.search(/<div\b[^>]*\bclass=["'][^"']*\blistupd\b[^"']*["'][^>]*>/i);
  if (start < 0) return [];

  const rest = html.slice(start);
  const sidebar = rest.search(/<div\b[^>]*\bid=["']sidebar["']/i);
  const block = sidebar > 0 ? rest.slice(0, sidebar) : rest;

  const articles = block.match(/<article\b[^>]*>[\s\S]*?<\/article>/gi) ?? [];
  const items: AnimeSailSearchItem[] = [];
  const seen = new Set<string>();

  for (const article of articles) {
    const href = article.match(/<a\b[^>]*\bhref=["']([^"']+)["']/i)?.[1] ?? "";
    const slug = slugFromAnimeHref(href);
    if (!slug) continue;

    const rawTitle =
      article.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ??
      article.match(/<a\b[^>]*\btitle=["']([^"']+)["']/i)?.[1] ??
      "";
    const title = stripSubtitleSuffix(stripTags(rawTitle));
    if (!title || seen.has(slug)) continue;
    seen.add(slug);
    items.push({ title, slug });
  }
  return items;
}

/**
 * Parser halaman detail AnimeSail: judul, genre, dan tautan episode.
 */
export function parseAnimeSailDetail(html: string): AnimeSailDetail {
  const rawTitle =
    html.match(/<h1\b[^>]*\bclass=["'][^"']*\bentry-title\b[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i)?.[1] ??
    html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ??
    "";
  const title = stripSubtitleSuffix(stripTags(rawTitle));

  const genreBlock =
    html.match(/<th\b[^>]*>\s*Genres?\s*:\s*<\/th>\s*<td\b[^>]*>([\s\S]*?)<\/td>/i)?.[1] ?? "";
  const genres: string[] = [];
  for (const anchor of genreBlock.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    const genre = stripTags(anchor[1]);
    if (genre && !genres.includes(genre)) genres.push(genre);
  }

  const episodes: AnimeSailEpisode[] = [];
  const seen = new Set<string>();
  for (const list of html.matchAll(
    /<ul\b[^>]*\bclass=["'][^"']*\bdaftar\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/gi
  )) {
    for (const anchor of list[1].matchAll(
      /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    )) {
      const url = decodeHtmlEntities(anchor[1]).trim();
      const episodeTitle = stripTags(anchor[2]);
      if (!url || !episodeTitle || seen.has(url)) continue;
      seen.add(url);
      episodes.push({
        episodeNumber: parseEpisodeNumber(episodeTitle, episodes.length + 1),
        title: episodeTitle,
        url,
      });
    }
  }

  return { title, genres, episodes };
}

/**
 * Pilih episode yang diminta. Nomor 0/sentinel berarti episode pertama yang tersedia.
 */
export function selectAnimeSailEpisode(
  episodes: AnimeSailEpisode[],
  requestedEpisode: number
): AnimeSailEpisode | null {
  if (episodes.length === 0) return null;
  if (!Number.isInteger(requestedEpisode) || requestedEpisode <= 0) {
    return episodes[0];
  }
  return episodes.find((episode) => episode.episodeNumber === requestedEpisode) ?? null;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function decodeBase64(value: string): string | null {
  try {
    return Buffer.from(value.replace(/\s+/g, ""), "base64").toString("utf8");
  } catch {
    return null;
  }
}

/**
 * Wrapper framezilla memakai Content-Security-Policy frame-ancestors yang
 * menolak domain Yas-Hub. Parameter bsrc berisi iframe host tujuan; itu yang
 * dipakai agar pemutar dapat dimuat dari aplikasi.
 */
function resolveFrameUrl(rawUrl: string): string | null {
  const decoded = decodeHtmlEntities(rawUrl).trim();
  const absolute = decoded.startsWith("//") ? `https:${decoded}` : decoded;
  if (!isHttpUrl(absolute)) return null;

  try {
    const url = new URL(absolute);
    const bsrc = url.searchParams.get("bsrc");
    if (bsrc) {
      const inner = decodeBase64(bsrc)?.trim() ?? "";
      const normalized = inner.startsWith("//") ? `https:${inner}` : inner;
      if (!isHttpUrl(normalized)) return null;
      return normalized;
    }
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Ambil URL iframe dari mirror <option data-em="...">.
 * Pilih kualitas tertinggi yang URL-nya http(s).
 */
export function extractAnimeSailStreamingUrl(html: string): string | null {
  let best: { url: string; quality: number } | null = null;

  for (const option of html.matchAll(
    /<option\b[^>]*\bdata-em=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi
  )) {
    const decoded = decodeBase64(option[1]);
    if (!decoded) continue;
    const rawSrc = decoded.match(/<iframe\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
    if (!rawSrc) continue;
    const url = resolveFrameUrl(rawSrc);
    if (!url) continue;

    const qualityLabel = stripTags(option[2]);
    const quality = Number(qualityLabel.match(/(\d{3,4})p/i)?.[1] ?? 0);
    if (!best || quality > best.quality) {
      best = { url, quality };
    }
  }

  return best?.url ?? null;
}
