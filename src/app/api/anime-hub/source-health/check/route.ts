import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { getEnabledSources, resolveSourceBaseUrl, buildEmbedUrlFromTemplate } from "@/lib/anime-stream/sources-config";
import {
  hydrateSourceHealth,
  listSourceHealth,
  recordSourceFailure,
  recordSourceSuccess,
} from "@/lib/anime-stream/source-health";
import {
  saveLastSourceCheck,
  type SourceProbeResult,
} from "@/lib/anime-stream/source-checks";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Batas waktu satu pemeriksaan sumber. */
const PROBE_TIMEOUT_MS = 8000;

/**
 * Cek satu sumber. Dianggap hidup bila host menjawab dengan status di bawah 500
 * (kode 4xx seperti 403 atau 404 tetap berarti host hidup). Status 429 dan
 * gangguan jaringan dianggap gagal.
 */
async function probeSource(id: string, name: string, url: string): Promise<SourceProbeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const startedAt = Date.now();
  try {
    // Jangan mengikuti pengalihan otomatis: host tujuan harus tercatat agar
    // pindah domain ketahuan sebelum pengguna terkena akibatnya.
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      signal: controller.signal,
      headers: { "User-Agent": "YasHub-AnimeHub-HealthCheck/1.0" },
    });
    const latencyMs = Date.now() - startedAt;
    const ok = response.status < 500 && response.status !== 429;
    // 401/403/451: host hidup, tetapi embed menolak. Bukan "bisa dipakai".
    const blocked = [401, 403, 451].includes(response.status);
    const location = response.headers.get("location");
    let redirectTo: string | undefined;
    let hostChanged: boolean | undefined;
    if (location && response.status >= 300 && response.status < 400) {
      try {
        const target = new URL(location, url);
        redirectTo = target.href;
        hostChanged = target.hostname.toLowerCase() !== new URL(url).hostname.toLowerCase();
      } catch {
        // Location tidak valid: biarkan kosong.
      }
    }
    return { id, name, url, ok, status: response.status, latencyMs, redirectTo, hostChanged, ...(blocked ? { blocked } : {}) };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const aborted = error instanceof Error && error.name === "AbortError";
    return {
      id,
      name,
      url,
      ok: false,
      status: null,
      latencyMs,
      error: aborted ? `timeout ${PROBE_TIMEOUT_MS} ms` : error instanceof Error ? error.message : "gagal",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function probeEmbed(source: { id: string; embedPath?: { anilist: string; mal?: string } }, baseUrl: string): Promise<{ embedUrl?: string; embedStatus?: "ok" | "blocked" | "down" }> {
  const template = source.embedPath?.anilist;
  if (!template) return {};
  const embedUrl = buildEmbedUrlFromTemplate(template, baseUrl, { id: 21, episode: 1, sub: "sub" });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const res = await fetch(embedUrl, { method: "GET", redirect: "manual", cache: "no-store", signal: controller.signal, headers: { "User-Agent": "YasHub-AnimeHub-HealthCheck/1.0" } });
    const blocked = [401, 403, 451].includes(res.status);
    const status: "ok" | "blocked" | "down" =
      res.status >= 200 && res.status < 400 ? "ok" : blocked ? "blocked" : "down";
    return { embedUrl, embedStatus: status };
  } catch {
    return { embedUrl, embedStatus: "down" };
  } finally {
    clearTimeout(timer);
  }
}

async function runChecks(): Promise<SourceProbeResult[]> {
  await hydrateSourceHealth();
  const sources = getEnabledSources().filter((source) => Boolean(source.baseUrl));
  const results = await Promise.all(
    sources.map(async (source) => {
      const baseUrl = resolveSourceBaseUrl(source);
      const result = await probeSource(source.id, source.name, baseUrl);
      const embed = await probeEmbed(source, baseUrl);
      const merged = { ...result, ...embed };
      if (result.ok) recordSourceSuccess(source.name);
      else recordSourceFailure(source.name, result.error ?? `HTTP ${result.status ?? 0}`);
      return merged;
    })
  );
  return results;
}

function readCronSecret(): string {
  return (process.env.CRON_SECRET || "").trim();
}

function isAuthorizedBySecret(request: NextRequest): boolean {
  const secret = readCronSecret();
  if (!secret) return false;
  const header = request.headers.get("authorization") || "";
  if (header === `Bearer ${secret}`) return true;
  return request.nextUrl.searchParams.get("secret") === secret;
}

/**
 * Pemeriksaan sumber terjadwal.
 *
 * Dipanggil oleh penjadwal (cron) dengan header `Authorization: Bearer
 * <CRON_SECRET>`, atau oleh admin yang sedang masuk dari halaman
 * `/admin/kesehatan`.
 *
 * Ini hanya memeriksa host sumber, bukan pemutaran video.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedBySecret(request)) {
    const adminCheck = await checkAdminStatus();
    if (!adminCheck.isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
  }

  const checkedAt = new Date().toISOString();
  try {
    const results = await runChecks();
    // Simpan agar peringatan pindah host tetap terlihat setelah halaman dimuat ulang.
    await saveLastSourceCheck({ checkedAt, results });
    return NextResponse.json({
      checkedAt,
      results,
      health: listSourceHealth(),
    });
  } catch (error) {
    // Catat kegagalan seluruh proses agar terlihat di admin dan di log penjadwal.
    const message = error instanceof Error ? error.message : "Cek sumber gagal.";
    await saveLastSourceCheck({ checkedAt, results: [], error: message });
    console.error("AnimeHub source health check failed:", message);
    return NextResponse.json(
      { checkedAt, results: [], error: message, health: listSourceHealth() },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
