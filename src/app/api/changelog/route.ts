import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

interface ChangelogVersion {
  version: string;
  release_date: string;
  description: string | null;
  is_major: boolean;
  created_by: string | null;
  created_at: string;
}

interface ChangelogEntry {
  id: string;
  version: string;
  category: string;
  title: string;
  description: string | null;
  order_index: number;
  mini_app_id?: string | null;
  created_at: string;
}

const ENTRY_CATEGORIES = [
  "added",
  "changed",
  "fixed",
  "security",
  "removed",
  "improvement",
  "feature",
  "important",
] as const;

type EntryCategory = (typeof ENTRY_CATEGORIES)[number];

function normalizeCategory(value: unknown, fallback: EntryCategory = "changed"): EntryCategory {
  const text = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (ENTRY_CATEGORIES as readonly string[]).includes(text)
    ? (text as EntryCategory)
    : fallback;
}

function isSemver(value: unknown): value is string {
  return typeof value === "string" && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(value.trim());
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "" && !Number.isNaN(Date.parse(value));
}

async function ensureTables(sql: any): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS changelog_versions (
      version TEXT PRIMARY KEY,
      release_date DATE NOT NULL,
      description TEXT,
      is_major BOOLEAN DEFAULT false,
      created_by TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS changelog_entries (
      id TEXT PRIMARY KEY,
      version TEXT NOT NULL REFERENCES changelog_versions(version) ON DELETE CASCADE,
      category TEXT DEFAULT 'improvement',
      title TEXT NOT NULL,
      description TEXT,
      order_index INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS changelog_seen (
      user_id TEXT NOT NULL,
      version TEXT NOT NULL,
      seen_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (user_id, version)
    );
  `;

  // Kolom tambahan untuk changelog per mini-app (migrasi aman untuk tabel lama).
  await sql`
    ALTER TABLE changelog_entries
    ADD COLUMN IF NOT EXISTS mini_app_id TEXT
  `;
}

export async function GET(request: NextRequest) {
  if (!isNeonConfigured()) {
    return NextResponse.json({ versions: [] });
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);

    const { searchParams } = new URL(request.url);
    const version = searchParams.get("version");

    if (version) {
      // Get single version with entries
      const versionRow = await sql`
        SELECT * FROM changelog_versions WHERE version = ${version}
      `;
      if (versionRow.length === 0) {
        return NextResponse.json({ error: "Versi tidak ditemukan" }, { status: 404 });
      }

      const entries = await sql`
        SELECT * FROM changelog_entries WHERE version = ${version}
        ORDER BY order_index ASC, created_at ASC
      `;

      return NextResponse.json({
        ...versionRow[0],
        entries: entries as ChangelogEntry[],
      });
    }

    // Get all versions
    const versions = await sql`
      SELECT * FROM changelog_versions
      ORDER BY release_date DESC, created_at DESC
    `;

    // Fetch entries for each version
    const result: any[] = [];
    for (const v of versions) {
      const entries = await sql`
        SELECT * FROM changelog_entries WHERE version = ${v.version}
        ORDER BY order_index ASC, created_at ASC
      `;
      result.push({
        ...v,
        entries: entries as ChangelogEntry[],
      });
    }

    return NextResponse.json({ versions: result });
  } catch {
    return NextResponse.json({ versions: [] });
  }
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json(
      { error: "Database tidak dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const {
      version,
      release_date,
      description,
      is_major,
      entries,
    } = body;

    if (!isSemver(version) || !isValidDate(release_date)) {
      return NextResponse.json(
        { error: "Versi harus semver (mis. 1.2.0) dan tanggal rilis harus valid" },
        { status: 400 }
      );
    }

    // Insert version
    await sql`
      INSERT INTO changelog_versions (version, release_date, description, is_major, created_by, created_at)
      VALUES (${version}, ${release_date}, ${description || null}, ${Boolean(is_major)}, ${adminCheck.userId}, NOW())
      ON CONFLICT (version) DO UPDATE SET
        release_date = EXCLUDED.release_date,
        description = EXCLUDED.description,
        is_major = EXCLUDED.is_major,
        created_by = EXCLUDED.created_by
    `;

    // Insert entries (hapus dulu supaya update versi tidak menggandakan entri)
    if (entries && Array.isArray(entries)) {
      await sql`DELETE FROM changelog_entries WHERE version = ${version}`;
      for (const entry of entries) {
        if (!entry || typeof entry.title !== "string" || entry.title.trim() === "") continue;
        await sql`
          INSERT INTO changelog_entries (id, version, category, title, description, order_index, mini_app_id, created_at)
          VALUES (
            ${entry.id || crypto.randomUUID()},
            ${version},
            ${normalizeCategory(entry.category)},
            ${entry.title.trim()},
            ${entry.description || null},
            ${Number(entry.order_index) || 0},
            ${entry.miniAppId || entry.mini_app_id || null},
            NOW()
          )
        `;
      }
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal membuat changelog" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database tidak dikonfigurasi" }, { status: 503 });
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);
    const { searchParams } = new URL(request.url);
    const version = searchParams.get("version");

    if (!version) {
      return NextResponse.json({ error: "Versi wajib" }, { status: 400 });
    }

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const updatePromises: Promise<any>[] = [];

    if (body.release_date !== undefined) {
      updatePromises.push(sql`UPDATE changelog_versions SET release_date = ${body.release_date} WHERE version = ${version}`);
    }
    if (body.description !== undefined) {
      updatePromises.push(sql`UPDATE changelog_versions SET description = ${body.description} WHERE version = ${version}`);
    }
    if (body.is_major !== undefined) {
      updatePromises.push(sql`UPDATE changelog_versions SET is_major = ${Boolean(body.is_major)} WHERE version = ${version}`);
    }

    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
    }

    if (Array.isArray(body.entries)) {
      await sql`DELETE FROM changelog_entries WHERE version = ${version}`;
      for (const raw of body.entries as Record<string, unknown>[]) {
        if (!raw || typeof raw.title !== "string" || raw.title.trim() === "") continue;
        await sql`
          INSERT INTO changelog_entries (id, version, category, title, description, order_index, mini_app_id, created_at)
          VALUES (
            ${crypto.randomUUID()},
            ${version},
            ${normalizeCategory(raw.category)},
            ${raw.title.trim()},
            ${typeof raw.description === "string" && raw.description.trim() ? raw.description.trim() : null},
            ${Number(raw.order_index) || 0},
            ${typeof raw.miniAppId === "string" && raw.miniAppId.trim()
              ? raw.miniAppId.trim()
              : typeof raw.mini_app_id === "string" && raw.mini_app_id.trim()
                ? raw.mini_app_id.trim()
                : null},
            NOW()
          )
        `;
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal update changelog" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database tidak dikonfigurasi" }, { status: 503 });
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);
    const { searchParams } = new URL(request.url);
    const version = searchParams.get("version");

    if (!version) {
      return NextResponse.json({ error: "Versi wajib" }, { status: 400 });
    }

    await sql`DELETE FROM changelog_versions WHERE version = ${version}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus changelog" }, { status: 500 });
  }
}
