"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Clock, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  STORY_MAX_TEXT_LENGTH,
  STORY_MAX_VIDEO_SECONDS,
} from "@/lib/mini-app-lifecycle";

interface StoryRow {
  id: string;
  user_id: string;
  media_type: "text" | "image" | "video";
  text_content: string;
  media_url: string | null;
  video_duration_sec: number | null;
  expires_at: string;
  created_at: string;
}

export default function StoriesPage() {
  const [stories, setStories] = useState<StoryRow[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [schemaReady, setSchemaReady] = useState(true);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [mediaType, setMediaType] = useState<"text" | "image" | "video">("text");
  const [textContent, setTextContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [videoDurationSec, setVideoDurationSec] = useState("15");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stories", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        schemaReady?: boolean;
        cloudinaryConfigured?: boolean;
        currentUserId?: string;
        data?: StoryRow[];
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
          videoDurationSec:
            mediaType === "video" ? Number(videoDurationSec) : undefined,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(payload.error || "Gagal memublikasikan story.");
        return;
      }
      setTextContent("");
      setMediaUrl("");
      setMessage("Story diterbitkan dan otomatis disembunyikan setelah 24 jam.");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/stories/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("Story dihapus.");
      await load();
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header>
          <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
            <Sparkles className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Yas-Hub Stories
          </h1>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Bagikan pembaruan singkat khusus pengguna terautentikasi. Kedaluwarsa otomatis dalam 24 jam.
          </p>
        </header>

        {!cloudinaryConfigured && (
          <p className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-xs text-[var(--yh-text-secondary)]">
            Catatan penyimpanan media: variabel Cloudinary belum diatur. Story teks tetap didukung penuh, dan URL media HTTPS (maks 10 MB, video maks {STORY_MAX_VIDEO_SECONDS} detik) divalidasi di server.
          </p>
        )}

        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[var(--yh-text-primary)]">Buat Story Baru</h2>
            <div className="flex gap-1.5">
              {(["text", "image", "video"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMediaType(t)}
                  className={`rounded-[var(--yh-radius-control)] px-3 py-1 text-xs font-medium capitalize ${
                    mediaType === t
                      ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                      : "border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)]"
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
            placeholder="Tulis pembaruan singkat..."
            className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
          />
          <p className="text-right text-[11px] text-[var(--yh-text-muted)]">
            {textContent.length}/{STORY_MAX_TEXT_LENGTH} karakter
          </p>

          {mediaType !== "text" && (
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="url"
                required
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="URL media HTTPS"
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] sm:col-span-2"
              />
              {mediaType === "video" && (
                <input
                  type="number"
                  min={1}
                  max={STORY_MAX_VIDEO_SECONDS}
                  value={videoDurationSec}
                  onChange={(e) => setVideoDurationSec(e.target.value)}
                  placeholder="Durasi (detik)"
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
                />
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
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

        {loading ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Memuat stories aktif...</p>
        ) : !schemaReady ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Tabel <code>yas_stories</code> belum tersedia. Jalankan migrasi{" "}
            <code>20261218_011_stories.sql</code>.
          </p>
        ) : stories.length === 0 ? (
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-8 text-center text-sm text-[var(--yh-text-secondary)]">
            Belum ada story aktif saat ini.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {stories.map((story) => (
              <article
                key={story.id}
                className="flex flex-col justify-between rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--yh-text-muted)]">
                    <span className="font-semibold uppercase text-[var(--yh-accent-text)]">
                      {story.media_type}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Aktif s.d. {new Date(story.expires_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  {story.text_content && (
                    <p className="text-sm text-[var(--yh-text-primary)]">{story.text_content}</p>
                  )}
                  {story.media_url && (
                    <a
                      href={story.media_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
                    >
                      Lihat media HTTPS →
                    </a>
                  )}
                </div>

                {currentUserId === story.user_id && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(story.id)}
                    className="mt-4 inline-flex w-fit items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus story saya
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
