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

export const MINIAPP_VERSION_REGEX = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/;