"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Download, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { ANIME_SOURCE_CONFIG } from "@/lib/anime-stream/sources-config";

interface Health {
  id: string;
  name: string;
  reports24h: number;
  status: "sehat" | "lambat" | "mati";
}

interface Failure {
  id: string;
  title: string;
  episode: number;
  reason: string;
  createdAt: string;
}

interface Report {
  id: string;
  provider: string;
  source_label: string;
  episode: number | null;
  reason: string;
  created_at: string;
}

interface PlayerError {
  id: string;
  code: string;
  source: string;
  episode: number | null;
  anime_title: string | null;
  created_at: string;
}

interface Correction {
  id: string;
  current_title: string | null;
  suggested_title: string;
  provider: string | null;
  created_at: string;
}

interface Overview {
  failedMatches: Failure[];
  reports: Report[];
  errors: PlayerError[];
  corrections: Correction[];
  health: Health[];
}

const STATUS_STYLE: Record<Health["status"], string> = {
  sehat: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  lambat: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  mati: "bg-red-500/15 text-red-700 dark:text-red-300",
};

export default function AdminAnimePage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [testUrl, setTestUrl] = useState("");
  const [testResult, setTestResult] = useState("");
  const [testing, setTesting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/anime/overview", { cache: "no-store" });
      if (response.ok) setData((await response.json()) as Overview);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const review = async (id: string, status: "approved" | "rejected") => {
    await fetch("/api/anime-hub/title-corrections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    }).catch(() => {});
    void load();
  };

  const testSource = async () => {
    if (!testUrl.trim()) return;
    setTesting(true);
    setTestResult("");
    try {
      const response = await fetch("/api/admin/anime/sources/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: testUrl.trim() }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        status?: number;
        latencyMs?: number;
        error?: string;
      };
      setTestResult(
        payload.ok
          ? `Sumber merespons (HTTP ${payload.status}, ${payload.latencyMs} ms).`
          : `Gagal: ${payload.error ?? `HTTP ${payload.status ?? 0}`}`
      );
    } catch {
      setTestResult("Gagal menguji sumber.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--yh-text-primary)]">AnimeHub — Sumber & Pencocokan</h1>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Pantau kesehatan sumber, judul gagal cocok, dan log error pemutar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/admin/anime/catalog-csv"
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Ekspor katalog CSV
          </a>
          <a
            href="/admin/anime/jadwal"
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          >
            Jadwal pembaruan
          </a>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Muat ulang
          </button>
        </div>
      </div>

      {loading && (
        <p className="flex items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Memuat data sumber…
        </p>
      )}

      {/* Kesehatan sumber */}
      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]">
          <ShieldCheck className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Status kesehatan sumber
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--yh-border-surface)] text-left">
                <th className="py-2 font-medium text-[var(--yh-text-primary)]">Sumber</th>
                <th className="py-2 font-medium text-[var(--yh-text-primary)]">Laporan 24 jam</th>
                <th className="py-2 font-medium text-[var(--yh-text-primary)]">Status</th>
                <th className="py-2 font-medium text-[var(--yh-text-primary)]">Interval pembaruan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--yh-border-surface)]">
              {(data?.health ?? ANIME_SOURCE_CONFIG.map((source) => ({
                id: source.id,
                name: source.name,
                reports24h: 0,
                status: "sehat" as const,
              }))).map((source) => {
                const config = ANIME_SOURCE_CONFIG.find((item) => item.id === source.id);
                return (
                  <tr key={source.id}>
                    <td className="py-2 text-[var(--yh-text-primary)]">{source.name}</td>
                    <td className="py-2 text-[var(--yh-text-secondary)]">{source.reports24h}</td>
                    <td className="py-2">
                      <span className={`rounded-[var(--yh-radius-pill)] px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[source.status]}`}>
                        {source.status}
                      </span>
                    </td>
                    <td className="py-2 text-[var(--yh-text-secondary)]">
                      {config ? `${config.refreshMinutes} menit` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Uji sumber */}
      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-2 text-base font-semibold text-[var(--yh-text-primary)]">
          Uji sumber sebelum diaktifkan
        </h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="url"
            value={testUrl}
            onChange={(event) => setTestUrl(event.target.value)}
            placeholder="https://contoh.sumber/episode.mp4"
            className="min-w-0 flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
          />
          <button
            type="button"
            onClick={() => void testSource()}
            disabled={testing}
            className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
          >
            {testing ? "Menguji…" : "Uji sumber"}
          </button>
        </div>
        {testResult && <p className="mt-2 text-xs text-[var(--yh-text-secondary)]">{testResult}</p>}
      </section>

      {/* Judul gagal cocok */}
      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]">
          <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
          Judul gagal dicocokkan ({data?.failedMatches.length ?? 0})
        </h2>
        {data && data.failedMatches.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {data.failedMatches.map((item) => (
              <li key={item.id} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3">
                <p className="font-medium text-[var(--yh-text-primary)]">
                  {item.title} · Episode {item.episode}
                </p>
                <p className="text-xs text-[var(--yh-text-secondary)]">{item.reason}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--yh-text-muted)]">Belum ada judul yang gagal dicocokkan.</p>
        )}
      </section>

      {/* Koreksi judul dari pengguna */}
      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">
          Koreksi judul menunggu moderasi ({data?.corrections.length ?? 0})
        </h2>
        {data && data.corrections.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {data.corrections.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3">
                <div>
                  <p className="text-[var(--yh-text-secondary)]">
                    {item.current_title || "Tanpa judul saat ini"} → <strong className="text-[var(--yh-text-primary)]">{item.suggested_title}</strong>
                  </p>
                  <p className="text-xs text-[var(--yh-text-muted)]">{item.provider ?? "umum"}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void review(item.id, "approved")}
                    className="rounded-[var(--yh-radius-control)] bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => void review(item.id, "rejected")}
                    className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--yh-text-secondary)]"
                  >
                    Tolak
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--yh-text-muted)]">Tidak ada koreksi yang menunggu.</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
          <h2 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">Laporan sumber rusak</h2>
          {data && data.reports.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {data.reports.slice(0, 20).map((item) => (
                <li key={item.id} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-2">
                  <p className="font-medium text-[var(--yh-text-primary)]">
                    {item.source_label || item.provider} · Ep {item.episode ?? "?"}
                  </p>
                  <p className="text-[var(--yh-text-secondary)]">{item.reason}</p>
                  <p className="text-[var(--yh-text-muted)]">{new Date(item.created_at).toLocaleString("id-ID")}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--yh-text-muted)]">Belum ada laporan.</p>
          )}
        </section>

        <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
          <h2 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">Log error pemutar</h2>
          {data && data.errors.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {data.errors.slice(0, 20).map((item) => (
                <li key={item.id} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-2">
                  <p className="font-mono font-medium text-[var(--yh-text-primary)]">{item.code}</p>
                  <p className="text-[var(--yh-text-secondary)]">
                    {item.anime_title ?? "—"} · Ep {item.episode ?? "?"} · {item.source}
                  </p>
                  <p className="text-[var(--yh-text-muted)]">{new Date(item.created_at).toLocaleString("id-ID")}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--yh-text-muted)]">Belum ada error tercatat.</p>
          )}
        </section>
      </div>
    </div>
  );
}
