"use client";

import { useState } from "react";
import { Film, Heart, History, Play, Bookmark, Search, Star, X } from "lucide-react";

interface AnimeItem {
  id: string;
  title: string;
  coverImage: string;
  bannerImage?: string;
  description: string;
  genres: string[];
  episodesCount: number;
  score: number;
  status: string;
  youtubeVideoId?: string;
}

const SAMPLE_ANIME_CATALOG: AnimeItem[] = [
  {
    id: "1",
    title: "Demon Slayer: Kimetsu no Yaiba",
    coverImage: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80",
    description: "Tanjiro Kamado bergabung dengan Korps Pembasmi Iblis untuk mengubah adiknya, Nezuko, kembali menjadi manusia.",
    genres: ["Action", "Fantasy", "Supernatural"],
    episodesCount: 26,
    score: 8.9,
    status: "Completed",
    youtubeVideoId: "VQGCwivvxas",
  },
  {
    id: "2",
    title: "Jujutsu Kaisen",
    coverImage: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80",
    description: "Yuji Itadori menelan jimat terkutuk dan masuk ke dunia penyihir Jujutsu untuk melawan kutukan berbahaya.",
    genres: ["Action", "Supernatural", "Dark Fantasy"],
    episodesCount: 24,
    score: 8.7,
    status: "Ongoing",
    youtubeVideoId: "pkz1t1Zk874",
  },
  {
    id: "3",
    title: "Attack on Titan",
    coverImage: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=600&auto=format&fit=crop&q=80",
    description: "Umat manusia berjuang bertahan hidup di balik tembok besar melawan raksasa pemakan manusia bernama Titan.",
    genres: ["Action", "Drama", "Mystery"],
    episodesCount: 75,
    score: 9.1,
    status: "Completed",
    youtubeVideoId: "M_OauHnAFc",
  },
  {
    id: "4",
    title: "Spy x Family",
    coverImage: "https://images.unsplash.com/photo-1563089145-599997674d42?w=600&auto=format&fit=crop&q=80",
    description: "Seorang mata-mata, pembunuh bayaran, dan gadis pembaca pikiran berpura-pura menjadi keluarga harmonis.",
    genres: ["Comedy", "Action", "Slice of Life"],
    episodesCount: 25,
    score: 8.5,
    status: "Completed",
    youtubeVideoId: "cc0Jf1aX0ss",
  },
];

