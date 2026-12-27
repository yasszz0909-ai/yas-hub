/**
 * Notifikasi episode AnimeHub.
 *
 * Dijalankan oleh cron dengan service role. Hanya pengguna yang sedang
 * menonton sebuah judul dan mengizinkan notifikasi MiniApp yang menerima
 * pemberitahuan. Log unik mencegah episode yang sama dikirim berulang.
 */

import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { getEpisodesByMalId } from "./episodes";
import { isAdultOrExplicitContent } from "./content-safety";

export interface EpisodeNotificationResult {
  checkedTitles: number;
  sent: number;
  skipped: number;
  error?: string;
}

interface WatchRow {
  user_id: string;
  mal_id: number;
  current_episode: number | null;
}

interface CatalogTitleRow {
  mal_id: number;
  title_romaji: string;
  title_english: string | null;
  title_indonesian: string | null;
  genres: string[] | null;
  rating: string | null;
}

/**
 * Memeriksa beberapa judul per pemanggilan agar tetap di bawah batas waktu
 * serverless. Cron berikutnya melanjutkan judul yang belum sempat diperiksa.
 */
export async function sendEpisodeNotifications(
  limit = 12
): Promise<EpisodeNotificationResult> {
  if (!isSupabaseAdminConfigured()) {
    return {
      checkedTitles: 0,
      sent: 0,
      skipped: 0,
      error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi",
    };
  }

  const admin = createAdminClient();
  const result: EpisodeNotificationResult = {
    checkedTitles: 0,
    sent: 0,
    skipped: 0,
  };

  try {
    const { data, error } = await admin
      .from("anime_hub_watchlist")
      .select("user_id, mal_id, current_episode")
      .eq("status", "watching")
      .order("updated_at", { ascending: false })
      .limit(250);

    if (error) {
      return { ...result, error: error.message };
    }

    const rows = (data ?? []) as WatchRow[];
    const byMalId = new Map<number, WatchRow[]>();
    for (const row of rows) {
      const entries = byMalId.get(row.mal_id) ?? [];
      entries.push(row);
      byMalId.set(row.mal_id, entries);
    }

    const malIds = Array.from(byMalId.keys()).slice(0, Math.max(1, limit));
    if (malIds.length === 0) return result;

    const { data: catalogRows } = await admin
      .from("anime_hub_catalog")
      .select("mal_id, title_romaji, title_english, title_indonesian, genres, rating")
      .in("mal_id", malIds);
    const catalogByMalId = new Map(
      ((catalogRows ?? []) as CatalogTitleRow[]).map((row) => [row.mal_id, row])
    );

    const userIds = Array.from(new Set(rows.map((row) => row.user_id)));
    const { data: preferenceRows } = await admin
      .from("notification_preferences")
      .select("user_id, mini_app_enabled")
      .in("user_id", userIds);
    const disabledUsers = new Set(
      (preferenceRows ?? [])
        .filter(
          (row: { user_id: string; mini_app_enabled: boolean | null }) =>
            row.mini_app_enabled === false
        )
        .map((row: { user_id: string }) => row.user_id)
    );

    for (const malId of malIds) {
      result.checkedTitles += 1;
      const catalog = catalogByMalId.get(malId);
      if (!catalog) {
        result.skipped += 1;
        continue;
      }
      if (
        isAdultOrExplicitContent({
          title: catalog.title_romaji,
          genres: catalog.genres ?? [],
          rating: catalog.rating ?? undefined,
        })
      ) {
        result.skipped += 1;
        continue;
      }

      let latestEpisode = 0;
      try {
        const episodes = await getEpisodesByMalId(malId, { maxPages: 1 });
        // Data cache dapat berupa jumlah episode yang direncanakan, belum
        // tentu sudah tayang. Hanya daftar episode Jikan yang dipakai di sini.
        if (episodes.source === "jikan") {
          latestEpisode = episodes.episodes.reduce(
            (latest, episode) => Math.max(latest, episode.number),
            0
          );
        }
      } catch {
        latestEpisode = 0;
      }

      if (latestEpisode === 0) {
        result.skipped += 1;
        continue;
      }

      for (const entry of byMalId.get(malId) ?? []) {
        const currentEpisode = Number(entry.current_episode) || 0;
        if (latestEpisode <= currentEpisode) continue;
        if (disabledUsers.has(entry.user_id)) continue;

        const { error: logError } = await admin
          .from("anime_episode_notification")
          .insert({
            user_id: entry.user_id,
            mal_id: malId,
            episode: latestEpisode,
          });
        if (logError) {
          result.skipped += 1;
          continue;
        }

        const title =
          catalog.title_indonesian ||
          catalog.title_english ||
          catalog.title_romaji ||
          "Anime";
        const { error: notifyError } = await admin
          .from("notifications")
          .insert({
            user_id: entry.user_id,
            type: "mini_app",
            title: "Episode baru tersedia",
            body: `${title} episode ${latestEpisode} sudah tersedia di AnimeHub.`,
            action_url: `/apps/anime-hub/${malId}`,
          });

        if (notifyError) {
          await admin
            .from("anime_episode_notification")
            .delete()
            .eq("user_id", entry.user_id)
            .eq("mal_id", malId)
            .eq("episode", latestEpisode);
          result.skipped += 1;
          continue;
        }
        result.sent += 1;
      }
    }

    return result;
  } catch {
    return { ...result, error: "Gagal memeriksa episode" };
  }
}
