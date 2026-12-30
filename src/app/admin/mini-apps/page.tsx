"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppIcon } from "@/components/icons/AppIcon";
import { X } from "lucide-react";

interface MiniApp {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  implementation_status: "implemented" | "planned";
  availability_status: "active" | "hidden" | "maintenance" | "coming-soon" | "disabled" | "deprecated";
  version: string;
  icon: string;
  auth_required: boolean;
  entry_point: string | null;
  tags: string[];
  permissions: string[];
  author: string;
  sort_order: number;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Filters {
  categories: string[];
  implementationStatuses: string[];
  availabilityStatuses: string[];
}

interface ApiResponse {
  data: MiniApp[];
  pagination: Pagination;
  filters: Filters;
  error?: string;
  details?: string[];
}

interface RegistryHealthResponse {
  health?: {
    codeCount: number;
    dbCount: number;
    synced: boolean;
    insertsPending: number;
    updatesPending: number;
    missingFromCode: Array<{ id: string; slug: string; availability_status: string | null }>;
    duplicateSlugsInCode: string[];
    duplicateSlugsInDb: string[];
    validationErrors: Array<{ folder: string; slug: string | null; errors: string[] }>;
    brokenEntryPoints: Array<{ folder: string; slug: string | null; errors: string[] }>;
    versionMismatch: Array<{ slug: string; codeVersion: string; dbVersion: string | null }>;
  };
  validationReport?: {
    totalCandidates: number;
    valid: string[];
    errors: Array<{ folder: string; slug: string | null; errors: string[] }>;
  };
  lastSync?: { createdAt: string; adminUserId: string; summary: Record<string, unknown> | null } | null;
  error?: string;
  details?: string[];
}

const AVAILABILITY_STATUS_LABELS: Record<string, string> = {
  active: "Aktif",
  hidden: "Tersembunyi",
  maintenance: "Pemeliharaan",
  "coming-soon": "Segera Hadir",
  disabled: "Dinonaktifkan",
  deprecated: "Usang",
};

const AVAILABILITY_STATUS_COLORS: Record<string, string> = {
  active: "bg-green-500/15 text-green-700 dark:text-green-300",
  hidden: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]",
  maintenance: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "coming-soon": "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]",
  disabled: "bg-red-500/15 text-red-700 dark:text-red-300",
  deprecated: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]",
};

const IMPLEMENTATION_STATUS_LABELS: Record<string, string> = {
  implemented: "Diterapkan",
  planned: "Direncanakan",
};

const IMPLEMENTATION_STATUS_COLORS: Record<string, string> = {
  implemented: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  planned: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
};

