/**
 * AnimeHub Stream Resolver — adapter untuk sumber anime Sub Indo yang aktif.
 *
 * Sumber utama:
 * 1. Otakudesu (otakudesu.digital) — MP4 langsung (lewat proxy /api/anime/media).
 * 2. Samehadaku (v1.samehadaku.si) — MP4 langsung (wibufile) atau iframe embed
 *    (Blogger) jika MP4 tidak tersedia.
 * 3. Nimegami (nimegami.id) — MP4 langsung (stream-stor.berkasdrive.com) lewat
 *    proxy; melengkapi judul/movie yang tidak ada di Otakudesu/Samehadaku.
 *
 * Pencocokan judul memakai skor kemiripan; title, titleEnglish, dan synonyms
 * dari AniList semuanya dicoba agar peluang kecocokan lebih tinggi.
 */

import type {
  StreamAdapter,
  StreamCandidate,
  StreamResolverResult,
  ResolverOptions,
  StreamType,
} from "./types";
import { VERIFIED_SOURCE_MAP } from "./verified-sources";

// ============================================================================
// Helper
// ============================================================================

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const FETCH_TIMEOUT_MS = 9000;
const MATCH_THRESHOLD = 0.55;
const MATCH_GOOD_ENOUGH = 0.92;

function envBaseUrl(name: string, fallback: string): string {
  const raw = (process.env[name] || "").trim();
  const value = raw || fallback;
  return value.replace(/\/+$/, "");
}

