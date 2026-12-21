"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  ImageOff,
  Pause,
  Play,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  formatRelativeStoryTime,
  getExpiryLabel,
  getStoryBackdrop,
  type StoryUserGroup,
} from "./story-types";

interface StoryViewerModalProps {
  groups: StoryUserGroup[];
  initialGroupIndex: number;
  initialStoryIndex?: number;
  currentUserId: string | null;
  onClose: () => void;
  onMarkSeen?: (storyId: string) => void;
  onDeleteStory?: (storyId: string) => Promise<void> | void;
}

export default function StoryViewerModal({
  groups,
  initialGroupIndex,
  initialStoryIndex = 0,
  currentUserId,
  onClose,
  onMarkSeen,
  onDeleteStory,
}: StoryViewerModalProps) {
  const safeInitialGroup = Math.min(Math.max(initialGroupIndex, 0), Math.max(0, groups.length - 1));
  const [groupIndex, setGroupIndex] = useState(safeInitialGroup);
  const [storyIndex, setStoryIndex] = useState(() => {
    const targetGroup = groups[safeInitialGroup];
    if (!targetGroup) return 0;
    return Math.min(Math.max(initialStoryIndex, 0), Math.max(0, targetGroup.stories.length - 1));
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [muted, setMuted] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reactions, setReactions] = useState<Record<string, number>>({});
  const [reacting, setReacting] = useState(false);

  const activeGroup = groups[groupIndex] ?? null;
  const activeStory = activeGroup?.stories[storyIndex] ?? null;
  const activeStoryId = activeStory?.id ?? null;

  useEffect(() => {
    setReactions(activeStory?.reactions ?? {});
  }, [activeStoryId]);

  const durationMs = useMemo(() => {
    if (!activeStory) return 6000;
    if (activeStory.media_type === "video") {
      return Math.min(Math.max(activeStory.video_duration_sec ?? 15, 3), 60) * 1000;
    }
    return 6000;
  }, [activeStory]);

  useEffect(() => {
    if (activeStoryId && onMarkSeen) {
      onMarkSeen(activeStoryId);
    }
  }, [activeStoryId, onMarkSeen]);

  const goNext = useCallback(() => {
    if (!activeGroup) {
      onClose();
      return;
    }
    setImgFailed(false);
    if (storyIndex + 1 < activeGroup.stories.length) {
      setStoryIndex((prev) => prev + 1);
      setProgress(0);
    } else if (groupIndex + 1 < groups.length) {
      setGroupIndex((prev) => prev + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [activeGroup, groupIndex, groups.length, onClose, storyIndex]);

  const goPrev = useCallback(() => {
    setImgFailed(false);
    if (storyIndex > 0) {
      setStoryIndex((prev) => prev - 1);
      setProgress(0);
    } else if (groupIndex > 0) {
      const prevGroup = groups[groupIndex - 1];
      setGroupIndex((prev) => prev - 1);
      setStoryIndex(Math.max(0, (prevGroup?.stories.length ?? 1) - 1));
      setProgress(0);
    } else {
      setProgress(0);
    }
  }, [groupIndex, groups, storyIndex]);

  // Smooth timer progression for current story
  useEffect(() => {
    if (!activeStoryId) return;
    const intervalMs = 50;
    const step = (intervalMs / durationMs) * 100;

    const timer = window.setInterval(() => {
      if (paused || holding || deleting) {
        return;
      }
      setProgress((prev) => {
        const next = prev + step;
        if (next >= 100) {
          window.setTimeout(() => goNext(), 0);
          return 100;
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [activeStoryId, deleting, durationMs, goNext, holding, paused]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        e.preventDefault();
        setPaused((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev, onClose]);

  const handleDeleteCurrent = async () => {
    if (!activeStory || !onDeleteStory || deleting) return;
    setDeleting(true);
    try {
      await onDeleteStory(activeStory.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  const handleReact = async (emoji: string) => {
    if (!activeStory || reacting) return;
    setReacting(true);
    try {
      const res = await fetch(`/api/stories/${activeStory.id}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        reactions?: Record<string, number>;
      };
      if (res.ok && payload.reactions) {
        setReactions(payload.reactions);
      }
    } finally {
      setReacting(false);
    }
  };

  const handleReport = async () => {
    if (!activeStory) return;
    const reason = window.prompt("Alasan laporan:");
    if (!reason) return;
    try {
      await fetch(`/api/stories/${activeStory.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
    } catch {
      // ignore
    }
  };

  if (!activeGroup || !activeStory) {
    return null;
  }

  const isOwnStory = Boolean(currentUserId && activeStory.user_id === currentUserId);
  const backdropStyle =
    activeStory.media_type === "text"
      ? { background: getStoryBackdrop(activeStory.id) }
      : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-0 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Story dari ${activeGroup.authorName}`}
      onClick={onClose}
    >
      {/* Desktop Prev Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          goPrev();
        }}
        disabled={groupIndex === 0 && storyIndex === 0}
        aria-label="Story sebelumnya"
        className="mr-4 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 disabled:opacity-25 sm:flex"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* Story Card Stage */}
      <div
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-950 text-white shadow-2xl sm:h-[min(86vh,760px)] sm:max-w-[430px] sm:rounded-3xl sm:border sm:border-white/15"
        style={backdropStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Scrim + Progress Segments + Author Header */}
        <div className="relative z-20 bg-gradient-to-b from-black/75 via-black/40 to-transparent px-3.5 pb-6 pt-3">
          {/* Segmented Progress Bars */}
          <div className="mb-3 flex gap-1.5" role="progressbar" aria-valuenow={Math.round(progress)}>
            {activeGroup.stories.map((item, idx) => {
              const fillPct =
                idx < storyIndex ? 100 : idx === storyIndex ? Math.min(100, progress) : 0;
              return (
                <div
                  key={item.id}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                >
                  <div
                    className="h-full rounded-full bg-white transition-[width] duration-75 ease-linear"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              {/* Circular Avatar */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/70 bg-white/15 text-sm font-bold text-white">
                {activeGroup.authorAvatarUrl ? (
                  <img
                    src={activeGroup.authorAvatarUrl}
                    alt={activeGroup.authorName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{activeGroup.authorName.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {activeGroup.authorName}
                </p>
                <p className="truncate text-[11px] text-white/75 tabular-nums">
                  {formatRelativeStoryTime(activeStory.created_at)}
                  <span aria-hidden="true"> · </span>
                  s.d. {getExpiryLabel(activeStory.expires_at)}
                  <span aria-hidden="true"> · </span>
                  {storyIndex + 1}/{activeGroup.stories.length}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setPaused((prev) => !prev)}
                aria-label={paused ? "Lanjutkan story" : "Jeda story"}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/90 transition hover:bg-white/15"
              >
                {paused ? (
                  <Play className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {activeStory.media_type === "video" && (
                <button
                  type="button"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? "Nyalakan suara" : "Bisukan suara"}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/90 transition hover:bg-white/15"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}

              {isOwnStory && onDeleteStory && (
                <button
                  type="button"
                  onClick={() => void handleDeleteCurrent()}
                  disabled={deleting}
                  aria-label="Hapus story ini"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-red-300 transition hover:bg-red-500/25 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              {!isOwnStory && (
                <button
                  type="button"
                  onClick={() => void handleReport()}
                  aria-label="Laporkan story"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-amber-300 transition hover:bg-amber-500/25"
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup story"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/90 transition hover:bg-white/15"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Media / Text Content + Tap Zones */}
        <div
          className="relative flex flex-1 items-center justify-center overflow-hidden px-5"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
        >
          {/* Left Tap Zone */}
          <button
            type="button"
            aria-label="Story sebelumnya"
            onClick={goPrev}
            className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer bg-transparent focus:outline-none"
          />
          {/* Right Tap Zone */}
          <button
            type="button"
            aria-label="Story berikutnya"
            onClick={goNext}
            className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-pointer bg-transparent focus:outline-none"
          />

          {(() => {
            const url = activeStory.media_url;
            const text = activeStory.text_content;

            if (!url) {
              return (
                <div className="relative z-0 mx-auto max-w-sm text-center">
                  <p className="text-balance whitespace-pre-wrap text-xl font-semibold leading-relaxed text-white drop-shadow-sm sm:text-2xl">
                    {text}
                  </p>
                </div>
              );
            }

            // YouTube embed detection
            const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
            if (ytMatch && ytMatch[1]) {
              const ytEmbedUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=0&controls=1`;
              return (
                <div className="relative flex h-full w-full flex-col items-center justify-center">
                  <iframe
                    src={ytEmbedUrl}
                    title="YouTube video player"
                    className="h-[65vh] w-full max-w-2xl rounded-xl border-0 shadow-lg"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                  {text && (
                    <p className="mt-3 max-w-md rounded-xl bg-black/65 px-4 py-2 text-center text-sm text-white backdrop-blur-md">
                      {text}
                    </p>
                  )}
                </div>
              );
            }



            // Direct video or video file URL or video type
            if (url.match(/\.(mp4|webm|mov|ogg|m4v|mkv)(\?.*)?$/i) || activeStory.media_type === "video" || url.includes("video") || url.includes("stream") || url.includes("tiktok") || url.includes("instagram")) {
              return (
                <div className="relative flex h-full w-full flex-col items-center justify-center gap-3">
                  {!imgFailed ? (
                    <video
                      key={activeStory.id}
                      src={url}
                      autoPlay
                      playsInline
                      controls
                      muted={muted}
                      onEnded={goNext}
                      onError={() => setImgFailed(true)}
                      className="max-h-[65vh] w-full rounded-xl object-contain shadow-lg"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-6 text-center backdrop-blur-md">
                      <ImageOff className="h-8 w-8 text-white/60" aria-hidden="true" />
                      <p className="text-xs text-white/75">
                        Video memerlukan akses langsung atau dibuka di tab baru.
                      </p>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative z-20 inline-flex items-center gap-1.5 rounded-lg bg-teal-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-400"
                      >
                        Buka Video di Tab Baru
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                  {text && (
                    <p className="rounded-xl bg-black/65 px-4 py-2 text-center text-sm text-white backdrop-blur-md">
                      {text}
                    </p>
                  )}
                </div>
              );
            }

            // Default image
            return (
              <div className="relative flex h-full w-full items-center justify-center">
                {!imgFailed ? (
                  <img
                    src={url}
                    alt={text || "Story Media"}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="max-h-full w-full rounded-xl object-contain shadow-lg"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-6 text-center backdrop-blur-md">
                    <ImageOff className="h-8 w-8 text-white/60" aria-hidden="true" />
                    <p className="text-xs text-white/75">
                      Media tidak dapat dimuat langsung di viewer.
                    </p>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative z-20 inline-flex items-center gap-1.5 rounded-lg bg-teal-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-teal-400"
                    >
                      Buka Tautan Media
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
                {text && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-4 rounded-xl bg-black/65 px-4 py-2.5 text-center backdrop-blur-md">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">
                      {text}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Bottom Info Dock */}
        <div className="relative z-20 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-4 pb-4 pt-5">
          {activeStory.music_url && (
            <audio
              src={activeStory.music_url}
              controls
              autoPlay
              loop
              className="mb-2 w-full max-w-xs"
            />
          )}
          <div className="mb-2.5 flex flex-wrap items-center justify-center gap-1.5">
            {["❤️", "🔥", "👏", "😂", "😮", "👍"].map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={reacting}
                onClick={() => void handleReact(emoji)}
                className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                <span>{emoji}</span>
                <span className="tabular-nums">{reactions[emoji] ?? 0}</span>
              </button>
            ))}
          </div>
          {isOwnStory ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs text-white/85 backdrop-blur-md">
              <span>Story Anda aktif selama 24 jam</span>
              <Link
                href="/stories"
                onClick={onClose}
                className="font-semibold text-teal-300 hover:underline whitespace-nowrap"
              >
                Kelola Stories →
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-center text-xs text-white/75 backdrop-blur-md">
              Story dari {activeGroup.authorName}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Next Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          goNext();
        }}
        aria-label="Story berikutnya"
        className="ml-4 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 sm:flex"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
