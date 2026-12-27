import fs from "node:fs";
import path from "node:path";

import { createAdminClient } from "../src/lib/supabase/admin";

function loadLocalEnv(): void {
  for (const filename of [".env.local", ".env"]) {
    const file = path.join(process.cwd(), filename);
    if (fs.existsSync(file)) {
      try {
        process.loadEnvFile(file);
      } catch {
        // Existing environment variables still take precedence.
      }
    }
  }
}

function readOption(name: string): string | null {
  const prefix = `--${name}=`;
  const inline = process.argv.find((arg) => arg.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);
  const index = process.argv.indexOf(`--${name}`);
  if (index >= 0) return process.argv[index + 1] ?? null;
  return null;
}

interface Counts {
  anime: number;
  playable: number;
  comingSoon: number;
  hidden: number;
  ongoing: number;
  completed: number;
  upcoming: number;
  episodes: number;
  episodesVerified: number;
  episodesPending: number;
  episodesFailed: number;
  streams: number;
  streamsVerified: number;
  streamsFailed: number;
  animeWithError: number;
}

async function readCounts(): Promise<Counts> {
  const supabase = createAdminClient();
  const count = async (
    query: PromiseLike<{
      count: number | null;
      error: { message: string } | null;
    }>
  ): Promise<number> => {
    const result = await query;
    if (result.error) throw new Error(result.error.message);
    return result.count ?? 0;
  };
  const animeCount = (apply?: (query: ReturnType<typeof baseAnimeQuery>) => unknown) => {
    const query = apply ? apply(baseAnimeQuery()) : baseAnimeQuery();
    return count(query as PromiseLike<{ count: number | null; error: { message: string } | null }>);
  };
  const baseAnimeQuery = () =>
    supabase.from("anime").select("id", { count: "exact", head: true });
  const baseEpisodeQuery = () =>
    supabase.from("anime_episode").select("id", { count: "exact", head: true });
  const baseStreamQuery = () =>
    supabase.from("anime_stream").select("id", { count: "exact", head: true });

  const [
    anime,
    playable,
    comingSoon,
    hidden,
    ongoing,
    completed,
    upcoming,
    episodes,
    episodesVerified,
    episodesPending,
    episodesFailed,
    streams,
    streamsVerified,
    streamsFailed,
    animeWithError,
  ] = await Promise.all([
    animeCount(),
    animeCount((query) => query.eq("publication_status", "PLAYABLE")),
    animeCount((query) => query.eq("publication_status", "COMING_SOON")),
    animeCount((query) => query.eq("publication_status", "HIDDEN")),
    animeCount((query) => query.eq("source_status", "ONGOING")),
    animeCount((query) => query.eq("source_status", "COMPLETED")),
    animeCount((query) => query.eq("source_status", "UPCOMING")),
    count(baseEpisodeQuery()),
    count(baseEpisodeQuery().eq("verification_status", "VERIFIED")),
    count(baseEpisodeQuery().eq("verification_status", "PENDING")),
    count(baseEpisodeQuery().eq("verification_status", "FAILED")),
    count(baseStreamQuery()),
    count(baseStreamQuery().eq("verification_status", "VERIFIED")),
    count(baseStreamQuery().eq("verification_status", "FAILED")),
    animeCount((query) => query.not("last_error", "is", null)),
  ]);

  return {
    anime,
    playable,
    comingSoon,
    hidden,
    ongoing,
    completed,
    upcoming,
    episodes,
    episodesVerified,
    episodesPending,
    episodesFailed,
    streams,
    streamsVerified,
    streamsFailed,
    animeWithError,
  };
}

async function main(): Promise<void> {
  loadLocalEnv();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Kredensial Supabase belum tersedia. Isi .env.local terlebih dahulu."
    );
  }

  const target = Math.max(1, Number.parseInt(readOption("target") ?? "1000", 10) || 1000);
  const counts = await readCounts();
  const missing = Math.max(0, target - counts.playable);
  const percent = Math.min(100, Math.round((counts.playable / target) * 100));
  const generatedAt = new Date().toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "long",
    timeStyle: "short",
  });

  const lines = [
    "# Laporan Pilot AnimeHub v2",
    "",
    `Dibuat: ${generatedAt} (Asia/Jakarta)`,
    `Target: ${target} judul PLAYABLE`,
    "",
    "## Angka dari database",
    "",
    `- Kandidat judul: ${counts.anime}`,
    `- PLAYABLE: ${counts.playable}`,
    `- SEGERA TAYANG: ${counts.comingSoon}`,
    `- HIDDEN: ${counts.hidden}`,
    `- Ongoing: ${counts.ongoing}`,
    `- Tamat: ${counts.completed}`,
    `- Upcoming: ${counts.upcoming}`,
    `- Episode: ${counts.episodes} (verified ${counts.episodesVerified}, pending ${counts.episodesPending}, gagal ${counts.episodesFailed})`,
    `- Stream: ${counts.streams} (verified ${counts.streamsVerified}, gagal ${counts.streamsFailed})`,
    `- Judul dengan error terakhir: ${counts.animeWithError}`,
    "",
    "## Kesiapan rilis",
    "",
    `- Progres: ${counts.playable}/${target} (${percent}%)`,
    `- Kekurangan: ${missing} judul PLAYABLE`,
    `- Status target: ${missing === 0 ? "TERCAPAI" : "BELUM TERCAPAI"}`,
    "",
    "## Catatan",
    "",
    "- Angka di atas dibaca langsung dari database, bukan perkiraan.",
    "- Kegagalan episode atau metadata tetap terhitung meskipun judulnya",
    "  disembunyikan oleh gerbang publikasi.",
    "- Laporan ini belum membuktikan kualitas pemutaran; uji pemutar di",
    "  /apps/anime-hub tetap diperlukan.",
    "",
  ];

  const output = lines.join("\n");
  const writeIndex = process.argv.indexOf("--write");
  if (writeIndex >= 0) {
    const targetFile = process.argv[writeIndex + 1];
    if (!targetFile) throw new Error("--write membutuhkan path berkas.");
    const absolute = path.resolve(process.cwd(), targetFile);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, output, "utf8");
    console.log(`Laporan ditulis ke ${absolute}`);
  } else {
    console.log(output);
  }
}

main().catch((error) => {
  console.error(`[report] GAGAL: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
