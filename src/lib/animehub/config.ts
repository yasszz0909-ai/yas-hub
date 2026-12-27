export const ANIMEHUB_SOURCE = "otakudesu";

export const SOURCE_MIN_DELAY_MS = 1600;
export const TICK_BUDGET_MS = 240_000;
export const TICK_LEASE_MS = 300_000;
export const VERIFICATION_TIMEOUT_MS = 240_000;
export const STREAM_URL_TTL_MS = 45 * 60 * 1000;
export const CATALOG_PAGE_SIZE = 24;
export const MAX_CATALOG_PAGE_SIZE = 48;

export const OTAKUDESU_BASE_URL = "https://otakudesu.host";
export const OTAKUDESU_ALLOWED_IMAGE_HOSTS = new Set([
  "otakudesu.host",
  "cdn.otakudesu.host",
]);

export const SOURCE_OK_AFTER_MS = 24 * 60 * 60 * 1000;
export const SOURCE_OK_AFTER_COMPLETED_MS = 7 * 24 * 60 * 60 * 1000;
export const DETAIL_REFRESH_MS = 24 * 60 * 60 * 1000;
export const DETAIL_RETRY_MS = 15 * 60 * 1000;

export const PUBLIC_PAGE_REVALIDATE_SECONDS = 60;
