/**
 * AnimeHub Stream Resolver — Adapter Pattern 6+ Sumber Sub Indo.
 *
 * Setiap adapter mengimplementasikan interface StreamAdapter standar:
 *   search()      → cari anime berdasarkan judul
 *   getEpisodes() → daftar episode dari anime
 *   resolveStreams() → daftar URL stream (.m3u8 / .mp4 / YouTube) untuk episode
 *
 * Resolver mencoba adapter berdasarkan prioritas, lalu mengembalikan
 * kandidat terurut: MP4 Direct > HLS (.m3u8) > Softsub ID > YouTube IFrame Fallback.
 * Semua URL non-YouTube dibungkus melalui proxy worker untuk CORS & Referer.
 */

import type {
  StreamAdapter,
  StreamCandidate,
  StreamResolverResult,
  ResolverOptions,
  DomainConfig,
  StreamType,
} from "./types";

// ============================================================================
// Domain Config (dinamis dari GitHub Gist / env)
// ============================================================================

const DOMAIN_CONFIG_CACHE_TTL_MS = 15 * 60 * 1000; // 15 menit
let domainConfigCache: { data: DomainConfig; at: number } | null = null;

export async function fetchDomainConfig(): Promise<DomainConfig> {
  const now = Date.now();
  if (domainConfigCache && now - domainConfigCache.at < DOMAIN_CONFIG_CACHE_TTL_MS) {
    return domainConfigCache.data;
  }

  const configRaw = (process.env.SOURCES_CONFIG_URL || process.env.SOURCES_CONFIG || "").trim();
  let data: DomainConfig = {
    domains: {
      otakudesu: ["https://otakudesu.cloud"],
      samehadaku: ["https://samehadaku.lol"],
      kuramanime: ["https://kuramanime.my.id"],
      anoboy: ["https://anoboy.vip"],
      kusonime: ["https://kusonime.com"],
    },
    lastUpdated: new Date().toISOString(),
  };

  if (configRaw) {
    if (configRaw.startsWith("http://") || configRaw.startsWith("https://")) {
      try {
        const res = await fetch(configRaw, { cache: "no-store" });
        if (res.ok) {
          const fetched = (await res.json()) as DomainConfig;
          if (fetched && fetched.domains) {
            data = fetched;
          }
        }
      } catch {
        // Gunakan default bawaan jika gagal fetch
      }
    } else if (configRaw.startsWith("{")) {
      try {
        const parsed = JSON.parse(configRaw) as DomainConfig;
        if (parsed && parsed.domains) {
          data = parsed;
        }
      } catch {
        // Abaikan JSON tidak valid
      }
    }
  }

  domainConfigCache = { data, at: now };
  return data;
}

// ============================================================================
// Helper: buat URL proxy (Cloudflare Worker)
// ============================================================================

export function buildProxyUrl(
  originalUrl: string,
  refererOrigin: string,
  proxyWorkerUrl: string | undefined
): string {
  if (!proxyWorkerUrl) {
    return originalUrl;
  }
  const encodedUrl = encodeURIComponent(originalUrl);
  const encodedRef = encodeURIComponent(refererOrigin);
  return `${proxyWorkerUrl}/?url=${encodedUrl}&ref=${encodedRef}`;
}

// ============================================================================
// Base Adapter class (untuk mengurangi duplikasi kode)
// ============================================================================

abstract class BaseAdapter implements StreamAdapter {
  abstract name: string;
  abstract priority: number;
  abstract baseUrl: string;

