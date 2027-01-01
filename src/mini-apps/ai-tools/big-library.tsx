"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Eye, Loader2, Search, TriangleAlert } from "lucide-react";
import { copyText } from "./clipboard";
import { PromptPreviewDialog, type PreviewPrompt } from "./prompt-preview";

interface BigCategory {
  key: string;
  label: string;
  source: string;
  count: number;
  files: string[];
}

interface BigIndex {
  total: number;
  generatedAt: string;
  chunkSize: number;
  sources: string[];
  categories: BigCategory[];
}

interface BigPrompt {
  title: string;
  prompt: string;
}

interface ChunkFile {
  key: string;
  label: string;
  prompts: [string, string][];
}

const PAGE_SIZE = 24;

function formatNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

export default function BigPromptLibrary() {
  const [index, setIndex] = useState<BigIndex | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [categoryKey, setCategoryKey] = useState("");
  const [cache, setCache] = useState<Record<string, BigPrompt[]>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [preview, setPreview] = useState<PreviewPrompt | null>(null);
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/ai-tools/index.json");
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const data = (await response.json()) as BigIndex;
        if (!active) return;
        setIndex(data);
        setCategoryKey((current) => current || data.categories[0]?.key || "");
      } catch (error) {
        if (active) {
          setIndexError(
            error instanceof Error
              ? `Gagal memuat katalog prompt: ${error.message}`
              : "Gagal memuat katalog prompt."
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const category = useMemo(
    () => index?.categories.find((item) => item.key === categoryKey) ?? null,
    [index, categoryKey]
  );

  /**
   * Muat chunk berikutnya bila belum cukup:
   * - tanpa pencarian: secukupnya sesuai `visible` (hemat bandwidth)
   * - dengan pencarian: semua chunk kategori agar hasil pencarian lengkap
   */
  useEffect(() => {
    if (!index || !categoryKey) return;
    const current = index.categories.find((item) => item.key === categoryKey);
    if (!current) return;
    const loaded = cache[categoryKey] ?? [];
    const searching = query.trim().length > 0;
    const target = searching ? current.count : visible;
    if (loaded.length >= target || loaded.length >= current.count) return;
    const fileIndex = Math.ceil(loaded.length / index.chunkSize);
    const file = current.files[fileIndex];
    if (!file) return;

    let active = true;
    setLoadingKey(categoryKey);
    setLoadError(null);
    (async () => {
      try {
        const response = await fetch(`/ai-tools/${file}`);
        if (!response.ok) throw new Error(`Gagal memuat ${file} (${response.status})`);
        const chunk = (await response.json()) as ChunkFile;
        const items: BigPrompt[] = chunk.prompts.map(([title, prompt]) => ({ title, prompt }));
        if (!active) return;
        setCache((prev) => ({
          ...prev,
          [categoryKey]: [...(prev[categoryKey] ?? []), ...items],
        }));
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Gagal memuat prompt kategori ini."
          );
        }
      } finally {
        if (active) setLoadingKey(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [index, categoryKey, visible, cache, query]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [categoryKey, query]);

  const prompts = useMemo(() => cache[categoryKey] ?? [], [cache, categoryKey]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return prompts;
    return prompts.filter(
      (item) =>
        item.title.toLowerCase().includes(needle) || item.prompt.toLowerCase().includes(needle)
    );
  }, [prompts, query]);

  const shown = filtered.slice(0, visible);
  const loading = loadingKey === categoryKey;
  const allLoaded = !!category && prompts.length >= category.count;
  const hasMoreItems = shown.length < filtered.length;
  const hasMoreChunks = !!category && !allLoaded && query.trim().length === 0;
  const searchingInProgress = query.trim().length > 0 && !allLoaded;

  const handleCopy = async (title: string, value: string) => {
    const ok = await copyText(value);
    if (!ok) return;
    setCopiedTitle(title);
    window.setTimeout(() => setCopiedTitle((current) => (current === title ? null : current)), 1800);
  };

  const fieldClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";

  if (indexError) {
    return (
      <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-400">
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {indexError}
      </p>
    );
  }

  if (!index) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-[var(--yh-border-surface)] p-6 text-sm text-[var(--yh-text-secondary)]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Memuat katalog prompt…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-[var(--yh-text-muted)]">
        Pustaka besar berisi {formatNumber(index.total)} prompt dari komunitas (Contentify, Nano
        Banana Pro, dataset Stable Diffusion CC0). Data dimuat bertahap per kategori supaya tetap
        ringan.
      </p>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Cari di ${category ? category.label : "kategori terpilih"}, mis. poster, email, promosi…`}
          className={`${fieldClass} pl-9`}
          aria-label="Cari prompt di pustaka besar"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {index.categories.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={categoryKey === item.key}
            onClick={() => setCategoryKey(item.key)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              categoryKey === item.key
                ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
            }`}
          >
            {item.label} ({formatNumber(item.count)})
          </button>
        ))}
      </div>

      <p className="flex items-center gap-1.5 text-xs text-[var(--yh-text-muted)]">
        {loading ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : null}
        {loading
          ? `Memuat ${category ? formatNumber(category.count) : ""} prompt…`
          : `${formatNumber(filtered.length)} prompt · menampilkan ${formatNumber(shown.length)}`}
        {searchingInProgress && !loading ? " · melengkapi seluruh kategori…" : ""}
      </p>

      {loadError ? (
        <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-400">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {loadError}
        </p>
      ) : null}

      {loading && prompts.length === 0 ? null : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center text-sm text-[var(--yh-text-secondary)]">
          {searchingInProgress
            ? "Melengkapi data pencarian…"
            : "Tidak ada prompt yang cocok di kategori ini."}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((item, position) => (
            <article
              key={`${item.title}-${position}`}
              className="flex flex-col gap-2 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
            >
              <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">{item.title}</h3>
              <pre className="max-h-28 overflow-hidden whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
                {item.prompt}
              </pre>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      title: item.title,
                      category: category?.label,
                      prompt: item.prompt,
                      sourceUrl: category?.source,
                      sourceLabel: "Sumber",
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Pratinjau
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(item.title, item.prompt)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {copiedTitle === item.title ? "Tersalin" : "Salin"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {hasMoreItems || hasMoreChunks ? (
        <button
          type="button"
          onClick={() => setVisible((prev) => prev + PAGE_SIZE)}
          disabled={loading}
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:opacity-60"
        >
          {loading
            ? "Memuat…"
            : `Tampilkan ${formatNumber(Math.min(PAGE_SIZE, Math.max(0, (hasMoreItems ? filtered.length : category?.count ?? 0) - shown.length)))} lagi`}
        </button>
      ) : null}

      <PromptPreviewDialog
        item={preview}
        copied={copiedTitle === (preview?.title ?? "")}
        onClose={() => setPreview(null)}
        onCopy={(value) => {
          if (preview) void handleCopy(preview.title, value);
        }}
      />
    </div>
  );
}
