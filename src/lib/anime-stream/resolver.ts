/**
 * AnimeHub Stream Resolver — adapter untuk sumber anime Sub Indo yang aktif.
 *
 * Sumber utama:
 * 1. Otakudesu (otakudesu.digital) — MP4 langsung (lewat proxy /api/anime/media).
 * 2. Samehadaku (samehadaku.casa) — MP4 langsung (wibufile) atau iframe embed
 *    (Blogger) jika MP4 tidak tersedia.
 * 3. Nimegami (nimegami.id) — MP4 langsung (stream-stor.berkasdrive.com) lewat
 *    proxy; melengkapi judul/movie yang tidak ada di Otakudesu/Samehadaku.
 * 4. Miruro (api.hiyori.tv) — HLS/embed berbasis AniList ID.
 * 5. AniPm (ani.pm) — embed berbasis AniList/MAL ID.
 * 6. MegaPlay (megaplay.buzz) — embed berbasis AniList/MAL ID.
 *
 * Pencocokan judul memakai skor kemiripan; title, titleEnglish, dan synonyms
 * dari AniList semuanya dicoba agar peluang kecocokan lebih tinggi.
 */

import type {
  StreamAdapter,
  StreamCandidate,
  SubtitleTrack,
  StreamResolverResult,
  ResolverOptions,
  StreamType,
} from "./types";
import { VERIFIED_SOURCE_MAP } from "./verified-sources";
import {
  normalizeSeasonMarker,
  normalizeTitleKey,
  titleSimilarity as scoreTitleSimilarity,
} from "./title-normalizer";
import { canPlay } from "./match-gate";
import { getBlockedSources } from "./source-blocks";
import { queuedFetch } from "./request-queue";
import { RuleBasedAdapter } from "./rule-adapter";
import {
  nimegamiQualityFromUrl,
  parseNimegamiMediaUrl,
  parseNimegamiPlayLinks,
} from "./nimegami-parse";
import {
  buildArchiveDownloadUrl,
  buildArchiveSearchQuery,
  episodeNumberFromArchiveTitle,
  findArchiveSubtitles,
  groupArchiveDocs,
  normalizeArchiveKey,
  pickArchiveVideoFiles,
  qualityFromArchiveName,
  seriesTitleFromArchiveTitle,
  type ArchiveDoc,
  type ArchiveFile,
  type ArchiveSeriesGroup,
} from "./archive-parse";
import {
  ANIME_SOURCE_CONFIG,
  buildEmbedUrlFromTemplate,
  buildSourceAdapterPlans,
  findSourceByCode,
  formatSourceId,
  getEnabledSources,
  resolveSourceBaseUrl,
  type AnimeSourceConfig,
  type SourceAdapterKind,
  type SourceRules,
} from "./sources-config";
import {
  hydrateSourceHealth,
  isSourceDisabled,
  recordSourceFailure,
  recordSourceSuccess,
  probeStream,
} from "./source-health";
import { normalizeSubtitles } from "./subtitles";

// ============================================================================
// Helper
// ============================================================================

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const FETCH_TIMEOUT_MS = 9000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
const MATCH_THRESHOLD = 0.70;
const MATCH_GOOD_ENOUGH = 0.92;
const MATCH_ACCEPT_SCORE = 0.85;
const VERIFIED_MATCH_SCORE = 0.9;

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
  const res = await queuedFetch(
    url,
    {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        ...(headers ?? {}),
      },
      redirect: "follow",
    },
    { timeoutMs, retries: 2 }
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil ${url}`);
  }
  return res.text();
}

/** Ambil judul dari slug URL sumber terverifikasi. */
export function titleFromVerifiedUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const slug = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? "");
    return slug
      .replace(/-sub-indo.*$/i, "")
      .replace(/-bd$/i, "")
      .replace(/-/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return "";
  }
}

function qualityToResolution(quality?: string): number | undefined {
  if (!quality) return undefined;
  const match = quality.match(/(\d{3,4})p/i);
  return match ? Number(match[1]) : undefined;
}

function inferServerGroup(label?: string): string | undefined {
  if (!label) return undefined;
  const first = label.trim().split(/\s+/)[0];
  return first || undefined;
}

/**
 * Normalisasi judul untuk pencocokan: huruf kecil, aksen dibuang, hanya a-z
 * dan 0-9. Contoh: "Übel Blatt" menjadi "ubel blatt".
 * Logikanya ada di title-normalizer agar bisa diuji tanpa memuat resolver.
 */
export const normalizeTitle = normalizeTitleKey;

/** Skor kemiripan judul (0..1). Diekspor untuk pemakaian lain dan pengujian. */
export const titleSimilarity = scoreTitleSimilarity;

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
  // Sumber sering menulis musim sebagai "s2" di akhir judul.
  const shortSeason = normalized.match(/\bs(\d{1,2})$/);
  if (shortSeason) return `season:${shortSeason[1]}`;
  // Angka 1-2 digit di akhir bisa jadi nomor musim/bagian; 4 digit (tahun) diabaikan.
  const trailing = normalized.match(/\b(\d{1,2})$/);
  if (trailing) return `num:${trailing[1]}`;
  return "";
}

/**
 * Tanda baca khusus/non-ASCII pada judul, mis. "!!", ":", "Ω", atau tanda
 * musim. Dipakai untuk menolak kecocokan yang hanya sama setelah tanda baca
 * dihapus (mis. "K-ON!" vs "K-ON!!", "Working!!" vs "Working!!!").
 */
export function titleMarkerSignature(value: string): string {
  const matches = value.match(/[^\x20-\x7E]|[!?:;+@#*~^%$=<>|]/g) ?? [];
  return matches.join("");
}

/**
 * Validasi musim/bagian untuk sumber yang dicocokkan lewat judul (bukan ID).
 * Bila salah satu judul yang diminta punya penanda musim, kandidat juga wajib
 * punya penanda musim yang sama. Ini mencegah Season 2 jatuh ke Season 1.
 */
function isSeasonCompatibleTitles(requestedTitles: string[], candidateTitle: string): boolean {
  const requestedSigs = new Set(
    requestedTitles
      .map((title) => seasonSignature(normalizeTitle(title)))
      .filter((sig): sig is string => Boolean(sig))
  );
  const candidateSig = seasonSignature(normalizeTitle(candidateTitle));
  if (requestedSigs.size > 0) {
    return candidateSig !== "" && requestedSigs.has(candidateSig);
  }
  return candidateSig === "";
}

function isTitleCandidateCompatible(requestedTitles: string[], candidateTitle: string): boolean {
  if (!isSeasonCompatibleTitles(requestedTitles, candidateTitle)) return false;
  const candidateMarkers = titleMarkerSignature(candidateTitle);
  return requestedTitles.some((title) => titleMarkerSignature(title) === candidateMarkers);
}

/**
 * Judul utama yang sama setelah normalisasi dimiliki lebih dari satu ID AniList
 * (mis. remake, OVA, atau sekuel dengan tanda baca berbeda). Sumber berbasis
 * judul saja tidak aman untuk judul seperti ini; hanya sumber terverifikasi dan
 * sumber berbasis ID yang dipakai.
 */
const AMBIGUOUS_PRIMARY_TITLES = (() => {
  const counts = new Map<string, number>();
  for (const value of Object.values(VERIFIED_SOURCE_MAP)) {
    const stored = value.split("|")[2]?.trim();
    if (!stored) continue;
    const key = normalizeTitle(stored);
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return new Set(
    Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([key]) => key)
  );
})();

/** Tolak URL stream yang rusak (mis. hasil parsing berisi kutip/backslash). */
function isValidStreamUrl(url: string): boolean {
  if (!url || /[\\"'<>\s]/.test(url)) return false;
  // Tolak URL yang masih berisi placeholder template, mis. {sub}.
  if (/\{(?:sub|dub|episode|id)\}/i.test(url)) return false;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (!parsed.hostname.includes(".")) return false;
    // Tolak URL proxy rusak yang menempelkan URL lain di path
    // (mis. https://host/https://sumber-lain/... yang berujung 502).
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;
    if (/https?:\/\//i.test(pathAndQuery) || /https?%3a%2f%2f/i.test(pathAndQuery)) return false;
    return true;
  } catch {
    return false;
  }
}

function pickBestMatch(
  queryTitles: string[],
  results: SearchResult[]
): { score: number; result: SearchResult; query: string } | null {
  let best: { score: number; result: SearchResult; query: string } | null = null;
  for (const query of queryTitles) {
    const querySig = seasonSignature(normalizeTitle(query));
    for (const result of results) {
      // Samakan penanda musim lebih dulu agar "S2" dan "Season 2" dihitung cocok.
      let score = titleSimilarity(
        normalizeSeasonMarker(query),
        normalizeSeasonMarker(result.title)
      );
      const resultSig = seasonSignature(normalizeTitle(result.title));
      // Judul dengan musim/bagian berbeda adalah anime yang berbeda.
      // Tanpa penanda musim dianggap musim 1, jadi "X" dan "X s1" tetap cocok.
      // Jika salah satu tidak memiliki penanda musim, penalti lebih ringan.
      const seasonOneMismatch =
        (querySig === "" && resultSig === "season:1") ||
        (resultSig === "" && querySig === "season:1");
      if (querySig !== resultSig && !seasonOneMismatch) {
        score *= querySig === "" || resultSig === "" ? 0.8 : 0.3;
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
    const match = parsed.pathname.match(/\/e\/(v1\.[^/]+)/);
    if (!match) return null;
    // Host bisa otakudesu.digital atau CDN (mis. moldocloud.com); gunakan origin yang sama.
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

/** Nama, prioritas, dan base URL adapter selalu berasal dari konfigurasi sumber. */
export interface AdapterIdentity {
  name?: string;
  priority?: number;
  baseUrl?: string;
}

class OtakudesuAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "Otakudesu";
    this.priority = source.priority ?? 1;
    this.baseUrl = source.baseUrl ?? envBaseUrl("OTAKUDESU_BASE_URL", "https://otakudesu.digital");
  }

  async search(title: string): Promise<SearchResult[]> {
    try {
      const html = await fetchText(`${this.baseUrl}/search?q=${encodeURIComponent(title)}`);
      return parseOtakudesuSearch(html).slice(0, 40);
    } catch {
      return [];
    }
  }

  async getEpisodes(input: string): Promise<{ episode: number; url: string }[]> {
    // Terima slug atau URL penuh (peta sumber terverifikasi menyimpan URL).
    let slug = input;
    try {
      const parsed = new URL(input);
      const match = parsed.pathname.match(/\/anime\/([^/]+)/);
      if (match) slug = decodeURIComponent(match[1]);
    } catch {
      // input sudah slug biasa.
    }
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
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "Samehadaku";
    this.priority = source.priority ?? 2;
    this.baseUrl = source.baseUrl ?? envBaseUrl("SAMEHADAKU_BASE_URL", "https://samehadaku.casa");
  }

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
  // Layout terbaru: satu objek JSON per tautan. `playUrl` menunjuk halaman
  // pemutar Nimegami sendiri dan `episode` berisi nomor episodenya.
  // Prioritas tertinggi: halaman pemutar Nimegami sendiri (sudah teruji
  // memutar file moldocloud). Nilai rank lama (<=5) tetap dipakai di bawah.
  for (const link of parseNimegamiPlayLinks(html, pageUrl)) {
    best.set(link.episode, {
      rank: 10 + (NIMEGAMI_QUALITY_RANK[link.quality] ?? 1),
      url: link.url,
    });
  }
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
  // Layout baru: semua episode ada di payload RSC sebagai link HiAnime.
  const playRegex =
    /\\"playUrl\\":\\"((?:[^"\\\\]|\\.)+?)\\"[^{}]*?\\"kind\\":\\"episode\\"[^{}]*?\\"episode\\":(\d+)/g;
  while ((match = playRegex.exec(html)) !== null) {
    const episode = Number(match[2]);
    if (!Number.isInteger(episode) || episode <= 0) continue;
    const playUrl = match[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/");
    if (!/^https?:\/\//i.test(playUrl)) continue;
    const current = best.get(episode);
    if (!current || 5 > current.rank) {
      best.set(episode, {
        rank: 5,
        url: `nimegami://play?url=${encodeURIComponent(playUrl)}`,
      });
    }
  }
  // Lengkapi episode yang tidak punya link di payload (mis. episode 3, 5, 9, 11).
  // Hanya celah di antara episode yang sudah ada yang diisi, dan hanya bila
  // offset ID episode HiAnime terhadap nomor episode konsisten dalam kelompoknya.
  const groups = new Map<number, { template: string; episodes: number[] }>();
  for (const [episode, value] of best.entries()) {
    if (!value.url.startsWith("nimegami://")) continue;
    const raw = new URL(value.url).searchParams.get("url");
    if (!raw) continue;
    const playUrl = new URL(raw);
    const sourceEpisodeId = Number(playUrl.searchParams.get("episode"));
    if (!Number.isInteger(sourceEpisodeId) || sourceEpisodeId <= 0) continue;
    const offset = sourceEpisodeId - episode;
    if (offset < 0) continue;
    const group = groups.get(offset) ?? { template: raw, episodes: [] };
    group.episodes.push(episode);
    groups.set(offset, group);
  }
  for (const [offset, group] of groups) {
    if (group.episodes.length < 2) continue;
    const sorted = group.episodes.slice().sort((a, b) => a - b);
    const minEpisode = sorted[0];
    const maxEpisode = sorted[sorted.length - 1];
    for (let episode = minEpisode + 1; episode < maxEpisode; episode++) {
      if (best.has(episode)) continue;
      const playUrl = new URL(group.template);
      playUrl.searchParams.set("episode", String(offset + episode));
      best.set(episode, {
        rank: NIMEGAMI_QUALITY_RANK["720p"] ?? 4,
        url: `nimegami://play?url=${encodeURIComponent(playUrl.toString())}&want=${episode}`,
      });
    }
  }
  return Array.from(best.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([episode, value]) => ({ episode, url: value.url }));
}

class NimegamiAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "Nimegami";
    this.priority = source.priority ?? 3;
    this.baseUrl = source.baseUrl ?? envBaseUrl("NIMEGAMI_BASE_URL", "https://nimegami.id");
  }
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
      // Halaman bisa >7 MB dan lambat. Tugas tetap berjalan di latar belakang
      // setelah batas waktu resolver; hasilnya masuk cache untuk permintaan
      // berikutnya.
      const html = await fetchText(animeUrl, undefined, 25000);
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

  private async resolvePlayUrlDirect(
    episodeUrl: string,
    playUrlRaw: string,
    quality: string
  ): Promise<StreamCandidate | null> {
    try {
      const internal = new URL(episodeUrl);
      const want = Number(internal.searchParams.get("want"));
      const playUrl = new URL(playUrlRaw);
      const animeId = playUrl.searchParams.get("anime");
      const episodeId = Number(playUrl.searchParams.get("episode"));
      if (!animeId) return null;
      const apiRaw = await fetchText(
        `${playUrl.origin}/api/anime/${encodeURIComponent(animeId)}`,
        { Accept: "application/json" },
        9000
      );
      const anime = JSON.parse(apiRaw) as {
        episodes?: Array<{
          id?: number;
          label?: string;
          versions?: Array<{ key?: string; audio?: string }>;
        }>;
      };
      const episodes = Array.isArray(anime.episodes) ? anime.episodes : [];
      const versionKey = (item: (typeof episodes)[number]): string => {
        const versions = Array.isArray(item.versions) ? item.versions : [];
        const picked = versions.find((v) => v.audio === "sub") ?? versions[0];
        return picked?.key ?? "";
      };
      let target = episodes.find((item) => Number(item.id) === episodeId);
      if (!target && Number.isInteger(want) && want > 0) {
        target = episodes.find((item) => item.label === String(want));
      }
      let key = target ? versionKey(target) : "";
      if (!key && Number.isInteger(want) && want > 0) {
        // Episode celah tidak ada di katalog HiAnime, tetapi file MP4-nya ada.
        // Turunkan key dari episode lain dengan pola Ep_0004/File_Ep_0004.
        for (const item of episodes) {
          const baseKey = versionKey(item);
          const folder = baseKey.match(/\/Ep_(\d+)\//);
          if (!folder) continue;
          const baseId = Number(folder[1]);
          if (!Number.isInteger(baseId) || String(baseId) !== String(item.label)) continue;
          const padded = String(want).padStart(folder[1].length, "0");
          key = baseKey
            .replace(`/Ep_${folder[1]}/`, `/Ep_${padded}/`)
            .replace(`_Ep_${folder[1]}_`, `_Ep_${padded}_`);
          if (key !== baseKey) break;
        }
      }
      if (!key) return null;
      const mediaUrl = `${playUrl.origin}/media/${key
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;
      const probe = await fetch(mediaUrl, {
        headers: { "User-Agent": USER_AGENT, Range: "bytes=0-1023" },
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
      });
      const ok = probe.ok || probe.status === 206;
      if (probe.body) await probe.body.cancel().catch(() => undefined);
      if (!ok) return null;
      return {
        id: "nimegami-mp4",
        label: `Nimegami MP4 (${quality})`,
        type: "mp4",
        url: toProxiedMediaUrl(mediaUrl),
        quality,
        isSubId: true,
        subtitles: [],
      };
    } catch {
      return null;
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    if (/^nimegami:\/\//i.test(episodeUrl)) {
      const url = new URL(episodeUrl).searchParams.get("url");
      if (!url || !/^https?:\/\//i.test(url)) return [];
      const qualityMatch = url.match(/[?&]quality=(\d+)/i) ?? url.match(/\/(\d{3,4})p\//i);
      const quality = qualityMatch ? `${qualityMatch[1]}p` : "720p";
      const embed: StreamCandidate = {
        id: "nimegami-embed",
        label: `Nimegami Embed (${quality})`,
        type: "embed",
        url,
        quality,
        isSubId: true,
        subtitles: [],
      };
      const direct = await this.resolvePlayUrlDirect(episodeUrl, url, quality);
      return direct ? [direct] : [embed];
    }
    // Halaman pemutar Nimegami kadang lambat (belasan detik). Coba ambil file
    // langsung dengan batas pendek; bila lewat batas, pakai halaman pemutar
    // sebagai embed agar browser pengguna yang memuatnya.
    const embedCandidate: StreamCandidate = {
      id: "nimegami-embed",
      label: "Nimegami Embed (page)",
      type: "embed",
      url: episodeUrl,
      quality: "720p",
      isSubId: true,
      hasAds: true,
      subtitles: [],
    };
    try {
      const html = await fetchText(episodeUrl, undefined, 3500);
      const directUrl = parseNimegamiMediaUrl(html);
      // Tanpa `data-src` berarti file episode belum tersedia di Nimegami.
      if (!directUrl) return [embedCandidate];
      const quality =
        nimegamiQualityFromUrl(directUrl) ??
        html.match(/data-quality="(\d+p)"/i)?.[1] ??
        "720p";
      const isDirectMedia =
        /\.mp4(?:\?|$)/i.test(directUrl) ||
        /(^|\.)(moldocloud|berkasdrive)\.com$/i.test(new URL(directUrl).hostname) ||
        /\/download\//i.test(directUrl);
      if (isDirectMedia) {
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
      // Halaman terlalu lambat atau gagal: tetap beri halaman pemutar sebagai embed.
      return [embedCandidate];
    }
  }
}

// ============================================================================
// Adapter 4: Anivexa (bashapi.tech) — aggregator berbasis AniList ID
// ============================================================================

interface AnivexaEpisodeItem {
  id: string;
  number: number;
  audio?: string;
}

interface AnivexaStreamItem {
  url: string;
  type?: string;
  server?: string;
  embed?: string;
  key?: string;
  playlist_key?: string;
  subtitles?: Array<{ url: string; language?: string; label?: string }>;
}

class AnivexaAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "Anivexa";
    this.priority = source.priority ?? 0;
    this.baseUrl = source.baseUrl ?? envBaseUrl("ANIVEXA_BASE_URL", "https://bashapi.tech");
  }

  async search(title: string): Promise<SearchResult[]> {
    try {
      const query =
        "query($search:String){Page(perPage:8){media(search:$search,type:ANIME){id title{romaji english native}synonyms}}}";
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables: { search: title } }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        data?: {
          Page?: {
            media?: Array<{
              id: number;
              title?: { romaji?: string; english?: string; native?: string };
              synonyms?: string[];
            }>;
          };
        };
      };
      const media = data.data?.Page?.media ?? [];
      return media
        .map((m) => {
          const variants = [
            m.title?.romaji,
            m.title?.english,
            ...(m.synonyms ?? []),
          ].filter((v): v is string => Boolean(v));
          // Pilih bentuk judul yang paling mirip dengan query agar validasi lolos.
          let bestTitle = variants[0] || title;
          let bestScore = -1;
          for (const v of variants) {
            const s = titleSimilarity(title, v);
            if (s > bestScore) {
              bestScore = s;
              bestTitle = v;
            }
          }
          return { id: String(m.id), title: bestTitle };
        })
        .filter((m) => m.id && m.title);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    try {
      const raw = await fetchText(
        `${this.baseUrl}/episodes/reanime/${encodeURIComponent(animeId)}?map=false`,
        { Accept: "application/json" },
        FETCH_TIMEOUT_MS
      );
      const data = JSON.parse(raw) as {
        reanime?: { episodes?: { sub?: AnivexaEpisodeItem[]; dub?: AnivexaEpisodeItem[] } };
      };
      const sub = data.reanime?.episodes?.sub ?? [];
      const dub = data.reanime?.episodes?.dub ?? [];
      const list = sub.length > 0 ? sub : dub;
      const seen = new Set<number>();
      const result: { episode: number; url: string }[] = [];
      for (const ep of list) {
        const num = Number(ep.number);
        if (!Number.isInteger(num) || num <= 0 || seen.has(num)) continue;
        seen.add(num);
        result.push({ episode: num, url: `${this.baseUrl}/${ep.id}` });
      }
      return result.sort((a, b) => a.episode - b.episode);
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const raw = await fetchText(episodeUrl, { Accept: "application/json" }, FETCH_TIMEOUT_MS);
      const data = JSON.parse(raw) as { streams?: AnivexaStreamItem[] };
      const streams = data.streams ?? [];
      const candidates: StreamCandidate[] = [];
      const seen = new Set<string>();
      for (const stream of streams) {
        const key = stream.key || stream.playlist_key || "";
        const proxied = `/api/anime/flix?url=${encodeURIComponent(stream.url)}&key=${encodeURIComponent(key)}`;
        if (seen.has(proxied)) continue;
        seen.add(proxied);
        const langSubs = normalizeSubtitles(
          (stream.subtitles ?? []).map((s) => ({
            label: s.label || s.language || "Subtitle",
            url: s.url,
            lang: /indones/i.test(s.language || s.label || "") ? ("id" as const) : ("en" as const),
          }))
        );
        candidates.push({
          id: `anivexa-${stream.server || "stream"}-${candidates.length}`.replace(/\s+/g, "-").toLowerCase(),
          label: `${stream.server || "Anivexa"} (hls)`,
          type: "hls",
          url: proxied,
          quality: undefined,
          isSubId: true,
          hasAds: false,
          resolution: undefined,
          serverGroup: stream.server || "Anivexa",
          subtitles: langSubs,
        });
      }
      return candidates.slice(0, 8);
    } catch {
      return [];
    }
  }
}


// ============================================================================
// Adapter 5: AnimeDoc (api.animedoc.cloud) — katalog + media sources berbasis API key
// ============================================================================

interface AnimeDocDownload {
  id?: string;
  url?: string;
  resolution?: number;
  vipLocked?: boolean;
}

interface AnimeDocCaption {
  id?: string;
  url?: string;
  lan?: string;
  lanName?: string;
}

class AnimeDocAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private apiKey = (
    process.env.ANIMEDOC_API_KEY ||
    process.env.ANIME_DOC_API_KEY ||
    process.env.ANIMEDOC_KEY ||
    ""
  ).trim();
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "AnimeDoc";
    this.priority = source.priority ?? 0;
    this.baseUrl = source.baseUrl ?? envBaseUrl("ANIMEDOC_BASE_URL", "https://api.animedoc.cloud");
  }

  private hasKey(): boolean {
    return this.apiKey.length > 0;
  }

  async search(title: string): Promise<SearchResult[]> {
    if (!this.hasKey()) return [];
    try {
      const res = await fetch(`${this.baseUrl}/api/v2/anime/search/`, {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "X-API-Key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ keyword: title, page: 1, perPage: 15, subjectType: 0 }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        data?: {
          items?: Array<{
            subjectId?: string;
            detailPath?: string;
            title?: string;
            hasResource?: boolean;
          }>;
        };
      };
      const items = data.data?.items ?? [];
      const results: SearchResult[] = [];
      for (const item of items) {
        if (!item.subjectId || !item.detailPath || !item.title) continue;
        if (item.hasResource === false) continue;
        results.push({ id: `${item.subjectId}::${item.detailPath}`, title: item.title });
      }
      return results.slice(0, 20);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    if (!this.hasKey()) return [];
    const [subjectId, detailPath] = animeId.split("::");
    if (!subjectId || !detailPath) return [];
    try {
      const params = new URLSearchParams({ detailPath });
      const raw = await fetchText(
        `${this.baseUrl}/api/v2/anime/detail/?${params.toString()}`,
        { "X-API-Key": this.apiKey },
        FETCH_TIMEOUT_MS
      );
      const data = JSON.parse(raw) as {
        data?: { resource?: { seasons?: Array<{ se?: number; maxEp?: number }> } };
      };
      const seasons = data.data?.resource?.seasons ?? [];
      const result: { episode: number; url: string }[] = [];
      const seen = new Set<string>();
      for (const season of seasons) {
        const se = Number(season.se ?? 0);
        const maxEp = Number(season.maxEp ?? 0);
        if (maxEp > 0) {
          for (let ep = 1; ep <= maxEp && ep <= 5000; ep++) {
            const key = `${se}:${ep}`;
            if (seen.has(key)) continue;
            seen.add(key);
            result.push({ episode: ep, url: `${subjectId}::${detailPath}::${se}::${ep}` });
          }
        } else {
          const key = `${se}:0`;
          if (!seen.has(key)) {
            seen.add(key);
            result.push({ episode: 1, url: `${subjectId}::${detailPath}::${se}::0` });
          }
        }
      }
      if (result.length === 0) {
        result.push({ episode: 1, url: `${subjectId}::${detailPath}::1::1` });
      }
      return result;
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    if (!this.hasKey()) return [];
    const parts = episodeUrl.split("::");
    if (parts.length < 4) return [];
    const [subjectId, detailPath, seStr, epStr] = parts;
    const se = Number(seStr);
    const ep = Number(epStr);
    if (!Number.isFinite(se) || !Number.isFinite(ep)) return [];
    try {
      const params = new URLSearchParams({
        subjectId,
        detailPath,
        se: String(se),
        ep: String(ep),
      });
      const raw = await fetchText(
        `${this.baseUrl}/api/v2/anime/media-sources/?${params.toString()}`,
        { "X-API-Key": this.apiKey },
        FETCH_TIMEOUT_MS
      );
      const data = JSON.parse(raw) as {
        data?: {
          downloads?: AnimeDocDownload[];
          captions?: AnimeDocCaption[];
          playable?: boolean;
        };
      };
      if (data.data?.playable === false) return [];
      const downloads = data.data?.downloads ?? [];
      const captions = data.data?.captions ?? [];
      const subtitles = normalizeSubtitles(
        captions
          .filter((c): c is AnimeDocCaption & { url: string } => Boolean(c.url))
          .map((c) => ({
            label: c.lanName || c.lan || "Subtitle",
            url: c.url,
            lang: /indones/i.test(c.lanName || c.lan || "") ? ("id" as const) : ("en" as const),
          }))
      );
      const candidates: StreamCandidate[] = [];
      const seen = new Set<string>();
      for (const dl of downloads) {
        if (!dl.url || dl.vipLocked) continue;
        if (seen.has(dl.url)) continue;
        seen.add(dl.url);
        const resolution = typeof dl.resolution === "number" ? dl.resolution : undefined;
        const quality = resolution ? `${resolution}p` : "720p";
        candidates.push({
          id: `animedoc-${dl.id || candidates.length}`.replace(/\s+/g, "-").toLowerCase(),
          label: `AnimeDoc MP4 (${quality})`,
          type: "mp4",
          url: `/api/anime/animedoc?url=${encodeURIComponent(dl.url)}`,
          quality,
          isSubId: true,
          hasAds: false,
          resolution,
          serverGroup: "AnimeDoc",
          subtitles,
        });
      }
      return candidates.slice(0, 8);
    } catch {
      return [];
    }
  }
}

// ============================================================================

class MiruroAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "Miruro";
    this.priority = source.priority ?? 4;
    this.baseUrl = source.baseUrl ?? envBaseUrl("MIRURO_BASE_URL", "https://api.hiyori.tv");
  }
  private searchCache = new Map<string, { data: { id: string; title: string }[]; at: number }>();
  private episodeCache = new Map<string, { episodes: { episode: number; url: string }[]; at: number }>();
  private textCache = new Map<string, { text: string; at: number }>();
  private inFlight = new Map<string, Promise<string>>();
  private failureCache = new Map<string, number>();
  // Batas paralel dan laju request ke Miruro. Request yang lambat atau kena 429
  // tidak menahan request lain di antrean.
  private activeRequests = 0;
  private slotWaiters: Array<() => void> = [];
  private nextStartAt = 0;
  private cooldownUntil = 0;
  private static readonly MAX_PARALLEL = 4;
  private static readonly MIN_START_INTERVAL_MS = 250;
  private static readonly REQUEST_TIMEOUT_MS = 4000;

  private cacheTtlFor(url: string): number {
    return url.includes("/search") || url.includes("/episodes/")
      ? 3 * 60 * 60 * 1000
      : 30 * 60 * 1000;
  }

  private async requestText(url: string): Promise<string> {
    const cached = this.textCache.get(url);
    if (cached && Date.now() - cached.at < this.cacheTtlFor(url)) {
      return cached.text;
    }

    const failedUntil = this.failureCache.get(url);
    if (failedUntil && failedUntil > Date.now()) {
      throw new Error("Miruro request sedang dibatasi");
    }

    const existing = this.inFlight.get(url);
    if (existing) return existing;

    const task = this.enqueueRequest(url)
      .then((text) => {
        this.failureCache.delete(url);
        this.textCache.delete(url);
        this.textCache.set(url, { text, at: Date.now() });
        if (this.textCache.size > 300) {
          const oldest = this.textCache.keys().next().value;
          if (oldest) this.textCache.delete(oldest);
        }
        return text;
      })
      .catch((error) => {
        const rateLimited = String(error?.message || "").includes("429");
        this.failureCache.set(url, Date.now() + (rateLimited ? 5_000 : 30_000));
        throw error;
      })
      .finally(() => {
        this.inFlight.delete(url);
      });

    this.inFlight.set(url, task);
    return task;
  }

  private enqueueRequest(url: string): Promise<string> {
    return this.fetchWithRetry(url);
  }

  /** Ambil satu slot paralel, lalu jaga jeda laju dan cooldown 429 sebelum mulai. */
  private async acquireSlot(): Promise<void> {
    while (this.activeRequests >= MiruroAdapter.MAX_PARALLEL) {
      await new Promise<void>((resolve) => this.slotWaiters.push(resolve));
    }
    this.activeRequests++;
    const now = Date.now();
    const readyAt = Math.max(this.nextStartAt, this.cooldownUntil);
    this.nextStartAt = Math.max(now, this.nextStartAt) + MiruroAdapter.MIN_START_INTERVAL_MS;
    if (readyAt > now) await delay(readyAt - now);
  }

  private releaseSlot(): void {
    this.activeRequests = Math.max(0, this.activeRequests - 1);
    const next = this.slotWaiters.shift();
    if (next) next();
  }

  private async fetchWithRetry(url: string): Promise<string> {
    let lastStatus = 0;
    for (let attempt = 0; attempt < 3; attempt++) {
      // Cooldown 429 ditunggu di luar slot agar request lain tetap bisa berjalan.
      const cooldown = this.cooldownUntil - Date.now();
      if (cooldown > 0) await delay(cooldown);

      await this.acquireSlot();
      let res: Response | null = null;
      try {
        res = await fetch(url, {
          headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(MiruroAdapter.REQUEST_TIMEOUT_MS),
        });
        if (res.ok) return await res.text();
        lastStatus = res.status;
      } catch {
        lastStatus = 0;
        break;
      } finally {
        this.releaseSlot();
      }

      if (!res || res.status !== 429 || attempt === 2) break;
      const retryAfter = Number(res.headers.get("retry-after"));
      const backoff =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000, 15000)
          : 3000 * (attempt + 1);
      this.cooldownUntil = Math.max(this.cooldownUntil, Date.now() + backoff);
    }
    throw new Error(`Miruro HTTP ${lastStatus}`);
  }

  async search(title: string): Promise<{ id: string; title: string }[]> {
    const cached = this.searchCache.get(title);
    const now = Date.now();
    if (cached && now - cached.at < 3 * 60 * 60 * 1000) return cached.data;
    try {
      const res = await this.requestText(`${this.baseUrl}/search?query=${encodeURIComponent(title)}`);
      const data = JSON.parse(res) as { results?: Array<{ id: number; title?: { english?: string; romaji?: string; native?: string }; format?: string; episodes?: number | null }> };
      const results = (data.results ?? [])
        .map((item) => ({
          id: String(item.id),
          title: item.title?.english || item.title?.romaji || item.title?.native || String(item.id),
          _format: item.format || "",
          _episodes: item.episodes || 0,
        }))
        .sort((a, b) => {
          // Prioritaskan judul yang paling mirip, dengan bonus kecil untuk serial TV
          // agar query pendek (mis. "Boruto") tidak memilih film.
          const scoreA = titleSimilarity(title, a.title) + (a._format === "TV" ? 0.1 : 0);
          const scoreB = titleSimilarity(title, b.title) + (b._format === "TV" ? 0.1 : 0);
          if (scoreB !== scoreA) return scoreB - scoreA;
          return b._episodes - a._episodes;
        })
        .slice(0, 8)
        .map(({ _format, _episodes, ...rest }) => rest);
      this.searchCache.set(title, { data: results, at: now });
      return results;
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    const cached = this.episodeCache.get(animeId);
    const now = Date.now();
    if (cached && now - cached.at < 3 * 60 * 60 * 1000) return cached.episodes;
    try {
      const res = await this.requestText(`${this.baseUrl}/episodes/${encodeURIComponent(animeId)}`);
      const data = JSON.parse(res) as {
        providers?: Record<string, { episodes?: { sub?: Array<{ id: string; number: number }> } }>;
      };
      const episodes: { episode: number; url: string }[] = [];
      const seen = new Set<number>();
      for (const provider of Object.keys(data.providers ?? {})) {
        const subs = data.providers?.[provider]?.episodes?.sub ?? [];
        for (const ep of subs) {
          if (seen.has(ep.number)) continue;
          seen.add(ep.number);
          episodes.push({ episode: ep.number, url: `${this.baseUrl}/${ep.id}` });
        }
      }
      if (episodes.length > 0) {
        if (this.episodeCache.size >= 100) {
          const oldestKey = this.episodeCache.keys().next().value;
          if (oldestKey) this.episodeCache.delete(oldestKey);
        }
        this.episodeCache.set(animeId, { episodes, at: now });
      }
      return episodes;
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const res = await this.requestText(episodeUrl);
      const data = JSON.parse(res) as {
        streams?: Array<{ url: string; type: string; server?: string; quality?: string; referer?: string }>;
        subtitles?: Array<{ file: string; label?: string; kind?: string }>;
      };
      const subtitles: SubtitleTrack[] = normalizeSubtitles(
        (data.subtitles ?? []).map((s) => ({
          label: s.label || "Subtitle",
          url: s.file,
          lang: "en",
        }))
      );
      const candidates: StreamCandidate[] = [];
      for (const stream of data.streams ?? []) {
        if (stream.type === "hls" && stream.url) {
          const referer = stream.referer || "https://megaplay.buzz/";
          candidates.push({
            id: `miruro-${stream.server || "hls"}-${stream.quality || "auto"}`.toLowerCase().replace(/\s+/g, "-"),
            label: `Miruro ${stream.server || "HLS"} (${stream.quality || "auto"})`,
            type: "hls",
            url: `/api/anime/animedoc?url=${encodeURIComponent(stream.url)}&referer=${encodeURIComponent(referer)}`,
            quality: stream.quality,
            isSubId: true,
            hasAds: false,
            serverGroup: "Miruro",
            subtitles,
          });
        } else if (stream.type === "embed" && stream.url) {
          candidates.push({
            id: `miruro-embed-${stream.server || "embed"}`.toLowerCase().replace(/\s+/g, "-"),
            label: `Miruro Embed (${stream.server || "embed"})`,
            type: "embed",
            url: stream.url,
            isSubId: true,
            hasAds: true,
            serverGroup: "Miruro",
            subtitles,
          });
        }
      }
      // Deduplikasi URL yang identik.
      const seen = new Set<string>();
      return candidates.filter((c) => {
        if (seen.has(c.url)) return false;
        seen.add(c.url);
        return true;
      });
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 6: AniPm — embed berbasis AniList/MAL ID
// ============================================================================

interface AniPmEpisodeItem {
  number?: number;
  available?: { sub?: boolean; dub?: boolean };
}

interface AniPmSeriesResponse {
  data?: {
    anilistId?: number;
    malId?: number;
    title?: string;
    episodes?: { total?: number; sub?: number; dub?: number };
    episodeList?: AniPmEpisodeItem[];
  };
}

/** Normalisasi ID seri AniPm: angka AniList, "mal-123", atau URL halaman AniPm. */
export function normalizeAniPmSeriesId(input: string): string | null {
  const trimmed = input.trim();
  if (/^(mal-)?\d+$/i.test(trimmed)) return trimmed.toLowerCase();
  if (/^anipm:\/\//i.test(trimmed)) {
    const match = trimmed.match(/^anipm:\/\/(?:series\/)?([^/?#]+)/i);
    if (match) return decodeURIComponent(match[1]);
  }
  try {
    const parsed = new URL(trimmed);
    const mal =
      parsed.pathname.match(/\/embed\/mal\/(\d+)/i) ||
      parsed.pathname.match(/\/mal\/(\d+)/i);
    if (mal) return `mal-${mal[1]}`;
    const ani =
      parsed.pathname.match(/\/embed\/ani\/(\d+)/i) ||
      parsed.pathname.match(/\/ani\/(\d+)/i);
    if (ani) return ani[1];
  } catch {
    // Bukan URL.
  }
  return null;
}

function parseAniPmEpisodeUrl(
  input: string
): { seriesId: string; episode: number; sub: boolean; dub: boolean } | null {
  const match = input.match(/^anipm:\/\/([^/]+)\/(\d+)\?sub=([01])&dub=([01])$/i);
  if (!match) return null;
  const seriesId = decodeURIComponent(match[1]);
  const episode = Number(match[2]);
  if (!seriesId || !Number.isInteger(episode) || episode <= 0) return null;
  return { seriesId, episode, sub: match[3] === "1", dub: match[4] === "1" };
}

function buildAniPmEmbedUrl(
  baseUrl: string,
  seriesId: string,
  episode: number,
  lang: "sub" | "dub"
): string {
  if (seriesId.toLowerCase().startsWith("mal-")) {
    return `${baseUrl}/embed/mal/${seriesId.slice(4)}/${episode}/${lang}`;
  }
  return `${baseUrl}/embed/ani/${seriesId}/${episode}/${lang}`;
}

class AniPmAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "AniPm";
    this.priority = source.priority ?? 5;
    this.baseUrl = source.baseUrl ?? envBaseUrl("ANIPM_BASE_URL", "https://ani.pm");
  }
  // API ani.pm bisa diblokir Cloudflare (403) saat diakses dari server.
  // Setelah gagal, lewati API sementara dan pakai jumlah episode dari AniList.
  private apiBlockedUntil = 0;

  async search(title: string): Promise<SearchResult[]> {
    try {
      const raw = await fetchText(
        `${this.baseUrl}/api/partner/v1/titles?q=${encodeURIComponent(title)}&limit=10`,
        { Accept: "application/json" }
      );
      const data = JSON.parse(raw) as {
        data?: Array<{ anilistId?: number; title?: string }>;
      };
      return (data.data ?? [])
        .filter((item): item is { anilistId: number; title?: string } =>
          Number.isInteger(item.anilistId)
        )
        .map((item) => ({
          id: String(item.anilistId),
          title: item.title || String(item.anilistId),
        }))
        .slice(0, 10);
    } catch {
      return [];
    }
  }

  private async fetchEpisodesFromApi(
    seriesId: string
  ): Promise<{ episode: number; url: string }[] | null> {
    if (Date.now() < this.apiBlockedUntil) return null;
    try {
      const res = await fetch(
        `${this.baseUrl}/api/partner/v1/series/${encodeURIComponent(seriesId)}`,
        {
          headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(2500),
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.text();
      const data = JSON.parse(raw) as AniPmSeriesResponse;
      const list = data.data?.episodeList ?? [];
      const result: { episode: number; url: string }[] = [];
      const seen = new Set<number>();
      for (const ep of list) {
        const number = Number(ep.number);
        if (!Number.isInteger(number) || number <= 0 || seen.has(number)) continue;
        const sub = ep.available?.sub ?? true;
        const dub = ep.available?.dub ?? false;
        if (!sub && !dub) continue;
        seen.add(number);
        result.push({
          episode: number,
          url: `anipm://${encodeURIComponent(seriesId)}/${number}?sub=${sub ? 1 : 0}&dub=${
            dub ? 1 : 0
          }`,
        });
      }
      if (result.length === 0) {
        const total = Number(data.data?.episodes?.total ?? 0);
        const subCount = Number(data.data?.episodes?.sub ?? total);
        const dubCount = Number(data.data?.episodes?.dub ?? 0);
        if (Number.isInteger(total) && total > 0 && total <= 5000) {
          for (let number = 1; number <= total; number++) {
            const sub = number <= subCount;
            const dub = number <= dubCount;
            if (!sub && !dub) continue;
            result.push({
              episode: number,
              url: `anipm://${encodeURIComponent(seriesId)}/${number}?sub=${
                sub ? 1 : 0
              }&dub=${dub ? 1 : 0}`,
            });
          }
        }
      }
      return result;
    } catch {
      // Tandai API sedang diblokir agar request berikutnya tidak menunggu lama.
      this.apiBlockedUntil = Date.now() + 10 * 60 * 1000;
      return null;
    }
  }

  /**
   * Fallback saat API ani.pm tidak bisa diakses dari server: pakai jumlah
   * episode AniList untuk membuat URL embed AniPm (sub). Embed tidak butuh API.
   */
  private async fetchEpisodesFromAniList(
    seriesId: string
  ): Promise<{ episode: number; url: string }[]> {
    const lower = seriesId.toLowerCase();
    const isMal = lower.startsWith("mal-");
    const numericId = Number(isMal ? lower.slice(4) : lower);
    if (!Number.isInteger(numericId) || numericId <= 0) return [];
    const query = isMal
      ? "query($idMal:Int){Media(idMal:$idMal,type:ANIME){episodes nextAiringEpisode{episode}}}"
      : "query($id:Int){Media(id:$id,type:ANIME){episodes nextAiringEpisode{episode}}}";
    const variables = isMal ? { idMal: numericId } : { id: numericId };
    try {
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        data?: {
          Media?: {
            episodes?: number | null;
            nextAiringEpisode?: { episode?: number } | null;
          } | null;
        };
      };
      const media = data.data?.Media;
      const episodes = Number(media?.episodes ?? 0);
      const nextEpisode = Number(media?.nextAiringEpisode?.episode ?? 0);
      const total = episodes > 0 ? episodes : nextEpisode > 1 ? nextEpisode - 1 : media ? 1 : 0;
      if (!Number.isInteger(total) || total <= 0) return [];
      const capped = Math.min(total, 5000);
      const result: { episode: number; url: string }[] = [];
      for (let number = 1; number <= capped; number++) {
        result.push({
          episode: number,
          url: `anipm://${encodeURIComponent(seriesId)}/${number}?sub=1&dub=0`,
        });
      }
      return result;
    } catch {
      return [];
    }
  }

  async getEpisodes(seriesIdInput: string): Promise<{ episode: number; url: string }[]> {
    const seriesId = normalizeAniPmSeriesId(seriesIdInput);
    if (!seriesId) return [];
    const fromApi = await this.fetchEpisodesFromApi(seriesId);
    const episodes = fromApi ?? (await this.fetchEpisodesFromAniList(seriesId));
    return episodes.sort((a, b) => a.episode - b.episode);
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    const parsed = parseAniPmEpisodeUrl(episodeUrl);
    if (!parsed) return [];
    const candidates: StreamCandidate[] = [];
    if (parsed.sub) {
      candidates.push({
        id: `anipm-${parsed.seriesId}-${parsed.episode}-sub`.toLowerCase(),
        label: "AniPm Embed (sub)",
        type: "embed",
        url: buildAniPmEmbedUrl(this.baseUrl, parsed.seriesId, parsed.episode, "sub"),
        quality: "720p",
        isSubId: true,
        hasAds: true,
        serverGroup: "AniPm",
      });
    }
    if (parsed.dub) {
      candidates.push({
        id: `anipm-${parsed.seriesId}-${parsed.episode}-dub`.toLowerCase(),
        label: "AniPm Embed (dub)",
        type: "embed",
        url: buildAniPmEmbedUrl(this.baseUrl, parsed.seriesId, parsed.episode, "dub"),
        quality: "720p",
        isSubId: false,
        hasAds: true,
        serverGroup: "AniPm",
      });
    }
    return candidates;
  }
}

