"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface AuditLog {
  id: string;
  admin_user_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string;
  admin_user?: {
    id: string;
    email: string;
    user_metadata: Record<string, unknown>;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Filters {
  actions: string[];
  resourceTypes: string[];
}

interface ApiResponse {
  data: AuditLog[];
  pagination: Pagination;
  filters: Filters;
  error?: string;
}

export default function AuditLogsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [filters, setFilters] = useState<Filters>({
    actions: [],
    resourceTypes: [],
  });
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);

    const parsedPage = parseInt(searchParams.get("page") || "1", 10);
    const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

    const params = new URLSearchParams();
    params.set("page", currentPage.toString());
    params.set("limit", pagination.limit.toString());

    const search = searchParams.get("search") || "";
    if (search) params.set("search", search);

    const action = searchParams.get("action") || "";
    if (action) params.set("action", action);

    const resourceType = searchParams.get("resourceType") || "";
    if (resourceType) params.set("resourceType", resourceType);

    const resourceId = searchParams.get("resourceId") || "";
    if (resourceId) params.set("resourceId", resourceId);

    const dateFrom = searchParams.get("dateFrom") || "";
    if (dateFrom) params.set("dateFrom", dateFrom);

    const dateTo = searchParams.get("dateTo") || "";
    if (dateTo) params.set("dateTo", dateTo);

    const sortBy = searchParams.get("sortBy") || "created_at";
    params.set("sortBy", sortBy);

    const sortOrder = searchParams.get("sortOrder") || "desc";
    params.set("sortOrder", sortOrder);

    try {
      const response = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      const data: ApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal memuat audit logs");
      }

      setLogs(data.data);
      setPagination(data.pagination);
      setFilters(data.filters);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, searchParams]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLogs();
  }, [fetchLogs]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const search = ((formData.get("search") as string) || "").trim();
    const params = new URLSearchParams(searchParams.toString());
    if (search) {
      params.set("search", search);
    } else {
      params.delete("search");
    }
    params.set("page", "1");
    router.push(`/admin/audit-logs?${params.toString()}`);
  };

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set("page", "1");
    router.push(`/admin/audit-logs?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`/admin/audit-logs?${params.toString()}`);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "CREATE":
        return "bg-green-500/15 text-green-700 dark:text-green-300";
      case "UPDATE":
        return "bg-blue-500/15 text-blue-700 dark:text-blue-300";
      case "DEPRECATE":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
      case "DELETE":
        return "bg-red-500/15 text-red-700 dark:text-red-300";
      default:
        return "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]";
    }
  };

  const buildExportHref = (format: "csv" | "json") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("format", format);
    return `/api/admin/audit-logs?${params.toString()}`;
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[var(--yh-text-primary)]">Audit Logs</h2>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Riwayat tindakan administratif di platform Yas-Hub (retensi disarankan 1 tahun).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={buildExportHref("csv")}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            Ekspor CSV
          </a>
          <a
            href={buildExportHref("json")}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            Ekspor JSON
          </a>
        </div>
      </div>

      {/* Search & Filter */}
      <form onSubmit={handleSearch} className="mb-6 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="search" className="sr-only">
            Cari audit log
          </label>
          <input
            key={searchParams.get("search") || ""}
            id="search"
            name="search"
            type="search"
            defaultValue={searchParams.get("search") || ""}
            placeholder="Cari resource ID, action, resource type..."
            className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] placeholder-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
          />
        </div>
        <select
          name="action"
          aria-label="Filter Aksi"
          value={searchParams.get("action") || ""}
          onChange={(e) => handleFilterChange("action", e.target.value)}
          className="min-w-[150px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        >
          <option value="">Semua Aksi</option>
          {filters.actions.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
        <select
          name="resourceType"
          aria-label="Filter Resource Type"
          value={searchParams.get("resourceType") || ""}
          onChange={(e) => handleFilterChange("resourceType", e.target.value)}
          className="min-w-[150px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        >
          <option value="">Semua Resource</option>
          {filters.resourceTypes.map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>
        <input
          type="text"
          aria-label="Filter Resource ID"
          value={searchParams.get("resourceId") || ""}
          onChange={(e) => handleFilterChange("resourceId", e.target.value.trim())}
          placeholder="Resource ID..."
          className="min-w-[150px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
        />
        <input
          type="date"
          aria-label="Dari tanggal"
          value={searchParams.get("dateFrom") || ""}
          onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
        />
        <input
          type="date"
          aria-label="Sampai tanggal"
          value={searchParams.get("dateTo") || ""}
          onChange={(e) => handleFilterChange("dateTo", e.target.value)}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
        />
      </form>

      {/* Table */}
      <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
        {loading ? (
          <div className="p-8 text-center text-[var(--yh-text-secondary)]">Memuat...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600 dark:text-red-400">{error}</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-[var(--yh-text-secondary)]">Tidak ada audit log ditemukan</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50">
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Waktu</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Admin</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Aksi</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Resource</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--yh-border-surface)]">
              {logs.map((log) => (
                <React.Fragment key={log.id}>
                  <tr className={expandedLog === log.id ? "bg-[var(--yh-bg-secondary)]/30" : "hover:bg-[var(--yh-bg-secondary)]/30"}>
                    <td className="p-4 text-sm text-[var(--yh-text-secondary)]">{formatDate(log.created_at)}</td>
                    <td className="p-4 text-sm text-[var(--yh-text-primary)]">
                      {log.admin_user?.email || log.admin_user_id}
                    </td>
                    <td className="p-4">
                      <span className={`rounded-[var(--yh-radius-pill)] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="text-sm font-medium text-[var(--yh-text-primary)]">{log.resource_type}</div>
                      <div className="text-xs font-mono text-[var(--yh-text-muted)]">{log.resource_id}</div>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                        className="text-sm text-[var(--yh-accent-text)] hover:underline"
                      >
                        {expandedLog === log.id ? "Sembunyikan" : "Lihat Detail"}
                      </button>
                    </td>
                  </tr>
                  {expandedLog === log.id && (
                    <tr>
                      <td colSpan={5} className="p-4 bg-[var(--yh-bg-secondary)]/30">
                        {log.before_data || log.after_data ? (
                          <div className="grid gap-4 sm:grid-cols-2">
                            {log.before_data && (
                              <div>
                                <h4 className="mb-2 text-sm font-medium text-[var(--yh-text-secondary)]">Data Sebelum</h4>
                                <pre className="max-h-64 overflow-auto rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)] p-3 text-xs font-mono text-[var(--yh-text-secondary)]">
                                  {JSON.stringify(log.before_data, null, 2)}
                                </pre>
                              </div>
                            )}
                            {log.after_data && (
                              <div>
                                <h4 className="mb-2 text-sm font-medium text-[var(--yh-text-secondary)]">Data Sesudah</h4>
                                <pre className="max-h-64 overflow-auto rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)] p-3 text-xs font-mono text-[var(--yh-text-secondary)]">
                                  {JSON.stringify(log.after_data, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-[var(--yh-text-muted)]">
                            Tidak ada detail perubahan.
                          </p>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-between" aria-label="Pagination">
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-sm font-medium text-[var(--yh-text-secondary)] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page === pagination.totalPages}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-sm font-medium text-[var(--yh-text-secondary)] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Selanjutnya
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}