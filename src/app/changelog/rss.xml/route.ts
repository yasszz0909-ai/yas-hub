import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";

export const dynamic = "force-dynamic";

interface VersionRow {
  version: string;
  release_date: string;
  description: string | null;
  is_major: boolean;
}

interface EntryRow {
  title: string;
  description: string | null;
  category: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc822(value: string): string {
  const date = new Date(value);
  return (Number.isNaN(date.getTime()) ? new Date() : date).toUTCString();
}

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const versions: Array<VersionRow & { entries: EntryRow[] }> = [];

  if (isNeonConfigured()) {
    try {
      const sql = getNeonSql();
      const rows = (await sql`
        SELECT version, release_date, description, is_major
        FROM changelog_versions
        ORDER BY release_date DESC, created_at DESC
        LIMIT 50
      `) as VersionRow[];

      for (const row of rows) {
        const entries = (await sql`
          SELECT title, description, category
          FROM changelog_entries
          WHERE version = ${row.version}
          ORDER BY order_index ASC, created_at ASC
        `) as EntryRow[];
        versions.push({ ...row, entries });
      }
    } catch {
      // Tabel belum ada / database belum siap: tetap layani feed kosong yang valid.
    }
  }

  const items = versions
    .map((version) => {
      const link = `${origin}/changelog?version=${encodeURIComponent(version.version)}`;
      const title = `Yas-Hub v${version.version}${version.is_major ? " (major)" : ""}`;
      const lines: string[] = [];
      if (version.description) lines.push(version.description);
      for (const entry of version.entries) {
        const desc = entry.description ? ` — ${entry.description}` : "";
        lines.push(`[${entry.category}] ${entry.title}${desc}`);
      }
      const description = escapeXml(lines.join("\n"));
      return [
        "    <item>",
        `      <title>${escapeXml(title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${toRfc822(String(version.release_date))}</pubDate>`,
        `      <description>${description}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Yas-Hub Changelog</title>",
    `    <link>${escapeXml(`${origin}/changelog`)}</link>`,
    "    <description>Riwayat perubahan dan rilis Yas-Hub.</description>",
    "    <language>id</language>",
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(`${origin}/changelog/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    items,
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=600",
    },
  });
}
