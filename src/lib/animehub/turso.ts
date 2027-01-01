import type { Client } from "@libsql/client";
import { createClient } from "@libsql/client";

export interface TursoReadResult<T> {
  items: T[];
  nextCursor?: string | null;
  version: number;
}

export interface TursoCatalogAnime {
  id: string;
  slug: string;
  title: string;
  titleAlt: string | null;
  synopsis: string | null;
  posterUrl: string | null;
  year: number | null;
  type: string | null;
  genres: string[];
  totalEpisodes: number | null;
  regularEpisodeCount: number | null;
  verifiedEpisodeCount: number | null;
  publicationStatus: "HIDDEN" | "COMING_SOON" | "PLAYABLE";
  sourceStatus: "ONGOING" | "COMPLETED" | "UPCOMING";
  firstAiredAt: number | null;
  lastEpisodeAt: number | null;
  airingDay: number | null;
  airingTime: string | null;
  airingStatus?: string | null;
  airingEpisode?: number | null;
  airingAt?: number | null;
  trailerUrl: string | null;
  studio?: string | null;
  season?: string | null;
  updatedAt: number;
  viewCount: number;
  lastViewedAt: number | null;
}

export type CatalogSort = "popular" | "newest" | "title" | "random";

export interface TursoCatalogPage {
  items: TursoCatalogAnime[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  version: number;
}

export interface CatalogQueryFilters {
  year?: number | null;
  genre?: string | null;
  type?: string | null;
}

export interface TursoEpisodeStream {
  id: string;
  quality: string;
  playbackMode: "direct" | "embed";
  embedUrl?: string;
}

export interface TursoEpisode {
  id: string;
  number?: number;
  episodeKey: string;
  title: string | null;
  isSpecial: boolean;
  verifiedAt: number | null;
  streams: TursoEpisodeStream[];
}

export interface TursoCatalogDetail {
  anime: TursoCatalogAnime;
  episodes: TursoEpisode[];
  version: number;
}

export interface PlaybackStream {
  streamId: string;
  episodeId: string;
  animeId: string;
  mediaUrl: string;
  embedUrl?: string;
  playbackMode: "direct" | "embed";
  mediaType: "mp4" | "hls";
  headers: Record<string, string>;
  quality: string;
  server: string;
  verifiedAt: number;
  expiresAt: number;
}

let _client: Client | null = null;

function getDatabaseUrl(): string {
  const url = process.env.ANIMEHUB_TURSO_URL || process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error("ANIMEHUB_TURSO_URL/TURSO_DATABASE_URL belum diset");
  }
  return url;
}

function getAuthToken(): string | undefined {
  return (
    process.env.ANIMEHUB_TURSO_AUTH_TOKEN ||
    process.env.TURSO_AUTH_TOKEN ||
    undefined
  );
}

function getClient(): Client {
  if (!_client) {
    _client = createClient({
      url: getDatabaseUrl(),
      authToken: getAuthToken(),
    });
  }
  return _client;
}

async function readCatalogVersion(client: Client): Promise<number> {
  const result = await client.execute(
    "SELECT version FROM catalog_version WHERE id = 1",
  );
  return Number(result.rows[0]?.version ?? 0);
}

const PUBLIC_ANIME_COLUMNS = `
  id, slug, title, title_alt, synopsis, poster_url, year, type, genres,
  total_episodes, regular_episode_count, verified_episode_count,
  publication_status, source_status, first_aired_at, last_episode_at,
  airing_day, airing_time, trailer_url, updated_at,
  view_count, last_viewed_at
`;

interface CatalogRow {
  [key: string]: unknown;
}

function asNullableNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function parseGenres(value: unknown): string[] {
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function parseHeaders(value: unknown): Record<string, string> {
  if (typeof value !== "string" || !value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const headers: Record<string, string> = {};
    for (const [name, headerValue] of Object.entries(parsed)) {
      if (typeof headerValue === "string") headers[name] = headerValue;
    }
    return headers;
  } catch {
    return {};
  }
}

function publicAnime(row: CatalogRow): TursoCatalogAnime {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    titleAlt: row.title_alt ? String(row.title_alt) : null,
    synopsis: row.synopsis ? String(row.synopsis) : null,
    posterUrl: row.poster_url ? String(row.poster_url) : null,
    year: asNullableNumber(row.year),
    type: row.type ? String(row.type) : null,
    genres: parseGenres(row.genres),
    totalEpisodes: asNullableNumber(row.total_episodes),
    regularEpisodeCount: asNullableNumber(row.regular_episode_count),
    verifiedEpisodeCount: asNullableNumber(row.verified_episode_count),
    publicationStatus: String(row.publication_status) as TursoCatalogAnime["publicationStatus"],
    sourceStatus: String(row.source_status) as TursoCatalogAnime["sourceStatus"],
    firstAiredAt: asNullableNumber(row.first_aired_at),
    lastEpisodeAt: asNullableNumber(row.last_episode_at),
    airingDay: asNullableNumber(row.airing_day),
    airingTime: row.airing_time ? String(row.airing_time) : null,
    airingStatus: row.airing_status ? String(row.airing_status) : null,
    trailerUrl: row.trailer_url ? String(row.trailer_url) : null,
    studio: row.studio ? String(row.studio) : null,
    season: row.season ? String(row.season) : null,
    updatedAt: Number(row.updated_at),
    viewCount: Number(row.view_count ?? 0),
    lastViewedAt: asNullableNumber(row.last_viewed_at),
  };
}

function prefixedPublicColumns(prefix: string): string {
  return PUBLIC_ANIME_COLUMNS.split(",")
    .map((column) => column.trim())
    .filter(Boolean)
    .map((column) => `${prefix}.${column}`)
    .join(", ");
}

function catalogOrderBy(sort: CatalogSort): string {
  // "random" hanya ditangani snapshot; fallback Turso memakai urutan terbaru.
  if (sort === "newest" || sort === "random") return "updated_at DESC, id DESC";
  if (sort === "title") return "title COLLATE NOCASE ASC, id ASC";
  return "view_count DESC, updated_at DESC, id DESC";
}

export async function tursoListCatalogPage(args: {
  publicationStatus?: "PLAYABLE" | "COMING_SOON" | "ALL";
  page?: number;
  pageSize?: number;
  sort?: CatalogSort;
  year?: number | null;
}): Promise<TursoCatalogPage> {
  const status = args.publicationStatus ?? "PLAYABLE";
  const pageSize = Math.min(Math.max(args.pageSize ?? 50, 1), 50);
  const sort: CatalogSort = args.sort ?? "popular";
  const client = getClient();

  const conditions =
    status === "ALL"
      ? ["publication_status IN ('PLAYABLE','COMING_SOON')"]
      : ["publication_status = ?"];
  const sqlArgs: (string | number)[] = status === "ALL" ? [] : [status];
  if (args.year) {
    conditions.push("year = ?");
    sqlArgs.push(args.year);
  }
  const where = conditions.join(" AND ");

  const countResult = await client.execute({
    sql: `SELECT COUNT(*) AS total FROM anime WHERE ${where}`,
    args: sqlArgs,
  });
  const total = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(Math.floor(args.page ?? 1), 1), totalPages);

  const result = await client.execute({
    sql: `SELECT ${PUBLIC_ANIME_COLUMNS}
          FROM anime
          WHERE ${where}
          ORDER BY ${catalogOrderBy(sort)}
          LIMIT ? OFFSET ?`,
    args: [...sqlArgs, pageSize, (page - 1) * pageSize],
  });

  return {
    items: result.rows.map((row) => publicAnime(row)),
    total,
    page,
    pageSize,
    totalPages,
    version: await readCatalogVersion(client),
  };
}

