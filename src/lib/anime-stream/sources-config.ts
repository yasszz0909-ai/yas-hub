/**
 * Lapisan konfigurasi sumber. Resolver membangun daftar adapter dari konfigurasi
 * ini: sumber yang `enabled` saja, diurutkan menurut `priority`, dengan base URL
 * dan aturan pencocokan dari sini.
 *
 * Menambah sumber baru cukup menambah satu entri:
 * - `adapter` menunjuk jenis adapter yang sudah ada (mis. "otakudesu"), atau
 * - `adapter: "rules"` + `rules` untuk sumber baru tanpa kode adapter sama sekali.
 */

/** Jenis adapter yang tersedia di resolver. */
export type SourceAdapterKind =
  | "otakudesu"
  | "samehadaku"
  | "nimegami"
  | "miruro"
  | "anipm"
  | "megaplay"
  | "anime-doc"
  | "anivexa"
  | "archive"
  | "rules";

/**
 * Cara resolver mencari anime di sumber:
 * - verified: hanya lewat peta sumber terverifikasi.
 * - anilist / mal: langsung memakai ID anime.
 * - anilist-or-mal: ID AniList, lalu ID MAL.
 * - index: indeks judul katalog, lalu pencarian judul.
 * - search: pencarian judul saja.
 */
export type SourceMatchStrategy =
  | "verified"
  | "anilist"
  | "mal"
  | "anilist-or-mal"
  | "index"
  | "search";

/**
 * Mode embed berbasis ID: sumber tidak punya halaman HTML yang bisa dibaca.
 * URL embed dibentuk langsung dari ID AniList/MAL dan nomor episode, dan
 * jumlah episode diambil dari AniList.
 */
export interface SourceEmbedMode {
  /** Template URL embed; placeholder {base}, {id}, {episode}, {sub}. */
  path: string;
  /** Label mutu yang dilaporkan, mis. "auto". */
  quality?: string;
  /** Jalur audio yang dicoba, urut. Default: ["sub"]. */
  subs?: Array<"sub" | "dub">;
}

/** Aturan deklaratif untuk adapter "rules" (tanpa kode adapter). */
export interface SourceRules {
  /** URL pencarian; placeholder {base} dan {query}. */
  searchUrl?: string;
  /** Regex dengan grup bernama `id` dan `title`. */
  searchItemPattern?: string;
  /** URL halaman anime; placeholder {base} dan {id}. */
  episodeUrl?: string;
  /** Regex dengan grup bernama `episode` dan `url`. */
  episodeItemPattern?: string;
  /** Regex dengan grup bernama `url` dan opsional `quality`. */
  streamPattern?: string;
  streamType?: "mp4" | "hls" | "embed" | "archive" | "proxy" | "youtube";
  defaultQuality?: string;
  /** Bila diisi, sumber ini hanya membentuk URL embed dari ID (tanpa HTML). */
  embedMode?: SourceEmbedMode;
}

export interface AnimeSourceConfig {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  /** Perkiraan interval pembaruan katalog (menit). */
  refreshMinutes: number;
  /** Domain yang diizinkan untuk sumber ini. */
  hosts: string[];
  notes?: string;
  /** Jenis adapter. Default: `id`. */
  adapter?: SourceAdapterKind;
  /** Kode sumber di peta sumber terverifikasi, mis. "O". */
  codes?: string[];
  /** Base URL bawaan. */
  baseUrl?: string;
  /** Nama env var yang bisa menimpa `baseUrl`. */
  baseUrlEnv?: string;
  /** Strategi pencocokan. Default: "search". */
  match?: SourceMatchStrategy;
  /** Format ID untuk sumber berbasis ID, mis. { anilist: "{id}", mal: "mal-{id}" }. */
  idFormat?: { anilist?: string; mal?: string };
  /** Pola URL embed; placeholder {base}, {id}, {episode}, {sub}. */
  embedPath?: { anilist: string; mal: string };
  /** Aturan adapter "rules". */
  rules?: SourceRules;
}

