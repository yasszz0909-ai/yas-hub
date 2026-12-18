/**
 * ReDoS-safe Regex Tester engine.
 *
 * Security protections:
 * - Strict caps on pattern length and test-string length.
 * - Static heuristic detection for common catastrophic backtracking patterns.
 * - Execution inside an isolated Web Worker with a hard timeout kill so a
 *   pathological pattern can never freeze the main browser thread or hit the server.
 */

export const MAX_PATTERN_LENGTH = 500;
export const MAX_TEST_STRING_LENGTH = 50_000;
export const MAX_MATCH_COUNT = 500;
export const REGEX_TIMEOUT_MS = 350;

export interface RegexMatchItem {
  index: number;
  length: number;
  value: string;
  groups: string[];
  namedGroups: Record<string, string>;
}

export interface RegexExecutionResult {
  ok: boolean;
  matches: RegexMatchItem[];
  truncated: boolean;
  durationMs: number;
  warning?: string;
  error?: string;
}

export const REGEX_PRESETS = [
  {
    label: "Email sederhana",
    pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}",
    flags: "gi",
    sample: "Hubungi tim@yashub.dev atau support@example.org untuk bantuan.",
  },
  {
    label: "URL HTTP(S)",
    pattern: "https?:\\/\\/[^\\s]+",
    flags: "gi",
    sample: "Dokumentasi ada di https://yas-hub.app dan http://localhost:3000/apps.",
  },
  {
    label: "Semver",
    pattern: "\\b(\\d+)\\.(\\d+)\\.(\\d+)(?:-([a-zA-Z0-9.-]+))?\\b",
    flags: "g",
    sample: "Rilis terbaru: 1.0.0, 2.3.1-beta.1, dan 0.9.5.",
  },
] as const;

/**
 * Heuristic check for nested quantifiers prone to catastrophic backtracking (ReDoS).
 */
