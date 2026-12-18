"use client";

import { useState } from "react";
import { Check, Copy, Download, FileCode2, Minimize2, Sparkles, Trash2 } from "lucide-react";
import {
  MAX_JSON_INPUT_LENGTH,
  SAMPLE_JSON,
  processJson,
  type IndentOption,
  type JsonOperationResult,
} from "./formatter";

export default function JsonFormatter() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<IndentOption>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [result, setResult] = useState<JsonOperationResult | null>(null);
  const [copied, setCopied] = useState(false);

  const runOperation = (mode: "format" | "minify" | "validate") => {
    setCopied(false);
    setResult(processJson(input, mode, indent, sortKeys));
  };

  const handleLoadSample = () => {
    setInput(SAMPLE_JSON);
    setCopied(false);
    setResult(processJson(SAMPLE_JSON, "format", indent, sortKeys));
  };

  const handleClear = () => {
    setInput("");
    setResult(null);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!result?.output) return;
    try {
      await navigator.clipboard.writeText(result.output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!result?.output) return;
    const blob = new Blob([result.output], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "formatted.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => runOperation("format")}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Format</span>
          </button>
          <button
            type="button"
            onClick={() => runOperation("minify")}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <Minimize2 className="h-4 w-4" aria-hidden="true" />
            <span>Minify</span>
          </button>
          <button
            type="button"
            onClick={() => runOperation("validate")}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <FileCode2 className="h-4 w-4" aria-hidden="true" />
            <span>Validasi</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--yh-text-secondary)]">
            <span>Indent</span>
            <select
              aria-label="Konfigurasi indentasi"
              value={String(indent)}
              onChange={(e) => {
                const val = e.target.value;
                setIndent(val === "tab" ? "tab" : (Number(val) as 2 | 4));
              }}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)] focus:outline-2 focus:outline-[var(--yh-accent)]"
            >
              <option value="2">2 spasi</option>
              <option value="4">4 spasi</option>
              <option value="tab">Tab</option>
            </select>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-2.5 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)]">
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--yh-accent)]"
            />
            <span>Urutkan Key</span>
          </label>
          <button
            type="button"
            onClick={handleLoadSample}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-accent-text)] transition-colors hover:bg-[var(--yh-accent-soft)]"
          >
            Contoh JSON
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bersihkan</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="json-input"
              className="text-sm font-medium text-[var(--yh-text-primary)]"
            >
              Input JSON
            </label>
            <span className="text-xs text-[var(--yh-text-muted)]">
              {input.length.toLocaleString("id-ID")} / {MAX_JSON_INPUT_LENGTH.toLocaleString("id-ID")} karakter
            </span>
          </div>
          <textarea
            id="json-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='{"hello": "Yas-Hub"}'
            spellCheck={false}
            className="min-h-[280px] w-full resize-y rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
          />
        </div>

        <div className="flex flex-col">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[var(--yh-text-primary)]">
              Hasil
            </span>
            {result?.ok && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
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
                      <span>Salin</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unduh</span>
                </button>
              </div>
            )}
          </div>

          <textarea
            aria-label="Output JSON"
            readOnly
            value={result?.ok ? result.output : ""}
            placeholder="Hasil format, minify, atau validasi akan muncul di sini..."
            spellCheck={false}
            className="min-h-[280px] w-full resize-y rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-3.5 font-mono text-xs leading-relaxed text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:outline-2 focus:outline-[var(--yh-accent)]"
          />
        </div>
      </div>

      {result && !result.ok && result.error && (
        <div
          role="alert"
          className="rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <p className="font-semibold">JSON Tidak Valid</p>
          <p className="mt-1 font-mono text-xs">{result.error.message}</p>
          {result.error.line !== undefined && result.error.column !== undefined && (
            <p className="mt-1 text-xs">
              Lokasi perkiraan: Baris {result.error.line}, Kolom {result.error.column}
            </p>
          )}
        </div>
      )}

      {result?.ok && result.stats && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-3 text-xs font-medium text-[var(--yh-accent-text)]"
        >
          <span>JSON Valid</span>
          <span>•</span>
          <span>{result.stats.lines.toLocaleString("id-ID")} baris</span>
          <span>•</span>
          <span>{result.stats.keys.toLocaleString("id-ID")} key</span>
          <span>•</span>
          <span>{result.stats.bytes.toLocaleString("id-ID")} byte</span>
        </div>
      )}

      <p className="text-xs text-[var(--yh-text-muted)]">
        Seluruh pemrosesan JSON dilakukan 100% lokal di browser Anda. Terinspirasi dari standar OSS MIT (<code>m-a-c-m/JsonFormatter</code>) dan diimplementasikan ulang secara in-house untuk Yas-Hub.
      </p>
    </div>
  );
}
