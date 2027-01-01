"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  History,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { AI_PROMPTS, PROMPT_CATEGORIES, type AiPrompt } from "./prompts";
import { ResultPreviewDialog, type ResultPreviewItem } from "./result-preview";
import { ChainDialog, HistoryDialog, SubmitPromptDialog, type ChainEntry } from "./workspace";
import {
  buildChainText,
  dailyIndex,
  pushHistory,
  readHistory,
  writeHistory,
  type HistoryItem,
} from "./prompt-tools";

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
  label: string;
  source: string;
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

export default function PromptLibrary({
  favorites,
  onToggleFavorite,
  onImportFavorites,
  copiedId,
  onCopy,
}: {
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onImportFavorites?: (ids: string[]) => void;
  copiedId: string | null;
  onCopy: (id: string, value: string) => void;
}) {
  const [index, setIndex] = useState<BigIndex | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [cache, setCache] = useState<Record<string, BigPrompt[]>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [preview, setPreview] = useState<ResultPreviewItem | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [chain, setChain] = useState<ChainEntry[]>([]);
  const [chainOpen, setChainOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const daily = useMemo(() => AI_PROMPTS[dailyIndex(AI_PROMPTS.length)], []);

  useEffect(() => {
    setHistory(readHistory());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/ai-tools/index.json");
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const data = (await response.json()) as BigIndex;
        if (active) setIndex(data);
      } catch (error) {
        if (active) {
          setIndexError(
            error instanceof Error
              ? `Katalog komunitas gagal dimuat: ${error.message}`
              : "Katalog komunitas gagal dimuat."
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(PROMPT_CATEGORIES);
    index?.categories.forEach((item) => set.add(item.label));
    return ["Semua", ...Array.from(set)];
  }, [index]);

  const activeBigCategories = useMemo(() => {
    if (!index) return [];
    if (category === "Semua") return index.categories;
    return index.categories.filter((item) => item.label === category);
  }, [index, category]);

  const activeKeysSignature = activeBigCategories.map((item) => item.key).join(",");

  useEffect(() => {
    if (!index || activeBigCategories.length === 0) return;
    const searching = query.trim().length > 0;
    const total = activeBigCategories.reduce((sum, item) => sum + item.count, 0);
    const loaded = activeBigCategories.reduce(
      (sum, item) => sum + (cache[item.key]?.length ?? 0),
      0
    );
    const target = searching ? total : visible;
    if (loaded >= target || loaded >= total) return;

    let source: BigCategory | null = null;
    let file: string | null = null;
    for (const item of activeBigCategories) {
      const have = cache[item.key]?.length ?? 0;
      if (have >= item.count) continue;
      const fileIndex = Math.ceil(have / index.chunkSize);
      const candidate = item.files[fileIndex];
      if (!candidate) continue;
      source = item;
      file = candidate;
      break;
    }
    if (!source || !file) return;

    const targetKey = source.key;
    let active = true;
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const response = await fetch(`/ai-tools/${file}`);
        if (!response.ok) throw new Error(`Gagal memuat data (${response.status})`);
        const chunk = (await response.json()) as ChunkFile;
        const items: BigPrompt[] = chunk.prompts.map(([title, prompt]) => ({
          title,
          prompt,
          label: source.label,
          source: source.source,
        }));
        if (!active) return;
        setCache((prev) => ({
          ...prev,
          [targetKey]: [...(prev[targetKey] ?? []), ...items],
        }));
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Sebagian prompt komunitas gagal dimuat."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, category, activeKeysSignature, cache, query, visible]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [category, query]);

  const needle = query.trim().toLowerCase();

  const curated = useMemo(() => {
    return AI_PROMPTS.filter((item) => {
      if (category !== "Semua" && item.category !== category) return false;
      if (favoriteOnly && !favorites.includes(item.id)) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.use.toLowerCase().includes(needle) ||
        item.prompt.toLowerCase().includes(needle)
      );
    });
  }, [category, favoriteOnly, favorites, needle]);

  const community = useMemo(() => {
    if (favoriteOnly) return [];
    const all = activeBigCategories.flatMap((item) => cache[item.key] ?? []);
    if (!needle) return all;
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(needle) || item.prompt.toLowerCase().includes(needle)
    );
  }, [activeBigCategories, cache, needle, favoriteOnly]);

  const shownCommunity = community.slice(0, visible);
  const communityTotal = activeBigCategories.reduce((sum, item) => sum + item.count, 0);
  const loadedCommunity = activeBigCategories.reduce(
    (sum, item) => sum + (cache[item.key]?.length ?? 0),
    0
  );
  const searchingIncomplete = needle.length > 0 && loadedCommunity < communityTotal;
  const hasMore = shownCommunity.length < community.length;

  const previewOf = (item: {
    title: string;
    category?: string;
    prompt: string;
    sourceUrl?: string;
    sourceLabel?: string;
  }) => ({
    title: item.title,
    category: item.category,
    prompt: item.prompt,
    sourceUrl: item.sourceUrl,
    sourceLabel: item.sourceLabel,
  });

  const recordHistory = (item: { title: string; prompt: string }) => {
    setHistory((prev) => {
      const next = pushHistory(prev, item);
      writeHistory(next);
      return next;
    });
  };

  const copyWithHistory = (id: string, item: { title: string; prompt: string }) => {
    onCopy(id, item.prompt);
    recordHistory(item);
  };

  const toggleChain = (item: ChainEntry) => {
    setChain((prev) =>
      prev.some((entry) => entry.id === item.id)
        ? prev.filter((entry) => entry.id !== item.id)
        : [...prev, item]
    );
  };

  const copyChain = () => {
    const text = buildChainText(chain);
    onCopy("chain", text);
    recordHistory({ title: `Alur: ${chain.length} prompt`, prompt: text });
    setToast("Semua langkah alur disalin.");
  };

  const exportData = () => {
    const payload = { exportedAt: new Date().toISOString(), favorites, history, chain };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const archive = document.createElement("a");
    archive.href = url;
    archive.download = `yas-hub-ai-tools-${new Date().toISOString().slice(0, 10)}.json`;
    archive.click();
    URL.revokeObjectURL(url);
    setToast("Data disimpan ke file.");
  };

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as {
        favorites?: unknown;
        history?: unknown;
      };
      const favs = Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((value): value is string => typeof value === "string")
        : [];
      if (favs.length > 0 && onImportFavorites) onImportFavorites(favs);
      const hist = Array.isArray(parsed.history)
        ? parsed.history.filter(
            (value): value is HistoryItem =>
              !!value &&
              typeof value === "object" &&
              typeof (value as HistoryItem).title === "string" &&
              typeof (value as HistoryItem).prompt === "string"
          )
        : [];
      if (hist.length > 0) {
        setHistory((prev) => {
          const merged = [...hist, ...prev].slice(0, 40);
          writeHistory(merged);
          return merged;
        });
      }
      setToast("Impor selesai.");
    } catch {
      setToast("File tidak bisa dibaca (harus JSON ekspor Yas-Hub).");
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[var(--yh-accent)]/40 bg-[var(--yh-accent-soft)] p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--yh-accent-text)]">
          Prompt harian
        </p>
        <h2 className="mt-1 text-sm font-semibold text-[var(--yh-text-primary)]">{daily.title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--yh-text-secondary)]">{daily.use}</p>
        <pre className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
          {daily.prompt}
        </pre>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPreview(previewOf(daily))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Contoh hasil
          </button>
          <button
            type="button"
            onClick={() => copyWithHistory("daily", { title: daily.title, prompt: daily.prompt })}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            {copiedId === "daily" ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedId === "daily" ? "Tersalin" : "Salin prompt"}
          </button>
        </div>
      </section>

      {indexError ? (
        <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-400">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {indexError}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari prompt, mis. artikel, poster, email promosi…"
            className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 pl-9 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
            aria-label="Cari prompt"
          />
        </div>
        <button
          type="button"
          aria-pressed={favoriteOnly}
          onClick={() => setFavoriteOnly((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border px-3 py-2 text-sm font-medium transition-colors ${
            favoriteOnly
              ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
              : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          }`}
        >
          <Star
            className="h-4 w-4"
            aria-hidden="true"
            fill={favoriteOnly ? "currentColor" : "none"}
          />
          Favorit
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Kirim prompt
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-label="Riwayat prompt"
            title="Riwayat prompt"
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            Riwayat
          </button>
          <button
            type="button"
            onClick={exportData}
            aria-label="Ekspor favorit dan riwayat ke file JSON"
            title="Ekspor ke JSON"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-2 text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Impor favorit dan riwayat dari file JSON"
            title="Impor dari JSON"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-2 text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importData(file);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              category === item
                ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <p className="text-xs text-[var(--yh-text-muted)]">
        Pustaka: {formatNumber(AI_PROMPTS.length)} prompt pilihan +{" "}
        {formatNumber(index?.total ?? 0)} prompt komunitas dari {index?.sources.length ?? 0} sumber ·{" "}
        {categories.length - 1} kategori
      </p>

      <p className="flex items-center gap-1.5 text-xs text-[var(--yh-text-muted)]">
        {loading ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : null}
        {loading ? "Memuat prompt komunitas…" : null}
        {!loading || !searchingIncomplete
          ? `${formatNumber(curated.length + shownCommunity.length)} prompt ditampilkan`
          : null}
        {searchingIncomplete ? " · melengkapi pencarian…" : null}
      </p>

      {loadError ? (
        <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-400">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {loadError}
        </p>
      ) : null}

      {curated.length + shownCommunity.length === 0 ? (
        <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center text-sm text-[var(--yh-text-secondary)]">
          {searchingIncomplete || loading
            ? "Sedang menyiapkan hasil pencarian…"
            : "Tidak ada prompt yang cocok dengan pencarianmu."}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {curated.map((item) => (
            <CuratedCard
              key={item.id}
              item={item}
              favorite={favorites.includes(item.id)}
              copied={copiedId === item.id}
              onToggleFavorite={() => onToggleFavorite(item.id)}
              chained={chain.some((entry) => entry.id === item.id)}
              onChain={() => toggleChain({ id: item.id, title: item.title, prompt: item.prompt })}
              onCopy={() => copyWithHistory(item.id, { title: item.title, prompt: item.prompt })}
              onPreview={() => setPreview(previewOf(item))}
            />
          ))}
          {shownCommunity.map((item, position) => {
            const cid = `${item.label}::${item.title}::${item.prompt.slice(0, 60)}`;
            const chained = chain.some((entry) => entry.id === cid);
            return (
            <article
              key={`${cid}-${position}`}
              className="flex flex-col gap-2 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">{item.title}</h3>
                <span className="mt-1 inline-block rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--yh-text-muted)]">
                  {item.label}
                </span>
              </div>
              <pre className="max-h-28 overflow-hidden whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
                {item.prompt}
              </pre>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      title: item.title,
                      category: item.label,
                      prompt: item.prompt,
                      sourceUrl: item.source,
                      sourceLabel: "Sumber",
                    })
                  }
                  className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Contoh hasil
                </button>
                <button
                  type="button"
                  onClick={() => copyWithHistory(cid, { title: item.title, prompt: item.prompt })}
                  className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  {copiedId === cid ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedId === cid ? "Tersalin" : "Salin"}
                </button>
                <button
                  type="button"
                  aria-pressed={chained}
                  onClick={() =>
                    toggleChain({ id: cid, title: item.title, prompt: item.prompt })
                  }
                  className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    chained
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                      : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {chained ? "Ada di alur" : "Alur"}
                </button>
              </div>
            </article>
            );
          })}
        </div>
      )}

      {hasMore ? (
        <button
          type="button"
          onClick={() => setVisible((prev) => prev + PAGE_SIZE)}
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          Tampilkan lebih banyak
        </button>
      ) : null}

      {chain.length > 0 ? (
        <div className="sticky bottom-3 z-30 flex justify-center">
          <button
            type="button"
            onClick={() => setChainOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] px-4 py-2 text-sm font-medium text-[var(--yh-accent-text)] shadow-lg"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            Alur {chain.length} prompt · Lihat
          </button>
        </div>
      ) : null}

      {toast ? (
        <p
          role="status"
          className="mx-auto w-fit rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs text-[var(--yh-text-secondary)] shadow"
        >
          {toast}
        </p>
      ) : null}

      {submitOpen ? <SubmitPromptDialog onClose={() => setSubmitOpen(false)} /> : null}

      {historyOpen ? (
        <HistoryDialog
          items={history}
          copiedId={copiedId}
          onCopy={(id, value) => onCopy(id, value)}
          onClear={() => {
            setHistory([]);
            writeHistory([]);
            setToast("Riwayat dibersihkan.");
          }}
          onClose={() => setHistoryOpen(false)}
        />
      ) : null}

      {chainOpen ? (
        <ChainDialog
          items={chain}
          copiedId={copiedId}
          onMove={(index, direction) =>
            setChain((prev) => {
              const target = index + direction;
              if (target < 0 || target >= prev.length) return prev;
              const next = [...prev];
              [next[index], next[target]] = [next[target], next[index]];
              return next;
            })
          }
          onRemove={(id) => setChain((prev) => prev.filter((entry) => entry.id !== id))}
          onClear={() => setChain([])}
          onCopyAll={copyChain}
          onClose={() => setChainOpen(false)}
        />
      ) : null}

      <ResultPreviewDialog item={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

function CuratedCard({
  item,
  favorite,
  copied,
  chained,
  onToggleFavorite,
  onChain,
  onCopy,
  onPreview,
}: {
  item: AiPrompt;
  favorite: boolean;
  copied: boolean;
  chained: boolean;
  onToggleFavorite: () => void;
  onChain: () => void;
  onCopy: () => void;
  onPreview: () => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">{item.title}</h3>
          <span className="mt-1 inline-block rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--yh-text-muted)]">
            {item.category}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={favorite ? "Hapus dari favorit" : "Tandai favorit"}
          aria-pressed={favorite}
          className="rounded-full p-1.5 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-accent-text)]"
        >
          <Star
            className="h-4 w-4"
            aria-hidden="true"
            fill={favorite ? "currentColor" : "none"}
          />
        </button>
      </div>
      <p className="text-xs leading-relaxed text-[var(--yh-text-secondary)]">{item.use}</p>
      {item.sourceUrl ? (
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit text-[11px] text-[var(--yh-text-muted)] underline decoration-dotted underline-offset-2 hover:text-[var(--yh-accent-text)]"
        >
          Sumber: {item.sourceLabel ?? "komunitas"}
        </a>
      ) : null}
      <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
        {item.prompt}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Contoh hasil
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copied ? "Tersalin" : "Salin prompt"}
        </button>
        <button
          type="button"
          aria-pressed={chained}
          onClick={onChain}
          className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            chained
              ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
              : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          }`}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {chained ? "Ada di alur" : "Alur"}
        </button>
      </div>
    </article>
  );
}
