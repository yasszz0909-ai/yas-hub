"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, Play, RefreshCw } from "lucide-react";

interface SeedStats {
  schemaReady: boolean;
  catalogTarget: number;
  catalogTotal: number;
  youtubeMappingTotal: number;
  streamingResolved: number;
  streamingUnavailable: number;
  streamingAmbiguous: number;
  perSource: Record<string, { resolved: number; unavailable: number; ambiguous: number }>;
}

interface HealthItem {
  sourceId: string;
  checks24h: number;
  okRate24h: number | null;
  avgLatencyMs24h: number | null;
  p95LatencyMs24h: number | null;
  checks7d: number;
  okRate7d: number | null;
  avgLatencyMs7d: number | null;
  level: "green" | "yellow" | "red";
  circuitOpen: boolean;
}

interface SourceItem {
  id: string;
  name: string;
  configured: boolean;
  priority: number;
}

interface YoutubeStats {
  schemaReady: boolean;
  perChannel: Record<string, number>;
  total: number;
}

interface YoutubeChannelInfo {
  id: string;
  label: string;
  handle: string;
  channelId: string;
}

interface PlayableCoverage {
  schemaReady: boolean;
  inventoryTotal: number;
  inventorySources: number;
  uniqueMappedTitles: number;
  verifiedInventory: number;
  verifiedUniqueTitles: number;
  publishedTitles: number;
  unplayablePublishedTitles: number;
  totalVerifiedEpisodes: number;
  failureReasons: Record<string, number>;
  bySource: Array<{ sourceId: string; total: number; verified: number; failed: number }>;
  error?: string;
}

interface PlayableBackfillResult {
  processed: number;
  verified: number;
  unavailable: number;
  unmatched: number;
  ambiguous: number;
  adult: number;
  errors: number;
  hasMore: boolean;
  error?: string;
}

const LEVEL_LABEL: Record<HealthItem["level"], string> = {
  green: "Hijau",
  yellow: "Kuning",
  red: "Merah",
};

const LEVEL_CLASS: Record<HealthItem["level"], string> = {
  green: "text-emerald-600 dark:text-emerald-400",
  yellow: "text-amber-600 dark:text-amber-400",
  red: "text-red-600 dark:text-red-400",
};

function formatPercent(value: number | null): string {
  if (value === null) return "-";
  return `${Math.round(value * 100)}%`;
}

