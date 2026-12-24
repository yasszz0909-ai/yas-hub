/**
 * Parser halaman anime Nimegami (nimegami.id).
 *
 * Halaman memuat payload React Server Components berisi daftar tautan.
 * Bentuk tautan berubah-ubah:
 * - baru: `{"id":"...","url":"https://host/file","playUrl":"/judul-sub-indo/streaming/1/720p/<hash>/","kind":"episode","episode":1}`
 * - lama: `playUrl` berisi URL pemutar HiAnime pihak ketiga.
 *
 * Modul murni tanpa impor lain agar mudah diuji.
 */

export interface NimegamiPlayLink {
  episode: number;
  url: string;
  quality: string;
}

const QUALITY_RANK: Record<string, number> = {
  "1080p": 4,
  "720p": 3,
  "480p": 2,
  "360p": 1,
};

/** Lepas escape JSON di dalam payload RSC. */
export function unescapeNimegamiPayload(html: string): string {
  return (html || "")
    .replace(/\\+"/g, '"')
    .replace(/\\+\//g, "/")
    .replace(/&amp;/g, "&");
}

/**
 * Ambil tautan pemutar per episode dari payload halaman anime.
 * Mengembalikan satu tautan terbaik (kualitas tertinggi) per episode.
 */
export function parseNimegamiPlayLinks(
  html: string,
  pageUrl: string
): NimegamiPlayLink[] {
  const text = unescapeNimegamiPayload(html);
  const best = new Map<number, { rank: number; url: string; quality: string }>();
  const keep = (episode: number, url: string, quality: string): void => {
    if (!Number.isInteger(episode) || episode <= 0 || episode > 5000) return;
    if (!/^https?:\/\//i.test(url)) return;
    const rank = QUALITY_RANK[quality] ?? 0;
    const current = best.get(episode);
    if (!current || rank > current.rank) {
      best.set(episode, { rank, url, quality });
    }
  };

  // Satu objek JSON per tautan; field `kind` membedakan episode dan batch.
  for (const block of text.match(/\{[^{}]*\}/g) ?? []) {
    const kind = block.match(/"kind"\s*:\s*"([^"]*)"/)?.[1]?.toLowerCase();
    if (kind !== "episode") continue;
    const playUrl = block.match(/"playUrl"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1]?.trim();
    if (!playUrl) continue;
    const episodeRaw = block.match(/"episode"\s*:\s*(\d+)/)?.[1];
    const episode = Number(episodeRaw);
    const quality = (block.match(/"quality"\s*:\s*"([^"]*)"/)?.[1] ?? "").toLowerCase();
    let absolute = playUrl;
    if (!/^https?:\/\//i.test(absolute)) {
      try {
        absolute = new URL(playUrl, pageUrl).toString();
      } catch {
        continue;
      }
    }
    keep(episode, absolute, quality);
  }

  // Cadangan: pola path pemutar yang muncul langsung di HTML.
  if (best.size === 0) {
    const base = new URL(pageUrl);
    const prefix = base.pathname.replace(/\/+$/, "");
    const regex = /\/streaming\/(movie_\d+|\d+)\/(\d+p)\/([a-z0-9-]+)\//gi;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const raw = match[1].toLowerCase();
      const episode = raw.startsWith("movie") ? 1 : Number(raw);
      const quality = match[2].toLowerCase();
      const url = `${base.origin}${prefix}/streaming/${match[1]}/${match[2]}/${match[3]}/`;
      keep(episode, url, quality);
    }
  }

  return Array.from(best.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([episode, value]) => ({ episode, url: value.url, quality: value.quality }));
}

/** URL media langsung dari halaman pemutar (`data-src`), bukan placeholder. */
export function parseNimegamiMediaUrl(html: string): string | null {
  const match = (html || "").match(/data-src="(https?:\/\/[^"\s]+)"/i);
  if (!match) return null;
  const url = match[1].replace(/&amp;/g, "&");
  if (/video-unavailable|\.(webp|jpe?g|png|gif)$/i.test(url)) return null;
  return url;
}

/** Kualitas dari nama/URL file media. */
export function nimegamiQualityFromUrl(url: string): string | undefined {
  const match = (url || "").match(/(\d{3,4})p/i);
  return match ? `${match[1]}p` : undefined;
}