export const ANIME_SOURCE_CONFIG: readonly AnimeSourceConfig[] = Object.freeze([
  {
    id: "animedoc",
    name: "AnimeDoc",
    priority: 0,
    // Nonaktif secara default: playback butuh API key berbayar (paket Free
    // tidak memberi link video). Aktifkan setelah ANIMEDOC_API_KEY diisi.
    enabled: false,
    refreshMinutes: 180,
    hosts: ["api.animedoc.cloud"],
    adapter: "anime-doc",
    codes: ["D", "A"],
    baseUrl: "https://api.animedoc.cloud",
    baseUrlEnv: "ANIMEDOC_BASE_URL",
    match: "search",
  },
  {
    id: "anivexa",
    name: "Anivexa",
    priority: 0,
    // Dinonaktifkan: key.bin upstream mengembalikan 403, stream belum bisa diputar.
    enabled: false,
    refreshMinutes: 180,
    hosts: ["bashapi.tech"],
    adapter: "anivexa",
    codes: ["X"],
    baseUrl: "https://bashapi.tech",
    baseUrlEnv: "ANIVEXA_BASE_URL",
    match: "search",
  },
  {
    id: "otakudesu",
    name: "Otakudesu",
    priority: 1,
    enabled: true,
    refreshMinutes: 60,
    hosts: ["otakudesu.digital", "otakudesu.cloud"],
    adapter: "otakudesu",
    codes: ["O"],
    baseUrl: "https://otakudesu.digital",
    baseUrlEnv: "OTAKUDESU_BASE_URL",
    match: "index",
  },
  {
    id: "samehadaku",
    name: "Samehadaku",
    priority: 2,
    enabled: true,
    refreshMinutes: 60,
    hosts: ["samehadaku.casa", "v1.samehadaku.si", "samehadaku.lol"],
    adapter: "samehadaku",
    codes: ["S"],
    // v1.samehadaku.si sekarang 301 ke samehadaku.casa; pakai domain tujuan
    // agar tidak ada satu lompatan ekstra di setiap permintaan.
    baseUrl: "https://samehadaku.casa",
    baseUrlEnv: "SAMEHADAKU_BASE_URL",
    match: "index",
  },
  {
    id: "nimegami",
    name: "Nimegami",
    priority: 3,
    enabled: true,
    refreshMinutes: 120,
    hosts: ["nimegami.id", "berkasdrive.com"],
    adapter: "nimegami",
    codes: ["N"],
    baseUrl: "https://nimegami.id",
    baseUrlEnv: "NIMEGAMI_BASE_URL",
    match: "index",
  },
  {
    id: "miruro",
    name: "Miruro",
    priority: 4,
    enabled: true,
    refreshMinutes: 180,
    hosts: ["api.hiyori.tv", "miruro.tv"],
    adapter: "miruro",
    codes: ["M"],
    baseUrl: "https://api.hiyori.tv",
    baseUrlEnv: "MIRURO_BASE_URL",
    match: "anilist",
    idFormat: { anilist: "{id}" },
  },
  {
    id: "anipm",
    name: "AniPm",
    priority: 5,
    enabled: true,
    refreshMinutes: 180,
    hosts: ["ani.pm"],
    adapter: "anipm",
    codes: ["P"],
    baseUrl: "https://ani.pm",
    baseUrlEnv: "ANIPM_BASE_URL",
    match: "anilist-or-mal",
    idFormat: { anilist: "{id}", mal: "mal-{id}" },
    embedPath: { anilist: "/embed/ani/{id}/{episode}/{sub}", mal: "/embed/mal/{id}/{episode}/{sub}" },
  },
  {
    id: "megaplay",
    name: "MegaPlay",
    priority: 6,
    enabled: true,
    refreshMinutes: 180,
    hosts: ["megaplay.buzz"],
    adapter: "megaplay",
    codes: ["G"],
    baseUrl: "https://megaplay.buzz",
    baseUrlEnv: "MEGAPLAY_BASE_URL",
    match: "anilist-or-mal",
    idFormat: { anilist: "ani:{id}", mal: "mal:{id}" },
    embedPath: {
      anilist: "/stream/ani/{id}/{episode}/{sub}",
      mal: "/stream/mal/{id}/{episode}/{sub}",
    },
  },
  {
    id: "vidlink",
    name: "VidLink",
    priority: 10,
    // Nonaktif karena pemutar anime VidLink sendiri masih error (lihat notes).
    enabled: false,
    refreshMinutes: 180,
    hosts: ["vidlink.pro"],
    // Sumber embed pihak ketiga: tanpa API, tanpa key. URL dibentuk dari ID
    // AniList + nomor episode. Bisa mati tanpa pemberitahuan.
    adapter: "rules",
    codes: ["V"],
    baseUrl: "https://vidlink.pro",
    baseUrlEnv: "VIDLINK_BASE_URL",
    match: "anilist",
    idFormat: { anilist: "{id}" },
    // Uji 24 Des 2026: halaman embed terbuka, tetapi pemutar anime VidLink
    // memanggil http://localhost:8080 dan api.jikan.moe, lalu menampilkan
    // "We Coudn't Find This Episode". Rute film juga gagal memuat video.
    notes:
      "Embed iframe; butuh ID AniList. Batas pemakaian tidak diumumkan. Pemutar anime masih error di sisi VidLink.",
    rules: {
      embedMode: {
        path: "/anime/{id}/{episode}/{sub}",
        quality: "auto",
        subs: ["sub"],
      },
    },
  },
  {
    id: "archive",
    name: "Internet Archive",
    priority: 7,
    enabled: true,
    refreshMinutes: 1440,
    hosts: [
      "archive.org",
      // File dialihkan (302) ke node regional; tetap milik archive.org.
      "us.archive.org",
      "ca.archive.org",
      "eu.archive.org",
    ],
    adapter: "archive",
    match: "search",
    baseUrl: "https://archive.org",
    baseUrlEnv: "ARCHIVE_BASE_URL",
    notes:
      "Domain publik / Creative Commons. API JSON resmi, tanpa key. Stream MP4 langsung dari archive.org.",
  },
  {
    id: "justplay",
    name: "JustPlay",
    priority: 9,
    enabled: true,
    refreshMinutes: 180,
    hosts: ["justplay.boo"],
    adapter: "rules",
    codes: ["J"],
    baseUrl: "https://justplay.boo/embed",
    baseUrlEnv: "JUSTPLAY_BASE_URL",
    match: "anilist",
    idFormat: { anilist: "{id}" },
    notes:
      "Embed iframe; tanpa key dan tanpa signup. Proxy stream yang ditandatangani. Sumber online cadangan.",
    rules: {
      embedMode: {
        path: "/?ani={id}&ep={episode}&lang={sub}",
        quality: "auto",
        subs: ["sub", "dub"],
      },
    },
  },
]);

