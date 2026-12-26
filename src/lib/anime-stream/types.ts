/**
 * Shared types untuk AnimeHub Stream Resolver.
 * Digunakan oleh API route dan Frontend AnimePlayer.
 */

export type StreamType = "hls" | "mp4" | "youtube" | "archive" | "proxy" | "embed";

export interface SubtitleTrack {
  label: string;
  url: string;
  lang: "id" | "en" | "ja";
}

export interface StreamCandidate {
  id: string;
  label: string;
  type: StreamType;
  url: string;
  quality?: string;
  isSubId: boolean;
  /** true jika sumber adalah embed (mungkin menampilkan iklan). */
  hasAds?: boolean;
  /** Resolusi numerik, mis. 720. */
  resolution?: number;
  /** Nama server/penyedia sumber, mis. Otakudesu. */
  serverGroup?: string;
  /**
   * `direct` = berkas MP4/HLS yang diputar langsung oleh pemutar;
   * `embed` = halaman pemutar pihak lain yang mungkin menampilkan iklan.
   */
  kind?: "direct" | "embed";
  subtitles?: SubtitleTrack[];
}

export interface StreamResolverResult {
  sources: StreamCandidate[];
  cached: boolean;
  checkedAt: string;
  /** Daftar nomor episode yang tersedia dari sumber yang cocok. */
  episodes?: number[];
  /** Judul anime di sumber yang dipakai (untuk transparansi). */
  matchedTitle?: string;
  /** Skor kecocokan matchedTitle terhadap judul yang diminta (0..1). */
  matchScore?: number;
  /** Nama adapter/sumber yang berhasil. */
  source?: string;
  /** Jumlah sumber berbeda yang memberi kandidat valid untuk episode ini. */
  sourceCount?: number;
}

export interface StreamAdapter {
  name: string;
  priority: number;
  search(title: string): Promise<{ id: string; title: string }[]>;
  getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]>;
  resolveStreams(episodeUrl: string): Promise<StreamCandidate[]>;
}

export interface ResolverOptions {
  title: string;
  episode: number;
  malId?: number;
  /** ID anime AniList; dipakai untuk memutar sumber hasil verifikasi. */
  animeId?: number;
  /** Judul alternatif (english, synonyms) untuk pencocokan yang lebih akurat. */
  titles?: string[];
  /** Total episode menurut metadata (mis. AniList), untuk menolak sumber yang jelas beda format. */
  totalEpisodes?: number;
  /** Format menurut metadata (mis. TV, MOVIE, OVA). */
  format?: string;
}

export interface DomainConfig {
  domains: Record<string, string[]>;
  lastUpdated: string;
}