// ============================================================================
// Adapter 7: MegaPlay — embed berbasis AniList/MAL ID
// ============================================================================

interface MegaPlayMediaId {
  kind: "ani" | "mal";
  id: string;
}

/** Normalisasi ID MegaPlay: angka AniList, "ani:123", "mal:52991", atau URL embed. */
export function parseMegaPlayMediaId(input: string): MegaPlayMediaId | null {
  const trimmed = input.trim();
  const direct = trimmed.match(/^(ani|mal):(\d+)$/i);
  if (direct) {
    return { kind: direct[1].toLowerCase() as "ani" | "mal", id: direct[2] };
  }
  if (/^\d+$/.test(trimmed)) return { kind: "ani", id: trimmed };
  const internal = trimmed.match(/^megaplay:\/\/(ani|mal)\/(\d+)/i);
  if (internal) {
    return { kind: internal[1].toLowerCase() as "ani" | "mal", id: internal[2] };
  }
  try {
    const parsed = new URL(trimmed);
    const match = parsed.pathname.match(/\/stream\/(ani|mal)\/(\d+)/i);
    if (match) {
      return { kind: match[1].toLowerCase() as "ani" | "mal", id: match[2] };
    }
  } catch {
    // Bukan URL.
  }
  return null;
}

function parseMegaPlayEpisodeUrl(
  input: string
): { kind: "ani" | "mal"; id: string; episode: number } | null {
  const match = input.match(/^megaplay:\/\/(ani|mal)\/(\d+)\/(\d+)$/i);
  if (!match) return null;
  const episode = Number(match[3]);
  if (!Number.isInteger(episode) || episode <= 0) return null;
  return { kind: match[1].toLowerCase() as "ani" | "mal", id: match[2], episode };
}

class MegaPlayAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "MegaPlay";
    this.priority = source.priority ?? 6;
    this.baseUrl = source.baseUrl ?? envBaseUrl("MEGAPLAY_BASE_URL", "https://megaplay.buzz");
  }
  private episodeCountCache = new Map<string, { total: number; at: number }>();

  private async fetchAniListMedia(query: string, variables: Record<string, unknown>): Promise<{
    id?: number;
    title?: { romaji?: string; english?: string; native?: string };
    synonyms?: string[];
    episodes?: number | null;
    nextAiringEpisode?: { episode?: number } | null;
  } | null> {
    try {
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        data?: {
          Media?: {
            id?: number;
            title?: { romaji?: string; english?: string; native?: string };
            synonyms?: string[];
            episodes?: number | null;
            nextAiringEpisode?: { episode?: number } | null;
          };
          Page?: {
            media?: Array<{
              id?: number;
              title?: { romaji?: string; english?: string; native?: string };
              synonyms?: string[];
            }>;
          };
        };
      };
      if (data.data?.Media) return data.data.Media;
      return null;
    } catch {
      return null;
    }
  }

  private async fetchAniListSearch(title: string): Promise<SearchResult[]> {
    try {
      const query =
        "query($search:String){Page(perPage:8){media(search:$search,type:ANIME){id title{romaji english native}synonyms}}}";
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables: { search: title } }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        data?: {
          Page?: {
            media?: Array<{
              id?: number;
              title?: { romaji?: string; english?: string; native?: string };
              synonyms?: string[];
            }>;
          };
        };
      };
      const media = data.data?.Page?.media ?? [];
      return media
        .filter((m): m is { id: number; title?: { romaji?: string; english?: string; native?: string }; synonyms?: string[] } =>
          Number.isInteger(m.id)
        )
        .map((m) => {
          const variants = [
            m.title?.romaji,
            m.title?.english,
            ...(m.synonyms ?? []),
          ].filter((v): v is string => Boolean(v));
          let bestTitle = variants[0] || title;
          let bestScore = -1;
          for (const variant of variants) {
            const score = titleSimilarity(title, variant);
            if (score > bestScore) {
              bestScore = score;
              bestTitle = variant;
            }
          }
          return { id: `ani:${m.id}`, title: bestTitle };
        });
    } catch {
      return [];
    }
  }

  private async fetchEpisodeCount(kind: "ani" | "mal", id: string): Promise<number> {
    const key = `${kind}:${id}`;
    const cached = this.episodeCountCache.get(key);
    if (cached && Date.now() - cached.at < 3 * 60 * 60 * 1000) {
      return cached.total;
    }
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) return 0;
    const query =
      kind === "ani"
        ? "query($id:Int){Media(id:$id,type:ANIME){episodes nextAiringEpisode{episode}}}"
        : "query($idMal:Int){Media(idMal:$idMal,type:ANIME){episodes nextAiringEpisode{episode}}}";
    const variables = kind === "ani" ? { id: numericId } : { idMal: numericId };
    const media = await this.fetchAniListMedia(query, variables);
    const episodes = Number(media?.episodes ?? 0);
    const nextEpisode = Number(media?.nextAiringEpisode?.episode ?? 0);
    const total = episodes > 0 ? episodes : nextEpisode > 1 ? nextEpisode - 1 : media ? 1 : 0;
    if (total > 0) {
      this.episodeCountCache.set(key, { total, at: Date.now() });
    }
    return total;
  }

  async search(title: string): Promise<SearchResult[]> {
    return this.fetchAniListSearch(title);
  }

  async getEpisodes(mediaIdInput: string): Promise<{ episode: number; url: string }[]> {
    const parsed = parseMegaPlayMediaId(mediaIdInput);
    if (!parsed) return [];
    const total = await this.fetchEpisodeCount(parsed.kind, parsed.id);
    if (!Number.isInteger(total) || total <= 0) return [];
    const capped = Math.min(total, 5000);
    return Array.from({ length: capped }, (_, index) => ({
      episode: index + 1,
      url: `megaplay://${parsed.kind}/${parsed.id}/${index + 1}`,
    }));
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    const parsed = parseMegaPlayEpisodeUrl(episodeUrl);
    if (!parsed) return [];
    const base = `${this.baseUrl}/stream/${parsed.kind}/${parsed.id}/${parsed.episode}`;
    return [
      {
        id: `megaplay-${parsed.kind}-${parsed.id}-${parsed.episode}-sub`.toLowerCase(),
        label: "MegaPlay Embed (sub)",
        type: "embed",
        url: `${base}/sub`,
        quality: "720p",
        isSubId: true,
        hasAds: true,
        serverGroup: "MegaPlay",
      },
      {
        id: `megaplay-${parsed.kind}-${parsed.id}-${parsed.episode}-dub`.toLowerCase(),
        label: "MegaPlay Embed (dub)",
        type: "embed",
        url: `${base}/dub`,
        quality: "720p",
        isSubId: false,
        hasAds: true,
        serverGroup: "MegaPlay",
      },
    ];
  }
}

