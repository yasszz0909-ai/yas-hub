import { useCallback, useEffect, useRef, useState } from "react";

export interface CatalogItem {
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
  updatedAt: number;
}

export interface CatalogListResult {
  items: CatalogItem[];
  nextCursor: string | null;
  version: number;
}

export interface CatalogSearchResult {
  items: CatalogItem[];
  version: number;
}

export interface EpisodeStream {
  id: string;
  quality: string;
  playbackMode: "direct" | "embed";
  embedUrl?: string;
}

export interface Episode {
  id: string;
  number?: number;
  episodeKey: string;
  title: string | null;
  isSpecial: boolean;
  verifiedAt: number | null;
  streams: EpisodeStream[];
}

export interface AnimeDetail {
  anime: CatalogItem;
  episodes: Episode[];
  version: number;
}

export type CatalogTab = "PLAYABLE" | "COMING_SOON";

export type CatalogListStatus =
  | "loading-first"
  | "loading-more"
  | "idle"
  | "error";

const CATALOG_POLL_MS = 60_000;
const DETAIL_POLL_MS = 60_000;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Permintaan gagal (${res.status})`);
  }
  return (await res.json()) as T;
}

function listUrl(
  tab: CatalogTab,
  pageSize: number,
  cursor: string | null,
): string {
  const params = new URLSearchParams({
    status: tab,
    pageSize: String(pageSize),
  });
  if (cursor) params.set("cursor", cursor);
  return `/api/animehub/catalog/list?${params.toString()}`;
}

export function useCatalogList(args: {
  tab: CatalogTab;
  pageSize?: number;
  pollMs?: number;
}) {
  const pageSize = args.pageSize ?? 18;
  const pollMs = args.pollMs ?? CATALOG_POLL_MS;

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<CatalogListStatus>("loading-first");
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const itemsRef = useRef<CatalogItem[]>([]);
  const cursorRef = useRef<string | null>(null);
  const statusRef = useRef<CatalogListStatus>("loading-first");

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    cursorRef.current = nextCursor;
  }, [nextCursor]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const fetchFirstPage = useCallback(
    async (mode: "replace" | "merge") => {
      const requestId = requestIdRef.current;
      try {
        const data = await fetchJson<CatalogListResult>(
          listUrl(args.tab, pageSize, null),
        );
        if (requestId !== requestIdRef.current) return;

        if (mode === "replace") {
          setItems(data.items);
        } else {
          setItems((prev) => {
            const seen = new Set(data.items.map((item) => item.id));
            return [...data.items, ...prev.filter((item) => !seen.has(item.id))];
          });
        }
        setNextCursor(data.nextCursor);
        setError(null);
        setStatus("idle");
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : "Gagal memuat katalog");
        setStatus("error");
      }
    },
    [args.tab, pageSize],
  );

  useEffect(() => {
    requestIdRef.current += 1;
    setItems([]);
    setNextCursor(null);
    setError(null);
    setStatus("loading-first");
    itemsRef.current = [];
    cursorRef.current = null;
    void fetchFirstPage("replace");
  }, [fetchFirstPage]);

  useEffect(() => {
    if (pollMs <= 0) return;
    const timer = window.setInterval(() => {
      const current = statusRef.current;
      if (current === "loading-first" || current === "loading-more") return;
      void fetchFirstPage(cursorRef.current ? "merge" : "replace");
    }, pollMs);
    return () => window.clearInterval(timer);
  }, [pollMs, fetchFirstPage]);

  const loadMore = useCallback(async () => {
    const cursor = cursorRef.current;
    if (!cursor || statusRef.current !== "idle") return;

    const requestId = requestIdRef.current;
    setStatus("loading-more");
    statusRef.current = "loading-more";

    try {
      const data = await fetchJson<CatalogListResult>(
        listUrl(args.tab, pageSize, cursor),
      );
      if (requestId !== requestIdRef.current) return;

      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...data.items.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(data.nextCursor);
      setError(null);
      setStatus("idle");
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "Gagal memuat katalog");
      setStatus("idle");
    }
  }, [args.tab, pageSize]);

  return {
    items,
    nextCursor,
    status,
    error,
    loadMore,
    retry: () => {
      requestIdRef.current += 1;
      setStatus("loading-first");
      void fetchFirstPage(itemsRef.current.length > 0 ? "merge" : "replace");
    },
  };
}

export function useCatalogSearch(args: {
  text: string;
  tab: CatalogTab;
  limit?: number;
}) {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const text = args.text.trim();
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;

    if (!text) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      q: text,
      status: args.tab,
      limit: String(args.limit ?? 50),
    });

    fetchJson<CatalogSearchResult>(`/api/animehub/search?${params.toString()}`)
      .then((data) => {
        if (requestId !== requestIdRef.current) return;
        setItems(data.items);
        setLoading(false);
      })
      .catch((err) => {
        if (requestId !== requestIdRef.current) return;
        setItems([]);
        setError(err instanceof Error ? err.message : "Gagal mencari");
        setLoading(false);
      });
  }, [args.text, args.tab, args.limit]);

  return { items, loading, error };
}

export function useAnimeDetail(
  slug: string | null,
  options?: { pollMs?: number },
) {
  const pollMs = options?.pollMs ?? DETAIL_POLL_MS;

  const [detail, setDetail] = useState<AnimeDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;

    if (!slug) {
      setDetail(null);
      setLoading(false);
      setError(null);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);

    const fetchDetail = async (initial: boolean) => {
      try {
        const res = await fetch(
          `/api/animehub/detail/${encodeURIComponent(slug)}`,
          { cache: "no-store" },
        );
        if (res.status === 404) {
          if (cancelled || requestId !== requestIdRef.current) return;
          if (initial) {
            setDetail(null);
            setNotFound(true);
            setError(null);
          }
          setLoading(false);
          return;
        }
        if (!res.ok) throw new Error(`Permintaan gagal (${res.status})`);
        const data = (await res.json()) as AnimeDetail;
        if (cancelled || requestId !== requestIdRef.current) return;
        setDetail(data);
        setNotFound(false);
        setLoading(false);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        if (initial) {
          setDetail(null);
          setError(err instanceof Error ? err.message : "Gagal memuat detail");
        }
        setLoading(false);
      }
    };

    void fetchDetail(true);

    const timer =
      pollMs > 0
        ? window.setInterval(() => {
            if (document.visibilityState === "visible") {
              void fetchDetail(false);
            }
          }, pollMs)
        : null;

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
      if (requestId === requestIdRef.current) {
        requestIdRef.current += 1;
      }
    };
  }, [slug, pollMs]);

  return { detail, loading, error, notFound };
}