/** Rencana adapter: konfigurasi sumber yang siap dipasang resolver. */
export interface SourceAdapterPlan {
  source: AnimeSourceConfig;
  kind: SourceAdapterKind;
  name: string;
  priority: number;
  baseUrl: string;
}

/**
 * Adapter yang akan dimuat resolver: hanya sumber `enabled`, hanya jenis yang
 * dikenal, dan sumber "rules" wajib punya `rules`.
 */
export function buildSourceAdapterPlans(
  sources: readonly AnimeSourceConfig[] = getEnabledSources()
): SourceAdapterPlan[] {
  const plans: SourceAdapterPlan[] = [];
  for (const source of sources) {
    if (!source.enabled) continue;
    const kind = source.adapter ?? (source.id as SourceAdapterKind);
    if (!KNOWN_ADAPTER_KINDS.includes(kind)) continue;
    if (kind === "rules" && !source.rules) continue;
    plans.push({
      source,
      kind,
      name: source.name,
      priority: source.priority,
      baseUrl: resolveSourceBaseUrl(source),
    });
  }
  return plans.sort((a, b) => a.priority - b.priority);
}

/** Adapter yang punya implementasi kode di resolver. */
export const KNOWN_ADAPTER_KINDS: readonly SourceAdapterKind[] = Object.freeze([
  "otakudesu",
  "samehadaku",
  "nimegami",
  "miruro",
  "anipm",
  "megaplay",
  "anime-doc",
  "anivexa",
  "archive",
  "rules",
]);

export function getEnabledSources(): AnimeSourceConfig[] {
  return ANIME_SOURCE_CONFIG.filter((source) => source.enabled);
}

export function findSourceById(id: string): AnimeSourceConfig | undefined {
  return ANIME_SOURCE_CONFIG.find((source) => source.id === id);
}

export function findSourceByCode(code: string): AnimeSourceConfig | undefined {
  return ANIME_SOURCE_CONFIG.find((source) => (source.codes ?? []).includes(code));
}

