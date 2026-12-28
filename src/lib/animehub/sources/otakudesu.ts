import * as cheerio from "cheerio";

import { OTAKUDESU_BASE_URL, STREAM_URL_TTL_MS } from "../config";
import type {
  AnimeSourceAdapter,
  SourceAnimeDetail,
  SourceAnimeListItem,
  SourceDiscoveryPage,
  SourceEpisodeListItem,
  SourceEpisodeResolution,
  SourceMirrorDescriptor,
  SourceSection,
} from "../adapter";
import {
  NoPlayableStreamError,
  SourceHttpClient,
  SourceRequestError,
  probeMediaStream,
} from "../source-http";
import {
  cleanText,
  decodeBase64,
  parseEpisodeKind,
  parseEpisodeNumber,
  parseIndonesianDate,
  parseTotalEpisodes,
  parseYear,
  qualityRank,
  slugFromUrl,
  normalizeSourceStatus,
  stripSubtitleSuffix,
} from "../text";
import type { EpisodeKind, SourceStatus } from "../types";

function absoluteUrl(value: string | undefined, base: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function extractInfo($: cheerio.CheerioAPI, label: string): string {
  let value = "";
  $(".infozingle p").each((_, paragraph) => {
    const bold = $(paragraph).find("b").first().text().trim().toLowerCase();
    if (bold === label.toLowerCase()) {
      const text = $(paragraph).text();
      value = text.split(":").slice(1).join(":").trim();
    }
  });
  return value;
}

export function parseMirrors(html: string, baseUrl: string): {
  mirrors: SourceMirrorDescriptor[];
  nonceAction: string;
  action: string;
} {
  const $ = cheerio.load(html);
  const mirrors: SourceMirrorDescriptor[] = [];

  $("a[data-content]").each((_, anchor) => {
    const raw = $(anchor).attr("data-content");
    if (!raw) return;
    const decoded = decodeBase64(raw);
    if (!decoded) return;
    try {
      const parsed = JSON.parse(decoded) as { id?: unknown; i?: unknown; q?: unknown };
      if (typeof parsed.id !== "number" || typeof parsed.i !== "number") return;
      const quality = cleanText(String(parsed.q ?? ""));
      const label = cleanText($(anchor).text());
      if (!quality || !label) return;
      mirrors.push({
        id: parsed.id,
        index: parsed.i,
        quality,
        server: label,
        dataContent: raw,
      });
    } catch {
      // Malformed mirror data is ignored; it can never become a playable stream.
    }
  });

  const script = $("script")
    .map((_, element) => $(element).html() ?? "")
    .get()
    .find((content) => content.includes('{action:"'));

  let nonceAction = "";
  let action = "";
  if (script) {
    const nonceMatch = script.match(/\{action:"([a-f0-9]{32})"/i);
    const mainMatch = script.match(/nonce:[^,}]+,\s*action:"([a-f0-9]{32})"/i);
    nonceAction = nonceMatch?.[1] ?? "";
    action = mainMatch?.[1] ?? "";
    if (!action) {
      const all = Array.from(script.matchAll(/action:"([a-f0-9]{32})"/gi)).map((match) => match[1]);
      action = all.find((value) => value !== nonceAction) ?? "";
    }
  }

  mirrors.sort((left, right) => {
    const qualityOrder = qualityRank(right.quality) - qualityRank(left.quality);
    if (qualityOrder !== 0) return qualityOrder;
    return serverPriority(left.server) - serverPriority(right.server);
  });

  return { mirrors, nonceAction, action };
}

function serverPriority(server: string): number {
  const name = server.toLowerCase();
  if (name.includes("filedon")) return 0;
  if (name.includes("desustream")) return 1;
  if (name.includes("mp4upload")) return 2;
  if (name.includes("odcdn")) return 3;
  if (name.includes("abyss")) return 4;
  if (name.includes("ondesu")) return 5;
  if (name.includes("odstream")) return 6;
  if (name.includes("mega")) return 90;
  return 20;
}

export function parseListItems(html: string, section: SourceSection): SourceAnimeListItem[] {
  const $ = cheerio.load(html);
  const items: SourceAnimeListItem[] = [];
  const seen = new Set<string>();

  $(".detpost").each((_, element) => {
    const href = $(element).find(".thumb a").first().attr("href");
    if (!href) return;
    const sourceUrl = absoluteUrl(href, OTAKUDESU_BASE_URL);
    if (!sourceUrl) return;
    const sourceId = slugFromUrl(sourceUrl);
    if (!sourceId || seen.has(sourceId)) return;
    const rawTitle = cleanText($(element).find(".jdlflm").first().text());
    const title = stripSubtitleSuffix(rawTitle);
    if (!title) return;
    const posterRaw = $(element).find(".thumb img").first().attr("src") ??
      $(element).find(".thumb img").first().attr("data-src");
    const posterUrl = absoluteUrl(posterRaw, OTAKUDESU_BASE_URL);
    const latestEpisodeLabel = cleanText($(element).find(".epz").first().text()) || null;

    seen.add(sourceId);
    items.push({
      source: "otakudesu",
      sourceId,
      sourceUrl,
      title,
      posterUrl,
      sourceStatus: section === "ongoing" ? "ONGOING" : "COMPLETED",
      latestEpisodeLabel,
    });
  });

  return items;
}

export function parseEpisodeList($: cheerio.CheerioAPI): SourceEpisodeListItem[] {
  const episodes: SourceEpisodeListItem[] = [];
  const seen = new Set<string>();

  $(".episodelist ul li a").each((_, anchor) => {
    const href = $(anchor).attr("href");
    if (!href || !href.includes("/episode/")) return;
    const sourceUrl = absoluteUrl(href, OTAKUDESU_BASE_URL);
    if (!sourceUrl) return;
    const sourceId = slugFromUrl(sourceUrl);
    if (!sourceId || seen.has(sourceId)) return;
    const title = cleanText($(anchor).text());
    const number = parseEpisodeNumber(title, sourceUrl);
    if (number === null) return;
    const kind: EpisodeKind = parseEpisodeKind(title);
    const li = $(anchor).closest("li");
    const date = parseIndonesianDate(li.find(".zeebr").first().text());

    seen.add(sourceId);
    episodes.push({
      sourceId,
      sourceUrl,
      title,
      number,
      kind,
      airedAt: date,
    });
  });

  return episodes.sort((left, right) => left.number - right.number);
}

export class OtakudesuAdapter implements AnimeSourceAdapter {
  readonly source = "otakudesu";
  private readonly baseUrl: string;
  private readonly client: SourceHttpClient;

  constructor(baseUrl = OTAKUDESU_BASE_URL, client = new SourceHttpClient()) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.client = client;
  }

  async discoverPage(section: SourceSection, page: number): Promise<SourceDiscoveryPage> {
    const path = section === "ongoing" ? "ongoing-anime" : "complete-anime";
    const url = `${this.baseUrl}/${path}/page/${page}/`;
    const html = await this.client.requestText(url, {}, { allowEmpty: true });
    const $ = cheerio.load(html);
    const items = parseListItems(html, section);
    const hasNextPage = $("a.next.page-numbers").length > 0;
    return { items, hasNextPage, page };
  }

  async fetchAnimeDetail(slug: string, fallbackStatus: SourceStatus): Promise<SourceAnimeDetail> {
    const sourceUrl = `${this.baseUrl}/anime/${encodeURIComponent(slug)}/`;
    const html = await this.client.requestText(sourceUrl);
    const $ = cheerio.load(html);

    const infoTitle = extractInfo($, "Judul");
    const heading = $(".jdlrx h1").first().clone();
    heading.find("span").remove();
    const rawTitle = infoTitle || heading.text();
    const title = stripSubtitleSuffix(rawTitle);
    if (!title) {
      throw new SourceRequestError("Judul anime tidak ditemukan", sourceUrl);
    }

    const posterRaw = $(".fotoanime img").first().attr("src") ??
      $(".fotoanime img").first().attr("data-src");
    const posterUrl = absoluteUrl(posterRaw, this.baseUrl);
    const synopsis = cleanText($(".sinopc").text());
    const type = extractInfo($, "Tipe") || null;
    const statusText = extractInfo($, "Status");
    const sourceStatus = normalizeSourceStatus(statusText, fallbackStatus);
    const totalEpisodes = parseTotalEpisodes(extractInfo($, "Total Episode"));
    const releaseDate = extractInfo($, "Tanggal Rilis");
    const year = parseYear(releaseDate);
    const alternativeTitle = extractInfo($, "Japanese") || null;
    const genres = $(".infozingle a[rel='tag']")
      .map((_, element) => cleanText($(element).text()))
      .get()
      .filter(Boolean);
    const episodes = parseEpisodeList($);

    return {
      source: "otakudesu",
      sourceId: slug,
      sourceUrl,
      title,
      posterUrl,
      sourceStatus,
      latestEpisodeLabel: null,
      alternativeTitle,
      synopsis,
      type,
      year,
      totalEpisodes,
      genres: Array.from(new Set(genres)),
      episodes,
    };
  }

  private actionsFromPage(html: string): { nonceAction: string; action: string } {
    const { nonceAction, action } = parseMirrors(html, this.baseUrl);
    return { nonceAction, action };
  }

  private async getNonce(nonceAction: string): Promise<string> {
    const text = await this.client.requestForm(`${this.baseUrl}/wp-admin/admin-ajax.php`, {
      action: nonceAction,
    });
    try {
      const parsed = JSON.parse(text) as { data?: unknown };
      if (typeof parsed.data === "string" && parsed.data.trim()) return parsed.data;
    } catch {
      // fall through
    }
    throw new SourceRequestError("Nonce player tidak dapat dibaca", `${this.baseUrl}/wp-admin/admin-ajax.php`);
  }

  private async resolveMirror(
    mirror: SourceMirrorDescriptor,
    nonce: string,
    action: string
  ): Promise<string> {
    const text = await this.client.requestForm(`${this.baseUrl}/wp-admin/admin-ajax.php`, {
      id: String(mirror.id),
      i: String(mirror.index),
      q: mirror.quality,
      nonce,
      action,
    });
    let payload = text;
    try {
      const parsed = JSON.parse(text) as { data?: unknown };
      if (typeof parsed.data === "string") payload = parsed.data;
    } catch {
      // Some responses contain the base64 body directly.
    }
    const decoded = decodeBase64(payload);
    if (!decoded) throw new SourceRequestError("Respons server player tidak valid", this.baseUrl);
    const $ = cheerio.load(decoded);
    const iframe = $("iframe").first().attr("src");
    if (!iframe) throw new SourceRequestError("Iframe server tidak ditemukan", this.baseUrl);
    return iframe;
  }

  private async resolveEmbedPage(embedUrl: string): Promise<{
    mediaUrl: string;
    mediaType: "mp4" | "hls";
    headers: Record<string, string>;
    server: string;
  }> {
    const { hostname } = new URL(embedUrl);
    const host = hostname.toLowerCase();
    const headers = {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      referer: `${this.baseUrl}/`,
    };

    if (host.includes("filedon") || host.includes("uservideo") || host.includes("userdrive") || host.includes("samevideo")) {
      const html = await this.client.requestText(embedUrl, { headers }, { maxAttempts: 2 });
      const $ = cheerio.load(html);
      const dataPage = $("#app").attr("data-page");
      if (!dataPage) throw new SourceRequestError("Data video Filedon tidak ditemukan", embedUrl);
      const parsed = JSON.parse(dataPage) as { props?: { url?: unknown } };
      const mediaUrl = typeof parsed.props?.url === "string" ? parsed.props.url : "";
      if (!mediaUrl) throw new SourceRequestError("URL video Filedon tidak ditemukan", embedUrl);
      return { mediaUrl, mediaType: "mp4", headers, server: "filedon" };
    }

    if (host.includes("desustream")) {
      const html = await this.client.requestText(embedUrl, { headers }, { maxAttempts: 2 });
      const match = html.match(/sources\s*:\s*\[\s*\{[\s\S]{0,600}?file\s*:\s*['"]([^'"]+)['"]/i) ??
        html.match(/file\s*:\s*['"]([^'"]+\.(?:mp4|m3u8)[^'"]*)['"]/i);
      const mediaUrl = match?.[1];
      if (!mediaUrl) throw new SourceRequestError("URL video DesuStream tidak ditemukan", embedUrl);
      return {
        mediaUrl,
        mediaType: /\.m3u8(?:$|\?)/i.test(mediaUrl) ? "hls" : "mp4",
        headers,
        server: "desustream",
      };
    }

    if (host.includes("mp4upload")) {
      const html = await this.client.requestText(embedUrl, { headers }, { maxAttempts: 2 });
      const match = html.match(/player\.src\(\s*\{[\s\S]{0,400}?src\s*:\s*["']([^"']+)["']/i) ??
        html.match(/src\s*:\s*["']([^"']+\.mp4[^"']*)["']/i);
      if (!match?.[1]) throw new SourceRequestError("URL video Mp4upload tidak ditemukan", embedUrl);
      return { mediaUrl: match[1], mediaType: "mp4", headers, server: "mp4upload" };
    }

    throw new SourceRequestError(`Server embed belum didukung: ${host}`, embedUrl);
  }

  async resolveStoredEmbed(embedUrl: string): Promise<{
    mediaUrl: string;
    mediaType: "mp4" | "hls";
    headers: Record<string, string>;
  }> {
    const resolved = await this.resolveEmbedPage(embedUrl);
    return {
      mediaUrl: resolved.mediaUrl,
      mediaType: resolved.mediaType,
      headers: resolved.headers,
    };
  }

  async resolveEpisodeStream(
    episodeUrl: string,
    onProgress?: (stage: string) => void
  ): Promise<SourceEpisodeResolution> {
    onProgress?.("episode-page");
    const html = await this.client.requestText(episodeUrl);
    const { mirrors, nonceAction, action } = parseMirrors(html, this.baseUrl);
    const $ = cheerio.load(html);
    const defaultIframe = $("#pembed iframe, .player-embed iframe").first().attr("src") ?? null;
    let unresolvedCandidates = 0;

    if (mirrors.length > 0 && nonceAction && action) {
      onProgress?.("nonce");
      const nonce = await this.getNonce(nonceAction);
      for (const mirror of mirrors) {
        if (serverPriority(mirror.server) >= 90) continue;
        try {
          onProgress?.("mirror-request");
          const embedUrl = await this.resolveMirror(mirror, nonce, action);
          unresolvedCandidates += 1;
          onProgress?.("mirror-embed");
          const resolved = await this.resolveEmbedPage(embedUrl);
          onProgress?.("mirror-probe");
          const probe = await probeMediaStream(resolved.mediaUrl, resolved.headers);
          return {
            embedUrl,
            mediaUrl: resolved.mediaUrl,
            mediaType: resolved.mediaType,
            quality: mirror.quality,
            server: resolved.server,
            headers: resolved.headers,
            expiresAt: new Date(Date.now() + STREAM_URL_TTL_MS).toISOString(),
            bytesVerified: probe.bytesVerified,
          };
        } catch {
          // Try the next mirror. A failed host must not invalidate the episode.
        }
      }
    }

    if (defaultIframe) {
      try {
        unresolvedCandidates += 1;
        onProgress?.("default-embed");
        const resolved = await this.resolveEmbedPage(defaultIframe);
        onProgress?.("default-probe");
        const probe = await probeMediaStream(resolved.mediaUrl, resolved.headers);
        return {
          embedUrl: defaultIframe,
          mediaUrl: resolved.mediaUrl,
          mediaType: resolved.mediaType,
          quality: "default",
          server: resolved.server,
          headers: resolved.headers,
          expiresAt: new Date(Date.now() + STREAM_URL_TTL_MS).toISOString(),
          bytesVerified: probe.bytesVerified,
        };
      } catch {
        // Fall through to the explicit failure below.
      }
    }

    if (unresolvedCandidates === 0) {
      throw new SourceRequestError(
        "Server player tidak dapat dihubungi; status episode dipertahankan",
        episodeUrl
      );
    }

    throw new NoPlayableStreamError("Tidak ada stream yang bisa diverifikasi", episodeUrl);
  }
}

export function createOtakudesuAdapter(): OtakudesuAdapter {
  return new OtakudesuAdapter();
}
