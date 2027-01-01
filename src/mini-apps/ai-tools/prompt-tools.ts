export interface HistoryItem {
  title: string
  prompt: string
  at: string
}

export const HISTORY_KEY = "yas-hub:ai-tools:history"
const HISTORY_LIMIT = 40

/** Placeholder yang dikenali: {{nama}}, [nama], dan {nama}. */
export function detectPlaceholders(text: string): string[] {
  const found = new Set<string>()
  const patterns = [
    /\{\{\s*([^{}\n]{1,60})\s*\}\}/g,
    /\[([^\[\]\n]{1,60})\]/g,
    /\{([^{}\n]{1,60})\}/g,
  ]
  for (const pattern of patterns) {
    let match: RegExpExecArray | null
    while ((match = pattern.exec(text)) !== null) {
      const value = match[1].trim()
      if (value.length >= 2 && value.length <= 40) found.add(value)
    }
  }
  return Array.from(found).slice(0, 12)
}

export function fillPlaceholders(text: string, values: Record<string, string>): string {
  let result = text
  for (const pattern of [
    /\{\{\s*([^{}\n]{1,60})\s*\}\}/g,
    /\[([^\[\]\n]{1,60})\]/g,
    /\{([^{}\n]{1,60})\}/g,
  ]) {
    result = result.replace(pattern, (whole, key: string) => {
      const value = values[key.trim()]
      return value && value.trim() ? value.trim() : whole
    })
  }
  return result
}

export function readHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is HistoryItem =>
          !!item &&
          typeof item === "object" &&
          typeof (item as HistoryItem).title === "string" &&
          typeof (item as HistoryItem).prompt === "string"
      )
      .slice(0, HISTORY_LIMIT)
  } catch {
    return []
  }
}

export function writeHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, HISTORY_LIMIT)))
  } catch {
    // Penyimpanan penuh atau diblokir.
  }
}

export function pushHistory(items: HistoryItem[], next: { title: string; prompt: string }) {
  const filtered = items.filter(
    (item) => !(item.title === next.title && item.prompt === next.prompt)
  )
  return [{ ...next, at: new Date().toISOString() }, ...filtered].slice(0, HISTORY_LIMIT)
}

/** Pilih prompt harian secara deterministik dari tanggal. */
export function dailyIndex(length: number, date = new Date()): number {
  if (length <= 0) return 0
  const days = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  )
  return ((days % length) + length) % length
}

export function buildChainText(items: { title: string; prompt: string }[]): string {
  return items
    .map((item, index) => `${index + 1}. ${item.title}\n${item.prompt.trim()}`)
    .join("\n\n---\n\n")
}

export function chatbotLinks(prompt: string) {
  const encoded = encodeURIComponent(prompt.slice(0, 6000))
  return {
    chatgpt: `https://chatgpt.com/?q=${encoded}`,
    claude: `https://claude.ai/new?q=${encoded}`,
  }
}