/** Base URL aktif: env var (bila diisi) menimpa `baseUrl` di konfigurasi. */
export function resolveSourceBaseUrl(source: AnimeSourceConfig): string {
  let override = "";
  if (source.baseUrlEnv && typeof process !== "undefined" && process.env) {
    override = (process.env[source.baseUrlEnv] || "").trim();
  }
  return (override || source.baseUrl || "").replace(/\/+$/, "");
}

/** Isi placeholder pada template aturan/URL. */
export function fillSourceTemplate(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/**
 * Bangun URL embed lengkap dari template konfigurasi. Placeholder `{sub}`
 * selalu diisi; bila template tidak punya `{sub}`, segmen bahasa ditambahkan.
 */
export function buildEmbedUrlFromTemplate(
  template: string,
  baseUrl: string,
  values: { id: string | number; episode: number; sub: "sub" | "dub" }
): string {
  const hasSub = template.includes("{sub}");
  const path = fillSourceTemplate(template, {
    id: values.id,
    episode: values.episode,
    ...(hasSub ? { sub: values.sub } : {}),
  });
  const base = baseUrl.replace(/\/+$/, "");
  const prefix = path.startsWith("/") ? "" : "/";
  return hasSub ? `${base}${prefix}${path}` : `${base}${prefix}${path}/${values.sub}`;
}

/** Format ID sumber menurut konfigurasi, mis. "mal-{id}". */
export function formatSourceId(
  source: AnimeSourceConfig,
  kind: "anilist" | "mal",
  id: number
): string | null {
  const template = source.idFormat?.[kind];
  return template ? fillSourceTemplate(template, { id }) : null;
}

/** Periksa konfigurasi agar kesalahan ketik tidak diam-diam mematikan sumber. */
export function validateSourceConfig(
  sources: readonly AnimeSourceConfig[] = ANIME_SOURCE_CONFIG
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const codes = new Set<string>();
  for (const source of sources) {
    if (ids.has(source.id)) errors.push(`id ganda: ${source.id}`);
    ids.add(source.id);
    for (const code of source.codes ?? []) {
      if (codes.has(code)) errors.push(`kode ganda: ${code} (${source.id})`);
      codes.add(code);
    }
    if (!Number.isFinite(source.priority) || source.priority < 0) {
      errors.push(`priority tidak valid: ${source.id}`);
    }
    // Sumber tanpa `adapter` hanya sumber katalog; tidak perlu baseUrl/rules.
    const adapter = source.adapter;
    if (!adapter) continue;
    if (!source.baseUrl) errors.push(`baseUrl kosong: ${source.id}`);
    if (!KNOWN_ADAPTER_KINDS.includes(adapter)) {
      errors.push(`adapter tidak dikenal: ${source.id} (${adapter})`);
    }
    if (adapter === "rules") {
      const rules = source.rules;
      if (!rules) errors.push(`rules kosong: ${source.id}`);
      else if (rules.embedMode) {
        if (!rules.embedMode.path) errors.push(`rules.embedMode.path kosong: ${source.id}`);
      } else {
        for (const key of ["searchUrl", "searchItemPattern", "episodeUrl", "episodeItemPattern", "streamPattern"] as const) {
          if (!rules[key]) errors.push(`rules.${key} kosong: ${source.id}`);
        }
      }
    }
    if ((source.match === "anilist" || source.match === "mal" || source.match === "anilist-or-mal") && !source.idFormat) {
      errors.push(`idFormat kosong untuk sumber berbasis ID: ${source.id}`);
    }
  }
  return errors;
}

/**
 * Validasi URL video: hanya http/https, host berdomain, dan tidak ada
 * URL lain yang menempel di path/query.
 */
export function isSafeVideoUrl(value: string): boolean {
  if (!value || /[\\"'<>\s]/.test(value)) return false;
  if (value.startsWith("/")) return true;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (!parsed.hostname.includes(".")) return false;
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;
    if (/https?:\/\//i.test(pathAndQuery)) return false;
    if (/https?%3a%2f%2f/i.test(pathAndQuery)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isDomainAllowed(url: string, hosts: readonly string[]): boolean {
  if (hosts.length === 0) return true;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch {
    return false;
  }
}