// ============================================================================
// Adapter 7: Internet Archive (archive.org) — MP4 langsung, API JSON resmi
// ============================================================================

const ARCHIVE_ITEM_PREFIX = "archive::";

class ArchiveAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private baseUrl: string;
  private searchCache = new Map<string, { groups: ArchiveSeriesGroup[]; at: number }>();
  private fileCache = new Map<string, { files: ArchiveFile[]; at: number }>();

  constructor(source: AdapterIdentity = {}) {
    this.name = source.name ?? "Internet Archive";
    this.priority = source.priority ?? 7;
    this.baseUrl =
      source.baseUrl ?? envBaseUrl("ARCHIVE_BASE_URL", "https://archive.org");
  }

  private async fetchJson<T>(url: string): Promise<T> {
    const raw = await fetchText(url, { Accept: "application/json" }, 15000);
    return JSON.parse(raw) as T;
  }

  /** Cari item lalu kelompokkan per seri; hasil disimpan 6 jam. */
  private async searchGroups(title: string): Promise<ArchiveSeriesGroup[]> {
    const key = normalizeArchiveKey(title);
    const now = Date.now();
    const cached = this.searchCache.get(key);
    if (cached && now - cached.at < 6 * 60 * 60 * 1000) return cached.groups;
    const params = new URLSearchParams({
      q: buildArchiveSearchQuery(title),
      rows: "50",
      page: "1",
      output: "json",
    });
    params.append("fl[]", "identifier");
    params.append("fl[]", "title");
    params.append("fl[]", "year");
    const data = await this.fetchJson<{ response?: { docs?: ArchiveDoc[] } }>(
      `${this.baseUrl}/advancedsearch.php?${params.toString()}`
    );
    const groups = groupArchiveDocs(data.response?.docs ?? []);
    if (groups.length > 0) {
      if (this.searchCache.size >= 100) {
        const oldest = this.searchCache.keys().next().value;
        if (oldest) this.searchCache.delete(oldest);
      }
      this.searchCache.set(key, { groups, at: now });
    }
    return groups;
  }

  private async loadFiles(identifier: string): Promise<ArchiveFile[]> {
    const now = Date.now();
    const cached = this.fileCache.get(identifier);
    if (cached && now - cached.at < 6 * 60 * 60 * 1000) return cached.files;
    const data = await this.fetchJson<{ files?: ArchiveFile[] }>(
      `${this.baseUrl}/metadata/${encodeURIComponent(identifier)}`
    );
    const files = Array.isArray(data.files) ? data.files : [];
    if (files.length > 0) {
      if (this.fileCache.size >= 200) {
        const oldest = this.fileCache.keys().next().value;
        if (oldest) this.fileCache.delete(oldest);
      }
      this.fileCache.set(identifier, { files, at: now });
    }
    return files;
  }

  async search(title: string): Promise<SearchResult[]> {
    try {
      const groups = await this.searchGroups(title);
      return groups
        .map((group) => ({ id: `series::${group.title}`, title: group.title }))
        .slice(0, 10);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    const series = animeId.replace(/^series::/i, "").trim();
    if (!series) return [];
    try {
      const groups = await this.searchGroups(series);
      if (groups.length === 0) return [];
      const key = normalizeArchiveKey(seriesTitleFromArchiveTitle(series) || series);
      const group =
        groups.find((candidate) => normalizeArchiveKey(candidate.title) === key) ?? groups[0];
      const episodes = new Map<number, string>();
      const unnumbered = group.items.filter((item) => !item.episode);
      for (const item of group.items) {
        if (!item.episode) continue;
        if (!episodes.has(item.episode)) {
          episodes.set(item.episode, `${ARCHIVE_ITEM_PREFIX}${item.identifier}`);
        }
      }
      // Item tanpa nomor di judul biasanya satu seri utuh dalam satu item.
      for (const item of unnumbered.slice(0, 4)) {
        let files: ArchiveFile[] = [];
        try {
          files = await this.loadFiles(item.identifier);
        } catch {
          continue;
        }
        const videos = pickArchiveVideoFiles(files);
        if (videos.length === 0) continue;
        if (videos.length === 1) {
          // Satu file = satu movie/OVA; jangan menimpa episode bernomor.
          if (episodes.size === 0 && !episodes.has(1)) {
            episodes.set(1, `${ARCHIVE_ITEM_PREFIX}${item.identifier}`);
          }
          continue;
        }
        videos.forEach((file, index) => {
          const number = episodeNumberFromArchiveTitle(file.name) ?? index + 1;
          if (episodes.has(number)) return;
          episodes.set(
            number,
            `${ARCHIVE_ITEM_PREFIX}${item.identifier}::${file.name}`
          );
        });
      }
      return Array.from(episodes.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([episode, url]) => ({ episode, url }));
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    if (!episodeUrl.startsWith(ARCHIVE_ITEM_PREFIX)) return [];
    const rest = episodeUrl.slice(ARCHIVE_ITEM_PREFIX.length);
    const separator = rest.indexOf("::");
    const identifier = separator === -1 ? rest : rest.slice(0, separator);
    const wantedName = separator === -1 ? "" : rest.slice(separator + 2);
    if (!identifier) return [];
    try {
      const files = await this.loadFiles(identifier);
      const videos = pickArchiveVideoFiles(files);
      const chosen =
        (wantedName ? videos.find((file) => file.name === wantedName) : undefined) ??
        videos[0];
      if (!chosen) return [];
      const quality = qualityFromArchiveName(chosen.name);
      const subtitles = normalizeSubtitles(
        findArchiveSubtitles(files, chosen.name).map((file) => ({
          label: file.name,
          url: buildArchiveDownloadUrl(this.baseUrl, identifier, file.name),
          lang: "en" as const,
        }))
      );
      return [
        {
          id: `archive-${identifier}`.replace(/\s+/g, "-").toLowerCase(),
          label: quality
            ? `Internet Archive MP4 (${quality})`
            : "Internet Archive MP4",
          type: "mp4",
          url: buildArchiveDownloadUrl(this.baseUrl, identifier, chosen.name),
          quality,
          isSubId: false,
          hasAds: false,
          resolution: qualityToResolution(quality),
          serverGroup: this.name,
          subtitles,
        },
      ];
    } catch {
      return [];
    }
  }
}

/**
 * Adapter dibangun dari konfigurasi sumber, bukan dari daftar hardcoded.
 * Sumber yang `enabled` saja yang dipakai; urutan dari `priority`.
 */
type AdapterFactory = (source: AnimeSourceConfig) => StreamAdapter;

const ADAPTER_FACTORIES: Record<SourceAdapterKind, AdapterFactory> = {
  otakudesu: (source) => new OtakudesuAdapter(source),
  samehadaku: (source) => new SamehadakuAdapter(source),
  nimegami: (source) => new NimegamiAdapter(source),
  miruro: (source) => new MiruroAdapter(source),
  anipm: (source) => new AniPmAdapter(source),
  megaplay: (source) => new MegaPlayAdapter(source),
  "anime-doc": (source) => new AnimeDocAdapter(source),
  anivexa: (source) => new AnivexaAdapter(source),
  archive: (source) => new ArchiveAdapter(source),
  rules: (source) => new RuleBasedAdapter(source),
};

export function createSourceAdapters(
  sources: readonly AnimeSourceConfig[] = getEnabledSources()
): StreamAdapter[] {
  const built: StreamAdapter[] = [];
  for (const plan of buildSourceAdapterPlans(sources)) {
    const factory = ADAPTER_FACTORIES[plan.kind];
    if (!factory) continue;
    built.push(factory(plan.source));
  }
  return built.sort((a, b) => a.priority - b.priority);
}

const adapters: StreamAdapter[] = createSourceAdapters();

/** Konfigurasi untuk adapter yang sedang aktif, dicari lewat namanya. */
function findConfigForAdapter(adapter: StreamAdapter): AnimeSourceConfig | undefined {
  return ANIME_SOURCE_CONFIG.find(
    (source) => source.enabled && source.name === adapter.name
  );
}


const resolverCache = new Map<string, { data: StreamResolverResult; at: number }>();
const RESOLVER_CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 jam
const MAX_CACHE_ENTRIES = 500;

function getCacheKey(options: ResolverOptions): string {
  return `${normalizeTitle(options.title)}:${options.episode}:${options.malId ?? ""}:${options.animeId ?? ""}:${options.totalEpisodes ?? ""}:${options.format ?? ""}`;
}

/** Tolak sumber yang jumlah episodenya jelas tidak sesuai format/ total episode. */
function isSourceEpisodeCountCompatible(
  actualCount: number,
  expectedEpisodes?: number,
  format?: string
): boolean {
  if (actualCount <= 0) return false;
  const expected = expectedEpisodes && expectedEpisodes > 0 ? expectedEpisodes : undefined;
  const normalizedFormat = (format ?? "").trim().toUpperCase();
  if (normalizedFormat === "MOVIE" || expected === 1) return actualCount <= 1;
  if (expected) {
    const tolerance = Math.max(5, Math.ceil(expected * 0.4));
    const lower = Math.max(1, expected - tolerance);
    const upper = expected + tolerance;
    return actualCount >= lower && actualCount <= upper;
  }
  return true;
}

function findAdapterByCode(code: string): StreamAdapter | undefined {
  const config = findSourceByCode(code);
  if (!config) return undefined;
  return adapters.find((a) => a.name === config.name);
}

interface CollectedSource {
  source: string;
  candidates: StreamCandidate[];
  matchedTitle: string;
  matchScore: number;
  episodes: number[];
}

/** Batas waktu total pengumpulan semua sumber agar API tidak menggantung. */
const ALL_SOURCES_TIMEOUT_MS = 8500;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      }
    );
  });
}

