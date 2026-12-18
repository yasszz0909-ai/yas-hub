/**
 * Pure client-side JSON formatting, validation, and minification engine.
 * Zero network calls; data never leaves the user's browser.
 */

export type IndentOption = 2 | 4 | "tab";

export interface JsonOperationResult {
  ok: boolean;
  output: string;
  error?: {
    message: string;
    line?: number;
    column?: number;
  };
  stats?: {
    characters: number;
    bytes: number;
    lines: number;
    keys: number;
  };
}

export const MAX_JSON_INPUT_LENGTH = 500_000; // 500 KB text limit

export const SAMPLE_JSON = `{
  "platform": "Yas-Hub",
  "tagline": "Satu Hub, Banyak Dunia",
  "version": "1.2.0",
  "features": [
    "File Converter",
    "JSON Formatter",
    "Regex Tester",
    "QR Generator"
  ],
  "security": {
    "auth": "Google OAuth",
    "localProcessing": true,
    "telemetry": false
  }
}`;

function computeLineAndColumn(input: string, position: number): { line: number; column: number } {
  const safePos = Math.max(0, Math.min(position, input.length));
  const slice = input.slice(0, safePos);
  const lines = slice.split("\n");
  return {
    line: lines.length,
    column: (lines[lines.length - 1]?.length ?? 0) + 1,
  };
}

function countKeys(value: unknown, seen = new WeakSet<object>()): number {
  if (!value || typeof value !== "object") return 0;
  if (seen.has(value as object)) return 0;
  seen.add(value as object);

  if (Array.isArray(value)) {
    return value.reduce<number>((sum, item) => sum + countKeys(item, seen), 0);
  }

  let total = 0;
  for (const v of Object.values(value as Record<string, unknown>)) {
    total += 1 + countKeys(v, seen);
  }
  return total;
}

function sortObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeys);
  }
  if (value && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortObjectKeys((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

function parseJsonError(input: string, err: unknown): JsonOperationResult["error"] {
  const message = err instanceof Error ? err.message : "Format JSON tidak valid.";
  const posMatch = message.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const loc = computeLineAndColumn(input, pos);
    return {
      message,
      line: loc.line,
      column: loc.column,
    };
  }
  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      message,
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }
  return { message };
}

export function processJson(
  input: string,
  mode: "format" | "minify" | "validate",
  indent: IndentOption = 2,
  sortKeys = false
): JsonOperationResult {
  if (input.length > MAX_JSON_INPUT_LENGTH) {
    return {
      ok: false,
      output: "",
      error: {
        message: `Ukuran input melebihi batas maksimal ${Math.floor(MAX_JSON_INPUT_LENGTH / 1000)} KB.`,
      },
    };
  }

  if (!input.trim()) {
    return {
      ok: false,
      output: "",
      error: { message: "Masukkan teks JSON terlebih dahulu." },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (err) {
    return {
      ok: false,
      output: "",
      error: parseJsonError(input, err),
    };
  }

  const normalized = sortKeys ? sortObjectKeys(parsed) : parsed;
  const indentValue = indent === "tab" ? "\t" : indent;
  const output =
    mode === "minify"
      ? JSON.stringify(normalized)
      : JSON.stringify(normalized, null, indentValue);

  const bytes = new TextEncoder().encode(output).byteLength;

  return {
    ok: true,
    output,
    stats: {
      characters: output.length,
      bytes,
      lines: output.split("\n").length,
      keys: countKeys(normalized),
    },
  };
}
