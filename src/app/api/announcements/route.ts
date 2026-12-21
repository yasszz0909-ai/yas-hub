import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";

interface Announcement {
  id: string;
  title: string;
  body: string;
  level: "info" | "warning" | "critical";
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

const MEMORY_KEY = "yas:announcements";
let memoryStore: Announcement[] = [];

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

function pruneExpired(list: Announcement[]): { kept: Announcement[]; changed: boolean } {
  const kept = list.filter((item) => {
    if (!item.ends_at) return true;
    const end = new Date(item.ends_at).getTime();
    if (Number.isNaN(end)) return true;
    return Date.now() <= end + RETENTION_MS;
  });
  return { kept, changed: kept.length !== list.length };
}

function upstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function readAnnouncements(): Promise<Announcement[]> {
  const cfg = upstashConfig();
  let list: Announcement[] = [];
  if (!cfg) {
    list = memoryStore;
  } else {
    try {
      const res = await fetch(`${cfg.url}/get/${MEMORY_KEY}`, {
        headers: { Authorization: `Bearer ${cfg.token}` },
        cache: "no-store",
      });
      if (!res.ok) return memoryStore;
      const payload = (await res.json()) as { result?: string | null };
      if (!payload.result) return [];
      list = JSON.parse(payload.result) as Announcement[];
    } catch {
      return memoryStore;
    }
  }

  const { kept, changed } = pruneExpired(list);
  if (changed) {
    if (!cfg) {
      memoryStore = kept;
    } else {
      try {
        await fetch(`${cfg.url}/set/${MEMORY_KEY}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${cfg.token}` },
          body: JSON.stringify(kept),
        });
      } catch {
        memoryStore = kept;
      }
    }
  }
  return kept;
}

async function writeAnnouncements(list: Announcement[]): Promise<void> {
  const cfg = upstashConfig();
  if (!cfg) {
    memoryStore = list;
    return;
  }
  try {
    await fetch(`${cfg.url}/set/${MEMORY_KEY}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}` },
      body: JSON.stringify(list),
    });
  } catch {
    memoryStore = list;
  }
}

export async function GET() {
  const now = Date.now();
  const list = await readAnnouncements();
  const active = list.filter((item) => {
    if (!item.is_active) return false;
    const start = new Date(item.starts_at).getTime();
    const end = item.ends_at ? new Date(item.ends_at).getTime() : null;
    if (Number.isNaN(start) || start > now) return false;
    if (end !== null && (Number.isNaN(end) || end < now)) return false;
    return true;
  });
  return NextResponse.json({ data: active });
}

export async function POST(request: NextRequest) {
  const admin = await checkAdminStatus();
  if (!admin.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as Partial<Announcement>;
  if (!body.title || !body.body) {
    return NextResponse.json({ error: "title dan body wajib" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const item: Announcement = {
    id: crypto.randomUUID(),
    title: String(body.title).slice(0, 200),
    body: String(body.body).slice(0, 2000),
    level: body.level === "warning" || body.level === "critical" ? body.level : "info",
    starts_at: body.starts_at || now,
    ends_at: body.ends_at || null,
    is_active: body.is_active !== false,
    created_by: admin.userId,
    created_at: now,
  };

  const list = await readAnnouncements();
  list.unshift(item);
  await writeAnnouncements(list);
  return NextResponse.json({ data: item }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const admin = await checkAdminStatus();
  if (!admin.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id wajib" }, { status: 400 });
  const list = await readAnnouncements();
  const next = list.filter((item) => item.id !== id);
  await writeAnnouncements(next);
  return NextResponse.json({ ok: true });
}