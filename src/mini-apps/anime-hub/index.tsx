"use client";

import { useState } from "react";
import { Film, Heart, History, Play, Bookmark, Search, Star, X, CheckCircle2 } from "lucide-react";

interface AnimeItem {
  id: string;
  title: string;
  coverImage: string;
  description: string;
  genres: string[];
  episodesCount: number;
  score: number;
  status: string;
  youtubeVideoId: string;
}

const CURATED_ANIME_CATALOG: AnimeItem[] = [
  {
    id: "ds",
    title: "Demon Slayer: Kimetsu no Yaiba",
    coverImage: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    description: "Tanjiro Kamado bergabung dengan Korps Pembasmi Iblis untuk membalas dendam keluarganya dan menyembuhkan adiknya, Nezuko.",
    genres: ["Action", "Fantasy", "Supernatural"],
    episodesCount: 26,
    score: 8.9,
    status: "Completed",
    youtubeVideoId: "VQGCwivvxas",
  },
  {
    id: "jjk",
    title: "Jujutsu Kaisen",
    coverImage: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
    description: "Yuji Itadori menelan jari terkutuk Sukuna dan masuk ke dunia penyihir Jujutsu untuk melindungi umat manusia dari kutukan.",
    genres: ["Action", "Supernatural", "Dark Fantasy"],
    episodesCount: 24,
    score: 8.7,
    status: "Ongoing",
    youtubeVideoId: "pkz1t1Zk874",
  },
  {
    id: "aot",
    title: "Attack on Titan (Shingeki no Kyojin)",
    coverImage: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=800&auto=format&fit=crop&q=80",
    description: "Eren Yeager bersumpah membasmi para Titan setelah kota kelahirannya dihancurkan dan ibunya tewas.",
    genres: ["Action", "Drama", "Mystery"],
    episodesCount: 75,
    score: 9.1,
    status: "Completed",
    youtubeVideoId: "M_OauHnAFc",
  },
  {
    id: "sxf",
    title: "Spy x Family",
    coverImage: "https://images.unsplash.com/photo-1563089145-599997674d42?w=800&auto=format&fit=crop&q=80",
    description: "Agen rahasia Twilight harus membentuk keluarga palsu demi misi perdamaian dunia, tanpa tahu istri dan anaknya adalah pembunuh & esper.",
    genres: ["Comedy", "Action", "Slice of Life"],
    episodesCount: 25,
    score: 8.5,
    status: "Completed",
    youtubeVideoId: "cc0Jf1aX0ss",
  },
  {
    id: "csm",
    title: "Chainsaw Man",
    coverImage: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80",
    description: "Denji hidup miskin bersama iblis gergaji mesin Pochita, hingga ia bangkit kembali sebagai manusia setengah iblis.",
    genres: ["Action", "Supernatural", "Horror"],
    episodesCount: 12,
    score: 8.6,
    status: "Completed",
    youtubeVideoId: "dWh9VCrhv4Q",
  },
  {
    id: "op",
    title: "One Piece",
    coverImage: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80",
    description: "Monkey D. Luffy berlayar bersama kru Bajak Laut Topi Jerami untuk menemukan harta karun legendaris One Piece.",
    genres: ["Action", "Adventure", "Fantasy"],
    episodesCount: 1000,
    score: 9.0,
    status: "Ongoing",
    youtubeVideoId: "A_jrTeuavkc",
  },
  {
    id: "naruto",
    title: "Naruto",
    coverImage: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    description: "Uzumaki Naruto berjuang meraih pengakuan warga desa dan bercita-cita menjadi Hokage.",
    genres: ["Action", "Adventure", "Martial Arts"],
    episodesCount: 220,
    score: 8.4,
    status: "Completed",
    youtubeVideoId: "Qczr6Zk3hYQ",
  },
  {
    id: "mha",
    title: "My Hero Academia (Boku no Hero Academia)",
    coverImage: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=800&auto=format&fit=crop&q=80",
    description: "Izuku Midoriya terlahir tanpa kekuatan di dunia super, namun diwarisi kekuatan terhebat oleh pahlawan nomor satu.",
    genres: ["Action", "Superhero", "School"],
    episodesCount: 138,
    score: 8.0,
    status: "Completed",
    youtubeVideoId: "EP_V7n5_kfw",
  },
];

