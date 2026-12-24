/**
 * Adapter sumber berbasis aturan konfigurasi. Sumber baru dengan pola halaman
 * biasa (pencarian HTML/JSON, daftar episode, URL stream) cukup ditambah di
 * `sources-config.ts` dengan `adapter: "rules"` tanpa menulis kode adapter.
 */

import type { StreamAdapter, StreamCandidate } from "./types";
import { queuedFetch } from "./request-queue";
import {
  fillSourceTemplate,
  resolveSourceBaseUrl,
  type AnimeSourceConfig,
  type SourceRules,
} from "./sources-config";
import { collectRuleMatches } from "./rule-match";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

async function fetchText(url: string, accept = "text/html,application/json;q=0.9,*/*;q=0.8"): Promise<string> {
  const res = await queuedFetch(
    url,
    {
      headers: { "User-Agent": USER_AGENT, Accept: accept },
      redirect: "follow",
    },
    { timeoutMs: 9000, retries: 2 }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status} saat mengambil ${url}`);
  return res.text();
}

const EMBED_EPISODE_PREFIX = "rule-embed://";

/**
 * Jumlah episode dari AniList, dipakai mode embed yang tidak punya daftar
 * episode sendiri.
 */
async function fetchAniListEpisodeTotal(
  id: string
): Promise<{ total: number; dub: boolean } | null> {
  const isMal = /^mal[-:]/i.test(id);
  const numericId = Number(id.replace(/^mal[-:]/i, ""));
  if (!Number.isInteger(numericId) || numericId <= 0) return null;
  const query = isMal
    ? "query($idMal:Int){Media(idMal:$idMal,type:ANIME){episodes nextAiringEpisode{episode}}}"
    : "query($id:Int){Media(id:$id,type:ANIME){episodes nextAiringEpisode{episode}}}";
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "User-Agent": USER_AGENT,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables: isMal ? { idMal: numericId } : { id: numericId } }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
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
    if (!Number.isInteger(total) || total <= 0) return null;
    return { total: Math.min(total, 5000), dub: false };
  } catch {
    return null;
  }
}

export class RuleBasedAdapter implements StreamAdapter {
  name: string;
  priority: number;
  private readonly baseUrl: string;
  private readonly rules: SourceRules;

  constructor(source: AnimeSourceConfig) {
    this.name = source.name;
    this.priority = source.priority;
    this.baseUrl = resolveSourceBaseUrl(source);
    this.rules = source.rules as SourceRules;
  }

  private fill(template: string, values: Record<string, string | number> = {}): string {
    return fillSourceTemplate(template, { base: this.baseUrl, ...values });
  }

  async search(title: string): Promise<{ id: string; title: string }[]> {
    // Mode embed tidak punya pencarian; ID datang dari AniList.
    if (this.rules.embedMode || !this.rules.searchUrl || !this.rules.searchItemPattern) {
      return [];
    }
    try {
      const html = await fetchText(this.fill(this.rules.searchUrl, { query: encodeURIComponent(title) }));
      return collectRuleMatches(html, this.rules.searchItemPattern, this.baseUrl)
        .filter((item) => item.title)
        .map((item) => ({ id: item.id, title: item.title }));
    } catch {
      return [];
    }
  }

  /** Mode embed: daftar episode dari AniList, URL embed dibentuk saat resolve. */
  private async buildEmbedEpisodes(
    animeId: string
  ): Promise<{ episode: number; url: string }[]> {
    const info = await fetchAniListEpisodeTotal(animeId.trim());
    if (!info) return [];
    return Array.from({ length: info.total }, (_, index) => ({
      episode: index + 1,
      url: `${EMBED_EPISODE_PREFIX}${encodeURIComponent(animeId.trim())}/${index + 1}`,
    }));
  }

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
    if (this.rules.embedMode) return this.buildEmbedEpisodes(animeId);
    if (!this.rules.episodeUrl || !this.rules.episodeItemPattern) return [];
    try {
      const url = /^https?:\/\//i.test(animeId)
        ? animeId
        : this.fill(this.rules.episodeUrl, { id: animeId });
      const html = await fetchText(url);
      const found = new Map<number, string>();
      for (const item of collectRuleMatches(html, this.rules.episodeItemPattern, this.baseUrl)) {
        if (!item.episode || !item.url || found.has(item.episode)) continue;
        found.set(item.episode, item.url);
      }
      return Array.from(found.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([episode, episodeUrl]) => ({ episode, url: episodeUrl }));
    } catch {
      return [];
    }
  }

  private resolveEmbed(episodeUrl: string): StreamCandidate[] {
    const embedMode = this.rules.embedMode;
    if (!embedMode) return [];
    const rest = episodeUrl.slice(EMBED_EPISODE_PREFIX.length);
    const slash = rest.lastIndexOf("/");
    if (slash <= 0) return [];
    const id = decodeURIComponent(rest.slice(0, slash));
    const episode = Number(rest.slice(slash + 1));
    if (!id || !Number.isInteger(episode) || episode <= 0) return [];
    const quality = embedMode.quality;
    const candidates: StreamCandidate[] = [];
    for (const sub of embedMode.subs ?? (["sub"] as const)) {
      const template = this.fill(embedMode.path, {
        id: encodeURIComponent(id),
        episode,
        sub,
      });
      // Path boleh relatif terhadap baseUrl, mis. "/anime/{id}/{episode}/{sub}".
      const path = /^https?:\/\//i.test(template)
        ? template
        : `${this.baseUrl}${template.startsWith("/") ? "" : "/"}${template}`;
      candidates.push({
        id: `${this.name}-${id}-${episode}-${sub}`.toLowerCase().replace(/\s+/g, "-"),
        label: `${this.name} Embed (${sub})`,
        type: "embed",
        url: path,
        quality,
        isSubId: sub === "sub",
        hasAds: true,
        serverGroup: this.name,
      });
    }
    return candidates;
  }

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
    if (episodeUrl.startsWith(EMBED_EPISODE_PREFIX)) return this.resolveEmbed(episodeUrl);
    if (!this.rules.streamPattern) return [];
    try {
      const html = await fetchText(episodeUrl);
      const type = this.rules.streamType ?? "mp4";
      const seen = new Set<string>();
      const candidates: StreamCandidate[] = [];
      for (const item of collectRuleMatches(html, this.rules.streamPattern, this.baseUrl)) {
        if (!item.url || !/^https?:\/\//i.test(item.url) || seen.has(item.url)) continue;
        seen.add(item.url);
        const quality = item.quality || this.rules.defaultQuality;
        candidates.push({
          id: `${this.name}-${candidates.length}`.toLowerCase().replace(/\s+/g, "-"),
          label: quality ? `${this.name} (${quality})` : this.name,
          type,
          url: item.url,
          quality,
          isSubId: true,
          subtitles: [],
        });
      }
      return candidates;
    } catch {
      return [];
    }
  }
}
