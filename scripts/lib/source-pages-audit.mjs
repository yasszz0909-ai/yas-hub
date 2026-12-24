import fs from "node:fs";

export const CACHE_VERSION = 1;
const HOUR_MS = 60 * 60 * 1000;

export function createCacheKey(code, url) {
  return `${code}|${url}`;
}

export function emptyMetadataCache() {
  return { version: CACHE_VERSION, updatedAt: null, pages: {} };
}

export function normalizeMetadataCache(raw) {
  if (!raw || typeof raw !== "object" || !raw.pages || typeof raw.pages !== "object") {
    return emptyMetadataCache();
  }
  return {
    version: raw.version || CACHE_VERSION,
    updatedAt: raw.updatedAt || null,
    pages: { ...raw.pages },
  };
}

export function loadMetadataCache(file) {
  try {
    if (!fs.existsSync(file)) return emptyMetadataCache();
    return normalizeMetadataCache(JSON.parse(fs.readFileSync(file, "utf8")));
  } catch {
    return emptyMetadataCache();
  }
}

export function isUsablePageMetadata(meta) {
  const episodes = Number(meta?.sourceEpisodes);
  return Boolean(
    meta &&
      typeof meta.actualTitle === "string" &&
      meta.actualTitle.trim().length > 0 &&
      Number.isFinite(episodes) &&
      episodes > 0
  );
}

export function getCachedPageMetadata(
  cache,
  code,
  url,
  { nowMs = Date.now(), ttlHours = 24 } = {}
) {
  const entry = cache?.pages?.[createCacheKey(code, url)];
  if (!isUsablePageMetadata(entry)) return null;
  const ttl = Number(ttlHours);
  if (!Number.isFinite(ttl) || ttl <= 0) return null;
  const fetchedAt = Date.parse(entry.fetchedAt || "");
  if (!Number.isFinite(fetchedAt)) return null;
  if (nowMs - fetchedAt > ttl * HOUR_MS) return null;
  return entry;
}

export function setCachedPageMetadata(
  cache,
  {
    id,
    code,
    url,
    actualTitle,
    sourceEpisodes,
    titleRaw = "",
    ldType = "",
    fetchedAt = new Date().toISOString(),
  }
) {
  if (!cache.pages || typeof cache.pages !== "object") cache.pages = {};
  cache.pages[createCacheKey(code, url)] = {
    id: Number(id),
    code,
    url,
    actualTitle,
    sourceEpisodes: Number(sourceEpisodes),
    titleRaw,
    ldType,
    fetchedAt,
  };
  return cache;
}

export function pruneMetadataCache(cache, entries) {
  const keep = new Set(entries.map((entry) => createCacheKey(entry.code, entry.url)));
  for (const key of Object.keys(cache.pages || {})) {
    if (!keep.has(key)) delete cache.pages[key];
  }
  return cache;
}

