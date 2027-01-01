"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, TriangleAlert, X } from "lucide-react";
import { chatbotLinks, detectPlaceholders, fillPlaceholders } from "./prompt-tools";

export interface ResultPreviewItem {
  title: string;
  category?: string;
  prompt: string;
  sourceUrl?: string;
  sourceLabel?: string;
}

const IMAGE_HINT =
  /gambar|desain|image|images|foto|photo|poster|illustration|ilustrasi|render|3d|anime|manga|pixel|sketch|art|wallpaper|logo|thumbnail|comic/i;

function detectKind(item: ResultPreviewItem): "image" | "text" {
  const category = item.category ?? "";
  if (IMAGE_HINT.test(category)) return "image";
  if (/\b(aspect ratio|16:9|9:16|8k|4k|photorealistic|oil painting|watercolor|cinematic|prompt for|generate an image)\b/i.test(item.prompt)) {
    return "image";
  }
  return "text";
}

function shorten(value: string, max = 1400): string {
  const trimmed = value.trim();
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

/**
 * Dialog "Contoh hasil": memperlihatkan gambaran keluaran yang kira-kira
 * dihasilkan prompt ini. Gambar/teks dibuat gratis lewat Pollinations,
 * jadi hasilnya hanya ilustrasi, bukan keluaran resmi.
 */
export function ResultPreviewDialog({
  item,
  onClose,
}: {
  item: ResultPreviewItem | null;
  onClose: () => void;
}) {
  const kind = useMemo(() => (item ? detectKind(item) : "text"), [item]);
  const placeholders = useMemo(() => (item ? detectPlaceholders(item.prompt) : []), [item]);
  const [values, setValues] = useState<Record<string, string>>({});
  const effectivePrompt = useMemo(
    () => (item ? fillPlaceholders(item.prompt, values) : ""),
    [item, values]
  );
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item) return;
    setImageError(false);
    setError(null);
    if (kind === "image") {
      setText(null);
      return;
    }
    let active = true;
    setLoading(true);
    setText(null);
    const prompt = shorten(effectivePrompt);
    fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((value) => {
        if (active) setText(value.trim());
      })
      .catch(() => {
        if (active) setError("Gagal membuat contoh hasil. Coba lagi sebentar.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [item, kind, nonce, effectivePrompt]);

  useEffect(() => {
    setValues({});
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previous;
    };
  }, [item, onClose]);

  if (!item) return null;

  const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    shorten(effectivePrompt)
  )}?width=768&height=768&nologo=true&seed=${seed}`;

  const links = chatbotLinks(effectivePrompt);

  const regenerate = () => {
    setImageError(false);
    setError(null);
    setSeed(Math.floor(Math.random() * 1_000_000));
    setNonce((value) => value + 1);
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(effectivePrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard tidak tersedia.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Contoh hasil: ${item.title}`}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col gap-3 overflow-y-auto rounded-t-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-xl sm:rounded-2xl sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--yh-text-primary)]">{item.title}</h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--yh-text-muted)]">
              {item.category ? (
                <span className="inline-block rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 font-medium">
                  {item.category}
                </span>
              ) : null}
              <span>Contoh hasil (perkiraan, dibuat otomatis)</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup contoh hasil"
            className="rounded-full p-1.5 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {placeholders.length > 0 ? (
          <div className="space-y-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3">
            <p className="text-xs font-medium text-[var(--yh-text-secondary)]">
              Isi variabel (opsional)
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {placeholders.map((name) => (
                <label
                  key={name}
                  className="flex flex-col gap-1 text-[11px] text-[var(--yh-text-muted)]"
                >
                  <span>{name}</span>
                  <input
                    value={values[name] ?? ""}
                    onChange={(event) =>
                      setValues((prev) => ({ ...prev, [name]: event.target.value }))
                    }
                    placeholder={name}
                    className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
                  />
                </label>
              ))}
            </div>
          </div>
        ) : null}

        <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3">
          {kind === "image" ? (
            imageError ? (
              <p className="flex items-center gap-2 text-xs text-red-400">
                <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Gambar contoh gagal dimuat. Coba buat ulang.
              </p>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={imageUrl}
                src={imageUrl}
                alt={`Contoh hasil ${item.title}`}
                loading="lazy"
                onError={() => setImageError(true)}
                className="mx-auto max-h-[48vh] w-auto rounded-[var(--yh-radius-control)]"
              />
            )
          ) : loading ? (
            <p className="flex items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Membuat contoh hasil…
            </p>
          ) : error ? (
            <p className="flex items-center gap-2 text-xs text-red-400">
              <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {error}
            </p>
          ) : (
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--yh-text-primary)]">
              {text}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={regenerate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--yh-btn-primary-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] transition-opacity hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Buat ulang
          </button>
          <button
            type="button"
            onClick={copyPrompt}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? "Tersalin" : "Salin prompt"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={links.chatgpt}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Buka di ChatGPT
          </a>
          <a
            href={links.claude}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Buka di Claude
          </a>
        </div>

        <details className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3">
          <summary className="cursor-pointer text-xs font-medium text-[var(--yh-text-secondary)]">
            Lihat prompt lengkap
          </summary>
          <pre className="mt-2 max-h-52 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[var(--yh-text-secondary)]">
            {item.prompt}
          </pre>
        </details>
      </div>
    </div>
  );
}
