/**
 * Internet Archive adapter — free, legal streaming for public-domain and
 * Creative Commons anime films.
 *
 * Why this provider qualifies (unlike Wajik/Sanka):
 * - archive.org is a legitimate digital library hosting public-domain and
 *   Creative Commons works; playback goes through the OFFICIAL archive.org
 *   embedded player, so distribution and playback rights stay with the library.
 * - Public REST APIs, no API key required, CORS-enabled, documented:
 *   https://archive.org/advancedsearch.php and https://archive.org/metadata/{id}
 * - No scraping, no region/age/embedding bypass.
 *
 * License caveats are surfaced per item: items with a licenseurl are marked
 * "cc"; items without one stay "unknown" and are labeled for review — an
 * item's presence on archive.org is treated as library-provided, and items
 * flagged by rightsholders are removed by the library itself.
 *
 * Docs: https://archive.org/advancedsearch.php (q, fl, rows, page, output=json)
 */

export const ARCHIVE_SEARCH_URL = "https://archive.org/advancedsearch.php";
export const ARCHIVE_METADATA_URL = "https://archive.org/metadata";
export const ARCHIVE_EMBED_URL = "https://archive.org/embed";
export const ARCHIVE_THUMBNAIL_URL = "https://archive.org/services/img";

const REQUEST_TIMEOUT_MS = 12000;

export type ArchiveLicenseStatus = "cc" | "public-domain-marker" | "unknown";

export interface ArchiveAnime {
  identifier: string;
  title: string;
  description: string | null;
  year: number | null;
  creator: string | null;
  licenseStatus: ArchiveLicenseStatus;
  embedUrl: string;
  detailUrl: string;
  posterUrl: string;
}

export class ArchiveRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArchiveRequestError";
  }
}

interface ArchiveSearchDoc {
  identifier?: string;
  title?: string | string[];
  description?: string | string[];
  year?: number | string;
  creator?: string | string[];
  licenseurl?: string | string[];
}

interface ArchiveSearchResponse {
  response?: {
    numFound?: number;
    docs?: ArchiveSearchDoc[];
  };
}

function firstString(value: string | string[] | undefined): string | null {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (Array.isArray(value)) {
    const first = value.find((v) => typeof v === "string" && v.trim() !== "");
    return first ? first.trim() : null;
  }
  return null;
}

function stripHtml(value: string | null): string | null {
  if (!value) return null;
  const text = value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text || null;
}

export function mapArchiveDoc(doc: ArchiveSearchDoc): ArchiveAnime | null {
  const identifier = typeof doc.identifier === "string" ? doc.identifier : null;
  const title = firstString(doc.title);
  if (!identifier || !title) return null;

  const licenseUrl = firstString(doc.licenseurl);
  const licenseStatus: ArchiveLicenseStatus = licenseUrl
    ? licenseUrl.includes("creativecommons.org")
      ? "cc"
      : "public-domain-marker"
    : "unknown";

  const yearRaw = typeof doc.year === "number" ? doc.year : Number(String(doc.year ?? "").slice(0, 4));

  return {
    identifier,
    title,
    description: stripHtml(firstString(doc.description)),
    year: Number.isFinite(yearRaw) && yearRaw > 1800 ? yearRaw : null,
    creator: firstString(doc.creator),
    licenseStatus,
    embedUrl: `${ARCHIVE_EMBED_URL}/${encodeURIComponent(identifier)}`,
    detailUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
    posterUrl: `${ARCHIVE_THUMBNAIL_URL}/${encodeURIComponent(identifier)}`,
  };
}

/** Search public anime films on archive.org (movies only), paginated. */
export async function searchArchiveAnime(params: {
  query?: string;
  page?: number;
  rows?: number;
}): Promise<{ items: ArchiveAnime[]; total: number; page: number; hasNextPage: boolean }> {
  const page = Math.max(1, Math.trunc(params.page ?? 1));
  const rows = Math.min(50, Math.max(1, Math.trunc(params.rows ?? 12)));
  const baseQuery = 'mediatype:movies AND (subject:"anime" OR title:"anime")';
  const q = params.query?.trim()
    ? `${baseQuery} AND ${params.query.trim()}`
    : baseQuery;

  const url = new URL(ARCHIVE_SEARCH_URL);
  url.searchParams.set("q", q);
  url.searchParams.set("fl[]", "identifier,title,description,year,creator,licenseurl");
  url.searchParams.set("sort[]", "downloads desc");
  url.searchParams.set("rows", String(rows));
  url.searchParams.set("page", String(page));
  url.searchParams.set("output", "json");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (response.status === 429) {
      throw new ArchiveRequestError("Batas permintaan Internet Archive tercapai");
    }
    if (!response.ok) {
      throw new ArchiveRequestError(`Internet Archive HTTP ${response.status}`);
    }
    const payload = (await response.json()) as ArchiveSearchResponse;
    const docs = payload.response?.docs ?? [];
    const numFound = payload.response?.numFound ?? 0;
    return {
      items: docs.map(mapArchiveDoc).filter((item): item is ArchiveAnime => item !== null),
      total: numFound,
      page,
      hasNextPage: page * rows < numFound,
    };
  } catch (error) {
    if (error instanceof ArchiveRequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ArchiveRequestError("Permintaan Internet Archive habis waktu");
    }
    throw new ArchiveRequestError("Gagal menghubungi Internet Archive");
  } finally {
    clearTimeout(timeout);
  }
}