export default function MiniAppManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [apps, setApps] = useState<MiniApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [filters, setFilters] = useState<Filters>({
    categories: [],
    implementationStatuses: [],
    availabilityStatuses: [],
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingApp, setEditingApp] = useState<MiniApp | null>(null);
  const [deletingApp, setDeletingApp] = useState<MiniApp | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registryHealth, setRegistryHealth] = useState<RegistryHealthResponse | null>(null);
  const [registryHealthError, setRegistryHealthError] = useState<string | null>(null);
  const [syncingRegistry, setSyncingRegistry] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const isNewParam = searchParams.get("new") === "true";

  const fetchRegistryHealth = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/mini-apps/sync");
      const result: RegistryHealthResponse = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Gagal memuat kesehatan registry");
      }
      setRegistryHealth(result);
      setRegistryHealthError(null);
    } catch (err) {
      setRegistryHealthError(err instanceof Error ? err.message : "Gagal memuat kesehatan registry");
    }
  }, []);

  const handleSyncRegistry = async () => {
    setSyncingRegistry(true);
    setSyncMessage(null);
    try {
      const response = await fetch("/api/admin/mini-apps/sync", { method: "POST" });
      const result = await response.json();
      if (!response.ok && response.status !== 207) {
        throw new Error(result.details?.join(", ") || result.error || "Gagal sinkronisasi registry");
      }
      const summary = result.data ?? result.summary;
      setSyncMessage(
        summary
          ? `Sinkronisasi selesai: ${summary.inserted} baru (status disabled), ${summary.updated} diperbarui, ${summary.unchanged} tetap.`
          : "Sinkronisasi selesai."
      );
      await Promise.all([fetchRegistryHealth(), fetchApps()]);
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : "Gagal sinkronisasi registry");
    } finally {
      setSyncingRegistry(false);
    }
  };

  useEffect(() => {
    if (isNewParam) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModalError(null);
      setShowCreateModal(true);
      const params = new URLSearchParams(searchParams.toString());
      params.delete("new");
      const qs = params.toString();
      router.replace(qs ? `/admin/mini-apps?${qs}` : "/admin/mini-apps", { scroll: false });
    }
  }, [isNewParam, router, searchParams]);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    setError(null);

    const parsedPage = parseInt(searchParams.get("page") || "1", 10);
    const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

    const params = new URLSearchParams();
    params.set("page", currentPage.toString());
    params.set("limit", pagination.limit.toString());

    const search = searchParams.get("search") || "";
    if (search) params.set("search", search);

    const category = searchParams.get("category") || "";
    if (category) params.set("category", category);

    const implStatus = searchParams.get("implementationStatus") || "";
    if (implStatus) params.set("implementationStatus", implStatus);

    const availStatus = searchParams.get("availabilityStatus") || "";
    if (availStatus) params.set("availabilityStatus", availStatus);

    const sortBy = searchParams.get("sortBy") || "sort_order";
    params.set("sortBy", sortBy);

    const sortOrder = searchParams.get("sortOrder") || "asc";
    params.set("sortOrder", sortOrder);

    try {
      const response = await fetch(`/api/admin/mini-apps?${params.toString()}`);
      const data: ApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal memuat data");
      }

      setApps(data.data);
      setPagination(data.pagination);
      setFilters(data.filters);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, searchParams]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  useEffect(() => {
    let active = true;
    const loadHealth = async () => {
      try {
        const response = await fetch("/api/admin/mini-apps/sync");
        const result: RegistryHealthResponse = await response.json();
        if (!active) return;
        if (!response.ok) {
          throw new Error(result.error || "Gagal memuat kesehatan registry");
        }
        setRegistryHealth(result);
        setRegistryHealthError(null);
      } catch (err) {
        if (!active) return;
        setRegistryHealthError(err instanceof Error ? err.message : "Gagal memuat kesehatan registry");
      }
    };
    loadHealth();
    return () => {
      active = false;
    };
  }, []);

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
    router.push(`/admin/mini-apps?${params.toString()}`);
  };

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set("page", "1");
    router.push(`/admin/mini-apps?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`/admin/mini-apps?${params.toString()}`);
  };

  const handleCreate = async (formData: FormData) => {
    setModalError(null);
    setSubmitting(true);
    const rawSortOrder = parseInt((formData.get("sortOrder") as string) || "", 10);
    const implStatus = formData.get("implementationStatus") as "implemented" | "planned";
    const rawEntryPoint = ((formData.get("entryPoint") as string) || "").trim();

    const data = {
      id: ((formData.get("id") as string) || "").trim(),
      slug: ((formData.get("slug") as string) || "").trim(),
      name: ((formData.get("name") as string) || "").trim(),
      description: ((formData.get("description") as string) || "").trim(),
      category: formData.get("category") as string,
      implementationStatus: implStatus,
      availabilityStatus: formData.get("availabilityStatus") as MiniApp["availability_status"],
      version: ((formData.get("version") as string) || "").trim(),
      icon: ((formData.get("icon") as string) || "").trim(),
      authRequired: formData.get("authRequired") === "on",
      entryPoint: implStatus === "planned" ? null : rawEntryPoint || null,
      tags: ((formData.get("tags") as string) || "").split(",").map((t) => t.trim()).filter(Boolean),
      permissions: ((formData.get("permissions") as string) || "").split(",").map((t) => t.trim()).filter(Boolean),
      author: ((formData.get("author") as string) || "").trim() || "Yas-Hub Team",
      sortOrder: Number.isFinite(rawSortOrder) ? rawSortOrder : 0,
    };

    try {
      const response = await fetch("/api/admin/mini-apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.details?.join(", ") || result.error || "Gagal membuat MiniApp");
      }

      setShowCreateModal(false);
      fetchApps();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Gagal membuat MiniApp");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (formData: FormData) => {
    if (!editingApp) return;

    setModalError(null);
    setSubmitting(true);
    const rawSortOrder = parseInt((formData.get("sortOrder") as string) || "", 10);
    const implStatus = formData.get("implementationStatus") as "implemented" | "planned";
    const rawEntryPoint = ((formData.get("entryPoint") as string) || "").trim();

    const data = {
      slug: ((formData.get("slug") as string) ?? editingApp.slug).trim(),
      name: ((formData.get("name") as string) ?? editingApp.name).trim(),
      description: ((formData.get("description") as string) ?? editingApp.description).trim(),
      category: formData.get("category") as string,
      implementationStatus: implStatus,
      availabilityStatus: formData.get("availabilityStatus") as MiniApp["availability_status"],
      version: ((formData.get("version") as string) ?? editingApp.version).trim(),
      icon: ((formData.get("icon") as string) ?? editingApp.icon).trim(),
      authRequired: formData.get("authRequired") === "on",
      entryPoint: implStatus === "planned" ? null : rawEntryPoint || null,
      tags: ((formData.get("tags") as string) || "").split(",").map((t) => t.trim()).filter(Boolean),
      permissions: ((formData.get("permissions") as string) || "").split(",").map((t) => t.trim()).filter(Boolean),
      author: ((formData.get("author") as string) || "").trim() || "Yas-Hub Team",
      sortOrder: Number.isFinite(rawSortOrder) ? rawSortOrder : editingApp.sort_order,
    };

    try {
      const response = await fetch(`/api/admin/mini-apps/${editingApp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.details?.join(", ") || result.error || "Gagal memperbarui MiniApp");
      }

      setEditingApp(null);
      fetchApps();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Gagal memperbarui MiniApp");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingApp) return;

    setModalError(null);
    setSubmitting(true);

    try {
      const response = await fetch(`/api/admin/mini-apps/${deletingApp.id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Gagal menonaktifkan MiniApp");
      }

      setDeletingApp(null);
      fetchApps();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Gagal menonaktifkan MiniApp");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string, type: "availability" | "implementation") => {
    const labels = type === "availability" ? AVAILABILITY_STATUS_LABELS : IMPLEMENTATION_STATUS_LABELS;
    const colors = type === "availability" ? AVAILABILITY_STATUS_COLORS : IMPLEMENTATION_STATUS_COLORS;
    return (
      <span className={`rounded-[var(--yh-radius-pill)] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${colors[status] || "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]"}`}>
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[var(--yh-text-primary)]">MiniApp Management</h2>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Kelola seluruh MiniApp di platform Yas-Hub.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalError(null);
            setShowCreateModal(true);
          }}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
        >
          Tambah MiniApp
        </button>
      </div>

      {/* Registry Health (automatic discovery + sync) */}
      <section
        aria-label="Kesehatan Registry MiniApp"
        className="mb-6 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">Registry Otomatis</h3>
            <p className="mt-1 text-xs text-[var(--yh-text-secondary)]">
              MiniApp ditemukan dari manifest di folder src/mini-apps. Metadata teknis disinkronkan dari kode; status publikasi tetap dikelola Admin dan tidak ditimpa.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncRegistry}
            disabled={syncingRegistry}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-50"
          >
            {syncingRegistry ? "Menyinkronkan..." : "Sinkronkan Registry"}
          </button>
        </div>
        {syncMessage && (
          <p role="status" className="mt-3 text-xs text-[var(--yh-text-primary)]">{syncMessage}</p>
        )}
        {registryHealthError ? (
          <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">{registryHealthError}</p>
        ) : registryHealth?.health ? (
          <div className="mt-3 space-y-2 text-xs text-[var(--yh-text-secondary)]">
            <p>
              Kode: <strong>{registryHealth.health.codeCount}</strong> MiniApp · Database:{" "}
              <strong>{registryHealth.health.dbCount}</strong> record · Status:{" "}
              <strong>{registryHealth.health.synced ? "Tersinkron" : "Perlu sinkronisasi"}</strong>
              {" "}({registryHealth.health.insertsPending} baru, {registryHealth.health.updatesPending} update tertunda)
            </p>
            {registryHealth.validationReport && registryHealth.validationReport.totalCandidates > 0 && (
              <p>
                Validasi build: {registryHealth.validationReport.valid.length} valid, {registryHealth.validationReport.errors.length} gagal.
                {registryHealth.validationReport.errors.length > 0 && (
                  <span className="text-red-600 dark:text-red-400"> Gagal: {registryHealth.validationReport.errors.map((e) => e.folder).join(", ")}.</span>
                )}
              </p>
            )}
            {registryHealth.health.missingFromCode.length > 0 && (
              <p>
                Missing from code (tidak dihapus otomatis): {registryHealth.health.missingFromCode.map((m) => m.slug).join(", ")}.
              </p>
            )}
            {registryHealth.health.duplicateSlugsInDb.length > 0 && (
              <p className="text-red-600 dark:text-red-400">Duplikasi slug database: {registryHealth.health.duplicateSlugsInDb.join(", ")}.</p>
            )}
            <p>
              Sinkronisasi terakhir:{" "}
              {registryHealth.lastSync ? new Date(registryHealth.lastSync.createdAt).toLocaleString("id-ID") : "belum pernah"}
            </p>
          </div>
        ) : null}
      </section>

      {/* Search & Filter */}
      <form onSubmit={handleSearch} className="mb-6 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="search" className="sr-only">
            Cari MiniApp
          </label>
          <input
            key={searchParams.get("search") || ""}
            id="search"
            name="search"
            type="search"
            defaultValue={searchParams.get("search") || ""}
            placeholder="Cari nama, deskripsi, slug..."
            className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] placeholder-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
          />
        </div>
        <select
          name="category"
          aria-label="Filter Kategori"
          value={searchParams.get("category") || ""}
          onChange={(e) => handleFilterChange("category", e.target.value)}
          className="min-w-[150px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        >
          <option value="">Semua Kategori</option>
          {filters.categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          name="implementationStatus"
          aria-label="Filter Status Implementasi"
          value={searchParams.get("implementationStatus") || ""}
          onChange={(e) => handleFilterChange("implementationStatus", e.target.value)}
          className="min-w-[150px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        >
          <option value="">Status Implementasi</option>
          {filters.implementationStatuses.map((status) => (
            <option key={status} value={status}>
              {IMPLEMENTATION_STATUS_LABELS[status] || status}
            </option>
          ))}
        </select>
        <select
          name="availabilityStatus"
          aria-label="Filter Status Ketersediaan"
          value={searchParams.get("availabilityStatus") || ""}
          onChange={(e) => handleFilterChange("availabilityStatus", e.target.value)}
          className="min-w-[150px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        >
          <option value="">Status Ketersediaan</option>
          {filters.availabilityStatuses.map((status) => (
            <option key={status} value={status}>
              {AVAILABILITY_STATUS_LABELS[status] || status}
            </option>
          ))}
        </select>
      </form>

      {/* Table */}
      <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
        {loading ? (
          <div className="p-8 text-center text-[var(--yh-text-secondary)]">Memuat...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600 dark:text-red-400">{error}</div>
        ) : apps.length === 0 ? (
          <div className="p-8 text-center text-[var(--yh-text-secondary)]">Tidak ada MiniApp ditemukan</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50">
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">MiniApp</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Kategori</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Impl. Status</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Avail. Status</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Versi</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Urutan</th>
                <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--yh-border-surface)]">
              {apps.map((app) => (
                <tr key={app.id} className="hover:bg-[var(--yh-bg-secondary)]/30">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
                        <AppIcon name={app.icon} size={24} />
                      </span>
                      <div>
                        <p className="font-medium text-[var(--yh-text-primary)]">{app.name}</p>
                        <p className="text-sm text-[var(--yh-text-secondary)] truncate max-w-xs">{app.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-[var(--yh-text-secondary)]">{app.category}</td>
                  <td className="p-4">{getStatusBadge(app.implementation_status, "implementation")}</td>
                  <td className="p-4">{getStatusBadge(app.availability_status, "availability")}</td>
                  <td className="p-4 text-sm font-mono text-[var(--yh-text-secondary)]">v{app.version}</td>
                  <td className="p-4 text-sm text-[var(--yh-text-secondary)]">{app.sort_order}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setModalError(null);
                          setEditingApp(app);
                        }}
                        className="rounded-[var(--yh-radius-control)] px-3 py-1.5 text-xs font-medium text-[var(--yh-accent-text)] hover:bg-[var(--yh-accent-soft)] transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setModalError(null);
                          setDeletingApp(app);
                        }}
                        className="rounded-[var(--yh-radius-control)] px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        Nonaktifkan
                      </button>
                    </div>
                  </td>
                </tr>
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

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCreateModal(false)}>
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--yh-text-primary)]">Tambah MiniApp Baru</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-[var(--yh-radius-control)] p-1 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-text-primary)]" aria-label="Tutup modal">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            {modalError && (
              <div role="alert" className="mb-4 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                {modalError}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); handleCreate(new FormData(e.currentTarget)); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="id" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">ID *</label>
                  <input id="id" name="id" type="text" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="contoh: my-app" />
                </div>
                <div>
                  <label htmlFor="slug" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Slug *</label>
                  <input id="slug" name="slug" type="text" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="contoh: my-app" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="name" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Nama *</label>
                  <input id="name" name="name" type="text" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="Nama MiniApp" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="description" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Deskripsi *</label>
                  <textarea id="description" name="description" required rows={3} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="Deskripsi MiniApp" />
                </div>
                <div>
                  <label htmlFor="category" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Kategori *</label>
                  <select id="category" name="category" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]">
                    {filters.categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="implementationStatus" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Status Implementasi *</label>
                  <select id="implementationStatus" name="implementationStatus" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]">
                    {filters.implementationStatuses.map((s) => <option key={s} value={s}>{IMPLEMENTATION_STATUS_LABELS[s] || s}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="availabilityStatus" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Status Ketersediaan *</label>
                  <select id="availabilityStatus" name="availabilityStatus" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]">
                    {filters.availabilityStatuses.map((s) => <option key={s} value={s}>{AVAILABILITY_STATUS_LABELS[s] || s}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="version" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Versi *</label>
                  <input id="version" name="version" type="text" required defaultValue="1.0.0" className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="1.0.0" />
                </div>
                <div>
                  <label htmlFor="icon" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Icon key *</label>
                  <input id="icon" name="icon" type="text" required className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="contoh: anime-hub" />
                </div>
                <div>
                  <label htmlFor="entryPoint" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Entry Point</label>
                  <input id="entryPoint" name="entryPoint" type="text" className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="contoh: file-converter (hanya untuk implemented)" />
                  <p className="mt-1 text-xs text-[var(--yh-text-muted)]">Wajib untuk implemented, kosongkan untuk planned</p>
                </div>
                <div>
                  <label htmlFor="authRequired" className="flex items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
                    <input id="authRequired" name="authRequired" type="checkbox" className="rounded border-[var(--yh-border-surface)]" />
                    Memerlukan Autentikasi
                  </label>
                </div>
                <div>
                  <label htmlFor="tags" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Tags (pisah dengan koma)</label>
                  <input id="tags" name="tags" type="text" className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="tag1, tag2, tag3" />
                </div>
                <div>
                  <label htmlFor="permissions" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Permissions (pisah dengan koma)</label>
                  <input id="permissions" name="permissions" type="text" className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" placeholder="perm1, perm2" />
                </div>
                <div>
                  <label htmlFor="author" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Author</label>
                  <input id="author" name="author" type="text" defaultValue="Yas-Hub Team" className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="sortOrder" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Urutan</label>
                  <input id="sortOrder" name="sortOrder" type="number" defaultValue="0" className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed">
                  {submitting ? "Menyimpan..." : "Buat MiniApp"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setEditingApp(null)}>
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--yh-text-primary)]">Edit MiniApp: {editingApp.name}</h3>
              <button type="button" onClick={() => setEditingApp(null)} className="rounded-[var(--yh-radius-control)] p-1 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-text-primary)]" aria-label="Tutup modal">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            {modalError && (
              <div role="alert" className="mb-4 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                {modalError}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); handleUpdate(new FormData(e.currentTarget)); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-slug" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Slug *</label>
                  <input id="edit-slug" name="slug" type="text" defaultValue={editingApp.slug} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-name" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Nama *</label>
                  <input id="edit-name" name="name" type="text" defaultValue={editingApp.name} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="edit-description" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Deskripsi *</label>
                  <textarea id="edit-description" name="description" defaultValue={editingApp.description} rows={3} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-category" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Kategori *</label>
                  <select id="edit-category" name="category" defaultValue={editingApp.category} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]">
                    {filters.categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-implementationStatus" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Status Implementasi *</label>
                  <select id="edit-implementationStatus" name="implementationStatus" defaultValue={editingApp.implementation_status} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]">
                    {filters.implementationStatuses.map((s) => <option key={s} value={s}>{IMPLEMENTATION_STATUS_LABELS[s] || s}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-availabilityStatus" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Status Ketersediaan *</label>
                  <select id="edit-availabilityStatus" name="availabilityStatus" defaultValue={editingApp.availability_status} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]">
                    {filters.availabilityStatuses.map((s) => <option key={s} value={s}>{AVAILABILITY_STATUS_LABELS[s] || s}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-version" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Versi *</label>
                  <input id="edit-version" name="version" type="text" defaultValue={editingApp.version} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-icon" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Icon *</label>
                  <input id="edit-icon" name="icon" type="text" defaultValue={editingApp.icon} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-entryPoint" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Entry Point</label>
                  <input id="edit-entryPoint" name="entryPoint" type="text" defaultValue={editingApp.entry_point || ""} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-authRequired" className="flex items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
                    <input id="edit-authRequired" name="authRequired" type="checkbox" defaultChecked={editingApp.auth_required} className="rounded border-[var(--yh-border-surface)]" />
                    Memerlukan Autentikasi
                  </label>
                </div>
                <div>
                  <label htmlFor="edit-tags" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Tags (pisah dengan koma)</label>
                  <input id="edit-tags" name="tags" type="text" defaultValue={editingApp.tags.join(", ")} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-permissions" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Permissions (pisah dengan koma)</label>
                  <input id="edit-permissions" name="permissions" type="text" defaultValue={editingApp.permissions.join(", ")} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-author" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Author</label>
                  <input id="edit-author" name="author" type="text" defaultValue={editingApp.author} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
                <div>
                  <label htmlFor="edit-sortOrder" className="block mb-1 text-sm font-medium text-[var(--yh-text-secondary)]">Urutan</label>
                  <input id="edit-sortOrder" name="sortOrder" type="number" defaultValue={editingApp.sort_order} className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-sm text-[var(--yh-text-primary)]" />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setEditingApp(null)} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed">
                  {submitting ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDeletingApp(null)}>
          <div className="w-full max-w-md rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-[var(--yh-text-primary)]">Nonaktifkan MiniApp</h3>
            {modalError && (
              <div role="alert" className="mt-4 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                {modalError}
              </div>
            )}
            <p className="mt-4 text-[var(--yh-text-secondary)]">
              Apakah Anda yakin ingin menonaktifkan <strong>{deletingApp.name}</strong>?
              MiniApp akan diberi status <code className="bg-[var(--yh-bg-muted)] px-1.5 py-0.5 rounded text-sm">deprecated</code>
              dan tidak akan muncul di katalog maupun dapat diakses langsung.
            </p>
            <p className="mt-3 text-sm text-[var(--yh-text-muted)]">
              Tindakan ini bersifat soft delete. Data MiniApp tetap tersimpan dan dapat dipulihkan melalui database.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setDeletingApp(null)} className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]">
                Batal
              </button>
              <button type="button" disabled={submitting} onClick={handleDelete} className="rounded-[var(--yh-radius-control)] border border-red-500 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
                {submitting ? "Memproses..." : "Ya, Nonaktifkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}