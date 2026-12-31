"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Search,
} from "lucide-react";

export interface DataTableColumn<T> {
  /** Kunci unik kolom. */
  key: string;
  header: string;
  className?: string;
  /** Bila diisi, kolom bisa diurutkan memakai nilai ini. */
  sortBy?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  /** Teks yang dipakai pencarian cepat. */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  pageSize?: number;
  selectable?: boolean;
  /** Tombol aksi untuk baris terpilih. */
  bulkActions?: (rows: T[], clear: () => void) => ReactNode;
  toolbar?: ReactNode;
  caption?: string;
  loading?: boolean;
}

type SortDir = "asc" | "desc";

/**
 * Tabel admin standar: pencarian, urut per kolom, pilih banyak, halaman.
 * Ringan (tanpa pustaka) dan dipakai bersama semua halaman admin.
 */
export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Cari…",
  emptyLabel = "Belum ada data.",
  pageSize = 10,
  selectable = false,
  bulkActions,
  toolbar,
  caption,
  loading = false,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchText) return rows;
    return rows.filter((row) => searchText(row).toLowerCase().includes(q));
  }, [rows, query, searchText]);

  const sorted = useMemo(() => {
    const column = columns.find((c) => c.key === sortKey);
    if (!column?.sortBy) return filtered;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = column.sortBy!(a);
      const bv = column.sortBy!(b);
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv), "id") * dir;
    });
  }, [filtered, columns, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = sorted.slice(currentPage * pageSize, currentPage * pageSize + pageSize);

  const selectedRows = useMemo(
    () => sorted.filter((row) => selected.has(rowKey(row))),
    [sorted, selected, rowKey],
  );

  function toggleSort(column: DataTableColumn<T>) {
    if (!column.sortBy) return;
    if (sortKey === column.key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(column.key);
      setSortDir("asc");
    }
  }

  function toggleRow(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      const allSelected = visible.every((row) => next.has(rowKey(row)));
      for (const row of visible) {
        const key = rowKey(row);
        if (allSelected) next.delete(key);
        else next.add(key);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Set());
  }

  const allVisibleSelected =
    visible.length > 0 && visible.every((row) => selected.has(rowKey(row)));

  return (
    <div className="space-y-3">
      {(searchText || toolbar) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {searchText ? (
            <label className="relative flex min-w-[200px] flex-1 items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--yh-text-muted)]"
              />
              <span className="sr-only">Cari tabel</span>
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] pl-9 pr-3 text-sm text-[var(--yh-text-primary)] outline-none focus-visible:border-[var(--yh-accent)]"
              />
            </label>
          ) : (
            <span />
          )}
          {toolbar}
        </div>
      )}

      {selectable && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm">
          <span className="text-[var(--yh-text-secondary)]">
            {selectedRows.length} dipilih
          </span>
          {bulkActions?.(selectedRows, clearSelection)}
        </div>
      )}

      <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]">
        <table className="w-full border-collapse text-left text-sm">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="border-b border-[var(--yh-border-surface)]">
              {selectable && (
                <th scope="col" className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua baris di halaman ini"
                    checked={allVisibleSelected}
                    onChange={togglePage}
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--yh-text-muted)] ${column.className ?? ""}`}
                >
                  {column.sortBy ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column)}
                      className="inline-flex items-center gap-1 hover:text-[var(--yh-text-primary)]"
                    >
                      {column.header}
                      {sortKey === column.key ? (
                        sortDir === "asc" ? (
                          <ArrowUp aria-hidden="true" className="h-3 w-3" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3 w-3" />
                        )
                      ) : (
                        <ChevronsUpDown aria-hidden="true" className="h-3 w-3 opacity-60" />
                      )}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="px-3 py-8 text-center text-sm text-[var(--yh-text-secondary)]"
                >
                  Memuat data…
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="px-3 py-8 text-center text-sm text-[var(--yh-text-secondary)]"
                >
                  {query.trim() ? "Tidak ada baris yang cocok." : emptyLabel}
                </td>
              </tr>
            ) : (
              visible.map((row, rowIndex) => {
                const key = rowKey(row);
                return (
                  <tr
                    key={key}
                    className="yh-enter-item border-b border-[var(--yh-border-surface)] last:border-0 transition-colors hover:bg-[var(--yh-bg-secondary)]/60"
                    style={{ animationDelay: `${Math.min(rowIndex, 8) * 24}ms` }}
                  >
                    {selectable && (
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          aria-label={`Pilih baris ${key}`}
                          checked={selected.has(key)}
                          onChange={() => toggleRow(key)}
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td key={column.key} className={`px-3 py-2.5 align-top ${column.className ?? ""}`}>
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--yh-text-secondary)]">
          <span>
            Menampilkan {currentPage * pageSize + 1}–
            {Math.min(sorted.length, (currentPage + 1) * pageSize)} dari {sorted.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2 py-1 disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
              Sebelumnya
            </button>
            <span className="px-2">
              {currentPage + 1} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={currentPage >= pageCount - 1}
              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2 py-1 disabled:opacity-40"
            >
              Berikutnya
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