async function fetchText(
  url: string,
  headers?: Record<string, string>,
  timeoutMs: number = FETCH_TIMEOUT_MS
): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
      ...(headers ?? {}),
    },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil ${url}`);
  }
  return res.text();
}

/** Normalisasi judul untuk pencocokan: huruf kecil, hanya a-z dan 0-9. */
export function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function bigrams(value: string): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < value.length - 1; i++) {
    const key = value.slice(i, i + 2);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

/** Dice coefficient atas bigram, 0..1. Ringan dan cukup akurat untuk judul. */
export function titleSimilarity(a: string, b: string): number {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.length < 2 || nb.length < 2) return na === nb ? 1 : 0;
  const ba = bigrams(na);
  const bb = bigrams(nb);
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
  return Math.min(1, dice * 0.9 + containment);
}

interface SearchResult {
  id: string;
  title: string;
}

const ROMAN_SEASON: Record<string, number> = {
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
};

/**
 * Ambil penanda musim/bagian dari judul yang sudah dinormalisasi.
 * Dipakai untuk menolak kecocokan ke season lain (mis. S1 cocok ke Season 2).
 */
export function seasonSignature(normalized: string): string {
  const season = normalized.match(/\bseason (\d+)\b/);
  if (season) return `season:${season[1]}`;
  const nth = normalized.match(/\b(\d+)(?:st|nd|rd|th) season\b/);
  if (nth) return `season:${nth[1]}`;
  const part = normalized.match(/\b(?:part|cour) (\d+)\b/);
  if (part) return `part:${part[1]}`;
  if (/\bfinal season\b/.test(normalized)) return "final";
  const roman = normalized.match(/\b(ii|iii|iv|v|vi|vii|viii|ix|x)$/);
  if (roman) return `season:${ROMAN_SEASON[roman[1]]}`;
  // Angka 1-2 digit di akhir bisa jadi nomor musim/bagian; 4 digit (tahun) diabaikan.
  const trailing = normalized.match(/\b(\d{1,2})$/);
  if (trailing) return `num:${trailing[1]}`;
  return "";
}

function pickBestMatch(
  queryTitles: string[],
  results: SearchResult[]
): { score: number; result: SearchResult; query: string } | null {
  let best: { score: number; result: SearchResult; query: string } | null = null;
  for (const query of queryTitles) {
    const querySig = seasonSignature(normalizeTitle(query));
    for (const result of results) {
      let score = titleSimilarity(query, result.title);
      const resultSig = seasonSignature(normalizeTitle(result.title));
      // Judul dengan musim/bagian berbeda adalah anime yang berbeda.
  // Jika salah satu tidak memiliki penanda musim, penalti lebih ringan.
  if (querySig !== resultSig) {
    score *= querySig === "" || resultSig === "" ? 0.8 : 0.45;
  }
      if (!best || score > best.score) {
        best = { score, result, query };
      }
    }
  }
  return best;
}

// ============================================================================
// Adapter 1: Otakudesu.digital — MP4 langsung
// ============================================================================

/** Ubah URL embed player `/e/v1.<token>` menjadi URL file MP4 `/v/v1.<token>`. */
export function toOtakudesuDirectVideoUrl(embedUrl: string): string | null {
  try {
    const parsed = new URL(embedUrl);
    if (!/(^|\.)otakudesu\.digital$/i.test(parsed.hostname)) return null;
    const match = parsed.pathname.match(/\/e\/(v1\.[^/]+)/);
    if (!match) return null;
    return `${parsed.origin}/v/${match[1]}`;
  } catch {
    return null;
  }
}

/** Ambil daftar anime dari HTML halaman pencarian Otakudesu.digital. */
export function parseOtakudesuSearch(html: string): SearchResult[] {
  const normalized = html.replace(/\\\\"/g, '"').replace(/\\"/g, '"');
  const seen = new Map<string, string>();
  // Format HTML: <a ... aria-label="Lihat Judul" href="/anime/slug">
  const before = /aria-label="Lihat ([^"]+)"[^>]{0,160}?href="\/anime\/([^"/]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = before.exec(normalized)) !== null) {
    if (!seen.has(match[2])) seen.set(match[2], match[1]);
  }
  // Format RSC/terbalik: href duluan lalu aria-label.
  if (seen.size === 0) {
    const after = /href="\/anime\/([^"/]+)"[^>]{0,160}?aria-label="Lihat ([^"]+)"/g;
    while ((match = after.exec(normalized)) !== null) {
      if (!seen.has(match[1])) seen.set(match[1], match[2]);
    }
  }
  return Array.from(seen.entries()).map(([slug, title]) => ({
    id: slug,
    title: title.replace(/&amp;/g, "&").trim(),
  }));
}

/** Ambil URL embed video dari payload halaman episode Otakudesu.digital. */
export function parseOtakudesuStreams(html: string): { url: string; label: string; quality: string }[] {
  const results: { url: string; label: string; quality: string }[] = [];
  const seen = new Set<string>();
  const patterns = [
    /\\"url\\":\\"(https:\/\/[^\\"]+)\\",\\"label\\":\\"([^\\"]+)\\",\\"quality\\":\\"([^\\"]*)\\"/g,
    /"url":"(https:\/\/[^"]+)","label":"([^"]+)","quality":"([^"]*)"/g,
  ];
  for (const regex of patterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      const url = match[1].replace(/\\\//g, "/");
      if (seen.has(url)) continue;
      seen.add(url);
      results.push({ url, label: match[2], quality: match[3] || "720p" });
    }
    if (results.length > 0) break;
  }
  return results;
}

/** Bungkus URL file Otakudesu lewat proxy same-origin agar Referer browser tidak ditolak. */
export function toProxiedMediaUrl(directUrl: string): string {
  return `/api/anime/media?url=${encodeURIComponent(directUrl)}`;
}

class OtakudesuAdapter implements StreamAdapter {
  name = "Otakudesu";
  priority = 1;
  private baseUrl = envBaseUrl("OTAKUDESU_BASE_URL", "https://otakudesu.digital");

  async search(title: string): Promise<SearchResult[]> {
    try {
      const html = await fetchText(`${this.baseUrl}/search?q=${encodeURIComponent(title)}`);
      return parseOtakudesuSearch(html).slice(0, 40);
    } catch {
      return [];
    }
  }

  async getEpisodes(slug: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await fetchText(`${this.baseUrl}/anime/${slug}`);
      const build = (numbers: number[]) =>
        numbers.map((episode) => ({ episode, url: `${this.baseUrl}/anime/${slug}/ep-${episode}` }));
      // Total episode ada di payload halaman (mis. \"episodes\":1180).
      const totalMatch = html.match(/\\?"episodes\\?"\s*:\s*(\d+)/);
      const total = totalMatch ? Number(totalMatch[1]) : 0;
      if (Number.isInteger(total) && total > 0 && total <= 5000) {
        return build(Array.from({ length: total }, (_, i) => i + 1));
      }
      const numbers = new Set<number>();
      const regex = /\/anime\/[a-z0-9-]+\/ep-(\d+)/gi;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(html)) !== null) {
        const num = Number(match[1]);
        if (Number.isInteger(num) && num > 0) numbers.add(num);
      }
      return build(Array.from(numbers).sort((a, b) => a - b));
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await fetchText(episodeUrl);
      const streams = parseOtakudesuStreams(html);
      const candidates: StreamCandidate[] = [];
      const seenUrls = new Set<string>();
      for (const stream of streams) {
        const direct = toOtakudesuDirectVideoUrl(stream.url);
        if (!direct || seenUrls.has(direct)) continue;
        seenUrls.add(direct);
        candidates.push({
          id: `otakudesu-${stream.label}-${stream.quality}`.replace(/\s+/g, "-").toLowerCase(),
          label: `Otakudesu ${stream.label} (${stream.quality})`,
          type: "mp4",
          url: toProxiedMediaUrl(direct),
          quality: stream.quality,
          isSubId: true,
          subtitles: [],
        });
      }
      return candidates.slice(0, 6);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 2: Samehadaku — MP4 langsung atau iframe embed
// ============================================================================

class SamehadakuAdapter implements StreamAdapter {
  name = "Samehadaku";
  priority = 2;
  private baseUrl = envBaseUrl("SAMEHADAKU_BASE_URL", "https://v1.samehadaku.si");

  async search(title: string): Promise<SearchResult[]> {
    try {
      const raw = await fetchText(
        `${this.baseUrl}/wp-json/wp/v2/anime?search=${encodeURIComponent(title)}&per_page=10`,
        { Accept: "application/json" }
      );
      const data = JSON.parse(raw) as Array<{
        link?: string;
        slug?: string;
        title?: { rendered?: string };
      }>;
      const results: SearchResult[] = [];
      for (const item of data) {
        const titleText = (item.title?.rendered ?? "").replace(/<[^>]+>/g, "").replace(/&#8211;/g, "-").trim();
        if (item.link && titleText) results.push({ id: item.link, title: titleText });
        else if (item.slug && titleText) results.push({ id: `${this.baseUrl}/anime/${item.slug}/`, title: titleText });
      }
      return results;
    } catch {
      return [];
    }
  }

  async getEpisodes(animeUrl: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await fetchText(animeUrl);
      const found = new Map<number, string>();
      const regex = /href="(https?:\/\/[^"/]+\/(?!batch\/)[^"]*-episode-(\d+)[^"/]*\/?)"/gi;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(html)) !== null) {
        const url = match[1];
        const episode = Number(match[2]);
        if (!Number.isInteger(episode) || episode <= 0) continue;
        if (url.includes("/batch/")) continue;
        if (!found.has(episode)) found.set(episode, url);
      }
      // Halaman anime Samehadaku hanya menampilkan 100 episode terakhir.
      // Untuk seri panjang, buat URL episode awal dari pola URL yang ada.
      if (found.size > 0) {
        const [firstNumber, firstUrl] = found.entries().next().value as [number, string];
        const maxEpisode = Math.max(...found.keys());
        if (maxEpisode > found.size && maxEpisode <= 5000 && firstNumber > 0) {
          const template = firstUrl.replace(/-episode-\d+/, "-episode-__EP__");
          if (template !== firstUrl) {
            for (let ep = 1; ep <= maxEpisode; ep++) {
              if (!found.has(ep)) found.set(ep, template.replace("__EP__", String(ep)));
            }
          }
        }
      }

      return Array.from(found.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([episode, url]) => ({ episode, url }));
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await fetchText(episodeUrl);
      const candidates: StreamCandidate[] = [];
      const seenMp4 = new Set<string>();
      const mp4Regex = /https?:\/\/[^"'&\s<>]+\.mp4(?:\?[^"'&\s<>]*)?/gi;
      let match: RegExpExecArray | null;
      while ((match = mp4Regex.exec(html)) !== null) {
        const url = match[0];
        if (seenMp4.has(url)) continue;
        seenMp4.add(url);
        const quality = /fullhd/i.test(url) ? "1080p" : /hd/i.test(url) ? "720p" : "480p";
        candidates.push({
          id: `samehadaku-mp4-${candidates.length}`,
          label: `Samehadaku MP4 (${quality})`,
          type: "mp4",
          url,
          quality,
          isSubId: true,
          subtitles: [],
        });
      }
      // Fallback: iframe embed (mis. Blogger/wibufile) jika tidak ada MP4 langsung.
      if (candidates.length === 0) {
        // Sebagian halaman menyimpan iframe dalam atribut data-embed yang di-escape.
        const decoded = html
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#0?39;/g, "'")
          .replace(/&amp;/g, "&");
        const iframeRegex = /<iframe[^>]+src="([^"]+)"/gi;
        while ((match = iframeRegex.exec(decoded)) !== null) {
          const url = match[1].trim();
          if (!/^https?:\/\//i.test(url)) continue;
          candidates.push({
            id: `samehadaku-embed-${candidates.length}`,
            label: "Samehadaku Embed",
            type: "embed",
            url,
            quality: "720p",
            isSubId: true,
            subtitles: [],
          });
          break;
        }
      }
      return candidates.slice(0, 4);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 3: Nimegami — MP4 langsung via stream-stor.berkasdrive.com
// ============================================================================

interface NimegamiIndexEntry {
  url: string;
  title: string;
}

interface NimegamiEpisode {
  episode: number;
  url: string;
}

const NIMEGAMI_SKIP_SEGMENTS = new Set([
  "anime",
  "movie",
  "genre",
  "anime-terbaik",
  "akun",
  "apk",
  "bookmark",
  "disclaimer",
  "history",
  "kontak",
  "login",
  "premium",
  "privacy-policy",
  "search",
  "sitemap",
  "dmca",
  "faq",
  "jadwal",
  "ongoing",
  "completed",
]);

const NIMEGAMI_QUALITY_RANK: Record<string, number> = {
  "720p": 4,
  "1080p": 3,
  "480p": 2,
  "360p": 1,
};

/** Ambil daftar URL anime dari sitemap Nimegami (judul diambil dari slug). */
export function parseNimegamiSitemap(xml: string, baseUrl: string): NimegamiIndexEntry[] {
  const entries: NimegamiIndexEntry[] = [];
  const seen = new Set<string>();
  const baseHost = new URL(baseUrl).hostname;
  const regex = /<loc>([^<]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    const loc = match[1].trim();
    let parsed: URL;
    try {
      parsed = new URL(loc);
    } catch {
      continue;
    }
    if (parsed.hostname !== baseHost) continue;
    const segment = decodeURIComponent(parsed.pathname.replace(/^\/+|\/+$/g, ""));
    if (!segment || segment.includes("/")) continue;
    const lower = segment.toLowerCase();
    if (NIMEGAMI_SKIP_SEGMENTS.has(lower)) continue;
    if (seen.has(segment)) continue;
    seen.add(segment);
    const clean = segment
      .replace(/-sub-indo(-\d+)?$/i, "")
      .replace(/-bd$/i, "")
      .replace(/-/g, " ")
      .trim();
    entries.push({ url: loc.endsWith("/") ? loc : `${loc}/`, title: clean || segment });
  }
  return entries;
}

/** Ambil semua playUrl episode dari halaman anime Nimegami. */
export function parseNimegamiEpisodes(html: string, pageUrl: string): NimegamiEpisode[] {
  const parsedPage = new URL(pageUrl);
  const origin = parsedPage.origin;
  const prefix = parsedPage.pathname.replace(/\/+$/, "");
  const best = new Map<number, { rank: number; url: string }>();
  const regex = /streaming\/(movie_\d+|\d+)\/(\d+p)\/([a-z0-9]+)\//gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const rawEpisode = match[1].toLowerCase();
    const episode = rawEpisode.startsWith("movie") ? 1 : Number(rawEpisode);
    if (!Number.isInteger(episode) || episode <= 0) continue;
    const quality = match[2].toLowerCase();
    const rank = NIMEGAMI_QUALITY_RANK[quality] ?? 0;
    const url = `${origin}${prefix}/streaming/${match[1]}/${match[2]}/${match[3]}/`;
    const current = best.get(episode);
    if (!current || rank > current.rank) best.set(episode, { rank, url });
  }
  return Array.from(best.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([episode, value]) => ({ episode, url: value.url }));
}

class NimegamiAdapter implements StreamAdapter {
  name = "Nimegami";
  priority = 3;
  private baseUrl = envBaseUrl("NIMEGAMI_BASE_URL", "https://nimegami.id");
  private indexCache: { entries: NimegamiIndexEntry[]; at: number } | null = null;
  private indexPromise: Promise<NimegamiIndexEntry[]> | null = null;
  private episodeCache = new Map<string, { episodes: NimegamiEpisode[]; at: number }>();

  private async getIndex(): Promise<NimegamiIndexEntry[]> {
    const now = Date.now();
    if (this.indexCache && now - this.indexCache.at < 6 * 60 * 60 * 1000) {
      return this.indexCache.entries;
    }
    if (!this.indexPromise) {
      this.indexPromise = fetchText(`${this.baseUrl}/sitemap.xml`, undefined, 15000)
        .then((xml) => {
          const entries = parseNimegamiSitemap(xml, this.baseUrl);
          if (entries.length > 0) this.indexCache = { entries, at: Date.now() };
          return entries;
        })
        .finally(() => {
          this.indexPromise = null;
        });
    }
    try {
      return await this.indexPromise;
    } catch {
      return this.indexCache?.entries ?? [];
    }
  }

  async search(title: string): Promise<SearchResult[]> {
    const entries = await this.getIndex();
    if (entries.length === 0) return [];
    return entries
      .map((entry) => ({ entry, score: titleSimilarity(title, entry.title) }))
      .filter((item) => item.score >= 0.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((item) => ({ id: item.entry.url, title: item.entry.title }));
  }

  async getEpisodes(animeUrl: string): Promise<NimegamiEpisode[]> {
    const cached = this.episodeCache.get(animeUrl);
    const now = Date.now();
    if (cached && now - cached.at < 3 * 60 * 60 * 1000) return cached.episodes;
    try {
      const html = await fetchText(animeUrl, undefined, 20000);
      const episodes = parseNimegamiEpisodes(html, animeUrl);
      if (episodes.length > 0) {
        if (this.episodeCache.size >= 100) {
          const oldestKey = this.episodeCache.keys().next().value;
          if (oldestKey) this.episodeCache.delete(oldestKey);
        }
        this.episodeCache.set(animeUrl, { episodes, at: now });
      }
      return episodes;
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await fetchText(episodeUrl, undefined, 15000);
      const match = html.match(/data-src="(https:\/\/[^"\s]+)"/i);
      if (!match) return [];
      const directUrl = match[1].replace(/&amp;/g, "&");
      const host = new URL(directUrl).hostname;
      const qualityMatch = html.match(/data-quality="(\d+p)"/i);
      const quality = qualityMatch ? qualityMatch[1] : "720p";
      if (/(^|\.)berkasdrive\.com$/i.test(host)) {
        return [
          {
            id: "nimegami-mp4",
            label: `Nimegami MP4 (${quality})`,
            type: "mp4",
            url: toProxiedMediaUrl(directUrl),
            quality,
            isSubId: true,
            subtitles: [],
          },
        ];
      }
      // Sebagian episode lama memakai player embed (bukan file MP4 langsung).
      if (/^https:\/\//i.test(directUrl)) {
        return [
          {
            id: "nimegami-embed",
            label: `Nimegami Embed (${quality})`,
            type: "embed",
            url: directUrl,
            quality,
            isSubId: true,
            subtitles: [],
          },
        ];
      }
      return [];
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Resolver utama
// ============================================================================

const adapters: StreamAdapter[] = [
  new OtakudesuAdapter(),
  new SamehadakuAdapter(),
  new NimegamiAdapter(),
].sort((a, b) => a.priority - b.priority);

const resolverCache = new Map<string, { data: StreamResolverResult; at: number }>();
const RESOLVER_CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 jam
const MAX_CACHE_ENTRIES = 500;

function getCacheKey(options: ResolverOptions): string {
  return `${normalizeTitle(options.title)}:${options.episode}:${options.malId ?? ""}:${options.animeId ?? ""}`;
}

function findAdapterByCode(code: string): StreamAdapter | undefined {
  const name =
    code === "O" ? "Otakudesu" : code === "S" ? "Samehadaku" : code === "N" ? "Nimegami" : "";
  return adapters.find((a) => a.name === name);
}

export async function resolveAnimeStream(options: ResolverOptions): Promise<StreamResolverResult> {
  const cacheKey = getCacheKey(options);
  const now = Date.now();
  const cached = resolverCache.get(cacheKey);
  if (cached && now - cached.at < RESOLVER_CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  function queryVariants(value: string): string[] {
    const variants = new Set<string>();
    const trimmed = value.trim();
    if (trimmed) variants.add(trimmed);
    // Hapus penanda musim/bagian.
    const noSeason = trimmed
      .replace(/\b(season|part|cour)\s*\d+\b/gi, "")
      .replace(/\b\d+(?:st|nd|rd|th)\s*season\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (noSeason && noSeason !== trimmed) variants.add(noSeason);
    // Hapus angka/roman di akhir.
    const noTrailing = trimmed.replace(/\s+(?:ii|iii|iv|v|vi|vii|viii|ix|x|\d{1,2})$/i, "").trim();
    if (noTrailing && noTrailing !== trimmed) variants.add(noTrailing);
    // Coba 3 kata pertama untuk judul panjang.
    const words = trimmed.split(/\s+/).filter((w) => w.length > 2);
    if (words.length > 3) variants.add(words.slice(0, 3).join(" "));
    return Array.from(variants);
  }

  const queryTitles = Array.from(
    new Set(
      [options.title, ...(options.titles ?? [])]
        .flatMap((t) => queryVariants(t))
        .map((t) => t.trim())
        .filter(Boolean)
    )
  );

  let allCandidates: StreamCandidate[] = [];
  let matchedTitle: string | undefined;
  let sourceName: string | undefined;
  let episodeNumbers: number[] = [];

  // Jalur utama untuk judul terverifikasi: langsung ke halaman sumber yang
  // sudah diuji mengembalikan stream.
  const verified = options.animeId ? VERIFIED_SOURCE_MAP[options.animeId] : undefined;
  if (verified) {
    const sep = verified.indexOf("|");
    const adapter = findAdapterByCode(verified.slice(0, sep));
    const url = verified.slice(sep + 1);
    if (adapter) {
      try {
        const episodes = await adapter.getEpisodes(url);
        const targetEpisode = episodes.find((e) => e.episode === options.episode);
        if (targetEpisode) {
          const streams = await adapter.resolveStreams(targetEpisode.url);
          if (streams.length > 0) {
            allCandidates = streams;
            matchedTitle = options.title;
            sourceName = adapter.name;
            episodeNumbers = episodes.map((e) => e.episode);
          }
        }
      } catch {
        // Abaikan; lanjut ke pencocokan judul di bawah.
      }
    }
  }

  // Jalur cepat: cocokkan judul ke indeks sumber (berisi URL halaman anime)
  // agar resolve tidak bergantung pada endpoint pencarian yang sering gagal.
  if (allCandidates.length === 0) {
    try {
      const { getSourceTitleIndex, matchSourceTitle } = await import("./catalog-index");
      const index = await getSourceTitleIndex();
      const match = matchSourceTitle(queryTitles, index);
      if (match) {
        const adapter = adapters.find((a) => a.name === match.source);
        if (adapter) {
          const episodes = await adapter.getEpisodes(match.id);
          const targetEpisode = episodes.find((e) => e.episode === options.episode);
          if (targetEpisode) {
            const streams = await adapter.resolveStreams(targetEpisode.url);
            if (streams.length > 0) {
              allCandidates = streams;
              matchedTitle = match.title;
              sourceName = adapter.name;
              episodeNumbers = episodes.map((e) => e.episode);
            }
          }
        }
      }
    } catch {
      // Abaikan; lanjut ke pencarian langsung di bawah.
    }
  }

  if (allCandidates.length === 0) {
    for (const adapter of adapters) {
      let best: { score: number; result: SearchResult; query: string } | null = null;
      for (const title of queryTitles) {
        const results = await adapter.search(title);
        const candidate = pickBestMatch([title], results);
        if (candidate && (!best || candidate.score > best.score)) best = candidate;
        if (best && best.score >= MATCH_GOOD_ENOUGH) break;
      }
      if (!best || best.score < MATCH_THRESHOLD) continue;

      const episodes = await adapter.getEpisodes(best.result.id);
      const targetEpisode = episodes.find((e) => e.episode === options.episode);
      if (!targetEpisode) continue;

      const streams = await adapter.resolveStreams(targetEpisode.url);
      if (streams.length === 0) continue;

      allCandidates = streams;
      matchedTitle = best.result.title;
      sourceName = adapter.name;
      episodeNumbers = episodes.map((e) => e.episode);
      break;
    }
  }

  const typePriority: Record<StreamType, number> = {
    mp4: 0,
    hls: 1,
    archive: 2,
    proxy: 3,
    youtube: 4,
    embed: 5,
  };
  allCandidates.sort((a, b) => typePriority[a.type] - typePriority[b.type]);

  const seen = new Set<string>();
  const uniqueCandidates = allCandidates.filter((c) => {
    if (seen.has(c.url)) return false;
    seen.add(c.url);
    return true;
  });

  const result: StreamResolverResult = {
    sources: uniqueCandidates,
    cached: false,
    checkedAt: new Date().toISOString(),
    episodes: episodeNumbers,
    matchedTitle,
    source: sourceName,
  };

  // Jangan cache hasil kosong: error sumber bisa sementara, pengguna bisa coba lagi.
  if (uniqueCandidates.length > 0) {
    if (resolverCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = resolverCache.keys().next().value;
      if (oldestKey) resolverCache.delete(oldestKey);
    }
    resolverCache.set(cacheKey, { data: result, at: now });
  }

  return result;
}