export default function AnimeHubApp() {
  const [activeTab, setActiveTab] = useState<"catalog" | "watchlist" | "favorites" | "history">("catalog");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("Semua");
  const [selectedAnime, setSelectedAnime] = useState<AnimeItem | null>(null);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("yh_anime_watchlist");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("yh_anime_favorites");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [history, setHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("yh_anime_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggleWatchlist = (id: string) => {
    const next = watchlist.includes(id) ? watchlist.filter((i) => i !== id) : [...watchlist, id];
    setWatchlist(next);
    localStorage.setItem("yh_anime_watchlist", JSON.stringify(next));
  };

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((i) => i !== id) : [...favorites, id];
    setFavorites(next);
    localStorage.setItem("yh_anime_favorites", JSON.stringify(next));
  };

  const recordHistory = (id: string) => {
    const next = [id, ...history.filter((i) => i !== id)].slice(0, 20);
    setHistory(next);
    localStorage.setItem("yh_anime_history", JSON.stringify(next));
  };

  const filteredCatalog = SAMPLE_ANIME_CATALOG.filter((anime) => {
    const matchQuery = anime.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchGenre = selectedGenre === "Semua" || anime.genres.includes(selectedGenre);
    return matchQuery && matchGenre;
  });

  const genres = ["Semua", "Action", "Fantasy", "Supernatural", "Comedy", "Drama"];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Hero */}
      <div className="relative overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl md:p-8">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            AnimeHub Streaming · 100% Gratis
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
            Tonton Serial Anime Favoritmu
          </h1>
          <p className="text-xs text-slate-300 sm:text-sm leading-relaxed">
            Jelajahi katalog serial populer, tonton episode pilihan dengan pemutar resmi, serta simpan daftar tontonan pribadi Anda.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--yh-border-surface)] pb-4">
        <div className="flex gap-2">
          {[
            { id: "catalog", label: "Katalog", icon: Film },
            { id: "watchlist", label: `Watchlist (${watchlist.length})`, icon: Bookmark },
            { id: "favorites", label: `Favorit (${favorites.length})`, icon: Heart },
            { id: "history", label: `Riwayat (${history.length})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                    : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)] hover:text-[var(--yh-text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "catalog" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--yh-text-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari anime..."
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--yh-text-primary)] focus:outline-none focus:border-[var(--yh-accent)]"
              />
            </div>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-1.5 text-xs text-[var(--yh-text-primary)] focus:outline-none"
            >
              {genres.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Grid Display */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {(activeTab === "catalog"
          ? filteredCatalog
          : SAMPLE_ANIME_CATALOG.filter((a) =>
              activeTab === "watchlist"
                ? watchlist.includes(a.id)
                : activeTab === "favorites"
                ? favorites.includes(a.id)
                : history.includes(a.id)
            )
        ).map((anime) => (
          <div
            key={anime.id}
            onClick={() => setSelectedAnime(anime)}
            className="group relative flex flex-col overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--yh-shadow-card-hover)] cursor-pointer"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-800">
              <img
                src={anime.coverImage}
                alt={anime.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-xs text-white">
                <span className="flex items-center gap-1 font-bold text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  {anime.score}
                </span>
                <span className="rounded bg-black/50 px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm">
                  {anime.status}
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-3.5">
              <div>
                <h3 className="line-clamp-1 text-sm font-bold text-[var(--yh-text-primary)]">
                  {anime.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--yh-text-secondary)]">
                  {anime.description}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between pt-2 border-t border-[var(--yh-border-surface)]">
                <span className="text-[11px] text-[var(--yh-text-muted)]">
                  {anime.episodesCount} Episode
                </span>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(anime.id)}
                    aria-label="Watchlist"
                    className={`p-1.5 rounded-[var(--yh-radius-control)] transition ${
                      watchlist.includes(anime.id)
                        ? "bg-teal-500/20 text-teal-500"
                        : "text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(anime.id)}
                    aria-label="Favorit"
                    className={`p-1.5 rounded-[var(--yh-radius-control)] transition ${
                      favorites.includes(anime.id)
                        ? "bg-red-500/20 text-red-500"
                        : "text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
                    }`}
                  >
                    <Heart className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Anime Detail & Player Modal */}
      {selectedAnime && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedAnime(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">
                  {selectedAnime.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
                  <span className="flex items-center gap-1 font-bold text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-500" />
                    {selectedAnime.score}
                  </span>
                  <span>·</span>
                  <span>{selectedAnime.status}</span>
                  <span>·</span>
                  <span>{selectedAnime.episodesCount} Episode</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnime(null)}
                className="cursor-pointer rounded-full p-1.5 text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
              {playingVideoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${playingVideoId}?autoplay=1`}
                  title="YouTube video player"
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="relative h-full w-full flex items-center justify-center">
                  <img
                    src={selectedAnime.coverImage}
                    alt={selectedAnime.title}
                    className="h-full w-full object-cover opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedAnime.youtubeVideoId) {
                        setPlayingVideoId(selectedAnime.youtubeVideoId);
                        recordHistory(selectedAnime.id);
                      }
                    }}
                    className="absolute z-10 inline-flex items-center gap-2 rounded-full bg-teal-500 px-6 py-3 font-bold text-slate-950 shadow-lg transition hover:bg-teal-400 cursor-pointer"
                  >
                    <Play className="h-5 w-5 fill-slate-950" />
                    Putar Episode 1
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-[var(--yh-text-secondary)]">
                {selectedAnime.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedAnime.genres.map((g) => (
                  <span key={g} className="rounded-md bg-[var(--yh-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--yh-accent-text)]">
                    {g}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[var(--yh-border-surface)]">
              <button
                type="button"
                onClick={() => toggleWatchlist(selectedAnime.id)}
                className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] cursor-pointer"
              >
                <Bookmark className="h-4 w-4" />
                {watchlist.includes(selectedAnime.id) ? "Hapus dari Watchlist" : "Tambah ke Watchlist"}
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(selectedAnime.id)}
                className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <Heart className="h-4 w-4" />
                {favorites.includes(selectedAnime.id) ? "Disukai" : "Sukai"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
