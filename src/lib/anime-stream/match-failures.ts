/**
 * Registry sederhana judul yang gagal dicocokkan ke sumber.
 * Disimpan di memori proses; cukup untuk panel admin pada satu instance.
 */

export interface MatchFailure {
  id: string;
  title: string;
  episode: number;
  animeId?: number;
  malId?: number;
  reason: string;
  createdAt: string;
}

const MAX_ENTRIES = 200;
const failures: MatchFailure[] = [];

export function recordMatchFailure(input: Omit<MatchFailure, "id" | "createdAt">): void {
  const key = `${input.title.toLowerCase()}::${input.episode}::${input.animeId ?? input.malId ?? ""}`;
  const existing = failures.find(
    (item) => `${item.title.toLowerCase()}::${item.episode}::${item.animeId ?? item.malId ?? ""}` === key
  );
  if (existing) {
    existing.createdAt = new Date().toISOString();
    existing.reason = input.reason;
    return;
  }
  failures.unshift({
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  });
  if (failures.length > MAX_ENTRIES) failures.length = MAX_ENTRIES;
}

export function listMatchFailures(): MatchFailure[] {
  return [...failures];
}

export function clearMatchFailure(id: string): boolean {
  const index = failures.findIndex((item) => item.id === id);
  if (index < 0) return false;
  failures.splice(index, 1);
  return true;
}