function cell(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Compare a fresh audit result against a reviewed baseline report.
 * Returns only new differences that need human review, plus resolved findings.
 */
export function buildAuditDiff({
  currentResults,
  pageEntries,
  baseline = null,
  baselinePath = "reports/audit-source-pages.json",
  generatedAt = new Date().toISOString(),
  partial = false,
}) {
  const baselineRows = new Map(
    (baseline?.results || []).map((row) => [Number(row.id), row])
  );
  const titleAliasIds = new Set(
    (baseline?.titleReview?.aliasReviewed || []).map((item) => Number(item.id))
  );
  const episodeReviewById = new Map(
    (baseline?.episodeReview?.items || []).map((item) => [Number(item.id), item])
  );
  const pageEntriesById = new Map(
    pageEntries.map((entry) => [Number(entry.id), entry])
  );

  const added = [];
  const removed = [];
  const changed = [];
  for (const entry of pageEntries) {
    const id = Number(entry.id);
    const base = baselineRows.get(id);
    if (!base) {
      added.push({ id, code: entry.code, url: entry.url });
      continue;
    }
    if (base.code !== entry.code || base.url !== entry.url) {
      changed.push({
        id,
        from: { code: base.code, url: base.url },
        to: { code: entry.code, url: entry.url },
      });
    }
  }
  if (!partial) {
    for (const [id, base] of baselineRows) {
      if (!pageEntriesById.has(id)) {
        removed.push({
          id,
          code: base.code,
          url: base.url,
          actualTitle: base.actualTitle || "",
        });
      }
    }
  }

  const newToReview = [];
  const resolved = [];
  const seenIssues = new Set();
  const addIssue = (row, type, detail) => {
    const key = `${row.id}|${type}`;
    if (seenIssues.has(key)) return;
    seenIssues.add(key);
    newToReview.push({
      id: Number(row.id),
      code: row.code,
      url: row.url,
      type,
      actualTitle: row.actualTitle || "",
      storedTitle: row.storedTitle || "",
      matchedAnilistTitle: row.matchedAnilistTitle || "",
      sourceEpisodes: row.sourceEpisodes ?? null,
      anilistEpisodes: row.anilistEpisodes ?? null,
      flags: Array.isArray(row.flags) ? row.flags : [],
      detail,
    });
  };

  for (const row of currentResults) {
    const id = Number(row.id);
    const base = baselineRows.get(id);
    const sameMapping = Boolean(
      base && base.code === row.code && base.url === row.url
    );
    const flags = Array.isArray(row.flags) ? row.flags : [];
    const pageBroken = Boolean(row.error) || !row.actualTitle || !row.sourceEpisodes;

    if (pageBroken) {
      const baseBroken = Boolean(
        base && (base.error || !base.actualTitle || !base.sourceEpisodes)
      );
      if (!base || !sameMapping || !baseBroken) {
        if (row.error || flags.includes("fetch_error")) {
          addIssue(row, "fetch_error", row.error || "Gagal mengambil halaman.");
        } else if (!row.actualTitle) {
          addIssue(row, "missing_title", "Halaman tidak memuat judul.");
        } else {
          addIssue(row, "missing_episodes", "Halaman tidak memuat daftar episode.");
        }
      }
      continue;
    }

    const titleReviewed = Boolean(
      sameMapping && titleAliasIds.has(id) && base && base.titleOk === false
    );
    if (!row.titleOk) {
      const baseTitle =
        base && base.titleOk === false ? String(base.actualTitle || "") : null;
      if (!titleReviewed || baseTitle !== String(row.actualTitle || "")) {
        addIssue(
          row,
          "title_mismatch",
          `Judul halaman tidak cocok dengan judul AniList (mode ${
            row.titleMatchMode || "none"
          }, skor ${row.titleScore ?? 0}).`
        );
      }
    } else if (titleReviewed) {
      resolved.push({
        id,
        code: row.code,
        url: row.url,
        type: "title_mismatch_resolved",
        actualTitle: row.actualTitle || "",
        detail: "Judul yang sebelumnya ditinjau sekarang cocok otomatis.",
      });
    }

    const episodeMismatch =
      row.anilistEpisodes === null || row.sourceEpisodes !== row.anilistEpisodes;
    const baseItem = episodeReviewById.get(id);
    const episodeReviewed = Boolean(
      sameMapping &&
        baseItem &&
        Number(baseItem.sourceEpisodes) === Number(row.sourceEpisodes) &&
        (baseItem.anilistEpisodes === null
          ? row.anilistEpisodes === null
          : Number(baseItem.anilistEpisodes) === Number(row.anilistEpisodes))
    );
    if (episodeMismatch && !episodeReviewed) {
      const type = sameMapping && baseItem ? "episode_count_changed" : "episode_mismatch";
      addIssue(
        row,
        type,
        type === "episode_count_changed"
          ? `Jumlah episode berubah dari tinjauan sebelumnya (${
              baseItem.sourceEpisodes
            }/${baseItem.anilistEpisodes ?? "?"}) menjadi ${
              row.sourceEpisodes
            }/${row.anilistEpisodes ?? "?"}.`
          : `Jumlah episode halaman ${row.sourceEpisodes} vs AniList ${
              row.anilistEpisodes ?? "belum diketahui"
            }.`
      );
    } else if (episodeMismatch === false && sameMapping && baseItem) {
      resolved.push({
        id,
        code: row.code,
        url: row.url,
        type: "episode_mismatch_resolved",
        sourceEpisodes: row.sourceEpisodes,
        anilistEpisodes: row.anilistEpisodes,
        detail: "Jumlah episode sekarang sama dengan AniList.",
      });
    }

    if (
      flags.includes("movie_multi_episode") &&
      !(sameMapping && (base?.flags || []).includes("movie_multi_episode"))
    ) {
      addIssue(
        row,
        "movie_multi_episode",
        `Film dipetakan ke halaman dengan ${row.sourceEpisodes} episode.`
      );
    }
  }

  const countType = (type) =>
    newToReview.filter((item) => item.type === type).length;
  const uniqueIds = new Set(newToReview.map((item) => item.id));

  return {
    generatedAt,
    baselinePath,
    baselineLoaded: Boolean(baseline),
    partial,
    summary: {
      pageEntries: currentResults.length,
      baselinePageEntries: baselineRows.size,
      addedMappings: added.length,
      removedMappings: removed.length,
      changedMappings: changed.length,
      newTitleMismatches: countType("title_mismatch"),
      newEpisodeMismatches: countType("episode_mismatch"),
      newEpisodeCountChanges: countType("episode_count_changed"),
      newFetchErrors: countType("fetch_error"),
      newMissingTitles: countType("missing_title"),
      newMissingEpisodes: countType("missing_episodes"),
      newMovieMultiEpisode: countType("movie_multi_episode"),
      newTotal: newToReview.length,
      newUniqueIds: uniqueIds.size,
      resolvedTotal: resolved.length,
      reviewedTitleAliases: titleAliasIds.size,
      reviewedEpisodeMismatches: episodeReviewById.size,
    },
    mappingChanges: { added, removed, changed },
    newToReview,
    resolved,
  };
}

export function renderDiffMarkdown(diff, { maxItems = 100 } = {}) {
  const s = diff.summary;
  const lines = [
    "# Laporan Selisih Audit Halaman Sumber O/S/N",
    "",
    `Waktu audit: ${diff.generatedAt}`,
    `Baseline: \`${diff.baselinePath}\``,
    "",
    "## Ringkasan",
    "",
    `- Halaman diaudit: ${s.pageEntries} (baseline ${s.baselinePageEntries})`,
    `- Mapping baru: ${s.addedMappings}; dihapus: ${s.removedMappings}; berubah: ${s.changedMappings}`,
    `- Selisih baru untuk ditinjau: ${s.newTotal} (${s.newUniqueIds} ID)`,
    `- Judul tidak cocok baru: ${s.newTitleMismatches}`,
    `- Jumlah episode tidak cocok baru: ${s.newEpisodeMismatches}`,
    `- Jumlah episode berubah dari tinjauan sebelumnya: ${s.newEpisodeCountChanges}`,
    `- Gagal fetch baru: ${s.newFetchErrors}`,
    `- Halaman tanpa judul/episode baru: ${s.newMissingTitles + s.newMissingEpisodes}`,
    `- Film multi-episode baru: ${s.newMovieMultiEpisode}`,
    `- Selisih yang selesai: ${s.resolvedTotal}`,
    `- Tinjauan baseline: ${s.reviewedTitleAliases} alias judul, ${s.reviewedEpisodeMismatches} selisih episode`,
    "",
  ];

  if (diff.newToReview.length > 0) {
    lines.push(
      "## Selisih Baru untuk Ditinjau",
      "",
      "| ID | Sumber | Jenis | Judul halaman | Episode halaman | Episode AniList | URL |",
      "| --- | --- | --- | --- | --- | --- | --- |"
    );
    for (const item of diff.newToReview.slice(0, maxItems)) {
      lines.push(
        `| ${item.id} | ${cell(item.code)} | ${cell(item.type)} | ${cell(
          item.actualTitle
        )} | ${item.sourceEpisodes ?? "-"} | ${
          item.anilistEpisodes ?? "-"
        } | ${cell(item.url)} |`
      );
    }
    if (diff.newToReview.length > maxItems) {
      lines.push(
        "",
        `_Masih ada ${diff.newToReview.length - maxItems} selisih lain. Lihat file JSON diff._`
      );
    }
    lines.push("", "Detail tiap baris:", "");
    for (const item of diff.newToReview.slice(0, maxItems)) {
      lines.push(`- \`${item.id}\` (${item.type}): ${item.detail}`);
    }
    lines.push("");
  } else {
    lines.push("Tidak ada selisih baru untuk ditinjau.", "");
  }

  const changes = diff.mappingChanges;
  if (changes.added.length || changes.removed.length || changes.changed.length) {
    lines.push("## Perubahan Mapping", "");
    for (const item of changes.added.slice(0, maxItems)) {
      lines.push(`- Tambah: \`${item.id}\` ${item.code} ${item.url}`);
    }
    for (const item of changes.removed.slice(0, maxItems)) {
      lines.push(`- Hapus: \`${item.id}\` ${item.code} ${item.url}`);
    }
    for (const item of changes.changed.slice(0, maxItems)) {
      lines.push(
        `- Ubah: \`${item.id}\` ${item.from.code} ${item.from.url} -> ${item.to.code} ${item.to.url}`
      );
    }
    lines.push("");
  }

  if (diff.resolved.length > 0) {
    lines.push("## Selisih Selesai", "");
    for (const item of diff.resolved.slice(0, maxItems)) {
      lines.push(`- \`${item.id}\` ${item.type}: ${item.detail}`);
    }
    if (diff.resolved.length > maxItems) {
      lines.push(`- ${diff.resolved.length - maxItems} lainnya di file JSON.`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
