"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchAnimeDetail } from "./services/metadata-service";
import { getPlayableEntry } from "./catalog/playable-catalog";
import ExplorePage from "./pages/ExplorePage";
import AnimeDetailPage from "./pages/AnimeDetailPage";
import WatchPage from "./pages/WatchPage";
import SeasonPage from "./pages/SeasonPage";
import WatchlistUpdates from "./components/WatchlistUpdates";
import type { Anime, AnimeDetail, MetadataProvider, PlayableAnime } from "./types";

type HubView = "explore" | "detail" | "watch" | "season";

const WATCH_CACHE_KEY = "anime-hub:watch-cache:v1";

interface InitialRoute {
  view: HubView;
  query: string;
  selected: Anime | null;
  watch?: { provider: MetadataProvider; id: number; title: string };
}

/** Baca rute awal dari URL. Aman dipanggil saat server render. */
function readInitialRoute(): InitialRoute {
  if (typeof window === "undefined") return { view: "explore", query: "", selected: null };
  const params = new URLSearchParams(window.location.search);
  const query = params.get("q") ?? "";
  const provider = params.get("p") as MetadataProvider | null;
  const id = Number(params.get("id"));
  if (!provider || !Number.isFinite(id) || id <= 0) {
    return { view: "explore", query, selected: null };
  }
  if (params.get("view") === "watch") {
    return {
      view: "watch",
      query,
      selected: null,
      watch: { provider, id, title: params.get("t") ?? "" },
    };
  }
  if (params.get("view") === "detail") {
    return {
      view: "detail",
      query,
      selected: {
        id,
        provider,
        title: params.get("t") ?? "",
        synonyms: [],
        genres: [],
        status: "unknown",
      },
    };
  }
  return { view: "explore", query, selected: null };
}

