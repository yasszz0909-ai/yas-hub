import type { Anime, AnimeDetail, MetadataProvider } from "../types";

/**
 * Merge metadata from a primary source with one or more complement sources.
 * Primary values always win; complements fill gaps and add missing genres,
 * studios, synonyms, related lists, and metadata source labels.
 */
export function mergeAnimeMetadata<T extends Anime>(primary: T, complement?: Partial<Anime> | null): T {
  if (!complement) return primary;
  const merged: Anime = { ...primary };
  const keys: (keyof Anime)[] = [
    "titleEnglish",
    "titleNative",
    "coverImage",
    "bannerImage",
    "synopsis",
    "duration",
    "season",
    "trailer",
    "siteUrl",
    "format",
    "year",
    "score",
    "episodes",
    "popularity",
  ];
  for (const key of keys) {
    if (merged[key] === undefined || merged[key] === null || merged[key] === "") {
      const val = complement[key];
      if (val !== undefined && val !== null && val !== "") {
        (merged as unknown as Record<string, unknown>)[key] = val;
      }
    }
  }

  // Lists: union without duplicates, primary order first.
  const unionStrings = (a?: string[], b?: string[]): string[] | undefined => {
    if (!Array.isArray(b) || b.length === 0) return a;
    const base = Array.isArray(a) ? a : [];
    const seen = new Set(base.map((v) => v.trim().toLowerCase()));
    const out = [...base];
    for (const value of b) {
      const trimmed = value?.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(trimmed);
    }
    return out;
  };
  merged.genres = unionStrings(merged.genres, complement.genres) ?? [];
  merged.synonyms = unionStrings(merged.synonyms, complement.synonyms) ?? [];
  if ((!merged.studios || merged.studios.length === 0) || complement.studios?.length) {
    merged.studios = unionStrings(merged.studios, complement.studios) ?? merged.studios;
  }

  // Provider labels: keep a record of every source that contributed data.
  const sources = new Set<MetadataProvider>();
  for (const p of primary.metadataSources ?? [primary.provider]) sources.add(p);
  for (const p of complement.metadataSources ?? [complement.provider]) {
    if (p) sources.add(p);
  }
  merged.metadataSources = Array.from(sources);

  if ((!merged.episodesList || merged.episodesList.length === 0) && complement.episodesList?.length) {
    merged.episodesList = complement.episodesList;
  }
  if ((!merged.releaseSchedule || merged.releaseSchedule.length === 0) && complement.releaseSchedule?.length) {
    merged.releaseSchedule = complement.releaseSchedule;
  }
  if (!merged.trailer && complement.trailer) merged.trailer = complement.trailer;

  // AnimeDetail-specific: studios/related.
  if ("studios" in primary && Array.isArray((primary as unknown as AnimeDetail).studios)) {
    const pStudios = (primary as unknown as AnimeDetail).studios;
    const cStudios = (complement as unknown as Partial<AnimeDetail>).studios;
    if ((!pStudios || pStudios.length === 0) && Array.isArray(cStudios) && cStudios.length > 0) {
      (merged as unknown as AnimeDetail).studios = cStudios;
    } else {
      (merged as unknown as AnimeDetail).studios = merged.studios ?? pStudios;
    }
  }
  if ("related" in primary && Array.isArray((primary as unknown as AnimeDetail).related)) {
    const pRelated = (primary as unknown as AnimeDetail).related;
    const cRelated = (complement as unknown as Partial<AnimeDetail>).related;
    if ((!pRelated || pRelated.length === 0) && Array.isArray(cRelated) && cRelated.length > 0) {
      (merged as unknown as AnimeDetail).related = cRelated;
    } else {
      (merged as unknown as AnimeDetail).related = pRelated;
    }
  }

  return merged as T;
}

/**
 * Dedup key for metadata entries: title + year + type (format).
 */
export function animeDedupKey(anime: Pick<Anime, "title" | "year" | "format">): string {
  const title = (anime.title || "").trim().toLowerCase();
  const year = anime.year ?? "";
  const format = (anime.format || "").trim().toLowerCase();
  return `${title}|${year}|${format}`;
}

/**
 * Deduplicate a list of anime by title+year+type, keeping the first (highest priority) entry.
 */
export function deduplicateAnimeList<T extends Anime>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = animeDedupKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

