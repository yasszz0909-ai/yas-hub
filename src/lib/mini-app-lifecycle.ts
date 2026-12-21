export const SUBMISSION_STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "changes_requested",
  "approved",
  "rejected",
  "published",
] as const;

export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Readonly<Record<SubmissionStatus, string>> =
  Object.freeze({
    draft: "Draf",
    submitted: "Diajukan",
    under_review: "Sedang Ditinjau",
    changes_requested: "Perlu Revisi",
    approved: "Disetujui",
    rejected: "Ditolak",
    published: "Dipublikasikan",
  });

export const DEVELOPER_ALLOWED_TRANSITIONS: Readonly<
  Record<SubmissionStatus, readonly SubmissionStatus[]>
> = Object.freeze({
  draft: ["submitted"],
  submitted: [],
  under_review: [],
  changes_requested: ["submitted"],
  approved: [],
  rejected: [],
  published: [],
});

export const ADMIN_ALLOWED_TRANSITIONS: Readonly<
  Record<SubmissionStatus, readonly SubmissionStatus[]>
> = Object.freeze({
  draft: ["submitted"],
  submitted: ["under_review", "changes_requested", "rejected"],
  under_review: ["changes_requested", "approved", "rejected"],
  changes_requested: ["under_review", "rejected"],
  approved: ["published", "changes_requested", "rejected"],
  rejected: ["under_review"],
  published: ["changes_requested"],
});

export interface TransitionCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Validates MiniApp submission lifecycle transitions and strictly blocks
 * self-approval, self-rejection, or self-publishing.
 */
export function validateSubmissionTransition(params: {
  actorRole: "developer" | "admin";
  actorUserId: string;
  ownerUserId: string;
  from: SubmissionStatus;
  to: SubmissionStatus;
}): TransitionCheckResult {
  const { actorRole, actorUserId, ownerUserId, from, to } = params;

  if (
    ["approved", "rejected", "published"].includes(to) &&
    actorUserId === ownerUserId
  ) {
    return {
      allowed: false,
      reason:
        "Developer tidak dapat menyetujui, menolak, atau memublikasikan pengajuannya sendiri.",
    };
  }

  const table =
    actorRole === "admin" ? ADMIN_ALLOWED_TRANSITIONS : DEVELOPER_ALLOWED_TRANSITIONS;
  const nextOptions = table[from] ?? [];

  if (!nextOptions.includes(to)) {
    return {
      allowed: false,
      reason: `Transisi status dari "${from}" ke "${to}" tidak diizinkan untuk peran ${actorRole}.`,
    };
  }

  return { allowed: true };
}

export const MINI_APP_LIFECYCLE_STATUSES = [
  "active",
  "beta",
  "coming-soon",
  "maintenance",
  "disabled",
] as const;

export type MiniAppLifecycleStatus = (typeof MINI_APP_LIFECYCLE_STATUSES)[number];

export function normalizeMiniAppStatusLabel(status: string): string {
  switch (status) {
    case "active":
    case "published":
      return "Aktif";
    case "beta":
      return "Beta";
    case "coming-soon":
    case "coming_soon":
    case "planned":
      return "Segera Hadir";
    case "maintenance":
      return "Pemeliharaan";
    case "disabled":
      return "Nonaktif";
    default:
      return status;
  }
}

export function isValidSemver(value: string): boolean {
  return /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test(value);
}

export function isValidSlug(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/.test(value);
}

export function isSafeHttpOrRelativeUrl(value: string, allowRelative = false): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const ALLOWED_STORY_MEDIA_TYPES = ["text", "image", "video"] as const;
export type StoryMediaType = (typeof ALLOWED_STORY_MEDIA_TYPES)[number];
export const STORY_MAX_TEXT_LENGTH = 500;
export const STORY_MAX_MEDIA_BYTES = 100 * 1024 * 1024; // 100 MB (selaras dengan batas unggah)
export const STORY_MAX_VIDEO_SECONDS = 60;
export const STORY_TTL_HOURS = 24;

export function isStoryExpired(expiresAt: string, nowMs: number = Date.now()): boolean {
  const parsed = new Date(expiresAt).getTime();
  if (!Number.isFinite(parsed)) return true;
  return parsed <= nowMs;
}
