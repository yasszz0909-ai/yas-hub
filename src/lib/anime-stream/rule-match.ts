/**
 * Parser aturan konfigurasi sumber. Modul murni (tanpa impor lain) agar mudah
 * diuji dan dipakai adapter "rules".
 */

export interface RuleMatch {
  url: string;
  id: string;
  title: string;
  episode?: number;
  quality?: string;
}

/** Jalankan regex konfigurasi dan ambil grup bernama dari setiap kecocokan. */
export function collectRuleMatches(
  text: string,
  pattern: string,
  baseUrl: string
): RuleMatch[] {
  if (!pattern) return [];
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, "gi");
  } catch {
    return [];
  }
  const matches: RuleMatch[] = [];
  for (const match of text.matchAll(regex)) {
    const groups = (match.groups ?? {}) as Record<string, string | undefined>;
    const rawUrl = (groups.url ?? "").trim();
    const id = (groups.id ?? rawUrl).trim();
    if (!id) continue;
    let url = rawUrl;
    if (url && !/^https?:\/\//i.test(url)) {
      try {
        url = new URL(url, baseUrl).toString();
      } catch {
        url = "";
      }
    }
    const episode = groups.episode ? Number(groups.episode) : undefined;
    matches.push({
      url,
      id,
      title: (groups.title ?? "").trim(),
      episode: Number.isInteger(episode) && (episode as number) > 0 ? episode : undefined,
      quality: groups.quality?.trim() || undefined,
    });
  }
  return matches;
}
