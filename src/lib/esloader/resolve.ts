import { igdl, ttdl } from "btch-downloader";

export type EsLoaderPlatform = "tiktok" | "instagram";

export type EsLoaderOption = {
  id: string;
  label: string;
  kind: "video" | "audio" | "image";
  format: string;
  quality: string;
  watermark: boolean;
  url: string;
  sizeBytes?: number | null;
};

export type EsLoaderMedia = {
  platform: EsLoaderPlatform;
  sourceUrl: string;
  id: string;
  title: string;
  author: string;
  thumbnail: string | null;
  durationSeconds: number | null;
  stats?: {
    plays?: number;
    likes?: number;
    comments?: number;
    shares?: number;
  };
  options: EsLoaderOption[];
};

export class EsLoaderError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "EsLoaderError";
    this.code = code;
    this.status = status;
  }
}

export function detectPlatform(rawUrl: string): EsLoaderPlatform | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
  if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
  return null;
}

function absolute(mediaUrl: unknown): string | null {
  if (typeof mediaUrl !== "string" || mediaUrl.trim() === "") return null;
  const value = mediaUrl.trim();
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("//")) return `https:${value}`;
  return `https://www.tikwm.com${value.startsWith("/") ? "" : "/"}${value}`;
}

function tiktokId(url: string): string {
  const match = url.match(/\/video\/(\d+)/);
  return match?.[1] ?? "";
}

function instagramId(url: string): string {
  const match = url.match(/\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  return match?.[2] ?? "";
}

/* -------------------------------------------------------------------------- */
/* TikTok                                                                     */
/* -------------------------------------------------------------------------- */

/** Jalur utama: btch-downloader (ttdl). */
async function resolveTikTokLibrary(url: string): Promise<EsLoaderMedia | null> {
  const data = await ttdl(url);
  if (!data.status) {
    throw new EsLoaderError(
      "resolve_failed",
      data.message?.trim() || "Tautan TikTok tidak dapat dibaca. Pastikan video bersifat publik.",
      422,
    );
  }

  const videos = (data.video ?? []).filter((item) => typeof item === "string" && item.trim());
  const audios = (data.audio ?? []).filter((item) => typeof item === "string" && item.trim());
  const thumbnail = absolute(data.thumbnail);

  // Backend kadang membalas status true dengan daftar kosong.
  if (videos.length === 0 && audios.length === 0) return null;

  const options: EsLoaderOption[] = [];
  videos.forEach((videoUrl, index) => {
    options.push({
      id: `tiktok-video-${index + 1}`,
      label: index === 0 ? "Video" : `Video ${index + 1}`,
      kind: "video",
      format: "mp4",
      quality: index === 0 ? "Standar" : `Pilihan ${index + 1}`,
      watermark: false,
      url: videoUrl,
    });
  });
  audios.forEach((audioUrl, index) => {
    options.push({
      id: `tiktok-audio-${index + 1}`,
      label: index === 0 ? "Audio" : `Audio ${index + 1}`,
      kind: "audio",
      format: "mp3",
      quality: "Standar",
      watermark: false,
      url: audioUrl,
    });
  });

  return {
    platform: "tiktok",
    sourceUrl: url,
    id: tiktokId(url),
    title: (data.title ?? "").trim() || (data.title_audio ?? "").trim() || "Video TikTok",
    author: "",
    thumbnail,
    durationSeconds: null,
    options,
  };
}

type TikwmData = {
  id?: string | number;
  title?: string;
  duration?: number;
  cover?: string;
  origin_cover?: string;
  play?: string;
  hdplay?: string;
  wmplay?: string;
  music?: string;
  size?: number;
  wm_size?: number;
  hd_size?: number;
  images?: string[];
  play_count?: number;
  digg_count?: number;
  comment_count?: number;
  share_count?: number;
  author?: { nickname?: string; unique_id?: string };
};

type TikwmResponse = {
  code?: number;
  msg?: string;
  data?: TikwmData;
};

/** Cadangan: resolver publik tikwm bila backend library sedang kosong. */
async function resolveTikTokFallback(url: string): Promise<EsLoaderMedia> {
  const endpoint = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: { "user-agent": "YasHub-ESLoader/1.0" },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
  } catch {
    throw new EsLoaderError(
      "resolver_unreachable",
      "Resolver TikTok tidak dapat dijangkau. Coba lagi sebentar.",
      502,
    );
  }

  if (!response.ok) {
    throw new EsLoaderError(
      "resolver_http",
      `Resolver TikTok membalas dengan status ${response.status}.`,
      502,
    );
  }

  let payload: TikwmResponse;
  try {
    payload = (await response.json()) as TikwmResponse;
  } catch {
    throw new EsLoaderError("resolver_invalid", "Balasan resolver tidak dapat dibaca.", 502);
  }

  const data = payload.data;
  if (payload.code !== 0 || !data) {
    throw new EsLoaderError(
      "resolve_failed",
      payload.msg?.trim() || "Tautan TikTok tidak dapat dibaca. Pastikan video bersifat publik.",
      422,
    );
  }

  const options: EsLoaderOption[] = [];
  const video = absolute(data.play);
  const videoHd = absolute(data.hdplay);
  const videoWm = absolute(data.wmplay);

  if (video) {
    options.push({
      id: "tiktok-video",
      label: "Video",
      kind: "video",
      format: "mp4",
      quality: "Standar",
      watermark: false,
      url: video,
      sizeBytes: typeof data.size === "number" ? data.size : null,
    });
  }
  if (videoHd) {
    options.push({
      id: "tiktok-video-hd",
      label: "Video HD",
      kind: "video",
      format: "mp4",
      quality: "HD",
      watermark: false,
      url: videoHd,
      sizeBytes: typeof data.hd_size === "number" ? data.hd_size : null,
    });
  }
  if (videoWm) {
    options.push({
      id: "tiktok-video-watermark",
      label: "Video (watermark)",
      kind: "video",
      format: "mp4",
      quality: "Standar",
      watermark: true,
      url: videoWm,
      sizeBytes: typeof data.wm_size === "number" ? data.wm_size : null,
    });
  }
  (data.images ?? []).forEach((image, index) => {
    const imageUrl = absolute(image);
    if (!imageUrl) return;
    options.push({
      id: `tiktok-image-${index + 1}`,
      label: `Foto ${index + 1}`,
      kind: "image",
      format: "jpg",
      quality: "Original",
      watermark: false,
      url: imageUrl,
    });
  });
  const music = absolute(data.music);
  if (music) {
    options.push({
      id: "tiktok-music",
      label: "Audio",
      kind: "audio",
      format: "mp3",
      quality: "Standar",
      watermark: false,
      url: music,
    });
  }

  if (options.length === 0) {
    throw new EsLoaderError("no_media", "Tidak ada media yang bisa diunduh dari tautan ini.", 422);
  }

  return {
    platform: "tiktok",
    sourceUrl: url,
    id: String(data.id ?? tiktokId(url)),
    title: (data.title ?? "").trim(),
    author: data.author?.nickname?.trim() || data.author?.unique_id?.trim() || "",
    thumbnail: absolute(data.cover) ?? absolute(data.origin_cover),
    durationSeconds: typeof data.duration === "number" ? data.duration : null,
    stats: {
      plays: data.play_count,
      likes: data.digg_count,
      comments: data.comment_count,
      shares: data.share_count,
    },
    options,
  };
}