export async function resolveAnimeStream(options: ResolverOptions): Promise<StreamResolverResult> {
  const cacheKey = getCacheKey(options);
  const now = Date.now();
  const cached = resolverCache.get(cacheKey);
  if (cached && now - cached.at < RESOLVER_CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  // Muat telemetri sumber dari database agar status nonaktif tetap berlaku
  // setelah proses restart. Dibungkus batas waktu agar tidak menahan request.
  await withTimeout(hydrateSourceHealth(), 1500);
  const blockedSources = (await withTimeout(getBlockedSources(options.animeId ?? 0), 1500)) ?? new Set<string>();

  function queryVariants(value: string): string[] {
    const variants = new Set<string>();
    // Bentuk baku musim: "S2", "2nd Season", dan "Musim 2" menjadi "Season 2".
    const trimmed = normalizeSeasonMarker(value).replace(/\s+/g, " ").trim();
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

  const rawTitles = [options.title, ...(options.titles ?? [])].filter(
    (title): title is string => Boolean(title && title.trim())
  );
  const queryTitles = Array.from(
    new Set(
      rawTitles
        .flatMap((t) => queryVariants(t))
        .map((t) => t.trim())
        .filter(Boolean)
    )
  );
  // Sumber yang dicocokkan lewat judul hanya memakai judul utama, bukan
  // sinonim/alias (mis. alias film yang sama dengan judul serial TV), dan
  // wajib cocok EXACT setelah normalisasi (bukan fuzzy).
  const safeTitles = [options.title].filter((title) => Boolean(title && title.trim()));
  // Skor kecocokan memakai judul apa adanya (tanpa varian yang musimnya
  // dibuang). Varian tanpa penanda musim membuat "X Season 2" bisa cocok ke
  // halaman "X" — ini penyebab judul salah putar.
  const scoringTitles = Array.from(
    new Set(rawTitles.map((title) => title.trim()).filter(Boolean))
  );
  const safeNormalizedTitle = normalizeTitle(options.title);
  const skipTitleMatchedSources = AMBIGUOUS_PRIMARY_TITLES.has(safeNormalizedTitle);

  // Jalur terverifikasi: halaman sumber yang sudah diuji, wajib cocok >= 0.9.
  const verified = options.animeId ? VERIFIED_SOURCE_MAP[options.animeId] : undefined;
  let verifiedPlan: { adapter: StreamAdapter; url: string; sourceTitle: string; score: number } | null = null;
  if (verified) {
    const parts = verified.split("|");
    const adapter = findAdapterByCode(parts[0]);
    const url = parts[1];
    // Judul yang disimpulkan dari slug URL sumber, untuk validasi kecocokan.
    const sourceTitle = (parts[2] && parts[2].trim()) || titleFromVerifiedUrl(url);
    // Keputusan lewat gerbang judul tunggal (match-gate), bukan skor sendiri.
    let verifiedScore = 0;
    if (sourceTitle) {
      for (const query of scoringTitles) {
        const decision = canPlay({ queryTitle: query, sourceTitle });
        if (decision.score > verifiedScore) verifiedScore = decision.score;
      }
    }
    if (adapter && verifiedScore >= VERIFIED_MATCH_SCORE && !blockedSources.has(adapter.name)) {
      verifiedPlan = { adapter, url, sourceTitle, score: verifiedScore };
    }
  }

  const resolveViaAdapter = async (
    adapter: StreamAdapter,
    sourceId: string,
    matchedTitle: string,
    matchScore: number
  ): Promise<CollectedSource | null> => {
    try {
      const episodes = await adapter.getEpisodes(sourceId);
      if (!isSourceEpisodeCountCompatible(episodes.length, options.totalEpisodes, options.format)) {
        return null;
      }
      const targetEpisode = episodes.find((e) => e.episode === options.episode);
      if (!targetEpisode) return null;
      const streams = await adapter.resolveStreams(targetEpisode.url);
      if (streams.length === 0) return null;
      // Uji stream sebelum tayang; buang kandidat yang mati. Bila semua mati,
      // tetap kembalikan semula agar tidak memperburuk "tidak tersedia".
      const probeResults = await Promise.all(
        streams.map(async (candidate) => {
          if (candidate.type === "embed" || candidate.type === "youtube") return candidate;
          const ok = await probeStream(candidate.url);
          return ok ? candidate : null;
        })
      );
      const probed = probeResults.filter(
        (item): item is StreamCandidate => item !== null
      );
      const finalStreams = probed.length > 0 ? probed : streams;
      recordSourceSuccess(adapter.name);
      return {
        source: adapter.name,
        candidates: finalStreams,
        matchedTitle,
        matchScore,
        episodes: episodes.map((e) => e.episode),
      };
    } catch (error) {
      recordSourceFailure(
        adapter.name,
        error instanceof Error ? error.message : String(error)
      );
      return null;
    }
  };

  const resolveViaSearch = async (adapter: StreamAdapter): Promise<CollectedSource | null> => {
    if (skipTitleMatchedSources || !safeTitles.length) return null;
    let results: SearchResult[] = [];
    try {
      results = await adapter.search(options.title);
    } catch (error) {
      recordSourceFailure(
        adapter.name,
        error instanceof Error ? error.message : String(error)
      );
      return null;
    }
    const match = results.find(
      (result) =>
        normalizeTitle(result.title) === safeNormalizedTitle &&
        isTitleCandidateCompatible(safeTitles, result.title)
    );
    if (!match) return null;
    // Keputusan lewat gerbang judul tunggal.
    if (!canPlay({ queryTitle: options.title, sourceTitle: match.title }).allowed) return null;
    // Validasi judul: sumber berbasis pencarian wajib cocok >= 0.9 (exact = 1).
    return resolveViaAdapter(adapter, match.id, match.title, 1);
  };

  // Kumpulkan stream dari SEMUA sumber yang cocok secara paralel.
  const indexPromise = import("./catalog-index")
    .then(({ getSourceTitleIndex, matchExactSourceTitles }) =>
      getSourceTitleIndex().then((index) => ({ matchExactSourceTitles, index }))
    )
    .catch(() => null);

  const sourceTasks: Promise<CollectedSource | null>[] = [];
  // True bila ada sumber yang belum selesai saat batas waktu; hasilnya tidak
  // di-cache agar sumber lambat tidak "hilang" selama masa cache.
  let sourceTimedOut = false;

  for (const adapter of adapters) {
    if (isSourceDisabled(adapter.name)) continue;
    if (blockedSources.has(adapter.name)) continue;
    const sourceConfig = findConfigForAdapter(adapter);
    const strategy = sourceConfig?.match ?? "search";
    let task: Promise<CollectedSource | null> | null = null;

    if (verifiedPlan && verifiedPlan.adapter.name === adapter.name) {
      task = resolveViaAdapter(adapter, verifiedPlan.url, verifiedPlan.sourceTitle, verifiedPlan.score);
    } else if (strategy === "verified") {
      // Sumber ini hanya dipakai lewat peta sumber terverifikasi.
      task = null;
    } else if (strategy === "anilist" || strategy === "mal" || strategy === "anilist-or-mal") {
      const ids: string[] = [];
      if (sourceConfig && options.animeId && strategy !== "mal") {
        const formatted = formatSourceId(sourceConfig, "anilist", options.animeId);
        if (formatted) ids.push(formatted);
      }
      if (sourceConfig && options.malId && strategy !== "anilist") {
        const formatted = formatSourceId(sourceConfig, "mal", options.malId);
        if (formatted) ids.push(formatted);
      }
      if (ids.length > 0) {
        task = (async () => {
          for (const id of ids) {
            const found = await resolveViaAdapter(adapter, id, options.title, 1);
            if (found) return found;
          }
          return null;
        })();
      }
    } else if (strategy === "index") {
      task = (async () => {
        if (!skipTitleMatchedSources) {
          const indexed = await indexPromise;
          if (indexed) {
            const matches = indexed.matchExactSourceTitles(safeTitles, indexed.index, safeTitles);
            const match = matches.find(
              (m) =>
                m.source === adapter.name &&
                m.score >= VERIFIED_MATCH_SCORE &&
                isTitleCandidateCompatible(safeTitles, m.title)
            );
            if (match) {
              const found = await resolveViaAdapter(adapter, match.id, match.title, match.score);
              if (found) return found;
            }
          }
        }
        return resolveViaSearch(adapter);
      })();
    } else {
      task = resolveViaSearch(adapter);
    }

    if (task) {
      // Bungkus hasil agar bisa membedakan "selesai tanpa hasil" dan "lewat batas waktu".
      // Sumber yang lewat batas tetap berjalan di latar belakang dan mengisi cache
      // adapternya, lalu muncul di permintaan berikutnya.
      const guarded = withTimeout(
        task.then((value) => ({ value })),
        ALL_SOURCES_TIMEOUT_MS
      );
      sourceTasks.push(
        guarded.then((wrapped) => {
          if (wrapped === null) {
            sourceTimedOut = true;
            recordSourceFailure(adapter.name, "timeout");
            return null;
          }
          return wrapped.value;
        })
      );
    }
  }

  const settled = await Promise.allSettled(sourceTasks);
  const collected: CollectedSource[] = [];
  for (const item of settled) {
    if (item.status === "fulfilled" && item.value) collected.push(item.value);
  }

  const allCandidates: StreamCandidate[] = [];
  for (const item of collected) {
    for (const candidate of item.candidates) {
      allCandidates.push({
        ...candidate,
        serverGroup: item.source,
        subtitles: normalizeSubtitles(candidate.subtitles),
      });
    }
  }

  let matchedTitle: string | undefined;
  let matchScore: number | undefined;
  let sourceName: string | undefined;
  let episodeNumbers: number[] = [];

  const episodeNumbersForTotal = (total: number): number[] =>
    Array.from({ length: Math.min(Math.max(1, total), 5000) }, (_, index) => index + 1);

  // Fallback embed tidak punya daftar episode dari adapter; ambil total episode
  // dari metadata (kalau tidak dikirim) agar daftar episode tetap lengkap.
  const fetchFallbackEpisodeNumbers = async (): Promise<number[]> => {
    if (options.totalEpisodes && options.totalEpisodes > 0) {
      return episodeNumbersForTotal(options.totalEpisodes);
    }
    if (!options.animeId && !options.malId) {
      return episodeNumbersForTotal(options.episode);
    }
    const isMal = !options.animeId && Boolean(options.malId);
    const query = isMal
      ? "query($idMal:Int){Media(idMal:$idMal,type:ANIME){episodes nextAiringEpisode{episode}}}"
      : "query($id:Int){Media(id:$id,type:ANIME){episodes nextAiringEpisode{episode}}}";
    const variables = isMal ? { idMal: options.malId } : { id: options.animeId };
    try {
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: {
          "User-Agent": USER_AGENT,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return episodeNumbersForTotal(options.episode);
      const data = (await res.json()) as {
        data?: {
          Media?: {
            episodes?: number | null;
            nextAiringEpisode?: { episode?: number } | null;
          } | null;
        };
      };
      const media = data.data?.Media;
      const episodes = Number(media?.episodes ?? 0);
      const nextEpisode = Number(media?.nextAiringEpisode?.episode ?? 0);
      const total = episodes > 0 ? episodes : nextEpisode > 1 ? nextEpisode - 1 : media ? 1 : 0;
      if (Number.isInteger(total) && total > 0) return episodeNumbersForTotal(total);
    } catch {
      // Pakai episode yang diminta bila AniList tidak bisa diakses.
    }
    return episodeNumbersForTotal(options.episode);
  };

  if (collected.length > 0) {
    const primary = collected.reduce((best, item) =>
      item.matchScore > best.matchScore ? item : best
    );
    matchedTitle = primary.matchedTitle;
    matchScore = primary.matchScore;
    sourceName = primary.source;
    episodeNumbers = Array.from(new Set(collected.flatMap((item) => item.episodes))).sort(
      (a, b) => a - b
    );
  }

  // Fallback embed tanpa key: AniPm dan MegaPlay (AniList/MAL ID).
  // Jalankan jika tidak ada kandidat valid (kandidat dari sumber bisa saja
  // berisi URL rusak yang nanti tersaring isValidStreamUrl).
  const hasValidCandidate = allCandidates.some((candidate) => isValidStreamUrl(candidate.url));
  if (!hasValidCandidate && (options.animeId || options.malId)) {
    // Embed cadangan hanya dari sumber yang punya `embedPath` di konfigurasi.
    const idKind = options.animeId ? "anilist" : "mal";
    const rawId = options.animeId ?? options.malId;
    let added = 0;
    let fallbackSourceName: string | undefined;
    for (const source of getEnabledSources()) {
      if (isSourceDisabled(source.name)) continue;
      if (!source.embedPath) continue;
      if (!source.embedPath[idKind]) continue;
      const base = resolveSourceBaseUrl(source);
      if (!base) continue;
      if (!fallbackSourceName) fallbackSourceName = source.name;
      const formattedId =
        rawId !== undefined && rawId !== null
          ? (formatSourceId(source, idKind, rawId) ?? String(rawId))
          : "";
      for (const sub of ["sub", "dub"] as const) {
        allCandidates.push({
          id: `${source.id}-embed-${sub}`,
          label: `${source.name} Embed (${sub})`,
          type: "embed",
          url: buildEmbedUrlFromTemplate(source.embedPath[idKind], base, {
            id: formattedId,
            episode: options.episode,
            sub,
          }),
          quality: "720p",
          isSubId: sub === "sub",
          hasAds: true,
          serverGroup: source.name,
        });
        added += 1;
      }
    }
    if (added > 0) {
      matchedTitle = options.title;
      matchScore = 1;
      sourceName = sourceName ?? fallbackSourceName;
      if (episodeNumbers.length === 0) {
        episodeNumbers = await fetchFallbackEpisodeNumbers();
      }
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
  allCandidates.sort((a, b) => {
    const byType = typePriority[a.type] - typePriority[b.type];
    if (byType !== 0) return byType;
    const ra = a.resolution ?? qualityToResolution(a.quality) ?? 0;
    const rb = b.resolution ?? qualityToResolution(b.quality) ?? 0;
    return rb - ra;
  });

  const seen = new Set<string>();
  const uniqueCandidates = allCandidates
    .filter((c) => {
      if (!isValidStreamUrl(c.url)) return false;
      if (seen.has(c.url)) return false;
      seen.add(c.url);
      return true;
    })
    .map((c) => ({
      ...c,
      hasAds: c.hasAds ?? c.type === "embed",
      resolution: c.resolution ?? qualityToResolution(c.quality),
      serverGroup: c.serverGroup ?? inferServerGroup(c.label),
      // `direct` = MP4/HLS yang diputar langsung; `embed` = halaman pihak lain
      // yang bisa menampilkan iklan. Pemutar memakai penanda ini.
      kind: c.type === "embed" ? ("embed" as const) : ("direct" as const),
    }));

  // Anonimkan label: Server 1, Server 2, dst. Nama sumber tidak tampil di UI.
  const serverNumbers = new Map<string, number>();
  for (const candidate of uniqueCandidates) {
    const group = candidate.serverGroup ?? "Server";
    if (!serverNumbers.has(group)) serverNumbers.set(group, serverNumbers.size + 1);
  }
  const neutralCandidates = uniqueCandidates.map((candidate) => {
    const number = serverNumbers.get(candidate.serverGroup ?? "Server") ?? 1;
    return {
      ...candidate,
      label: candidate.quality ? `Server ${number} (${candidate.quality})` : `Server ${number}`,
      serverGroup: `server-${number}`,
    };
  });

  const result: StreamResolverResult = {
    sources: neutralCandidates,
    cached: false,
    checkedAt: new Date().toISOString(),
    episodes: episodeNumbers,
    matchedTitle,
    matchScore,
    source: sourceName,
    sourceCount: new Set(neutralCandidates.map((candidate) => candidate.serverGroup)).size,
  };

  // Jangan cache hasil kosong: error sumber bisa sementara, pengguna bisa coba lagi.
  // Hasil yang menunggu sumber lambat juga tidak di-cache.
  if (neutralCandidates.length > 0 && !sourceTimedOut) {
    if (resolverCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = resolverCache.keys().next().value;
      if (oldestKey) resolverCache.delete(oldestKey);
    }
    resolverCache.set(cacheKey, { data: result, at: now });
  }

  return result;
}