export async function tursoListCatalog(args: {
  publicationStatus?: "PLAYABLE" | "COMING_SOON" | "HIDDEN";
  cursor?: string | null;
  pageSize?: number;
}): Promise<TursoReadResult<TursoCatalogAnime>> {
  const status = args.publicationStatus ?? "PLAYABLE";
  if (status === "HIDDEN") {
    throw new Error("Status katalog tidak valid");
  }

  const pageSize = Math.min(Math.max(args.pageSize ?? 18, 1), 50);
  const client = getClient();

  const cursor = args.cursor;
  const cursorSql = cursor
    ? " AND (updated_at < ? OR (updated_at = ? AND id < ?))"
    : "";
  const cursorArgs = cursor
    ? Buffer.from(cursor, "base64url").toString("utf8") || []
    : [];

  let decodedCursor: { updatedAt: number; id: string } | null = null;
  if (cursor) {
    try {
      decodedCursor = JSON.parse(
        Buffer.from(cursor, "base64url").toString("utf8"),
      );
    } catch {
      throw new Error("Cursor tidak valid");
    }
  }

  const sqlArgs: (string | number)[] = [status];
  if (decodedCursor) {
    sqlArgs.push(
      decodedCursor.updatedAt,
      decodedCursor.updatedAt,
      decodedCursor.id,
    );
  }
  sqlArgs.push(pageSize + 1);

  const result = await client.execute({
    sql: `SELECT ${PUBLIC_ANIME_COLUMNS}
          FROM anime
          WHERE publication_status = ?${cursorSql}
          ORDER BY updated_at DESC, id DESC
          LIMIT ?`,
    args: sqlArgs,
  });

  const hasMore = result.rows.length > pageSize;
  const rows = result.rows.slice(0, pageSize);
  const last = rows[rows.length - 1];
  const nextCursor =
    hasMore && last
      ? Buffer.from(
          JSON.stringify({ updatedAt: Number(last.updated_at), id: String(last.id) }),
        )
            .toString("base64url")
      : null;

  return {
    items: rows.map((row) => publicAnime(row)),
    nextCursor,
    version: await readCatalogVersion(client),
  };
}

export async function tursoSearchCatalog(args: {
  text: string;
  publicationStatus?: "PLAYABLE" | "COMING_SOON" | "ALL";
  page?: number;
  pageSize?: number;
  sort?: "relevance" | CatalogSort;
  year?: number | null;
  genre?: string | null;
  type?: string | null;
}): Promise<TursoCatalogPage> {
  const status = args.publicationStatus ?? "PLAYABLE";
  const client = getClient();
  const pageSize = Math.min(Math.max(args.pageSize ?? 24, 1), 50);

  const tokens = args.text.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (!tokens || tokens.length === 0) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      version: 0,
    };
  }

  // Prefix match per token on title AND judul alternatif.
  const ftsQuery = tokens
    .map((token) => {
      const quoted = `"${token.replaceAll('"', '""')}"*`;
      return `(title : ${quoted} OR title_alt : ${quoted})`;
    })
    .join(" AND ");

  const conditions = ["anime_fts MATCH ?"];
  const sqlArgs: (string | number)[] = [ftsQuery];
  if (status === "ALL") {
    conditions.push("a.publication_status IN ('PLAYABLE','COMING_SOON')");
  } else {
    conditions.push("a.publication_status = ?");
    sqlArgs.push(status);
  }
  if (args.year) {
    conditions.push("a.year = ?");
    sqlArgs.push(args.year);
  }
  if (args.type) {
    conditions.push("a.type = ?");
    sqlArgs.push(args.type);
  }
  if (args.genre) {
    const escaped = args.genre.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
    conditions.push("a.genres LIKE ? ESCAPE '\\'");
    sqlArgs.push(`%"${escaped}"%`);
  }
  const where = conditions.join(" AND ");

  const countResult = await client.execute({
    sql: `SELECT COUNT(*) AS total
          FROM anime a
          JOIN anime_fts ON anime_fts.anime_id = a.id
          WHERE ${where}`,
    args: sqlArgs,
  });
  const total = Number(countResult.rows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(Math.floor(args.page ?? 1), 1), totalPages);

  const sort = args.sort ?? "relevance";
  const orderBy =
    sort === "popular"
      ? "a.view_count DESC, a.updated_at DESC, a.id DESC"
      : sort === "newest"
        ? "a.updated_at DESC, a.id DESC"
        : sort === "title"
          ? "a.title COLLATE NOCASE ASC, a.id ASC"
          : "bm25(anime_fts) ASC, a.view_count DESC, a.updated_at DESC, a.id DESC";

  const result = await client.execute({
    sql: `SELECT ${prefixedPublicColumns("a")}
          FROM anime a
          JOIN anime_fts ON anime_fts.anime_id = a.id
          WHERE ${where}
          ORDER BY ${orderBy}
          LIMIT ? OFFSET ?`,
    args: [...sqlArgs, pageSize, (page - 1) * pageSize],
  });

  return {
    items: result.rows.map((row) => publicAnime(row)),
    total,
    page,
    pageSize,
    totalPages,
    version: await readCatalogVersion(client),
  };
}

