export interface StoryItem {
  id: string;
  user_id: string;
  media_type: "text" | "image" | "video";
  text_content: string;
  media_url: string | null;
  music_url?: string | null;
  reactions?: Record<string, number> | null;
  video_duration_sec: number | null;
  expires_at: string;
  created_at: string;
  author_name?: string;
  author_avatar_url?: string | null;
}

export interface StoryUserGroup {
  userId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  isOwn: boolean;
  hasUnseen: boolean;
  stories: StoryItem[];
  latestStory: StoryItem;
}

const SEEN_STORAGE_KEY = "yh-seen-stories";

const TEXT_STORY_BACKDROPS = [
  "linear-gradient(135deg, #0f172a 0%, #0f766e 52%, #1d4ed8 100%)",
  "linear-gradient(135deg, #1e1b4b 0%, #4338ca 50%, #0ea5e9 100%)",
  "linear-gradient(135deg, #111827 0%, #047857 55%, #14b8a6 100%)",
  "linear-gradient(135deg, #27153b 0%, #7c3aed 52%, #ec4899 100%)",
  "linear-gradient(135deg, #09203f 0%, #1d4ed8 50%, #06b6d4 100%)",
];

export function getStoryBackdrop(storyId: string): string {
  let hash = 0;
  for (let i = 0; i < storyId.length; i += 1) {
    hash = (hash * 31 + storyId.charCodeAt(i)) >>> 0;
  }
  return TEXT_STORY_BACKDROPS[hash % TEXT_STORY_BACKDROPS.length];
}

export function getSeenStoryIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

export function markStoryIdSeen(storyId: string): Set<string> {
  const next = getSeenStoryIds();
  next.add(storyId);
  if (typeof window !== "undefined") {
    try {
      const trimmed = Array.from(next).slice(-200);
      window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function getExpiryLabel(expiresAt: string): string {
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeStoryTime(createdAt: string): string {
  const ts = new Date(createdAt).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin}m lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}j lalu`;
  return "1h lalu";
}

export function groupStoriesByAuthor(
  stories: StoryItem[],
  currentUserId: string | null,
  seenIds: Set<string>
): StoryUserGroup[] {
  const byUser = new Map<string, StoryItem[]>();
  for (const story of stories) {
    const arr = byUser.get(story.user_id) ?? [];
    arr.push(story);
    byUser.set(story.user_id, arr);
  }

  const groups: StoryUserGroup[] = [];
  for (const [userId, items] of byUser.entries()) {
    // Chronological oldest -> newest within a user's story stack
    const chronological = [...items].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    const latestStory = chronological[chronological.length - 1];
    const isOwn = Boolean(currentUserId && userId === currentUserId);
    const hasUnseen = chronological.some((item) => !seenIds.has(item.id));
    const authorName = isOwn
      ? "Story Anda"
      : latestStory.author_name || `Pengguna #${userId.slice(0, 6)}`;

    groups.push({
      userId,
      authorName,
      authorAvatarUrl: latestStory.author_avatar_url ?? null,
      isOwn,
      hasUnseen,
      stories: chronological,
      latestStory,
    });
  }

  // Own story first, then unseen groups, then newest
  return groups.sort((a, b) => {
    if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return (
      new Date(b.latestStory.created_at).getTime() -
      new Date(a.latestStory.created_at).getTime()
    );
  });
}
