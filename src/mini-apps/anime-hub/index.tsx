"use client";

import { useCallback, useState } from "react";
import ExplorePage from "./pages/ExplorePage";
import AnimeDetailPage from "./pages/AnimeDetailPage";
import WatchPage from "./pages/WatchPage";
import type { Anime, AnimeDetail, PlayableAnime } from "./types";

type View =
  | { name: "explore" }
  | { name: "detail"; anime: Anime }
  | { name: "watch"; anime: AnimeDetail; playable: PlayableAnime };

export default function AnimeHub() {
  const [view, setView] = useState<View>({ name: "explore" });

  const openDetail = useCallback((anime: Anime) => {
    setView({ name: "detail", anime });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const openWatch = useCallback((anime: AnimeDetail, playable: PlayableAnime) => {
    setView({ name: "watch", anime, playable });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const goExplore = useCallback(() => {
    setView({ name: "explore" });
  }, []);

  if (view.name === "detail") {
    return (
      <AnimeDetailPage
        key={`${view.anime.provider}:${view.anime.id}`}
        anime={view.anime}
        onBack={goExplore}
        onWatch={openWatch}
        onSelectAnime={openDetail}
      />
    );
  }

  if (view.name === "watch") {
    return (
      <WatchPage
        anime={view.anime}
        playable={view.playable}
        onBackToDetail={() => setView({ name: "detail", anime: view.anime })}
        onSelectAnime={openDetail}
      />
    );
  }

  return <ExplorePage onSelectAnime={openDetail} />;
}
