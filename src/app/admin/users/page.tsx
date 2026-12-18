"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck, UserCheck, UserX, Users, X } from "lucide-react";

interface ManagedUser {
  id: string;
  email: string;
  fullName: string | null;
  provider: string;
  role: "admin" | "user" | string;
  isBanned: boolean;
  bannedUntil: string | null;
  createdAt: string;
  lastSignInAt: string | null;
}

interface PendingAction {
  user: ManagedUser;
  action: "ban" | "unban" | "promote" | "demote";
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search.trim()) params.set("search", search.trim());
    if (roleFilter) params.set("role", roleFilter);
    if (statusFilter) params.set("status", statusFilter);

    try {
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const payload = (await res.json()) as {
        data?: ManagedUser[];
        configured?: boolean;
        error?: string;
        pagination?: { totalPages: number };
      };
      if (res.status === 503 && payload.configured === false) {
        setConfigured(false);
        setUsers([]);
        setError(payload.error || "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.");
        return;
      }
      if (!res.ok) {
        setError(payload.error || "Gagal memuat pengguna.");
        return;
      }
      setConfigured(true);
      setUsers(payload.data ?? []);
      setTotalPages(payload.pagination?.totalPages ?? 1);
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchUsers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchUsers]);

  const confirmAction = async () => {
    if (!pendingAction) return;
    setActionBusy(true);
    setActionError("");
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(pendingAction.user.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: pendingAction.action }),
        }
      );
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setActionError(body.error || "Gagal menjalankan tindakan.");
        return;
      }
      setPendingAction(null);
      await fetchUsers();
    } catch {
      setActionError("Koneksi gagal.");
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-[var(--yh-text-primary)]">
          <Users className="h-6 w-6 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Manajemen Pengguna
        </h2>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Kelola akun pengguna, status blokir, dan role admin dengan proteksi self-action dan last-admin.
        </p>
      </div>

      {!configured ? (
        <div className="rounded-[var(--yh-radius-card)] border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-800 dark:text-amber-200">
          <p className="font-semibold">Konfigurasi server belum lengkap</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : (
        <>
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-[var(--yh-radius-card)] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="mb-5 flex flex-wrap gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari email, nama, atau user ID..."
              className="min-w-[220px] flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)]"
            />
            <select
              aria-label="Filter role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
            >
              <option value="">Semua Role</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
            <select
              aria-label="Filter status akun"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
            >
              <option value="">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="banned">Diblokir</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)]">
            {loading ? (
              <div className="p-8 text-center text-sm text-[var(--yh-text-secondary)]">
                Memuat...
              </div>
            ) : users.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--yh-text-secondary)]">
                Tidak ada pengguna ditemukan.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50">
                    <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                      Pengguna
                    </th>
                    <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                      Role
                    </th>
                    <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                      Status
                    </th>
                    <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--yh-border-surface)]">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="text-left hover:underline"
                        >
                          <p className="font-semibold text-[var(--yh-text-primary)]">
                            {u.fullName || u.email || u.id}
                          </p>
                          <p className="text-xs text-[var(--yh-text-secondary)]">{u.email}</p>
                        </button>
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                            u.role === "admin"
                              ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                              : "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.isBanned
                              ? "bg-red-500/15 text-red-700 dark:text-red-300"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          }`}
                        >
                          {u.isBanned ? "Diblokir" : "Aktif"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          {u.role === "admin" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActionError("");
                                setPendingAction({ user: u, action: "demote" });
                              }}
                              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium hover:border-amber-500"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              Turunkan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActionError("");
                                setPendingAction({ user: u, action: "promote" });
                              }}
                              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium hover:border-[var(--yh-accent)]"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Jadikan Admin
                            </button>
                          )}

                          {u.isBanned ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActionError("");
                                setPendingAction({ user: u, action: "unban" });
                              }}
                              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                            >
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Buka Blokir
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActionError("");
                                setPendingAction({ user: u, action: "ban" });
                              }}
                              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-300"
                            >
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              Blokir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-between text-sm">
              <p className="text-[var(--yh-text-secondary)]">
                Halaman {page} dari {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 disabled:opacity-50"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-primary)] p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--yh-text-primary)]">
                Detail Pengguna
              </h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Tutup detail"
                className="rounded p-1 hover:bg-[var(--yh-bg-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs text-[var(--yh-text-muted)]">User ID</dt>
                <dd className="font-mono text-xs text-[var(--yh-text-primary)]">
                  {selectedUser.id}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--yh-text-muted)]">Email</dt>
                <dd className="text-[var(--yh-text-primary)]">{selectedUser.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--yh-text-muted)]">Provider</dt>
                <dd className="text-[var(--yh-text-primary)]">{selectedUser.provider}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--yh-text-muted)]">Dibuat</dt>
                <dd className="text-[var(--yh-text-primary)]">
                  {new Date(selectedUser.createdAt).toLocaleString("id-ID")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--yh-text-muted)]">Login Terakhir</dt>
                <dd className="text-[var(--yh-text-primary)]">
                  {selectedUser.lastSignInAt
                    ? new Date(selectedUser.lastSignInAt).toLocaleString("id-ID")
                    : "-"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-primary)] p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[var(--yh-text-primary)]">
              Konfirmasi Tindakan
            </h3>
            <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
              Apakah Anda yakin ingin menjalankan aksi{" "}
              <strong className="uppercase text-[var(--yh-text-primary)]">
                {pendingAction.action}
              </strong>{" "}
              terhadap <strong>{pendingAction.user.email}</strong>?
            </p>
            {actionError && (
              <p
                role="alert"
                className="mt-3 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
              >
                {actionError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={confirmAction}
                className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
              >
                {actionBusy ? "Memproses..." : "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