export async function tursoGetAnimeDetail(slug: string): Promise<TursoCatalogDetail | null> {
  const client = getClient();

  const animeResult = await client.execute({
    sql: `SELECT ${PUBLIC_ANIME_COLUMNS} FROM anime WHERE slug = ?`,
    args: [slug],
  });
  const animeRow = animeResult.rows[0] as CatalogRow | undefined;
  if (!animeRow || animeRow.publication_status === "HIDDEN") return null;

  const episodeResult = await client.execute({
    sql: `SELECT id, number, episode_key, title, is_special, verified_at
          FROM episodes
          WHERE anime_id = ? AND status = 'VERIFIED'
          ORDER BY CASE WHEN number IS NULL THEN 1 ELSE 0 END, number ASC, episode_key ASC`,
    args: [String(animeRow.id)],
  });

  const episodes: TursoEpisode[] = episodeResult.rows.map((row) => ({
    id: String(row.id),
    number:
      row.number === null || row.number === undefined
        ? undefined
        : Number(row.number),
    episodeKey: String(row.episode_key),
    title: row.title ? String(row.title) : null,
    isSpecial: Number(row.is_special) === 1,
    verifiedAt: asNullableNumber(row.verified_at),
    streams: [],
  }));

  if (episodes.length > 0) {
    // Fetch streams in batches of 400 episodes
    for (let index = 0; index < episodes.length; index += 400) {
      const batch = episodes.slice(index, index + 400);
      const placeholders = batch.map(() => "?").join(",");
      const episodeIds = batch.map((e) => e.id);

      const streamResult = await client.execute({
        sql: `SELECT s.id, s.episode_id, s.quality, s.playback_mode, s.embed_url, s.stale_at
              FROM (
                SELECT id, episode_id, quality, playback_mode, embed_url, stale_at,
                       ROW_NUMBER() OVER (PARTITION BY episode_id ORDER BY verified_at DESC, id DESC) AS rn
                FROM streams
                WHERE episode_id IN (${placeholders})
              ) s
              WHERE s.rn <= 10 AND s.stale_at IS NULL
              ORDER BY s.episode_id, s.rn`,
        args: episodeIds,
      });

      for (const row of streamResult.rows) {
        const episode = episodes.find((e) => e.id === String(row.episode_id));
        if (!episode) continue;
        const mode = String(row.playback_mode ?? "direct") as "direct" | "embed";
        episode.streams.push({
          id: String(row.id),
          quality: String(row.quality),
          playbackMode: mode,
          embedUrl:
            mode === "embed" && row.embed_url ? String(row.embed_url) : undefined,
        });
      }
    }
  }

  return {
    anime: publicAnime(animeRow),
    episodes,
    version: await readCatalogVersion(client),
  };
}