function formatMs(value: number | null): string {
  if (value === null) return "-";
  return `${value} ms`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function AdminAnimePage() {
  const [stats, setStats] = useState<SeedStats | null>(null);
  const [health, setHealth] = useState<HealthItem[]>([]);
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [youtubeStats, setYoutubeStats] = useState<YoutubeStats | null>(null);
  const [youtubeChannels, setYoutubeChannels] = useState<YoutubeChannelInfo[]>([]);
  const [playableCoverage, setPlayableCoverage] = useState<PlayableCoverage | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [seedPage, setSeedPage] = useState(1);
  const [resolveCursor, setResolveCursor] = useState(0);
  const [youtubeTokens, setYoutubeTokens] = useState<Record<string, string | null>>({});
  const stopRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [seedRes, ytRes, playableRes] = await Promise.all([
        fetch("/api/admin/anime/seed", { cache: "no-store" }),
        fetch("/api/admin/anime/youtube-sync", { cache: "no-store" }),
        fetch("/api/admin/anime/playable", { cache: "no-store" }),
      ]);
      if (seedRes.ok) {
        const payload = (await seedRes.json()) as {
          stats: SeedStats;
          health: HealthItem[];
          sources: SourceItem[];
        };
        setStats(payload.stats);
        setHealth(payload.health ?? []);
        setSources(payload.sources ?? []);
      } else {
        setMessage("Gagal memuat status AnimeHub.");
      }
      if (ytRes.ok) {
        const payload = (await ytRes.json()) as {
          stats: YoutubeStats;
          channels: YoutubeChannelInfo[];
        };
        setYoutubeStats(payload.stats);
        setYoutubeChannels(payload.channels ?? []);
      }
      if (playableRes.ok) {
        const payload = (await playableRes.json()) as { report: PlayableCoverage };
        setPlayableCoverage(payload.report);
      }
    } catch {
      setMessage("Tidak dapat terhubung ke endpoint admin AnimeHub.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const runSeed = async () => {
    stopRef.current = false;
    setBusy("seed");
    setMessage("");
    let page = seedPage;
    try {
      for (let i = 0; i < 60; i += 1) {
        if (stopRef.current) break;
        const res = await fetch("/api/admin/anime/seed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "seed", provider: "anilist", page, maxPages: 10 }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          result?: {
            ok: boolean;
            error?: string;
            pagesProcessed: number;
            upserted: number;
            nextPage: number;
            exhausted: boolean;
            catalogTotal: number | null;
          };
          stats?: SeedStats;
        };
        if (payload.stats) setStats(payload.stats);
        if (!res.ok || !payload.result?.ok) {
          setMessage(payload.result?.error || payload.error || "Seed gagal.");
          break;
        }
        page = payload.result.nextPage;
        setSeedPage(page);
        const total = payload.stats?.catalogTotal ?? payload.result.catalogTotal ?? 0;
        setMessage(
          `Seed berjalan: ${total} judul di katalog (batch ${payload.result.pagesProcessed} halaman).`
        );
        if (payload.result.exhausted || total >= (payload.stats?.catalogTarget ?? 5000)) {
          setMessage(`Seed selesai: ${total} judul di katalog.`);
          break;
        }
        await delay(500);
      }
    } catch {
      setMessage("Kesalahan koneksi saat seed.");
    } finally {
      setBusy(null);
    }
  };

  const runResolve = async () => {
    setBusy("resolve");
    setMessage("");
    try {
      const res = await fetch("/api/admin/anime/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resolve", cursorMalId: resolveCursor, limit: 6 }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        result?: {
          ok: boolean;
          error?: string;
          processed: number;
          resolved: number;
          unavailable: number;
          ambiguous: number;
          nextCursor: number;
          hasMore: boolean;
        };
        stats?: SeedStats;
      };
      if (payload.stats) setStats(payload.stats);
      if (!res.ok || !payload.result?.ok) {
        setMessage(payload.result?.error || payload.error || "Resolver gagal.");
        return;
      }
      const r = payload.result;
      setResolveCursor(r.hasMore ? r.nextCursor : 0);
      setMessage(
        `Resolver batch: ${r.processed} judul diproses (${r.resolved} resolved, ${r.unavailable} unavailable, ${r.ambiguous} ambigu).`
      );
    } catch {
      setMessage("Kesalahan koneksi saat resolver.");
    } finally {
      setBusy(null);
    }
  };

  const runInventorySync = async () => {
    setBusy("playable-sync");
    setMessage("");
    try {
      const res = await fetch("/api/admin/anime/playable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync-inventory" }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        sync?: Array<{ sourceId: string; fetched: number; upserted: number; error?: string }>;
        report?: PlayableCoverage;
      };
      if (payload.report) setPlayableCoverage(payload.report);
      if (!res.ok || !payload.ok) {
        setMessage(payload.error || "Sinkronisasi inventaris gagal.");
        return;
      }
      const upserted = (payload.sync ?? []).reduce((total, item) => total + item.upserted, 0);
      const failed = (payload.sync ?? []).filter((item) => item.error);
      setMessage(
        `Inventaris tersinkron: ${upserted} baris.` +
          (failed.length
            ? ` Gagal: ${failed
                .map((item) => `${item.sourceId} (${(item.error ?? "unknown").slice(0, 120)})`)
                .join("; ")}.`
            : "")
      );
    } catch {
      setMessage("Kesalahan koneksi saat sinkronisasi inventaris.");
    } finally {
      setBusy(null);
    }
  };

  const runPlayableBackfill = async () => {
    stopRef.current = false;
    setBusy("playable-backfill");
    setMessage("");
    try {
      for (let i = 1; i <= 300; i += 1) {
        if (stopRef.current) {
          setMessage("Backfill dihentikan. Kursor tetap tersimpan.");
          break;
        }
        const res = await fetch("/api/admin/anime/playable", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "backfill", limit: 8 }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          result?: PlayableBackfillResult;
          report?: PlayableCoverage;
        };
        if (payload.report) setPlayableCoverage(payload.report);
        if (!res.ok || !payload.ok || !payload.result) {
          setMessage(payload.error || payload.result?.error || "Backfill gagal.");
          break;
        }
        const r = payload.result;
        setMessage(
          `Backfill batch ${i}: ${r.processed} diproses, ${r.verified} terverifikasi. ` +
            `Total publik: ${payload.report?.publishedTitles ?? "?"}.`
        );
        if (!r.hasMore) {
          setMessage(
            `Backfill selesai. ${payload.report?.publishedTitles ?? 0} judul terverifikasi tayang.`
          );
          break;
        }
        await delay(600);
      }
    } catch {
      setMessage("Kesalahan koneksi saat backfill.");
    } finally {
      setBusy(null);
    }
  };

  const runYoutubeSync = async (channel: string) => {
    setBusy(`youtube:${channel}`);
    setMessage("");
    try {
      const res = await fetch("/api/admin/anime/youtube-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, pageToken: youtubeTokens[channel] ?? null }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        result?: {
          ok: boolean;
          error?: string;
          scanned: number;
          matched: number;
          skipped: number;
          pagesProcessed: number;
          nextPageToken: string | null;
          quotaUnitsEstimated: number;
        };
        stats?: YoutubeStats;
      };
      if (payload.stats) setYoutubeStats(payload.stats);
      if (!res.ok || !payload.result?.ok) {
        setMessage(payload.result?.error || payload.error || "Sinkronisasi YouTube gagal.");
        return;
      }
      const r = payload.result;
      setYoutubeTokens((prev) => ({ ...prev, [channel]: r.nextPageToken }));
      setMessage(
        `Sinkron YouTube ${channel}: ${r.scanned} video dipindai, ${r.matched} cocok, ${r.skipped} dilewati (${r.pagesProcessed} halaman, ±${r.quotaUnitsEstimated} unit kuota).`
      );
    } catch {
      setMessage("Kesalahan koneksi saat sinkronisasi YouTube.");
    } finally {
      setBusy(null);
    }
  };

  const resolveSourceName = (sourceId: string) =>
    sources.find((source) => source.id === sourceId)?.name ?? sourceId;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">AnimeHub</h2>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Seed katalog, resolver sumber streaming, sinkronisasi YouTube resmi, dan kesehatan
            sumber.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Muat Ulang
        </button>
      </div>

      {loading && (
        <p className="text-sm text-[var(--yh-text-secondary)]">Memuat status AnimeHub...</p>
      )}
      {message && (
        <p
          role="status"
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-sm text-[var(--yh-text-primary)]"
        >
          {message}
        </p>
      )}

      {stats && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Katalog", value: `${stats.catalogTotal} / ${stats.catalogTarget}` },
            { label: "Mapping YouTube", value: String(stats.youtubeMappingTotal) },
            { label: "Resolved (cadangan)", value: String(stats.streamingResolved) },
            {
              label: "Unavailable / AmbigU",
              value: `${stats.streamingUnavailable} / ${stats.streamingAmbiguous}`,
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]"
            >
              <p className="text-xs text-[var(--yh-text-muted)]">{card.label}</p>
              <p className="mt-1 text-xl font-bold text-[var(--yh-text-primary)]">{card.value}</p>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
        <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]">
          <Play className="h-4 w-4" aria-hidden="true" />
          Katalog Playable
        </h3>
        <p className="text-xs text-[var(--yh-text-muted)]">
          Judul baru masuk katalog publik setelah episode terbukti bisa diputar. Backfill dapat
          dihentikan; kursor tersimpan di server dan bisa dilanjutkan kapan saja.
        </p>
        {playableCoverage && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Inventaris", value: String(playableCoverage.inventoryTotal) },
              { label: "Mapping unik", value: String(playableCoverage.uniqueMappedTitles) },
              { label: "Terverifikasi unik", value: String(playableCoverage.verifiedUniqueTitles) },
              { label: "Tayang", value: String(playableCoverage.publishedTitles) },
              { label: "Total episode", value: String(playableCoverage.totalVerifiedEpisodes) },
              { label: "Bukti per inventaris", value: String(playableCoverage.verifiedInventory) },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-3"
              >
                <p className="text-xs text-[var(--yh-text-muted)]">{card.label}</p>
                <p className="mt-1 text-lg font-bold text-[var(--yh-text-primary)]">{card.value}</p>
              </div>
            ))}
          </div>
        )}
        {playableCoverage && playableCoverage.unplayablePublishedTitles > 0 && (
          <p className="rounded-[var(--yh-radius-control)] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            Ada {playableCoverage.unplayablePublishedTitles} judul tayang tanpa status terverifikasi.
          </p>
        )}
        {playableCoverage?.error && (
          <p className="rounded-[var(--yh-radius-control)] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            Laporan playable: {playableCoverage.error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void runInventorySync()}
            disabled={busy !== null}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] disabled:opacity-50"
          >
            {busy === "playable-sync" ? "Sinkronisasi..." : "1. Sinkron Inventaris"}
          </button>
          <button
            type="button"
            onClick={() => void runPlayableBackfill()}
            disabled={busy !== null}
            className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-50"
          >
            {busy === "playable-backfill" ? "Backfill berjalan..." : "2. Backfill Otomatis"}
          </button>
          <button
            type="button"
            onClick={() => {
              stopRef.current = true;
            }}
            disabled={busy !== "playable-backfill"}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] disabled:opacity-50"
          >
            Berhenti
          </button>
        </div>
      </section>

      <section className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
        <h3 className="text-base font-semibold text-[var(--yh-text-primary)]">Seed & Resolver</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void runSeed()}
            disabled={busy !== null}
            className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-50"
          >
            {busy === "seed" ? "Seed berjalan..." : "Seed hingga 5.000 judul"}
          </button>
          <button
            type="button"
            onClick={() => {
              stopRef.current = true;
            }}
            disabled={busy !== "seed"}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] disabled:opacity-50"
          >
            Berhenti
          </button>
          <button
            type="button"
            onClick={() => void runResolve()}
            disabled={busy !== null}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] disabled:opacity-50"
          >
            {busy === "resolve" ? "Resolver berjalan..." : "Jalankan Resolver (batch 6 judul)"}
          </button>
        </div>
        <p className="text-xs text-[var(--yh-text-muted)]">
          Halaman seed berikutnya: {seedPage} · Kursor resolver: {resolveCursor}
        </p>
      </section>

      <section className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
        <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]">
          <Play className="h-4 w-4" aria-hidden="true" />
          Sinkronisasi YouTube Resmi (hemat kuota)
        </h3>
        <p className="text-xs text-[var(--yh-text-muted)]">
          Memakai playlist unggahan kanal (1 unit/halaman). Tidak memakai pencarian YouTube.
        </p>
        <div className="flex flex-wrap gap-2">
          {(youtubeChannels.length > 0
            ? youtubeChannels
            : [
                { id: "muse_id", label: "Muse Indonesia", handle: "", channelId: "" },
                { id: "ani_one_id", label: "Ani-One Indonesia", handle: "", channelId: "" },
              ]
          ).map((channel) => (
            <button
              key={channel.id}
              type="button"
              onClick={() => void runYoutubeSync(channel.id)}
              disabled={busy !== null}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] disabled:opacity-50"
            >
              {busy === `youtube:${channel.id}`
                ? `Sinkron ${channel.label}...`
                : `Sinkron ${channel.label}`}
            </button>
          ))}
        </div>
        {youtubeStats && (
          <p className="text-xs text-[var(--yh-text-secondary)]">
            Terpetakan: Muse Indonesia {youtubeStats.perChannel.muse_id ?? 0} · Ani-One Indonesia{" "}
            {youtubeStats.perChannel.ani_one_id ?? 0}
          </p>
        )}
      </section>

      <section className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
        <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]">
          <Activity className="h-4 w-4" aria-hidden="true" />
          Kesehatan Sumber Streaming
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[var(--yh-text-muted)]">
              <tr>
                <th className="py-2 pr-3">Sumber</th>
                <th className="py-2 pr-3">URL</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Cek 24 jam</th>
                <th className="py-2 pr-3">Ok 24 jam</th>
                <th className="py-2 pr-3">Latensi rata-rata</th>
                <th className="py-2 pr-3">p95</th>
                <th className="py-2 pr-3">Cek 7 hari</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((source) => {
                const item = health.find((h) => h.sourceId === source.id);
                const level = item?.level ?? "yellow";
                return (
                  <tr key={source.id} className="border-t border-[var(--yh-border-surface)]">
                    <td className="py-2 pr-3 text-[var(--yh-text-primary)]">
                      {resolveSourceName(source.id)}
                    </td>
                    <td className="py-2 pr-3 text-[var(--yh-text-secondary)]">
                      {source.configured ? "aktif" : "URL belum diisi"}
                    </td>
                    <td className={`py-2 pr-3 font-medium ${LEVEL_CLASS[level]}`}>
                      {LEVEL_LABEL[level]}
                      {item?.circuitOpen ? " (dilewati)" : ""}
                    </td>
                    <td className="py-2 pr-3">{item?.checks24h ?? 0}</td>
                    <td className="py-2 pr-3">{formatPercent(item?.okRate24h ?? null)}</td>
                    <td className="py-2 pr-3">{formatMs(item?.avgLatencyMs24h ?? null)}</td>
                    <td className="py-2 pr-3">{formatMs(item?.p95LatencyMs24h ?? null)}</td>
                    <td className="py-2 pr-3">{item?.checks7d ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[var(--yh-text-muted)]">
          Sumber berstatus Merah otomatis dilewati resolver dan failover (circuit-skip).
        </p>
      </section>

      {stats && Object.keys(stats.perSource).length > 0 && (
        <section className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
          <h3 className="text-base font-semibold text-[var(--yh-text-primary)]">
            Rincian Mapping per Sumber Cadangan
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-[var(--yh-text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Sumber</th>
                  <th className="py-2 pr-3">Resolved</th>
                  <th className="py-2 pr-3">Unavailable</th>
                  <th className="py-2 pr-3">Ambigu</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(stats.perSource).map(([id, counts]) => (
                  <tr key={id} className="border-t border-[var(--yh-border-surface)]">
                    <td className="py-2 pr-3 text-[var(--yh-text-primary)]">
                      {resolveSourceName(id)}
                    </td>
                    <td className="py-2 pr-3">{counts.resolved}</td>
                    <td className="py-2 pr-3">{counts.unavailable}</td>
                    <td className="py-2 pr-3">{counts.ambiguous}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
