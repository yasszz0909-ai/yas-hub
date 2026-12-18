import type { MiniAppPermissionId } from "./types";

export const MINIAPP_CATEGORIES: readonly string[] = [
  "Productivity",
  "Utilities",
  "Developer Tools",
  "Education",
  "Finance",
  "Entertainment",
  "Media",
  "Games",
  "Informasi",
] as const;

export type MiniAppCategory = (typeof MINIAPP_CATEGORIES)[number];

export const DEFAULT_CATEGORY: MiniAppCategory = "Utilities";

export const IMPLEMENTATION_STATUSES: readonly string[] = [
  "implemented",
  "planned",
] as const;

export type ImplementationStatus = (typeof IMPLEMENTATION_STATUSES)[number];

export const AVAILABILITY_STATUSES: readonly string[] = [
  "active",
  "hidden",
  "maintenance",
  "coming-soon",
  "disabled",
  "deprecated",
] as const;

export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const IMPLEMENTATION_STATUS_LABELS: Record<string, string> = {
  implemented: "Diterapkan",
  planned: "Direncanakan",
};

export const AVAILABILITY_STATUS_LABELS: Record<string, string> = {
  active: "Aktif",
  hidden: "Tersembunyi",
  maintenance: "Pemeliharaan",
  "coming-soon": "Segera Hadir",
  disabled: "Dinonaktifkan",
  deprecated: "Usang",
};

export const AVAILABILITY_STATUS_COLORS: Record<string, string> = {
  active: "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]",
  hidden: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]",
  maintenance: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "coming-soon": "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]",
  disabled: "bg-red-500/15 text-red-700 dark:text-red-300",
  deprecated: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]",
};

export const MINIAPP_VERSION_REGEX =
  /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/;

export interface PermissionDefinition {
  id: MiniAppPermissionId;
  label: string;
  description: string;
  risk: "low" | "medium" | "high";
}

export const KNOWN_PERMISSIONS: readonly PermissionDefinition[] = Object.freeze([
  {
    id: "storage:local",
    label: "Penyimpanan Lokal",
    description:
      "Menyimpan preferensi atau riwayat sementara di browser perangkat Anda (localStorage).",
    risk: "low",
  },
  {
    id: "storage:cloud",
    label: "Penyimpanan Cloud",
    description:
      "Menyimpan atau menyinkronkan data MiniApp ke akun cloud Yas-Hub Anda.",
    risk: "medium",
  },
  {
    id: "file:read",
    label: "Baca File Lokal",
    description:
      "Membaca file yang secara eksplisit Anda pilih atau seret ke dalam MiniApp untuk diproses di browser.",
    risk: "low",
  },
  {
    id: "file:write",
    label: "Unduh / Simpan File",
    description:
      "Membuat file hasil pemrosesan untuk Anda unduh ke perangkat Anda.",
    risk: "low",
  },
  {
    id: "notifications",
    label: "Notifikasi",
    description:
      "Menampilkan pemberitahuan terkait aktivitas atau hasil tugas MiniApp.",
    risk: "medium",
  },
  {
    id: "camera",
    label: "Kamera",
    description:
      "Mengakses kamera perangkat (misalnya untuk pemindaian kode) hanya saat Anda mengizinkan.",
    risk: "high",
  },
]);

export const KNOWN_PERMISSION_IDS: readonly string[] = KNOWN_PERMISSIONS.map(
  (p) => p.id
);

export function getPermissionDefinition(
  id: string
): PermissionDefinition | undefined {
  return KNOWN_PERMISSIONS.find((p) => p.id === id);
}