export function normalizeTitleKey(value: string): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Semua variasi judul yang dinormalisasi untuk pencocokan lintas sumber. */
export function animeTitleKeys(anime: Pick<Anime, "title" | "titleEnglish" | "titleNative" | "synonyms">): string[] {
  const raw = [anime.title, anime.titleEnglish, anime.titleNative, ...(anime.synonyms ?? [])];
  const keys = new Set<string>();
  for (const title of raw) {
    const key = normalizeTitleKey(title || "");
    if (key.length >= 2) keys.add(key);
  }
  return Array.from(keys);
}

function yearsCompatible(a?: number, b?: number): boolean {
  if (!a || !b) return true;
  return a === b;
}

export interface ProviderListPage {
  provider: MetadataProvider;
  items: Anime[];
  hasNextPage: boolean;
}

export interface MergedAnimeList {
  items: Anime[];
  sources: MetadataProvider[];
  hasNextPage: boolean;
}

/**
 * Gabungkan beberapa halaman hasil provider secara bergiliran (round-robin),
 * satukan entri dengan judul yang sama (AniList lebih dulu = prioritas utama),
 * lalu potong sesuai jumlah per halaman.
 */
export function mergeProviderAnimeLists(pages: ProviderListPage[], limit = 24): MergedAnimeList {
  const sources: MetadataProvider[] = [];
  for (const page of pages) {
    if (!sources.includes(page.provider)) sources.push(page.provider);
  }
  const hasNextPage = pages.some((page) => page.hasNextPage);
  const merged: Anime[] = [];
  const byTitleKey = new Map<string, Anime[]>();
  const weights: Partial<Record<MetadataProvider, number>> = { anilist: 2, tenrai: 1, kitsu: 1, tmdb: 1 };
  const cursors = new Map<MetadataProvider, number>();

  const addKeys = (anime: Anime) => {
    const keys = animeTitleKeys(anime);
    if (keys.length === 0) keys.push(`id:${anime.provider}:${anime.id}`);
    for (const key of keys) {
      const bucket = byTitleKey.get(key) ?? [];
      if (!bucket.includes(anime)) bucket.push(anime);
      byTitleKey.set(key, bucket);
    }
  };

  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const page of pages) {
      const weight = weights[page.provider] ?? 1;
      let cursor = cursors.get(page.provider) ?? 0;
      for (let step = 0; step < weight && cursor < page.items.length; step += 1) {
        const item = page.items[cursor];
        cursor += 1;
        if (!item) continue;
        progressed = true;
        const keys = animeTitleKeys(item);
        if (keys.length === 0) keys.push(`id:${item.provider}:${item.id}`);
        let existing: Anime | undefined;
        for (const key of keys) {
          const bucket = byTitleKey.get(key);
          if (!bucket) continue;
          existing = bucket.find((candidate) => yearsCompatible(candidate.year, item.year));
          if (existing) break;
        }
        if (existing) {
          const idx = merged.indexOf(existing);
          if (idx >= 0) {
            const combined = mergeAnimeMetadata(existing, item);
            merged[idx] = combined;
            for (const key of keys) {
              const bucket = byTitleKey.get(key) ?? [];
              const pos = bucket.indexOf(existing);
              if (pos >= 0) bucket[pos] = combined;
              else if (!bucket.includes(combined)) bucket.push(combined);
              byTitleKey.set(key, bucket);
            }
            addKeys(combined);
          }
          continue;
        }
        const withSources: Anime = {
          ...item,
          metadataSources: item.metadataSources?.length ? item.metadataSources : [item.provider],
        };
        merged.push(withSources);
        addKeys(withSources);
      }
      cursors.set(page.provider, cursor);
    }
  }

  const sliced = merged.slice(0, Math.max(1, limit));
  const usedSources = new Set<MetadataProvider>();
  for (const item of sliced) {
    for (const source of item.metadataSources ?? [item.provider]) usedSources.add(source);
  }
  return {
    items: sliced,
    sources: sources.filter((source) => usedSources.has(source)),
    hasNextPage,
  };
}

function appendYearCompatible(existing: Anime, incoming: Anime): boolean {
  return yearsCompatible(existing.year, incoming.year);
}