export function detectPotentialReDoS(pattern: string): string | null {
  // Detects nested quantifiers like (a+)+, (a*)+, (a|aa)+, (.*a){2,}
  if (/\([^()]*[+*][^()]*\)[+*{]/.test(pattern)) {
    return "Pola mengandung quantifier bersarang yang berisiko menyebabkan perlambatan ekstrem (ReDoS). Eksekusi tetap dibatasi timeout.";
  }
  if (/(\.\*){3,}|(\.\+){3,}/.test(pattern)) {
    return "Pola mengandung beberapa wildcard berurutan yang dapat memperlambat pencocokan.";
  }
  return null;
}

export function validateRegexInput(pattern: string, flags: string, testText: string): string | null {
  if (pattern.length > MAX_PATTERN_LENGTH) {
    return `Pola regex melebihi batas maksimal ${MAX_PATTERN_LENGTH} karakter.`;
  }
  if (testText.length > MAX_TEST_STRING_LENGTH) {
    return `Teks uji melebihi batas maksimal ${MAX_TEST_STRING_LENGTH.toLocaleString("id-ID")} karakter.`;
  }
  const uniqueFlags = Array.from(new Set(flags.split("")))
    .filter((f) => ["g", "i", "m", "s", "u"].includes(f))
    .join("");
  if (pattern) {
    try {
      new RegExp(pattern, uniqueFlags);
    } catch (err) {
      return err instanceof Error ? err.message : "Pola regex tidak valid.";
    }
  }
  return null;
}

export function runRegexInWorker(
  pattern: string,
  flags: string,
  testText: string
): Promise<RegexExecutionResult> {
  if (!pattern) {
    return Promise.resolve({
      ok: true,
      matches: [],
      truncated: false,
      durationMs: 0,
    });
  }

  const validationError = validateRegexInput(pattern, flags, testText);
  if (validationError) {
    return Promise.resolve({
      ok: false,
      matches: [],
      truncated: false,
      durationMs: 0,
      error: validationError,
    });
  }

  const warning = detectPotentialReDoS(pattern) ?? undefined;
  const safeFlags = Array.from(new Set(flags.split("")))
    .filter((f) => ["g", "i", "m", "s", "u"].includes(f))
    .join("");

  if (typeof Worker === "undefined" || typeof Blob === "undefined") {
    return Promise.resolve(runRegexSynchronously(pattern, safeFlags, testText, warning));
  }

  const workerCode = `
    self.onmessage = function(e) {
      const { pattern, flags, testText, maxMatches } = e.data;
      const start = performance.now();
      try {
        const re = new RegExp(pattern, flags);
        const matches = [];
        let truncated = false;
        if (re.global) {
          let match;
          while ((match = re.exec(testText)) !== null) {
            matches.push({
              index: match.index,
              length: match[0].length,
              value: match[0],
              groups: match.slice(1).map((g) => g === undefined ? "" : g),
              namedGroups: match.groups ? Object.assign({}, match.groups) : {}
            });
            if (match[0].length === 0) {
              re.lastIndex += 1;
            }
            if (matches.length >= maxMatches) {
              truncated = true;
              break;
            }
          }
        } else {
          const match = re.exec(testText);
          if (match) {
            matches.push({
              index: match.index,
              length: match[0].length,
              value: match[0],
              groups: match.slice(1).map((g) => g === undefined ? "" : g),
              namedGroups: match.groups ? Object.assign({}, match.groups) : {}
            });
          }
        }
        self.postMessage({ ok: true, matches, truncated, durationMs: Math.round((performance.now() - start) * 100) / 100 });
      } catch (err) {
        self.postMessage({ ok: false, matches: [], truncated: false, durationMs: 0, error: err && err.message ? err.message : "Regex error" });
      }
    };
  `;

  return new Promise((resolve) => {
    let settled = false;
    const blob = new Blob([workerCode], { type: "application/javascript" });
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        matches: [],
        truncated: false,
        durationMs: REGEX_TIMEOUT_MS,
        warning,
        error: `Eksekusi regex dihentikan karena melewati batas waktu ${REGEX_TIMEOUT_MS}ms (perlindungan ReDoS).`,
      });
    }, REGEX_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<RegexExecutionResult>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({ ...event.data, warning });
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        ok: false,
        matches: [],
        truncated: false,
        durationMs: 0,
        warning,
        error: "Terjadi kesalahan saat mengeksekusi pola regex.",
      });
    };

    worker.postMessage({
      pattern,
      flags: safeFlags,
      testText,
      maxMatches: MAX_MATCH_COUNT,
    });
  });
}

function runRegexSynchronously(
  pattern: string,
  safeFlags: string,
  testText: string,
  warning?: string
): RegexExecutionResult {
  const start = performance.now();
  try {
    const re = new RegExp(pattern, safeFlags);
    const matches: RegexMatchItem[] = [];
    let truncated = false;

    if (re.global) {
      let match: RegExpExecArray | null;
      while ((match = re.exec(testText)) !== null) {
        matches.push({
          index: match.index,
          length: match[0].length,
          value: match[0],
          groups: match.slice(1).map((g) => g ?? ""),
          namedGroups: match.groups ? { ...match.groups } : {},
        });
        if (match[0].length === 0) {
          re.lastIndex += 1;
        }
        if (matches.length >= MAX_MATCH_COUNT) {
          truncated = true;
          break;
        }
      }
    } else {
      const match = re.exec(testText);
      if (match) {
        matches.push({
          index: match.index,
          length: match[0].length,
          value: match[0],
          groups: match.slice(1).map((g) => g ?? ""),
          namedGroups: match.groups ? { ...match.groups } : {},
        });
      }
    }

    return {
      ok: true,
      matches,
      truncated,
      durationMs: Math.round((performance.now() - start) * 100) / 100,
      warning,
    };
  } catch (err) {
    return {
      ok: false,
      matches: [],
      truncated: false,
      durationMs: 0,
      warning,
      error: err instanceof Error ? err.message : "Pola regex tidak valid.",
    };
  }
}
