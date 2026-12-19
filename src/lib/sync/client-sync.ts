export interface SyncQueueItem {
  id: string;
  scope: string;
  baseVersion: number;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface SyncPushResponse {
  ok: boolean;
  conflict?: boolean;
  version?: number;
  serverPayload?: Record<string, unknown>;
  serverVersion?: number;
  schemaReady?: boolean;
  error?: string;
}

const OFFLINE_QUEUE_KEY = "yas-hub-sync-queue-v1";

export function readOfflineSyncQueue(): SyncQueueItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SyncQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineSync(
  scope: string,
  baseVersion: number,
  payload: Record<string, unknown>
): SyncQueueItem[] {
  const existing = readOfflineSyncQueue().filter((item) => item.scope !== scope);
  const next: SyncQueueItem[] = [
    ...existing,
    {
      id: `${scope}-${Date.now()}`,
      scope,
      baseVersion,
      payload,
      createdAt: new Date().toISOString(),
    },
  ];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable; ignore cleanly.
    }
  }
  return next;
}

export function removeOfflineSyncItem(scope: string): void {
  if (typeof window === "undefined") return;
  const next = readOfflineSyncQueue().filter((item) => item.scope !== scope);
  try {
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures.
  }
}

export async function pushSyncState(
  scope: string,
  baseVersion: number,
  payload: Record<string, unknown>,
  syncPolicy: "cloud" | "manual" = "cloud"
): Promise<SyncPushResponse> {
  try {
    const response = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, baseVersion, payload, syncPolicy }),
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

    if (response.status === 409) {
      return {
        ok: false,
        conflict: true,
        serverVersion: typeof data.serverVersion === "number" ? data.serverVersion : undefined,
        serverPayload:
          data.serverPayload && typeof data.serverPayload === "object"
            ? (data.serverPayload as Record<string, unknown>)
            : undefined,
        error: typeof data.error === "string" ? data.error : "Konflik versi terdeteksi.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        schemaReady: data.schemaReady !== false,
        error: typeof data.error === "string" ? data.error : "Gagal menyinkronkan data.",
      };
    }

    removeOfflineSyncItem(scope);
    return {
      ok: true,
      schemaReady: data.schemaReady !== false,
      version: typeof data.version === "number" ? data.version : baseVersion + 1,
    };
  } catch {
    enqueueOfflineSync(scope, baseVersion, payload);
    return {
      ok: false,
      error: "Koneksi terputus. Perubahan disimpan ke antrean offline.",
    };
  }
}