/**
 * Tambahkan halaman berikutnya ke daftar katalog tanpa duplikat lintas halaman.
 * Duplikat dideteksi dari judul yang dinormalisasi (termasuk judul Inggris,
 * judul asli, dan sinonim) + tahun yang kompatibel, bukan hanya provider:id.
 * Entri yang sama digabung metadatanya, bukan sekadar dibuang.
 */
export function appendUniqueAnime(existing: Anime[], incoming: Anime[]): Anime[] {
  const out = [...existing];
  const ids = new Set(out.map((item) => `${item.provider}:${item.id}`));
  const byTitleKey = new Map<string, Anime[]>();

  const keysFor = (item: Anime): string[] => {
    const keys = animeTitleKeys(item);
    if (keys.length === 0) {
      keys.push(normalizeTitleKey(item.title) || `id:${item.provider}:${item.id}`);
    }
    return keys;
  };

  const addKeys = (item: Anime) => {
    for (const key of keysFor(item)) {
      const bucket = byTitleKey.get(key) ?? [];
      if (!bucket.includes(item)) bucket.push(item);
      byTitleKey.set(key, bucket);
    }
  };

  out.forEach(addKeys);

  for (const item of incoming) {
    const idKey = `${item.provider}:${item.id}`;
    if (ids.has(idKey)) continue;

    const keys = keysFor(item);
    let match: Anime | undefined;
    for (const key of keys) {
      const bucket = byTitleKey.get(key);
      if (!bucket) continue;
      match = bucket.find((candidate) => appendYearCompatible(candidate, item));
      if (match) break;
    }

    if (match) {
      const merged = mergeAnimeMetadata(match, item);
      const index = out.indexOf(match);
      if (index >= 0) out[index] = merged;
      for (const bucket of byTitleKey.values()) {
        const pos = bucket.indexOf(match);
        if (pos >= 0) bucket[pos] = merged;
      }
      addKeys(merged);
      ids.add(idKey);
      continue;
    }

    ids.add(idKey);
    out.push(item);
    addKeys(item);
  }

  return out;
}

function sameAnime(a: Anime, b: Anime): boolean {
  if (!yearsCompatible(a.year, b.year)) return false;
  const aKeys = new Set(animeTitleKeys(a));
  if (aKeys.size === 0) return false;
  return animeTitleKeys(b).some((key) => aKeys.has(key));
}

/**
 * Untuk daftar utama (mis. Trending/Popular): AniList menentukan judul dan
 * urutannya. Tenrai/Kitsu hanya mengisi metadata untuk judul AniList yang cocok.
 * Item provider lain yang tidak cocok baru dipakai untuk mengisi sisa slot
 * (mis. hasil pencarian yang sedikit) atau saat AniList gagal total.
 */
export function prioritizePrimaryAnime(
  primary: ProviderListPage,
  complements: ProviderListPage[],
  limit = 24
): MergedAnimeList {
  const primaryItems: Anime[] = primary.items.slice(0, Math.max(1, limit)).map((item) => ({
    ...item,
    metadataSources: item.metadataSources?.length ? item.metadataSources : [item.provider],
  }));

  const used = new Set<Anime>();
  for (const page of complements) {
    for (const item of page.items) {
      const target = primaryItems.find((candidate) => sameAnime(candidate, item));
      if (!target) continue;
      used.add(item);
      const merged = mergeAnimeMetadata(target, item);
      const index = primaryItems.indexOf(target);
      if (index >= 0) primaryItems[index] = merged;
    }
  }

  const remaining = Math.max(0, limit - primaryItems.length);
  let extras: Anime[] = [];
  if (remaining > 0) {
    const extraPages = complements.map((page) => ({
      ...page,
      items: page.items.filter((item) => !used.has(item)),
    }));
    extras = mergeProviderAnimeLists(extraPages, remaining).items;
  }

  const items = [...primaryItems, ...extras];
  const usedSources = new Set<MetadataProvider>();
  for (const item of items) {
    for (const source of item.metadataSources ?? [item.provider]) usedSources.add(source);
  }
  const orderedProviders: MetadataProvider[] = [primary.provider, ...complements.map((p) => p.provider)];
  const sources = Array.from(usedSources).sort(
    (a, b) => orderedProviders.indexOf(a) - orderedProviders.indexOf(b)
  );
  return {
    items,
    sources,
    hasNextPage: primary.hasNextPage || complements.some((page) => page.hasNextPage),
  };
}