  protected async fetchHtml(url: string): Promise<string> {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} saat mengambil ${url}`);
    }
    return res.text();
  }

  abstract search(title: string): Promise<{ id: string; title: string }[]>;
  abstract getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]>;
  abstract resolveStreams(episodeUrl: string): Promise<StreamCandidate[]>;
}

// ============================================================================
// Adapter 1: Otakudesu-based (HLS/MP4 via Filemoon/Streamwish)
// ============================================================================

class OtakudesuAdapter extends BaseAdapter {
  name = "Otakudesu";
  priority = 1;
  baseUrl = "https://otakudesu.cloud";

  async search(title: string): Promise<{ id: string; title: string }[]> {
    try {
      const html = await this.fetchHtml(`${this.baseUrl}/?s=${encodeURIComponent(title)}`);
      // Parsing sederhana: cari judul anime di hasil pencarian
      const results: { id: string; title: string }[] = [];
      const titleRegex = /<h2[^>]*class="[^"]*entry-title[^"]*"[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
      let match;
      while ((match = titleRegex.exec(html)) !== null) {
        results.push({ id: match[1], title: match[2].trim() });
      }
      return results.slice(0, 5);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await this.fetchHtml(animeId);
      const results: { episode: number; url: string }[] = [];
      const epRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*Episode\s*(\d+)/gi;
      let match;
      while ((match = epRegex.exec(html)) !== null) {
        results.push({ episode: parseInt(match[2]), url: match[1] });
      }
      return results.sort((a, b) => a.episode - b.episode);
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await this.fetchHtml(episodeUrl);
      const candidates: StreamCandidate[] = [];

      // Cari link Filemoon / Streamwish / MP4 direct
      const mp4Regex = /https?:\/\/[^"'\s]+\.(?:mp4|m3u8)[^"'\s]*/gi;
      let match;
      while ((match = mp4Regex.exec(html)) !== null) {
        candidates.push({
          id: `otakudesu-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          label: "Otakudesu Server 1",
          type: match[0].endsWith(".m3u8") ? "hls" : "mp4",
          url: match[0],
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      // Jika tidak ada direct link, tandai sebagai placeholder untuk proxy
      if (candidates.length === 0) {
        candidates.push({
          id: `otakudesu-proxy-${Date.now()}`,
          label: "Otakudesu Proxy",
          type: "hls",
          url: episodeUrl,
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      return candidates.slice(0, 3);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 2: Samehadaku-based (HLS/MP4 via Krakenfiles/Pixeldrain)
// ============================================================================

class SamehadakuAdapter extends BaseAdapter {
  name = "Samehadaku";
  priority = 2;
  baseUrl = "https://samehadaku.lol";

  async search(title: string): Promise<{ id: string; title: string }[]> {
    try {
      const html = await this.fetchHtml(`${this.baseUrl}/?s=${encodeURIComponent(title)}`);
      const results: { id: string; title: string }[] = [];
      const titleRegex = /<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
      let match;
      while ((match = titleRegex.exec(html)) !== null) {
        results.push({ id: match[1], title: match[2].trim() });
      }
      return results.slice(0, 5);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await this.fetchHtml(animeId);
      const results: { episode: number; url: string }[] = [];
      const epRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*Episode\s*(\d+)/gi;
      let match;
      while ((match = epRegex.exec(html)) !== null) {
        results.push({ episode: parseInt(match[2]), url: match[1] });
      }
      return results.sort((a, b) => a.episode - b.episode);
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await this.fetchHtml(episodeUrl);
      const candidates: StreamCandidate[] = [];

      const mp4Regex = /https?:\/\/[^"'\s]+\.(?:mp4|m3u8)[^"'\s]*/gi;
      let match;
      while ((match = mp4Regex.exec(html)) !== null) {
        candidates.push({
          id: `samehadaku-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          label: "Samehadaku Server 1",
          type: match[0].endsWith(".m3u8") ? "hls" : "mp4",
          url: match[0],
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      if (candidates.length === 0) {
        candidates.push({
          id: `samehadaku-proxy-${Date.now()}`,
          label: "Samehadaku Proxy",
          type: "hls",
          url: episodeUrl,
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      return candidates.slice(0, 3);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 3: Kuramanime-based (HLS via Kuramadrive)
// ============================================================================

class KuramanimeAdapter extends BaseAdapter {
  name = "Kuramanime";
  priority = 3;
  baseUrl = "https://kuramanime.my.id";

  async search(title: string): Promise<{ id: string; title: string }[]> {
    try {
      const html = await this.fetchHtml(`${this.baseUrl}/?s=${encodeURIComponent(title)}`);
      const results: { id: string; title: string }[] = [];
      const titleRegex = /<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
      let match;
      while ((match = titleRegex.exec(html)) !== null) {
        if (match[2].trim() && match[2].trim().length > 3) {
          results.push({ id: match[1], title: match[2].trim() });
        }
      }
      return results.slice(0, 5);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await this.fetchHtml(animeId);
      const results: { episode: number; url: string }[] = [];
      const epRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*Episode\s*(\d+)/gi;
      let match;
      while ((match = epRegex.exec(html)) !== null) {
        results.push({ episode: parseInt(match[2]), url: match[1] });
      }
      return results.sort((a, b) => a.episode - b.episode);
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await this.fetchHtml(episodeUrl);
      const candidates: StreamCandidate[] = [];

      const mp4Regex = /https?:\/\/[^"'\s]+\.(?:mp4|m3u8)[^"'\s]*/gi;
      let match;
      while ((match = mp4Regex.exec(html)) !== null) {
        candidates.push({
          id: `kuramanime-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          label: "Kuramanime Server 1",
          type: match[0].endsWith(".m3u8") ? "hls" : "mp4",
          url: match[0],
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      if (candidates.length === 0) {
        candidates.push({
          id: `kuramanime-proxy-${Date.now()}`,
          label: "Kuramanime Proxy",
          type: "hls",
          url: episodeUrl,
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      return candidates.slice(0, 3);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 4: Anoboy-based (MP4 via Google Video / GDrive)
// ============================================================================

class AnoboyAdapter extends BaseAdapter {
  name = "Anoboy";
  priority = 4;
  baseUrl = "https://anoboy.vip";

  async search(title: string): Promise<{ id: string; title: string }[]> {
    try {
      const html = await this.fetchHtml(`${this.baseUrl}/?s=${encodeURIComponent(title)}`);
      const results: { id: string; title: string }[] = [];
      const titleRegex = /<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
      let match;
      while ((match = titleRegex.exec(html)) !== null) {
        results.push({ id: match[1], title: match[2].trim() });
      }
      return results.slice(0, 5);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await this.fetchHtml(animeId);
      const results: { episode: number; url: string }[] = [];
      const epRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*Episode\s*(\d+)/gi;
      let match;
      while ((match = epRegex.exec(html)) !== null) {
        results.push({ episode: parseInt(match[2]), url: match[1] });
      }
      return results.sort((a, b) => a.episode - b.episode);
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await this.fetchHtml(episodeUrl);
      const candidates: StreamCandidate[] = [];

      const mp4Regex = /https?:\/\/[^"'\s]+\.(?:mp4|m3u8)[^"'\s]*/gi;
      let match;
      while ((match = mp4Regex.exec(html)) !== null) {
        candidates.push({
          id: `anoboy-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          label: "Anoboy Server 1",
          type: match[0].endsWith(".m3u8") ? "hls" : "mp4",
          url: match[0],
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      if (candidates.length === 0) {
        candidates.push({
          id: `anoboy-proxy-${Date.now()}`,
          label: "Anoboy Proxy",
          type: "hls",
          url: episodeUrl,
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      return candidates.slice(0, 3);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 5: Kusonime-based (MP4 via various hoster, fokus anime tamat)
// ============================================================================

class KusonimeAdapter extends BaseAdapter {
  name = "Kusonime";
  priority = 5;
  baseUrl = "https://kusonime.com";

  async search(title: string): Promise<{ id: string; title: string }[]> {
    try {
      const html = await this.fetchHtml(`${this.baseUrl}/?s=${encodeURIComponent(title)}`);
      const results: { id: string; title: string }[] = [];
      const titleRegex = /<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
      let match;
      while ((match = titleRegex.exec(html)) !== null) {
        results.push({ id: match[1], title: match[2].trim() });
      }
      return results.slice(0, 5);
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    try {
      const html = await this.fetchHtml(animeId);
      const results: { episode: number; url: string }[] = [];
      const epRegex = /<a[^>]*href="([^"]+)"[^>]*>\s*Episode\s*(\d+)/gi;
      let match;
      while ((match = epRegex.exec(html)) !== null) {
        results.push({ episode: parseInt(match[2]), url: match[1] });
      }
      return results.sort((a, b) => a.episode - b.episode);
    } catch {
      return [];
    }
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    try {
      const html = await this.fetchHtml(episodeUrl);
      const candidates: StreamCandidate[] = [];

      const mp4Regex = /https?:\/\/[^"'\s]+\.(?:mp4|m3u8)[^"'\s]*/gi;
      let match;
      while ((match = mp4Regex.exec(html)) !== null) {
        candidates.push({
          id: `kusonime-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          label: "Kusonime Server 1",
          type: match[0].endsWith(".m3u8") ? "hls" : "mp4",
          url: match[0],
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      if (candidates.length === 0) {
        candidates.push({
          id: `kusonime-proxy-${Date.now()}`,
          label: "Kusonime Proxy",
          type: "hls",
          url: episodeUrl,
          quality: "720p",
          isSubId: true,
          subtitles: [],
        });
      }

      return candidates.slice(0, 3);
    } catch {
      return [];
    }
  }
}

// ============================================================================
// Adapter 6: Fallback Global (Consumet/HiAnime-compatible) + Softsub ID
// ============================================================================

class GlobalFallbackAdapter extends BaseAdapter {
  name = "Global Fallback";
  priority = 6;
  baseUrl = "https://consumet.api";

  async search(title: string): Promise<{ id: string; title: string }[]> {
    try {
      // Coba AniList sebagai fallback metadata
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `
            query ($search: String) {
              Page(perPage: 5) {
                media(search: $search, type: ANIME, isAdult: false) {
                  id
                  title { romaji english native }
                }
              }
            }
          `,
          variables: { search: title },
        }),
      });
      const data = await res.json();
      const results: { id: string; title: string }[] = [];
      for (const m of data.data.Page.media ?? []) {
        results.push({
          id: String(m.id),
          title: m.title.english || m.title.romaji || m.title.native,
        });
      }
      return results;
    } catch {
      return [];
    }
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    // Global fallback tidak memiliki episode list langsung
    return [];
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    // Mengembalikan YouTube IFrame fallback jika ada videoUrl
    if (episodeUrl.includes("youtube.com") || episodeUrl.includes("youtu.be")) {
      return [
        {
          id: `youtube-fallback-${Date.now()}`,
          label: "YouTube Fallback",
          type: "youtube",
          url: episodeUrl,
          quality: "720p",
          isSubId: false,
          subtitles: [],
        },
      ];
    }
    return [];
  }
}

// ============================================================================
// Resolver utama
// ============================================================================

const adapters: StreamAdapter[] = [
  new OtakudesuAdapter(),
  new SamehadakuAdapter(),
  new KuramanimeAdapter(),
  new AnoboyAdapter(),
  new KusonimeAdapter(),
  new GlobalFallbackAdapter(),
].sort((a, b) => a.priority - b.priority);

// In-memory cache untuk hasil resolver (title + episode)
const resolverCache: Map<string, { data: StreamResolverResult; at: number }> = new Map();
const RESOLVER_CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 jam

function getCacheKey(options: ResolverOptions): string {
  return `${options.title}:${options.episode}:${options.malId ?? ""}`;
}

export async function resolveAnimeStream(options: ResolverOptions): Promise<StreamResolverResult> {
  const cacheKey = getCacheKey(options);
  const now = Date.now();

  // Cek cache
  const cached = resolverCache.get(cacheKey);
  if (cached && now - cached.at < RESOLVER_CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const proxyWorkerUrl = process.env.PROXY_WORKER_URL;
  const domainConfig = await fetchDomainConfig();

  // Kumpulkan kandidat dari semua adapter
  let allCandidates: StreamCandidate[] = [];

  for (const adapter of adapters) {
    try {
      // Cari anime berdasarkan judul
      const searchResults = await adapter.search(options.title);
      if (searchResults.length === 0) continue;

      // Ambil anime pertama yang cocok
      const anime = searchResults[0];

      // Dapatkan episode
      const episodes = await adapter.getEpisodes(anime.id);
      const targetEpisode = episodes.find((e) => e.episode === options.episode);
      if (!targetEpisode) continue;

      // Resolve stream URL
      const streams = await adapter.resolveStreams(targetEpisode.url);
      for (const s of streams) {
        // Bungkus URL non-YouTube melalui proxy
        if (s.type !== "youtube" && proxyWorkerUrl) {
          s.url = buildProxyUrl(s.url, new URL(s.url).origin, proxyWorkerUrl);
        }
        allCandidates.push(s);
      }

      // Jika sudah dapat kandidat, hentikan pencarian adapter berikutnya
      if (allCandidates.length > 0) break;
    } catch {
      // Lanjut ke adapter berikutnya
    }
  }

  // Urutkan: MP4 Direct > HLS > Proxy/Archive > YouTube
  const typePriority: Record<StreamType, number> = { mp4: 0, hls: 1, archive: 2, proxy: 2, youtube: 3 };
  allCandidates.sort((a, b) => typePriority[a.type] - typePriority[b.type]);

  // Hapus duplikat berdasarkan URL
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
  };

  // Simpan ke cache
  resolverCache.set(cacheKey, { data: result, at: now });

  return result;
}