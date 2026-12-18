"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, Trash2 } from "lucide-react";
import {
  MAX_PATTERN_LENGTH,
  MAX_TEST_STRING_LENGTH,
  REGEX_PRESETS,
  runRegexInWorker,
  type RegexExecutionResult,
} from "./regex-engine";

const FLAG_OPTIONS = [
  { flag: "g", label: "g", title: "Global (semua kecocokan)" },
  { flag: "i", label: "i", title: "Case-insensitive" },
  { flag: "m", label: "m", title: "Multiline (^ and $ per baris)" },
  { flag: "s", label: "s", title: "Dotall (. cocok dengan newline)" },
  { flag: "u", label: "u", title: "Unicode" },
] as const;

export default function RegexTester() {
  const [pattern, setPattern] = useState<string>(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState<string>(REGEX_PRESETS[0].flags);
  const [testText, setTestText] = useState<string>(REGEX_PRESETS[0].sample);
  const [result, setResult] = useState<RegexExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setRunning(true);
      const res = await runRegexInWorker(pattern, flags, testText);
      if (active) {
        setResult(res);
        setRunning(false);
      }
    }, 120);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pattern, flags, testText]);

  const toggleFlag = (flag: string) => {
    setFlags((prev) =>
      prev.includes(flag) ? prev.replace(flag, "") : `${prev}${flag}`
    );
  };

  const highlightedParts = useMemo<ReactNode[]>(() => {
    if (!result?.ok || result.matches.length === 0 || !testText) {
      return [testText];
    }
    const parts: ReactNode[] = [];
    let cursor = 0;

    result.matches.forEach((m, i) => {
      if (m.index < cursor) return;
      if (m.index > cursor) {
        parts.push(testText.slice(cursor, m.index));
      }
      if (m.length > 0) {
        parts.push(
          <mark
            key={`m-${i}-${m.index}`}
            className="rounded bg-[var(--yh-accent-soft)] px-0.5 font-semibold text-[var(--yh-accent-text)] ring-1 ring-[var(--yh-accent)]/40"
          >
            {testText.slice(m.index, m.index + m.length)}
          </mark>
        );
      }
      cursor = m.index + m.length;
    });

    if (cursor < testText.length) {
      parts.push(testText.slice(cursor));
    }
    return parts;
  }, [result, testText]);

  const handleCopyMatches = async () => {
    if (!result?.ok || result.matches.length === 0) return;
    const payload = result.matches.map((m) => m.value).join("\n");
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleClear = () => {
    setPattern("");
    setTestText("");
    setResult(null);
    setCopied(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[var(--yh-text-muted)]">
          Preset:
        </span>
        {REGEX_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setPattern(preset.pattern);
              setFlags(preset.flags);
              setTestText(preset.sample);
            }}
            className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-3 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={handleClear}
          className="ml-auto inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Bersihkan</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="regex-pattern"
              className="text-sm font-medium text-[var(--yh-text-primary)]"
            >
              Pola Regex
            </label>
            <span className="text-xs text-[var(--yh-text-muted)]">
              {pattern.length} / {MAX_PATTERN_LENGTH}
            </span>
          </div>
          <div className="flex items-center rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3">
            <span aria-hidden="true" className="font-mono text-sm text-[var(--yh-text-muted)]">
              /
            </span>
            <input
              id="regex-pattern"
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              maxLength={MAX_PATTERN_LENGTH}
              placeholder="Contoh: \b\w+@\w+\.\w+\b"
              spellCheck={false}
              className="w-full bg-transparent px-2 py-2.5 font-mono text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:outline-none"
            />
            <span aria-hidden="true" className="font-mono text-sm text-[var(--yh-text-muted)]">
              /{flags}
            </span>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
            Flags
          </span>
          <div className="flex items-center gap-1.5">
            {FLAG_OPTIONS.map((opt) => {
              const active = flags.includes(opt.flag);
              return (
                <button
                  key={opt.flag}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  onClick={() => toggleFlag(opt.flag)}
                  className={`h-10 w-10 rounded-[var(--yh-radius-control)] border font-mono text-sm font-semibold transition-colors ${
                    active
                      ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {result?.warning && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{result.warning}</span>
        </div>
      )}

      {result && !result.ok && result.error && (
        <div
          role="alert"
          className="rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-700 dark:text-red-300"
        >
          {result.error}
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="regex-test-text"
            className="text-sm font-medium text-[var(--yh-text-primary)]"
          >
            Teks Uji
          </label>
          <span className="text-xs text-[var(--yh-text-muted)]">
            {testText.length.toLocaleString("id-ID")} / {MAX_TEST_STRING_LENGTH.toLocaleString("id-ID")} karakter
          </span>
        </div>
        <textarea
          id="regex-test-text"
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
          placeholder="Tempel teks yang ingin diuji..."
          spellCheck={false}
          className="min-h-[150px] w-full resize-y rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] p-3.5 font-mono text-sm leading-relaxed text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-[var(--yh-text-primary)]">
            Pratinjau Sorotan
          </span>
          <span className="text-xs text-[var(--yh-text-muted)]">
            {running
              ? "Memproses..."
              : result?.ok
                ? `${result.matches.length} kecocokan • ${result.durationMs}ms`
                : ""}
          </span>
        </div>
        <div className="min-h-[84px] whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-3.5 font-mono text-sm leading-relaxed text-[var(--yh-text-primary)]">
          {highlightedParts}
        </div>
      </div>

      {result?.ok && result.matches.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">
              Daftar Kecocokan ({result.matches.length}
              {result.truncated ? "+" : ""})
            </h2>
            <button
              type="button"
              onClick={handleCopyMatches}
              className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin Semua</span>
                </>
              )}
            </button>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto">
            {result.matches.map((match, idx) => (
              <div
                key={`${match.index}-${idx}`}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[var(--yh-accent-text)] break-all">
                    {match.value || "(kecocokan kosong)"}
                  </span>
                  <span className="text-[var(--yh-text-muted)]">
                    #{idx + 1} • index {match.index}
                  </span>
                </div>
                {match.groups.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {match.groups.map((grp, gIdx) => (
                      <span
                        key={gIdx}
                        className="rounded bg-[var(--yh-bg-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--yh-text-secondary)]"
                      >
                        Group {gIdx + 1}: {grp || "∅"}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-[var(--yh-text-muted)]">
        Dieksekusi 100% lokal di browser dalam Web Worker terisolasi dengan timeout perlindungan ReDoS. Terinspirasi dari standar OSS MIT (<code>Dianaekaaa/finch</code>) dan diimplementasikan ulang secara in-house untuk Yas-Hub.
      </p>
    </div>
  );
}
