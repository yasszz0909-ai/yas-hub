"use client";

import { useState } from "react";
import ExplorePage from "./pages/ExplorePage";
import AnimeDetailPage from "./pages/AnimeDetailPage";
import WatchPage from "./pages/WatchPage";
import SeasonPage from "./pages/SeasonPage";
import WatchlistUpdates from "./components/WatchlistUpdates";
import type { Anime, AnimeDetail, PlayableAnime } from "./types";

export default function AnimeHubApp() {
  const [currentView, setCurrentView] = useState<
    "explore" | "detail" | "watch" | "season"
  >("explore");
  const [selectedAnime, setSelectedAnime] = useState<Anime | null>(null);
  const [activeWatchDetail, setActiveWatchDetail] = useState<{
    anime: AnimeDetail;
    playable?: PlayableAnime;
  } | null>(null);

  const handleSelectAnime = (anime: Anime) => {
    setSelectedAnime(anime);
    setCurrentView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleWatch = (anime: AnimeDetail, playable?: PlayableAnime) => {
    setActiveWatchDetail({ anime, playable });
    setCurrentView("watch");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToExplore = () => {
    setCurrentView("explore");
    setSelectedAnime(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToDetail = () => {
    setCurrentView("detail");
    setActiveWatchDetail(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenSeason = () => {
    setCurrentView("season");
    setSelectedAnime(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="w-full space-y-6">
      <WatchlistUpdates onSelectAnime={handleSelectAnime} />
      {currentView === "explore" && (
        <ExplorePage
          onSelectAnime={handleSelectAnime}
          onWatch={handleWatch}
          onOpenSeason={handleOpenSeason}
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