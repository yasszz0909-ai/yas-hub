/**
 * Base URL sumber streaming cadangan non-YouTube AnimeHub.
 * Ditulis literal di kode — TIDAK memakai environment variable.
 * Nilai kosong ("") berarti sumber nonaktif dan dilewati failover.
 * Jangan mengisi URL yang belum diverifikasi nyata.
 */

export const STREAMING_SOURCE_BASE_URLS = Object.freeze({
  sankavollereii: "",
  sansekai: "",
  oploverz: "https://wajik-anime-api-teal.vercel.app",
  otakudesu: "https://otakudesu-api.vercel.app",
  animesail: "https://anisail.com",
  akuari: "",
  anitop: "",
  consumet: "",
});

export type StreamingSourceId = keyof typeof STREAMING_SOURCE_BASE_URLS;

export function getStreamingSourceBaseUrl(id: string): string {
  const key = id as StreamingSourceId;
  const value = STREAMING_SOURCE_BASE_URLS[key];
  return typeof value === "string" ? value.replace(/\/+$/, "") : "";
}

export function isStreamingSourceConfigured(id: string): boolean {
  return Boolean(getStreamingSourceBaseUrl(id));
}