/**
 * Lengkapi daftar episode dengan metadata stream (tanpa URL media).
 * Dipakai route detail setelah data anime/episode diambil dari snapshot.
 */
export async function tursoAttachStreams(episodes: TursoEpisode[]): Promise<void> {
  if (episodes.length === 0) return;
  const client = getClient();
  for (let index = 0; index < episodes.length; index += 400) {
    const batch = episodes.slice(index, index + 400);
    const placeholders = batch.map(() => "?").join(",");
    const streamResult = await client.execute({
      sql: `SELECT s.id, s.episode_id, s.quality, s.playback_mode, s.embed_url, s.stale_at
            FROM (
              SELECT id, episode_id, quality, playback_mode, embed_url, stale_at,
                     ROW_NUMBER() OVER (PARTITION BY episode_id ORDER BY verified_at DESC, id DESC) AS rn
              FROM streams
              WHERE episode_id IN (${placeholders})
            ) s
            WHERE s.rn <= 10 AND s.stale_at IS NULL
            ORDER BY s.episode_id, s.rn`,
      args: batch.map((episode) => episode.id),
    });
    const byId = new Map(batch.map((episode) => [episode.id, episode]));
    for (const row of streamResult.rows) {
      const episode = byId.get(String(row.episode_id));
      if (!episode) continue;
      const mode = String(row.playback_mode ?? "direct") as "direct" | "embed";
      episode.streams.push({
        id: String(row.id),
        quality: String(row.quality),
        playbackMode: mode,
        embedUrl:
          mode === "embed" && row.embed_url ? String(row.embed_url) : undefined,
      });
    }
  }
}

export async function tursoGetPlaybackStream(args: {
  token: string;
  streamId: string;
}): Promise<PlaybackStream | null> {
  const expectedToken = process.env.YASHUB_PLAYBACK_TOKEN;
  if (!expectedToken || args.token !== expectedToken) {
    throw new Error("Unauthorized");
  }

  const client = getClient();

  const result = await client.execute({
    sql: `SELECT s.id, s.episode_id, s.anime_id, s.media_url, s.embed_url,
                 s.playback_mode, s.media_type, s.headers, s.quality, s.server,
                 s.verified_at, s.expires_at, s.stale_at,
                 a.id AS anime_exists, a.content_policy AS anime_content_policy
          FROM streams s
          LEFT JOIN anime a ON a.id = s.anime_id
          WHERE s.id = ?`,
    args: [args.streamId],
  });

  const row = result.rows[0] as CatalogRow | undefined;
  if (!row) return null;
  if (row.stale_at !== null) return null;
  if (!row.anime_exists) return null;
  if (row.anime_content_policy === "blocked") return null;
  if (!row.embed_url && Number(row.expires_at) <= Date.now()) return null;

  return {
    streamId: String(row.id),
    episodeId: String(row.episode_id),
    animeId: String(row.anime_id),
    mediaUrl: String(row.media_url ?? ""),
    embedUrl: row.embed_url ? String(row.embed_url) : undefined,
    playbackMode: String(row.playback_mode ?? "direct") as "direct" | "embed",
    mediaType: String(row.media_type) as "mp4" | "hls",
    headers: parseHeaders(row.headers),
    quality: String(row.quality),
    server: String(row.server),
    verifiedAt: Number(row.verified_at),
    expiresAt: Number(row.expires_at),
  };
}

export async function tursoIncrementAnimeView(slug: string): Promise<boolean> {
  const client = getClient();
  const result = await client.execute({
    sql: `UPDATE anime
          SET view_count = view_count + 1, last_viewed_at = ?
          WHERE slug = ? AND publication_status IN ('PLAYABLE', 'COMING_SOON')`,
    args: [Date.now(), slug],
  });
  return Number(result.rowsAffected ?? 0) > 0;
}
