/**
 * Inventaris judul dari sumber cadangan.
 *
 * Modul ini hanya membaca daftar judul yang memang dipublikasikan sumber.
 * Detail judul, genre, episode, dan stream tetap diverifikasi terpisah pada
 * playable-backfill.ts. Tidak ada nama/URL sumber yang dikirim ke UI.
 */

import { isAdultOrExplicitContent } from "./content-safety";
import { getAnimeDbWriter } from "./db-writer";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { normalizeTitle } from "./title-match";

export type InventorySourceId = "animesail" | "otakudesu" | "oploverz";

export interface InventoryListItem {
  sourceId: InventorySourceId;
  sourceSlug: string;
  sourceTitle: string;
  sourceUrl?: string;
}

export interface InventorySyncResult {
  sourceId: InventorySourceId;
  fetched: number;
  upserted: number;
  safe: number;
  error?: string;
}

const FETCH_TIMEOUT_MS = 20000;

const INVENTORY_SOURCES: Record<
  InventorySourceId,
  { kind: "animesail-sitemap" | "otakudesu-sitemap" | "oploverz-list"; maxPages: number }
> = {
  animesail: { kind: "animesail-sitemap", maxPages: 12 },
  otakudesu: { kind: "otakudesu-sitemap", maxPages: 6 },
  oploverz: { kind: "oploverz-list", maxPages: 1 },
};

