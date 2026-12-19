"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, Plus } from "lucide-react";
import { getStoryBackdrop, type StoryUserGroup } from "./story-types";

export function CreateStoryCircle({
  href = "/stories?compose=1",
  compact = false,
  label = "Buat Story",
  avatarUrl,
  initialChar = "Y",
}: {
  href?: string;
  compact?: boolean;
  label?: string;
  avatarUrl?: string | null;
  initialChar?: string;
}) {
  const sizeClass = compact ? "h-14 w-14" : "h-16 w-16 sm:h-[72px] sm:w-[72px]";

  return (
    <Link
      href={href}
      className="group flex shrink-0 flex-col items-center gap-1.5 text-center focus-visible:outline-none"
    >
      <div
        className={`relative flex ${sizeClass} items-center justify-center rounded-full border-2 border-dashed border-[var(--yh-border-strong)] bg-[var(--yh-bg-secondary)]/55 p-1 transition-all duration-[var(--yh-duration)] group-hover:scale-[1.03] group-hover:border-[var(--yh-accent)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--yh-accent)]`}
      >
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[var(--yh-accent-soft)] text-sm font-bold text-[var(--yh-accent-text)]">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={label}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-80"
            />
          ) : (
            <span>{initialChar}</span>
          )}
        </div>
        <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--yh-bg-card)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] shadow-sm transition-transform group-hover:scale-110">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <span className="max-w-[76px] truncate text-xs font-medium text-[var(--yh-text-primary)]">
        {label}
      </span>
    </Link>
  );
}

export function StoryAvatarCircle({
  group,
  compact = false,
  onClick,
}: {
  group: StoryUserGroup;
  compact?: boolean;
  onClick: () => void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const sizeClass = compact ? "h-14 w-14" : "h-16 w-16 sm:h-[72px] sm:w-[72px]";
  const latest = group.latestStory;
  const count = group.stories.length;

  const ringClass = group.hasUnseen
    ? "bg-gradient-to-tr from-teal-400 via-cyan-400 to-indigo-500"
    : "bg-[var(--yh-border-strong)]";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Buka story dari ${group.authorName} (${count} story)`}
      className="group flex shrink-0 cursor-pointer flex-col items-center gap-1.5 text-center focus-visible:outline-none"
    >
      <div
        className={`relative ${sizeClass} rounded-full p-[3px] transition-transform duration-[var(--yh-duration)] group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-[var(--yh-accent)] ${ringClass}`}
      >
        <div
          className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[2.5px] border-[var(--yh-bg-card)] bg-slate-900 text-white"
          style={
            latest.media_type === "text"
              ? { background: getStoryBackdrop(latest.id) }
              : undefined
          }
        >
          {latest.media_type === "image" && latest.media_url && !thumbFailed ? (
            <img
              src={latest.media_url}
              alt={group.authorName}
              referrerPolicy="no-referrer"
              onError={() => setThumbFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : latest.media_type === "video" ? (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
              <Play className="h-5 w-5 fill-white/85 text-white" aria-hidden="true" />
            </div>
          ) : group.authorAvatarUrl && latest.media_type !== "text" ? (
            <img
              src={group.authorAvatarUrl}
              alt={group.authorName}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="px-1.5 text-center text-[10px] font-semibold leading-tight text-white/95 line-clamp-2">
              {latest.text_content
                ? latest.text_content.slice(0, 18)
                : group.authorName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {count > 1 && (
          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[var(--yh-bg-card)] bg-[var(--yh-bg-secondary)] px-1 text-[10px] font-bold text-[var(--yh-text-primary)] tabular-nums">
            {count}
          </span>
        )}
      </div>

      <span className="max-w-[76px] truncate text-xs font-medium text-[var(--yh-text-primary)]">
        {group.authorName}
      </span>
    </button>
  );
}

export function StoryCircleSkeleton({ compact = false }: { compact?: boolean }) {
  const sizeClass = compact ? "h-14 w-14" : "h-16 w-16 sm:h-[72px] sm:w-[72px]";
  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5">
      <div
        className={`${sizeClass} animate-pulse rounded-full bg-[var(--yh-bg-secondary)]`}
      />
      <div className="h-2.5 w-12 animate-pulse rounded-full bg-[var(--yh-bg-secondary)]" />
    </div>
  );
}
