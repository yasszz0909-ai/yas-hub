export type MiniAppReleaseTag = "new" | "beta" | null;

const NEW_FOR_DAYS = 30;

/**
 * Tentukan penanda rilis MiniApp.
 * - "beta" bila versi memiliki akhiran pra-rilis (mis. 1.2.0-beta.1)
 *   atau tag "beta" ada di daftar tag.
 * - "new" bila dibuat dalam 30 hari terakhir.
 */
export function getMiniAppReleaseTag(
  app: { createdAt?: string; version?: string; tags?: string[] },
  now: number = Date.now()
): MiniAppReleaseTag {
  if (app.tags?.some((tag) => tag.toLowerCase() === "beta")) return "beta";
  if (app.version && /-(beta|rc|alpha)/i.test(app.version)) return "beta";
  if (app.createdAt) {
    const created = Date.parse(app.createdAt);
    if (Number.isFinite(created)) {
      const ageDays = (now - created) / (24 * 60 * 60 * 1000);
      if (ageDays >= 0 && ageDays <= NEW_FOR_DAYS) return "new";
    }
  }
  return null;
}
