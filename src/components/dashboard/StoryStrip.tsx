"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { useAuth } from "@/app/providers";
import {
  CreateStoryCircle,
  StoryAvatarCircle,
  StoryCircleSkeleton,
} from "@/components/stories/CircularStoryRing";
import StoryViewerModal from "@/components/stories/StoryViewerModal";
import {
  getSeenStoryIds,
  groupStoriesByAuthor,
  markStoryIdSeen,
  type StoryItem,
} from "@/components/stories/story-types";

export default function StoryStrip({ compact = false }: { compact?: boolean }) {
  const { user, loading: authLoading } = useAuth();
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);

  const userId = user?.id ?? null;

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSeenIds(getSeenStoryIds());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const loadStories = useCallback(() => {
    if (!userId) return;
    setLoading(true);
    fetch("/api/stories", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          schemaReady?: boolean;
          data?: StoryItem[];
        };
      })
      .then((payload) => {
        if (!payload) return;
        setSchemaReady(payload.schemaReady !== false);
        setStories(payload.data ?? []);
      })
      .catch(() => {
        // Silently ignore when offline
      })
      .finally(() => {
        setLoading(false);
      });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const timer = window.setTimeout(() => loadStories(), 0);
    return () => window.clearTimeout(timer);
  }, [userId, loadStories]);

  const groups = useMemo(
    () => groupStoriesByAuthor(stories, userId, seenIds),
    [stories, userId, seenIds]
  );

  const handleMarkSeen = useCallback((storyId: string) => {
    setSeenIds((prev) => {
      if (prev.has(storyId)) return prev;
      return markStoryIdSeen(storyId);
    });
  }, []);

  const handleDeleteStory = useCallback(
    async (storyId: string) => {
      const res = await fetch(`/api/stories/${storyId}`, { method: "DELETE" });
      if (res.ok) {
        setStories((prev) => prev.filter((item) => item.id !== storyId));
      }
    },
    []
  );

  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : typeof user?.user_metadata?.picture === "string"
        ? user.user_metadata.picture
        : null;
  const initialChar =
    (typeof user?.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim().charAt(0).toUpperCase()) ||
    user?.email?.charAt(0).toUpperCase() ||
    "Y";

  return (
    <section
      aria-labelledby="dashboard-stories-heading"
      className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
          <h2
            id="dashboard-stories-heading"
            className="text-sm font-semibold text-[var(--yh-text-primary)]"
          >
            Stories
          </h2>
          <span className="text-xs text-[var(--yh-text-muted)]">24 jam</span>
        </div>
        <Link
          href={user ? "/stories" : "/login?next=/stories"}
          className="text-xs font-medium text-[var(--yh-accent-text)] transition-colors hover:underline"
        >
          {user ? "Lihat semua" : "Masuk"}
        </Link>
      </div>

      {authLoading ? (
        <div className="flex gap-4 overflow-x-auto pb-1">
          {[1, 2, 3, 4].map((idx) => (
            <StoryCircleSkeleton key={idx} compact={compact} />
          ))}
        </div>
      ) : !user ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-[var(--yh-text-secondary)]">
            <Lock className="h-4 w-4 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
            <span>Masuk dengan Google untuk melihat dan membagikan Stories 24 jam.</span>
          </div>
          <Link
            href="/login?next=/stories"
            className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
          >
            Masuk
          </Link>
        </div>
      ) : (
        <div className="flex items-start gap-4 overflow-x-auto pb-1">
          <CreateStoryCircle
            compact={compact}
            avatarUrl={avatarUrl}
            initialChar={initialChar}
            label="Buat Story"
          />

          {loading ? (
            [1, 2, 3].map((idx) => (
              <StoryCircleSkeleton key={idx} compact={compact} />
            ))
          ) : !schemaReady ? (
            <div className="flex min-h-[72px] min-w-[220px] flex-1 items-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-4 py-2 text-xs text-[var(--yh-text-secondary)]">
              Tabel Stories belum aktif di Supabase. Jalankan{" "}
              <code className="mx-1">yashub-all-in-one.sql</code> untuk mengaktifkan.
            </div>
          ) : groups.length === 0 ? (
            <div className="flex min-h-[72px] min-w-[220px] flex-1 items-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-4 py-2 text-xs text-[var(--yh-text-secondary)]">
              Belum ada story aktif saat ini. Ketuk lingkaran Buat Story untuk memulai.
            </div>
          ) : (
            groups.map((group, idx) => (
              <StoryAvatarCircle
                key={group.userId}
                group={group}
                compact={compact}
                onClick={() => setViewerGroupIndex(idx)}
              />
            ))
          )}
        </div>
      )}

      {viewerGroupIndex !== null && groups[viewerGroupIndex] && (
        <StoryViewerModal
          groups={groups}
          initialGroupIndex={viewerGroupIndex}
          currentUserId={userId}
          onClose={() => setViewerGroupIndex(null)}
          onMarkSeen={handleMarkSeen}
          onDeleteStory={handleDeleteStory}
        />
      )}
    </section>
  );
}