export default function AnimeHubApp() {
  const [initialRoute] = useState(readInitialRoute);
  const [currentView, setCurrentView] = useState<HubView>(initialRoute.view);
  const [selectedAnime, setSelectedAnime] = useState<Anime | null>(initialRoute.selected);
  const [activeWatchDetail, setActiveWatchDetail] = useState<{
    anime: AnimeDetail;
    playable?: PlayableAnime;
  } | null>(null);
  const [restoring, setRestoring] = useState(initialRoute.view === "watch");
  const [searchQuery, setSearchQuery] = useState(initialRoute.query);
  const searchQueryRef = useRef(initialRoute.query);

  // Ambil detail tontonan dari URL setelah mount karena butuh jaringan.
  const watchRoute = initialRoute.watch;
  useEffect(() => {
    if (!watchRoute) return;
    let active = true;
    const { provider, id, title } = watchRoute;
    const readCache = () => {
      try {
        const raw = window.sessionStorage.getItem(WATCH_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.provider !== provider || Number(parsed.id) !== id) return null;
        return parsed as { anime: AnimeDetail; playable?: PlayableAnime };
      } catch {
        return null;
      }
    };
    const cached = readCache();
    const playable = getPlayableEntry(provider, id) || cached?.playable;
    fetchAnimeDetail(provider, id)
      .then((detail) => {
        if (!active) return;
        setActiveWatchDetail({ anime: detail, playable });
        try {
          window.sessionStorage.setItem(
            WATCH_CACHE_KEY,
            JSON.stringify({ provider, id, anime: detail, playable })
          );
        } catch {
          // Abaikan penyimpanan penuh atau diblokir.
        }
        setCurrentView("watch");
      })
      .catch(() => {
        if (!active) return;
        if (cached?.anime) {
          setActiveWatchDetail({ anime: cached.anime, playable });
        } else {
          const minimal: AnimeDetail = {
            id,
            provider,
            title: title || cached?.anime?.title || "",
            synonyms: [],
            genres: [],
            status: "unknown",
            related: [],
            studios: [],
          };
          setActiveWatchDetail({ anime: minimal, playable });
        }
        setCurrentView("watch");
      })
      .finally(() => {
        if (active) setRestoring(false);
      });
    return () => {
      active = false;
    };
  }, [watchRoute]);

  const syncUrl = (view: string, extra?: Record<string, string>) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    params.set("view", view);
    if (extra) for (const [k, v] of Object.entries(extra)) if (v) params.set(k, v);
    const q = searchQueryRef.current.trim();
    if (q) params.set("q", q);
    const url = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", url);
  };

  // Simpan kata kunci ke URL (?q=...) agar hasil bisa dibagikan dan bertahan setelah muat ulang.
  const handleQueryChange = useCallback((next: string) => {
    const q = next.trim();
    searchQueryRef.current = q;
    setSearchQuery(q);
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (q) params.set("q", q);
    else params.delete("q");
    if (!params.get("view")) params.set("view", "explore");
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, []);

  const handleSelectAnime = (anime: Anime) => {
    setSelectedAnime(anime);
    setCurrentView("detail");
    syncUrl("detail", { p: anime.provider, id: String(anime.id), t: anime.title });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleWatch = (anime: AnimeDetail, playable?: PlayableAnime) => {
    const resolvedPlayable = playable ?? getPlayableEntry(anime.provider, anime.id);
    setActiveWatchDetail({ anime, playable: resolvedPlayable });
    setCurrentView("watch");
    syncUrl("watch", { p: anime.provider, id: String(anime.id), t: anime.title });
    try {
      window.sessionStorage.setItem(
        "anime-hub:watch-cache:v1",
        JSON.stringify({ provider: anime.provider, id: anime.id, anime, playable: resolvedPlayable })
      );
    } catch {
      // Ignore storage errors.
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToExplore = () => {
    setCurrentView("explore");
    setSelectedAnime(null);
    setActiveWatchDetail(null);
    syncUrl("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToDetail = () => {
    setCurrentView("detail");
    if (activeWatchDetail?.anime) {
      setSelectedAnime({
        id: activeWatchDetail.anime.id,
        provider: activeWatchDetail.anime.provider,
        title: activeWatchDetail.anime.title,
        synonyms: activeWatchDetail.anime.synonyms,
        coverImage: activeWatchDetail.anime.coverImage,
        genres: activeWatchDetail.anime.genres,
        status: activeWatchDetail.anime.status,
      });
      syncUrl("detail", { p: activeWatchDetail.anime.provider, id: String(activeWatchDetail.anime.id), t: activeWatchDetail.anime.title });
    }
    setActiveWatchDetail(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenSeason = () => {
    setCurrentView("season");
    setSelectedAnime(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (restoring) {
    return <div className="w-full space-y-6 p-6 text-sm text-[var(--yh-text-secondary)]">Memuat…</div>;
  }

  return (
    <div className="w-full space-y-6">
      <WatchlistUpdates onSelectAnime={handleSelectAnime} />
      {currentView === "explore" && (
        <ExplorePage
          onSelectAnime={handleSelectAnime}
          onWatch={handleWatch}
          onOpenSeason={handleOpenSeason}
          initialQuery={searchQuery}
          onQueryChange={handleQueryChange}
        />
      )}

      {currentView === "season" && (
        <SeasonPage
          onSelectAnime={handleSelectAnime}
          onBack={handleBackToExplore}
        />
      )}

      {currentView === "detail" && selectedAnime && (
        <AnimeDetailPage
          anime={selectedAnime}
          onBack={handleBackToExplore}
          onWatch={handleWatch}
          onSelectAnime={handleSelectAnime}
        />
      )}

      {currentView === "watch" && activeWatchDetail && (
        <WatchPage
          anime={activeWatchDetail.anime}
          playable={activeWatchDetail.playable}
          onBackToDetail={handleBackToDetail}
          onSelectAnime={handleSelectAnime}
        />
      )}
    </div>
  );
}