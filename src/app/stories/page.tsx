"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Clock,
  Eye,
  FileText,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import {
  STORY_MAX_TEXT_LENGTH,
  STORY_MAX_VIDEO_SECONDS,
} from "@/lib/mini-app-lifecycle";
import {
  CreateStoryCircle,
  StoryAvatarCircle,
  StoryCircleSkeleton,
} from "@/components/stories/CircularStoryRing";
import StoryViewerModal from "@/components/stories/StoryViewerModal";
import { useToast } from "@/components/Common/Toast";
import {
  formatRelativeStoryTime,
  getExpiryLabel,
  getSeenStoryIds,
  getStoryBackdrop,
  groupStoriesByAuthor,
  markStoryIdSeen,
  type StoryItem,
} from "@/components/stories/story-types";

type StoryFilter = "all" | "mine" | "media" | "text";

export default function StoriesPage() {
  const toast = useToast();
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [schemaReady, setSchemaReady] = useState(true);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState<StoryFilter>("all");
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());
  const [viewerTarget, setViewerTarget] = useState<{
    groupIndex: number;
    storyIndex: number;
  } | null>(null);

  const [mediaType, setMediaType] = useState<"text" | "image" | "video">("text");
  const [textContent, setTextContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [musicUrl, setMusicUrl] = useState("");
  const [videoDurationSec, setVideoDurationSec] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setSeenIds(getSeenStoryIds()), 0);
    return () => window.clearTimeout(t);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stories", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        schemaReady?: boolean;
        cloudinaryConfigured?: boolean;
        currentUserId?: string;
        data?: StoryItem[];
      };
      setSchemaReady(payload.schemaReady !== false);
      setCloudinaryConfigured(Boolean(payload.cloudinaryConfigured));
      setCurrentUserId(payload.currentUserId ?? null);
      setStories(payload.data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const groups = useMemo(
    () => groupStoriesByAuthor(stories, currentUserId, seenIds),
    [stories, currentUserId, seenIds]
  );

  const filteredStories = useMemo(() => {
    return stories.filter((story) => {
      if (filter === "mine") return story.user_id === currentUserId;
      if (filter === "media") return story.media_type !== "text";
      if (filter === "text") return story.media_type === "text";
      return true;
    });
  }, [stories, filter, currentUserId]);

  const handleMarkSeen = useCallback((storyId: string) => {
    setSeenIds((prev) => {
      if (prev.has(storyId)) return prev;
      return markStoryIdSeen(storyId);
    });
  }, []);

  const handleFileSelect = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/stories/upload", { method: "POST", body: form });
      const payload = (await res.json().catch(() => ({}))) as {
        url?: string;
        mediaType?: "image" | "video";
        error?: string;
      };
      if (!res.ok || !payload.url) {
        setUploadError(payload.error || "Gagal mengunggah file.");
        toast.show(payload.error || "Gagal mengunggah file.", "error");
        return;
      }
      toast.show("File berhasil diunggah.", "success");
      setMediaUrl(payload.url);
      if (payload.mediaType === "image" || payload.mediaType === "video") {
        setMediaType(payload.mediaType);
      }
      if (file.type.startsWith("video/")) {
        try {
          const objectUrl = URL.createObjectURL(file);
          const duration = await new Promise<number | null>((resolve) => {
            const video = document.createElement("video");
            video.preload = "metadata";
            video.onloadedmetadata = () => {
              const d = Number.isFinite(video.duration) ? video.duration : null;
              URL.revokeObjectURL(objectUrl);
              resolve(d);
            };
            video.onerror = () => {
              URL.revokeObjectURL(objectUrl);
              resolve(null);
            };
            video.src = objectUrl;
          });
          if (duration && duration > 0) {
            const clamped = Math.min(Math.max(Math.round(duration), 1), STORY_MAX_VIDEO_SECONDS);
            setVideoDurationSec(String(clamped));
          } else {
            setVideoDurationSec("");
          }
        } catch {
          setVideoDurationSec("");
        }
      } else {
        setVideoDurationSec("");
      }
    } catch {
      setUploadError("Tidak dapat terhubung ke server saat mengunggah.");
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType,
          textContent: textContent.trim(),
          mediaUrl: mediaType === "text" ? undefined : mediaUrl.trim(),
          musicUrl: musicUrl.trim() || undefined,
          videoDurationSec:
            mediaType === "video" && videoDurationSec
              ? Number(videoDurationSec)
              : undefined,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(payload.error || "Gagal memublikasikan story.");
        toast.show(payload.error || "Gagal memublikasikan story.", "error");
        return;
      }
      setTextContent("");
      setMediaUrl("");
      setMusicUrl("");
      setVideoDurationSec("");
      setMessage("Story diterbitkan dan otomatis disembunyikan setelah 24 jam.");
      toast.show("Story diterbitkan.", "success");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/stories/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("Story dihapus.");
      toast.show("Story dihapus.", "success");
      await load();
    }
  };

  const openStoryInViewer = (story: StoryItem) => {
    const gIdx = groups.findIndex((g) => g.userId === story.user_id);
    if (gIdx === -1) return;
    const sIdx = groups[gIdx].stories.findIndex((s) => s.id === story.id);
    setViewerTarget({
      groupIndex: gIdx,
      storyIndex: Math.max(0, sIdx),
    });
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
              <Sparkles className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Yas-Hub Stories
            </h1>
            <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
              Ketuk lingkaran story untuk menonton penuh.
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--yh-text-muted)] tabular-nums">
            {groups.length} kreator aktif · 24 jam
          </span>
        </header>

        {/* Circular Stories Bar */}
        <section
          aria-label="Daftar lingkaran stories aktif"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5"
        >
          {loading ? (
            <div className="flex gap-4 overflow-x-auto pb-1">
              {[1, 2, 3, 4].map((idx) => (
                <StoryCircleSkeleton key={idx} />
              ))}
            </div>
          ) : !schemaReady ? (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Tabel <code>yas_stories</code> belum tersedia.
            </p>
          ) : (
            <div className="flex items-start gap-4 overflow-x-auto pb-1">
              <CreateStoryCircle href="#story-composer" label="Buat Story" />
              {groups.length === 0 ? (
                <p className="self-center text-xs text-[var(--yh-text-secondary)]">
                  Belum ada story aktif. Jadilah yang pertama membagikan momen!
                </p>
              ) : (
                groups.map((group, idx) => (
                  <span
                    key={group.userId}
                    className="yh-enter-item inline-flex"
                    style={{ animationDelay: `${Math.min(idx, 8) * 28}ms` }}
                  >
                    <StoryAvatarCircle
                      group={group}
                      onClick={() => setViewerTarget({ groupIndex: idx, storyIndex: 0 })}
                    />
                  </span>
                ))
              )}
            </div>
          )}
        </section>

        <p className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-xs text-[var(--yh-text-secondary)]">
          Catatan media: file diunggah ke penyedia hosting gratis dengan retensi berbeda. Tautan media tidak permanen (maks 7 hari sampai 1 tahun, atau lebih lama/permanen dengan akun). Maks 100 MB per file. Story teks, foto, dan video (maks {STORY_MAX_VIDEO_SECONDS} detik) divalidasi langsung di server.
        </p>

        {/* Composer + Live Preview */}
        <div id="story-composer" className="grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--yh-text-primary)]">Buat Story Baru</h2>
              <div className="flex gap-1.5">
                {(["text", "image", "video"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMediaType(t)}
                    className={`min-h-[36px] cursor-pointer rounded-[var(--yh-radius-control)] px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      mediaType === t
                        ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                        : "border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              maxLength={STORY_MAX_TEXT_LENGTH}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder={
                mediaType === "text"
                  ? "Bagikan pikiran atau pembaruan hari ini..."
                  : "Tulis caption singkat (opsional)..."
              }
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
            <p className="text-right text-[11px] text-[var(--yh-text-muted)] tabular-nums">
              {textContent.length}/{STORY_MAX_TEXT_LENGTH} karakter
            </p>

            {mediaType !== "text" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]">
                    <input
                      type="file"
                      accept={mediaType === "image" ? "image/*" : "video/*"}
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        void handleFileSelect(f);
                        e.target.value = "";
                      }}
                    />
                    {uploading ? "Mengunggah..." : "Upload file"}
                  </label>
                  {uploading && (
                    <span className="text-xs text-[var(--yh-text-muted)]">Mengunggah file...</span>
                  )}
                  {uploadError && (
                    <span className="text-xs text-red-500">{uploadError}</span>
                  )}
                  {mediaUrl && !uploading && (
                    <span className="text-xs text-emerald-600">File siap digunakan</span>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    URL Musik (opsional, HTTPS)
                  </label>
                  <input
                    type="url"
                    value={musicUrl}
                    onChange={(e) => setMusicUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {saving ? "Menerbitkan..." : "Terbitkan Story"}
            </button>

            {message && (
              <p role="status" className="text-sm text-[var(--yh-accent-text)]">
                {message}
              </p>
            )}
          </form>

          {/* Live Story Preview */}
          <div className="flex flex-col justify-between rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] lg:col-span-5">
            <div className="mb-3 flex items-center justify-between text-xs text-[var(--yh-text-secondary)]">
              <span className="font-semibold text-[var(--yh-text-primary)]">
                Pratinjau Tampilan Story
              </span>
              <span>Mode {mediaType}</span>
            </div>
            <div
              className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 p-5 text-center text-white"
              style={{ background: getStoryBackdrop(textContent || "preview") }}
            >
              {mediaType === "image" && mediaUrl.startsWith("https://") ? (
                <img
                  src={mediaUrl}
                  alt="Pratinjau media story"
                  referrerPolicy="no-referrer"
                  className="max-h-44 rounded-xl object-contain"
                />
              ) : mediaType === "video" ? (
                <div className="space-y-1.5">
                  <Video className="mx-auto h-7 w-7 text-white/90" aria-hidden="true" />
                  <p className="text-xs text-white/85">
                    Pratinjau Video{videoDurationSec ? ` (${videoDurationSec}s)` : ""}
                  </p>
                  {textContent && (
                    <p className="text-sm font-medium text-white">{textContent}</p>
                  )}
                </div>
              ) : (
                <p className="text-balance whitespace-pre-wrap text-base font-semibold leading-relaxed">
                  {textContent.trim() || "Teks story Anda akan tampil rapi di sini."}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Filter & Active Story Cards */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[var(--yh-text-primary)]">
              Semua Story Aktif
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "mine", label: "Story Saya" },
                  { id: "media", label: "Foto & Video" },
                  { id: "text", label: "Teks" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[36px] cursor-pointer rounded-[var(--yh-radius-control)] px-3 py-1 text-xs font-medium transition-colors ${
                    filter === tab.id
                      ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                      : "border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-[var(--yh-text-secondary)]">Memuat stories aktif...</p>
          ) : !schemaReady ? (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Tabel <code>yas_stories</code> belum tersedia. Jalankan SQL migrasi.
            </p>
          ) : filteredStories.length === 0 ? (
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-8 text-center text-sm text-[var(--yh-text-secondary)]">
              Belum ada story pada filter ini.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStories.map((story) => {
                const isMine = currentUserId === story.user_id;
                const authorLabel = isMine
                  ? "Anda"
                  : story.author_name || `Pengguna #${story.user_id.slice(0, 6)}`;
                const TypeIcon =
                  story.media_type === "image"
                    ? ImageIcon
                    : story.media_type === "video"
                      ? Video
                      : FileText;

                return (
                  <article
                    key={story.id}
                    className="flex flex-col justify-between rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)]/60"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--yh-accent)]/50 bg-[var(--yh-accent-soft)] text-xs font-bold text-[var(--yh-accent-text)]">
                            {story.author_avatar_url ? (
                              <img
                                src={story.author_avatar_url}
                                alt={authorLabel}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span>{authorLabel.charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--yh-text-primary)]">
                              {authorLabel}
                            </p>
                            <p className="text-[11px] text-[var(--yh-text-muted)]">
                              {formatRelativeStoryTime(story.created_at)}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--yh-text-muted)] tabular-nums">
                          <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {getExpiryLabel(story.expires_at)}
                        </span>
                      </div>

                      <p className="line-clamp-3 text-sm leading-relaxed text-[var(--yh-text-primary)]">
                        {story.text_content ||
                          (story.media_type === "video" ? "Story Video" : "Story Foto")}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--yh-border-surface)] pt-3">
                      <button
                        type="button"
                        onClick={() => openStoryInViewer(story)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--yh-accent-text)] hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Tonton Story
                      </button>

                      {isMine && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(story.id)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {viewerTarget && groups[viewerTarget.groupIndex] && (
        <StoryViewerModal
          groups={groups}
          initialGroupIndex={viewerTarget.groupIndex}
          initialStoryIndex={viewerTarget.storyIndex}
          currentUserId={currentUserId}
          onClose={() => setViewerTarget(null)}
          onMarkSeen={handleMarkSeen}
          onDeleteStory={handleDelete}
        />
      )}
    </section>
  );
}