export const INVENTORY_SOURCE_IDS: InventorySourceId[] = [
  "animesail",
  "otakudesu",
  "oploverz",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

async function fetchText(url: string): Promise<{ text: string | null; status: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        Accept: "application/json,text/xml,text/html;q=0.9,*/*;q=0.8",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      },
      signal: controller.signal,
    });
    if (!response.ok) return { text: null, status: response.status };
    return { text: await response.text(), status: response.status };
  } catch {
    return { text: null, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

function titleFromSlug(slug: string): string {
  return slug
    .replace(/-sub-indo$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
    .trim();
}

function slugFromAnimeUrl(loc: string, host: string): string | null {
  try {
    const url = new URL(loc);
    if (!url.hostname.endsWith(host)) return null;
    const match = url.pathname.match(/\/anime\/([a-z0-9][a-z0-9-]*)\/?/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/** Ambil seluruh URL anime dari sitemap WordPress. */
export function parseAnimeSitemap(xml: string, host: string): Array<{ slug: string; url: string }> {
  const items: Array<{ slug: string; url: string }> = [];
  const seen = new Set<string>();
  for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
    const url = match[1].replace(/&amp;/g, "&");
    const slug = slugFromAnimeUrl(url, host);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    items.push({ slug, url });
  }
  return items;
}

/** Ambil kandidat dari respons daftar Oploverz (`data.sectionList[].animeList[]`). */
export function parseOploverzList(json: unknown): Array<{ slug: string; title: string }> {
  const root = isRecord(json) ? json : {};
  const data = isRecord(root.data) ? root.data : {};
  if (!Array.isArray(data.sectionList)) return [];

  const seen = new Set<string>();
  const items: Array<{ slug: string; title: string }> = [];
  for (const section of data.sectionList) {
    if (!isRecord(section) || !Array.isArray(section.animeList)) continue;
    for (const raw of section.animeList) {
      if (!isRecord(raw)) continue;
      const slug = asString(raw.slug);
      const title = asString(raw.title);
      if (!slug || !title || seen.has(slug)) continue;
      seen.add(slug);
      items.push({ slug, title });
    }
  }
  return items;
}

function extractOploverz(json: unknown): InventoryListItem[] {
  return parseOploverzList(json).map((item) => ({
    sourceId: "oploverz",
    sourceSlug: item.slug,
    sourceTitle: item.title,
  }));
}

async function fetchSitemapInventory(
  sourceId: "animesail" | "otakudesu",
  base: "https://anisail.com" | "https://otakudesu.host",
  maxPages: number
): Promise<InventoryListItem[]> {
  const path =
    sourceId === "animesail"
      ? (page: number) => `${base}/sitemap-post-type-anime-${page}.xml`
      : (page: number) => `${base}/anime-sitemap${page}.xml`;
  const host = new URL(base).hostname;
  const collected: InventoryListItem[] = [];
  const seen = new Set<string>();

  for (let page = 1; page <= maxPages; page += 1) {
    const { text, status } = await fetchText(path(page));
    if (!text) {
      if (status === 404) break;
      throw new Error(`Gagal mengambil sitemap halaman ${page} (status ${status})`);
    }
    for (const item of parseAnimeSitemap(text, host)) {
      if (seen.has(item.slug)) continue;
      seen.add(item.slug);
      collected.push({
        sourceId,
        sourceSlug: item.slug,
        sourceTitle: titleFromSlug(item.slug),
        sourceUrl: item.url,
      });
    }
  }
  return collected;
}

/**
 * Ambil seluruh judul sumber. Fungsi ini tidak menulis database.
 */
export async function fetchSourceInventory(sourceId: InventorySourceId): Promise<InventoryListItem[]> {
  const config = INVENTORY_SOURCES[sourceId];
  if (config.kind === "oploverz-list") {
    const { text } = await fetchText("https://wajik-anime-api-teal.vercel.app/oploverz/anime");
    if (!text) throw new Error("Daftar judul sumber cadangan gagal diambil");
    return extractOploverz(JSON.parse(text) as unknown);
  }
  return fetchSitemapInventory(
    sourceId as "animesail" | "otakudesu",
    config.kind === "animesail-sitemap" ? "https://anisail.com" : "https://otakudesu.host",
    config.maxPages
  );
}

/**
 * Simpan inventaris. Baris yang sudah ada hanya diperbarui judul/URL/waktu
 * terlihatnya; status verifikasi dan riwayat kegagalan tidak dihapus.
 */
export async function syncSourceInventory(
  sourceId: InventorySourceId
): Promise<InventorySyncResult> {
  const items = await fetchSourceInventory(sourceId);
  const safe = items.filter(
    (item) => !isAdultOrExplicitContent({ title: item.sourceTitle }) && Boolean(item.sourceSlug)
  );
  const writer = getAnimeDbWriter();
  let upserted = 0;

  if (!writer) {
    return { sourceId, fetched: items.length, upserted: 0, safe: safe.length, error: "Database belum dikonfigurasi" };
  }

  const now = new Date().toISOString();
  for (let index = 0; index < safe.length; index += 300) {
    const chunk = safe.slice(index, index + 300).map((item) => ({
      source_id: item.sourceId,
      source_slug: item.sourceSlug,
      source_title: item.sourceTitle,
      source_url: item.sourceUrl ?? null,
      last_seen_at: now,
      updated_at: now,
    }));
    const { error } = await writer
      .from("anime_source_inventory")
      .upsert(chunk, { onConflict: "source_id,source_slug" });
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return { sourceId, fetched: items.length, upserted, safe: safe.length, error: "Migrasi 025 belum dijalankan" };
      }
      return { sourceId, fetched: items.length, upserted, safe: safe.length, error: error.message };
    }
    upserted += chunk.length;
  }

  return { sourceId, fetched: items.length, upserted, safe: safe.length };
}

/**
 * Ringkasan inventaris untuk laporan internal. Tidak berisi URL sumber.
 */
export async function getInventoryCoverage(): Promise<{
  schemaReady: boolean;
  bySource: Array<{
    sourceId: string;
    total: number;
    pending: number;
    verified: number;
    unavailable: number;
    unmatched: number;
    ambiguous: number;
    adult: number;
    error: number;
  }>;
  total: number;
}> {
  const writer = getAnimeDbWriter();
  if (!writer) return { schemaReady: false, bySource: [], total: 0 };

  const sources = new Map<string, Record<string, number>>();
  let from = 0;
  const pageSize = 1000;
  const totals = new Map<string, number>();
  for (;;) {
    const { data, error } = await writer
      .from("anime_source_inventory")
      .select("source_id, status")
      .range(from, from + pageSize - 1);
    if (error) {
      return { schemaReady: !isSupabaseSchemaMissingError(error), bySource: [], total: 0 };
    }
    for (const row of data ?? []) {
      const source = String(row.source_id);
      const status = String(row.status ?? "pending");
      const bucket = sources.get(source) ?? {};
      bucket[status] = (bucket[status] ?? 0) + 1;
      bucket.total = (bucket.total ?? 0) + 1;
      sources.set(source, bucket);
      totals.set(status, (totals.get(status) ?? 0) + 1);
    }
    if ((data?.length ?? 0) < pageSize) break;
    from += pageSize;
  }

  const bySource = INVENTORY_SOURCE_IDS.map((sourceId) => {
    const bucket = sources.get(sourceId) ?? {};
    return {
      sourceId,
      total: bucket.total ?? 0,
      pending: bucket.pending ?? 0,
      verified: bucket.verified ?? 0,
      unavailable: bucket.unavailable ?? 0,
      unmatched: bucket.unmatched ?? 0,
      ambiguous: bucket.ambiguous ?? 0,
      adult: bucket.adult ?? 0,
      error: bucket.error ?? 0,
    };
  });

  return {
    schemaReady: true,
    bySource,
    total: Array.from(totals.values()).reduce((sum, value) => sum + value, 0),
  };
}

export { titleFromSlug, normalizeTitle };
