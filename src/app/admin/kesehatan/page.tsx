"use client";

import { useEffect, useState } from "react";

interface Diagnostics {
  checkedAt: string;
  supabase: {
    configured: boolean;
    projectHost: string | null;
    serviceRoleConfigured: boolean;
  };
  rateLimitBackend: "upstash" | "memory";
  tables: Array<{ name: string; exists: boolean; rows: number | null; code: string | null }>;
  migrations: Array<{ version: string; applied_at: string | null }>;
  errors24h: { count: number | null; code: string | null };
  streamSources: Record<
    string,
    { disabled?: boolean; lastError?: string | null; successCount?: number; failureCount?: number }
  >;
  lastSourceCheck: { checkedAt: string; results: CheckResult[]; error?: string } | null;
  sourceCheckHistory: Array<{ checkedAt: string; results: CheckResult[]; error?: string }>;
  matchFailures: Array<{ id: string; title: string; episode: number; reason?: string }>;
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: Diagnostics };

interface CheckResult {
  id: string;
  name: string;
  ok: boolean;
  status: number | null;
  latencyMs: number;
  error?: string;
  redirectTo?: string;
  hostChanged?: boolean;
  blocked?: boolean;
}

export default function AdminKesehatanPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [checking, setChecking] = useState(false);
  const [checkResults, setCheckResults] = useState<CheckResult[] | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/anime-hub/diagnostics", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as Diagnostics;
      })
      .then((data) => {
        if (!active) return;
        setState({ status: "ready", data });
        // Tampilkan hasil cek terakhir yang tersimpan, agar peringatan pindah
        // host tidak hilang setelah halaman dimuat ulang.
        if (data.lastSourceCheck) {
          setCheckResults(data.lastSourceCheck.results);
          setCheckedAt(data.lastSourceCheck.checkedAt);
          setCheckError(data.lastSourceCheck.error ?? null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Gagal memuat diagnostik.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (state.status === "loading") {
    return <p className="text-sm text-[var(--yh-text-secondary)]">Memuat diagnostik…</p>;
  }

  if (state.status === "error") {
    return (
      <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">
        Diagnostik gagal dimuat: {state.message}
      </p>
    );
  }

  const { data } = state;

  const runSourceCheck = async () => {
    setChecking(true);
    setCheckError(null);
    try {
      const response = await fetch("/api/anime-hub/source-health/check", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = (await response.json()) as { checkedAt: string; results: CheckResult[] };
      setCheckResults(payload.results);
      setCheckedAt(payload.checkedAt);
    } catch (error) {
      setCheckError(error instanceof Error ? error.message : "Gagal memeriksa sumber.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">
          Database dan layanan
        </h2>
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[var(--yh-text-secondary)]">Project Supabase</dt>
            <dd className="font-medium text-[var(--yh-text-primary)]">
              {data.supabase.configured ? data.supabase.projectHost ?? "(tidak terbaca)" : "Belum diatur"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--yh-text-secondary)]">Service role</dt>
            <dd className="font-medium text-[var(--yh-text-primary)]">
              {data.supabase.serviceRoleConfigured ? "Tersedia" : "Tidak diatur"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--yh-text-secondary)]">Pembatas laju</dt>
            <dd className="font-medium text-[var(--yh-text-primary)]">
              {data.rateLimitBackend === "upstash" ? "Upstash (terpusat)" : "Memori proses"}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--yh-text-secondary)]">Galat 24 jam</dt>
            <dd className="font-medium text-[var(--yh-text-primary)]">
              {data.errors24h.count === null
                ? `Tidak terbaca (${data.errors24h.code ?? "error"})`
                : data.errors24h.count}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">
          Tabel data pengguna
        </h2>
        <ul className="space-y-1 text-sm">
          {data.tables.map((table) => (
            <li key={table.name} className="flex flex-wrap items-center gap-2">
              <code className="text-xs">{table.name}</code>
              <span
                className={
                  table.exists
                    ? "rounded-[var(--yh-radius-pill)] bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300"
                    : "rounded-[var(--yh-radius-pill)] bg-red-500/15 px-2 py-0.5 text-xs text-red-700 dark:text-red-300"
                }
              >
                {table.exists ? "ada" : `hilang${table.code ? ` (${table.code})` : ""}`}
              </span>
              {table.exists && table.rows !== null && (
                <span className="text-xs text-[var(--yh-text-muted)]">{table.rows} baris</span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[var(--yh-text-muted)]">
          Migrasi tercatat: {data.migrations.length} baris di schema_migrations.
        </p>
      </section>

      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--yh-text-primary)]">
            Kondisi sumber streaming
          </h2>
          <button
            type="button"
            onClick={() => void runSourceCheck()}
            disabled={checking}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] disabled:opacity-60"
          >
            {checking ? "Memeriksa…" : "Cek sumber sekarang"}
          </button>
        </div>
        <p className="mb-3 text-xs text-[var(--yh-text-muted)]">
          Pemeriksaan berkala bisa dijalankan penjadwal ke alamat yang sama dengan header
          Authorization: Bearer CRON_SECRET. Cek ini hanya menguji host sumber, bukan pemutaran video.
        </p>
        {checkError && (
          <p role="alert" className="mb-2 text-xs text-amber-700 dark:text-amber-300">
            Cek gagal: {checkError}
          </p>
        )}
        {checkResults && (
          <ul className="mb-3 space-y-1 text-sm">
            {checkResults.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-[var(--yh-text-primary)]">{item.name}</span>
                <span
                  className={
                    item.blocked
                      ? "rounded-[var(--yh-radius-pill)] bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300"
                      : item.ok
                        ? "rounded-[var(--yh-radius-pill)] bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300"
                        : "rounded-[var(--yh-radius-pill)] bg-red-500/15 px-2 py-0.5 text-xs text-red-700 dark:text-red-300"
                  }
                >
                  {item.blocked ? "diblokir" : item.ok ? "hidup" : "gagal"}
                </span>
                <span className="text-xs text-[var(--yh-text-muted)]">
                  {item.status ? `HTTP ${item.status}` : item.error ?? "tidak ada jawaban"} · {item.latencyMs} ms
                </span>
                {item.blocked && (
                  <span className="w-full text-xs text-amber-700 dark:text-amber-300">
                    Host menjawab, tetapi embed menolak permintaan. Jangan tampilkan pemutar dari
                    sumber ini sampai status berubah.
                  </span>
                )}
                {item.redirectTo && (
                  <span
                    role={item.hostChanged ? "alert" : undefined}
                    className={
                      item.hostChanged
                        ? "w-full rounded-[var(--yh-radius-control)] bg-amber-500/15 px-2 py-1 text-xs text-amber-700 dark:text-amber-300"
                        : "w-full text-xs text-[var(--yh-text-muted)]"
                    }
                  >
                    {item.hostChanged
                      ? `Host sumber pindah ke domain lain: ${item.redirectTo}. Perbarui konfigurasi sumber.`
                      : `Dialihkan ke ${item.redirectTo}`}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {checkedAt && (
          <p className="mb-2 text-xs text-[var(--yh-text-muted)]">
            Cek sumber terakhir: {new Date(checkedAt).toLocaleString("id-ID")}
          </p>
        )}
        {data.sourceCheckHistory.length > 0 && (
          <div className="mb-4 mt-2">
            <h3 className="mb-2 text-xs font-semibold uppercase text-[var(--yh-text-muted)]">
              Tren 7 hari ({data.sourceCheckHistory.length} cek terakhir)
            </h3>
            <ul className="space-y-1 text-xs text-[var(--yh-text-secondary)]">
              {data.sourceCheckHistory.slice(0, 12).map((check) => {
                const blocked = check.results.filter((item) => item.blocked).length;
                const failed = check.results.filter((item) => !item.ok).length;
                const moved = check.results.filter((item) => item.hostChanged).length;
                return (
                  <li key={check.checkedAt} className="flex flex-wrap gap-2">
                    <span>{new Date(check.checkedAt).toLocaleString("id-ID")}</span>
                    <span>{check.results.length - failed} hidup</span>
                    {blocked > 0 && (
                      <span className="text-amber-700 dark:text-amber-300">{blocked} diblokir</span>
                    )}
                    {failed > 0 && (
                      <span className="text-red-700 dark:text-red-300">{failed} gagal</span>
                    )}
                    {moved > 0 && (
                      <span className="text-amber-700 dark:text-amber-300">{moved} pindah host</span>
                    )}
                    {check.error && <span className="text-red-700 dark:text-red-300">{check.error}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {Object.keys(data.streamSources).length === 0 ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada data kondisi sumber.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {Object.entries(data.streamSources).map(([name, health]) => (
              <li key={name} className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-[var(--yh-text-primary)]">{name}</span>
                {health.disabled ? (
                  <span className="text-xs text-amber-700 dark:text-amber-300">nonaktif sementara</span>
                ) : (
                  <span className="text-xs text-emerald-700 dark:text-emerald-300">aktif</span>
                )}
                {health.lastError && (
                  <span className="text-xs text-[var(--yh-text-muted)]">{health.lastError}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <h2 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">
          Kegagalan pencocokan terakhir
        </h2>
        {data.matchFailures.length === 0 ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Tidak ada catatan.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {data.matchFailures.map((item) => (
              <li key={item.id} className="text-[var(--yh-text-secondary)]">
                {item.title} — episode {item.episode}
                {item.reason ? ` (${item.reason})` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-[var(--yh-text-muted)]">
        Diperiksa: {new Date(data.checkedAt).toLocaleString("id-ID")}
      </p>
    </div>
  );
}