async function resolveTikTok(url: string): Promise<EsLoaderMedia> {
  let fallbackMessage: string | null = null;
  try {
    const viaLibrary = await resolveTikTokLibrary(url);
    if (viaLibrary) return viaLibrary;
  } catch (error) {
    fallbackMessage = error instanceof Error ? error.message : null;
  }
  try {
    return await resolveTikTokFallback(url);
  } catch (error) {
    if (fallbackMessage && error instanceof EsLoaderError) {
      throw new EsLoaderError(error.code, fallbackMessage, error.status);
    }
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/* Instagram                                                                  */
/* -------------------------------------------------------------------------- */

async function mediaKind(mediaUrl: string): Promise<"video" | "image"> {
  try {
    const response = await fetch(mediaUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.startsWith("image/")) return "image";
    if (contentType.startsWith("video/")) return "video";
  } catch {
    // lanjut ke tebakan dari ekstensi
  }
  return /\.(jpe?g|png|webp)(\?|$)/i.test(mediaUrl) ? "image" : "video";
}

async function resolveInstagram(url: string): Promise<EsLoaderMedia> {
  const data = await igdl(url);
  if (!data.status) {
    throw new EsLoaderError(
      "resolve_failed",
      data.message?.trim() ||
        "Tautan Instagram tidak dapat dibaca. Pastikan postingan bersifat publik.",
      422,
    );
  }

  const items = (data.result ?? []).filter((item) => item && item.url);
  if (items.length === 0) {
    throw new EsLoaderError("no_media", "Tidak ada media yang bisa diunduh dari tautan ini.", 422);
  }

  const kinds = await Promise.all(items.map((item) => mediaKind(item.url)));
  const options: EsLoaderOption[] = items.map((item, index) => {
    const kind = kinds[index];
    return {
      id: `instagram-media-${index + 1}`,
      label: kind === "video" ? `Video ${index + 1}` : `Foto ${index + 1}`,
      kind,
      format: kind === "video" ? "mp4" : "jpg",
      quality: "Original",
      watermark: false,
      url: item.url,
    };
  });

  return {
    platform: "instagram",
    sourceUrl: url,
    id: instagramId(url),
    title: "Postingan Instagram",
    author: "",
    thumbnail: items[0]?.thumbnail || null,
    durationSeconds: null,
    options,
  };
}

export async function resolveMedia(rawUrl: string): Promise<EsLoaderMedia> {
  const platform = detectPlatform(rawUrl);
  if (!platform) {
    throw new EsLoaderError(
      "unsupported_url",
      "Hanya tautan TikTok dan Instagram yang didukung saat ini.",
      400,
    );
  }
  if (platform === "tiktok") return resolveTikTok(rawUrl);
  return resolveInstagram(rawUrl);
}