export default function AnimeHubApp() {
  const [activeTab, setActiveTab] = useState<"catalog" | "watchlist" | "favorites" | "history">("catalog");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("Semua");
  const [selectedAnime, setSelectedAnime] = useState<AnimeItem | null>(null);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState(1);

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

  const filteredCatalog = CURATED_ANIME_CATALOG.filter((anime) => {
    const matchQuery = anime.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchGenre = selectedGenre === "Semua" || anime.genres.includes(selectedGenre);
    return matchQuery && matchGenre;
  });

  const genres = ["Semua", "Action", "Fantasy", "Supernatural", "Comedy", "Drama", "Adventure"];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Hero */}
      <div className="relative overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-xl md:p-8">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            AnimeHub Official Catalog · Tanpa Biaya
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
            Pusat Streaming Anime Terkurasi
          </h1>
          <p className="text-xs text-slate-300 sm:text-sm leading-relaxed">
            Nikmati deretan serial anime populer dunia dengan kualitas jernih, daftar episode lengkap, dan pemutar resmi.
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
          : CURATED_ANIME_CATALOG.filter((a) =>
              activeTab === "watchlist"
                ? watchlist.includes(a.id)
                : activeTab === "favorites"
                ? favorites.includes(a.id)
                : history.includes(a.id)
            )
        ).map((anime) => (
          <div
            key={anime.id}
            onClick={() => {
              setSelectedAnime(anime);
              setPlayingVideoId(anime.youtubeVideoId);
              setSelectedEpisode(1);
            }}
            className="group relative flex flex-col overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--yh-shadow-card-hover)] cursor-pointer"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
              <img
                src={anime.coverImage}
                alt={anime.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs text-white">
                <span className="flex items-center gap-1 font-bold text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  {anime.score}
                </span>
                <span className="rounded bg-black/60 px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm">
                  {anime.status}
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <h3 className="line-clamp-1 text-sm font-bold text-[var(--yh-text-primary)]">
                  {anime.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--yh-text-secondary)]">
                  {anime.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between pt-3 border-t border-[var(--yh-border-surface)]">
                <span className="text-[11px] font-medium text-[var(--yh-text-muted)]">
                  {anime.episodesCount} Episode
                </span>
                <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(anime.id)}
                    aria-label="Watchlist"
                    className={`p-1.5 rounded-[var(--yh-radius-control)] transition cursor-pointer ${
                      watchlist.includes(anime.id)
                        ? "bg-teal-500/20 text-teal-400"
                        : "text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(anime.id)}
                    aria-label="Favorit"
                    className={`p-1.5 rounded-[var(--yh-radius-control)] transition cursor-pointer ${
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedAnime(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--yh-text-primary)] sm:text-2xl">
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
                  <span>Total {selectedAnime.episodesCount} Episode</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnime(null)}
                aria-label="Tutup"
                className="cursor-pointer rounded-full p-2 text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-lg">
              {playingVideoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${playingVideoId}?autoplay=1&controls=1`}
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
                    className="h-full w-full object-cover opacity-40 blur-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPlayingVideoId(selectedAnime.youtubeVideoId);
                      recordHistory(selectedAnime.id);
                    }}
                    className="absolute z-10 inline-flex items-center gap-2 rounded-full bg-teal-500 px-7 py-3.5 font-bold text-slate-950 shadow-xl transition hover:scale-105 hover:bg-teal-400 cursor-pointer"
                  >
                    <Play className="h-5 w-5 fill-slate-950" />
                    Putar Episode {selectedEpisode}
                  </button>
                </div>
              )}
            </div>

            {/* Episode Selector */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--yh-text-primary)]">Pilih Episode</p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {Array.from({ length: Math.min(selectedAnime.episodesCount, 12) }, (_, i) => i + 1).map((epNum) => (
                  <button
                    key={epNum}
                    type="button"
                    onClick={() => {
                      setSelectedEpisode(epNum);
                      setPlayingVideoId(selectedAnime.youtubeVideoId);
                      recordHistory(selectedAnime.id);
                    }}
                    className={`flex h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] text-xs font-bold transition cursor-pointer ${
                      selectedEpisode === epNum
                        ? "bg-teal-500 text-slate-950 shadow-sm"
                        : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] text-[var(--yh-text-secondary)] hover:border-teal-500 hover:text-[var(--yh-text-primary)]"
                    }`}
                  >
                    EP {epNum}
                  </button>
                ))}
              </div>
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

            <div className="flex justify-between items-center pt-4 border-t border-[var(--yh-border-surface)]">
              <div className="flex items-center gap-1.5 text-xs text-teal-400 font-medium">
                <CheckCircle2 className="h-4 w-4" />
                Streaming Resmi Tanpa Biaya
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => toggleWatchlist(selectedAnime.id)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] cursor-pointer"
                >
                  <Bookmark className="h-4 w-4" />
                  {watchlist.includes(selectedAnime.id) ? "Di Watchlist" : "Tambah Watchlist"}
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
        </div>
      )}
    </div>
  );
}
