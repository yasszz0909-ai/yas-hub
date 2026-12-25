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
    if (!this.rules.searchUrl || !this.rules.searchItemPattern) {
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

  async getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]> {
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

  async resolveStreams(episodeUrl: string): Promise<StreamCandidate[]> {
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
