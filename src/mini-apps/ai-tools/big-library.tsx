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

async function loadCategoryFiles(category: BigCategory): Promise<BigPrompt[]> {
  const responses = await Promise.all(
    category.files.map(async (file) => {
      const response = await fetch(`/ai-tools/${file}`);
      if (!response.ok) throw new Error(`Gagal memuat ${file} (${response.status})`);
      return (await response.json()) as ChunkFile;
    })
  );
  return responses.flatMap((chunk) =>
    chunk.prompts.map(([title, prompt]) => ({ title, prompt }))
  );
}

export default function BigPromptLibrary() {
  const [index, setIndex] = useState<BigIndex | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [categoryKey, setCategoryKey] = useState("");
  const [cache, setCache] = useState<Record<string, BigPrompt[]>>({});
  const [loading, setLoading] = useState(false);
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
            error instanceof Error ? `Gagal memuat katalog prompt: ${error.message}` : "Gagal memuat katalog prompt."
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!index || !categoryKey || cache[categoryKey] !== undefined) return;
    const category = index.categories.find((item) => item.key === categoryKey);
    if (!category) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const prompts = await loadCategoryFiles(category);
        if (!active) return;
        setCache((prev) => ({ ...prev, [categoryKey]: prompts }));
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Gagal memuat prompt kategori ini."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [index, categoryKey, cache]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [categoryKey, query]);

  const category = useMemo(
    () => index?.categories.find((item) => item.key === categoryKey) ?? null,
    [index, categoryKey]
  );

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
        Pustaka besar berisi {formatNumber(index.total)} prompt dari komunitas (Contentify, Nano Banana
        Pro, dan dataset Stable Diffusion CC0). Dipilih kategori dulu, lalu cari di dalamnya.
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

      <p className="text-xs text-[var(--yh-text-muted)]">
        {loading
          ? "Memuat prompt kategori…"
          : `${formatNumber(filtered.length)} prompt ditemukan · menampilkan ${formatNumber(shown.length)}`}
      </p>

      {loadError ? (
        <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-400">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {loadError}
        </p>
      ) : null}

      {loading && prompts.length === 0 ? null : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center text-sm text-[var(--yh-text-secondary)]">
          Tidak ada prompt yang cocok di kategori ini.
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

      {shown.length < filtered.length ? (
        <button
          type="button"
          onClick={() => setVisible((prev) => prev + PAGE_SIZE)}
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          Tampilkan {formatNumber(Math.min(PAGE_SIZE, filtered.length - shown.length))} lagi
        </button>
      ) : null}

      <PromptPreviewDialog
        item={preview}
        copied={copiedTitle === (preview?.title ?? "")}
        onClose={() => setPreview(null)}
        onCopy={(value) => preview && handleCopy(preview.title, value)}
      />
    </div>
  );
}
