"use client";

import { useState } from "react";
import { Check, Code2, Copy, Download, Eye, Loader2, Play, TriangleAlert } from "lucide-react";

import { buildPreviewDocument, renderCodeToVideo } from "./code-render";

const RATIOS = [
  { id: "9:16", label: "9:16 Vertikal", width: 720, height: 1280 },
  { id: "16:9", label: "16:9 Landscape", width: 1280, height: 720 },
  { id: "1:1", label: "1:1 Persegi", width: 720, height: 720 },
] as const;

const SAMPLE_CODE = `var DURATION = 6;

function render(ctx, t, w, h) {
  // Latar gradasi
  var g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#050510");
  g.addColorStop(1, "#1b1035");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Bintang berkedip
  for (var i = 0; i < 80; i += 1) {
    var x = (i * 97) % w;
    var y = (i * 61) % Math.floor(h * 0.75);
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Judul naik perlahan
  var p = t / DURATION;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold " + Math.round(w * 0.07) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VidMaker", w / 2, h * 0.5 + p * h * 0.05);

  // Bar progres
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(w * 0.15, h * 0.8, w * 0.7, 6);
  ctx.fillStyle = "#7c5cff";
  ctx.fillRect(w * 0.15, h * 0.8, w * 0.7 * p, 6);
}`;

const WAVE_CODE = `var DURATION = 6;

function render(ctx, t, w, h) {
  var g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#0b1220");
  g.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (var row = 0; row < 4; row += 1) {
    ctx.beginPath();
    for (var x = 0; x <= w; x += 8) {
      var y = h * (0.45 + row * 0.12) + Math.sin((x / w) * 8 + t * 1.5 + row) * h * 0.04;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
    ctx.lineWidth = 2 + row;
    ctx.stroke();
  }

  ctx.fillStyle = "#e0f2fe";
  ctx.font = "bold " + Math.round(w * 0.06) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Gelombang", w / 2, h * 0.18);
}`;

const BAR_CODE = `var DURATION = 5;

function render(ctx, t, w, h) {
  var p = Math.min(1, t / (DURATION * 0.8));
  ctx.fillStyle = "#0f0f1a";
  ctx.fillRect(0, 0, w, h);

  var values = [0.35, 0.62, 0.48, 0.86, 0.71, 0.94];
  var gap = w * 0.04;
  var barWidth = (w * 0.8 - gap * (values.length - 1)) / values.length;
  var base = h * 0.82;

  for (var i = 0; i < values.length; i += 1) {
    var grow = Math.min(1, p * 1.4 - i * 0.08);
    var barHeight = values[i] * h * 0.5 * Math.max(0, grow);
    var x = w * 0.1 + i * (barWidth + gap);
    ctx.fillStyle = "hsl(" + (200 + i * 22) + ", 80%, 60%)";
    ctx.fillRect(x, base - barHeight, barWidth, barHeight);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold " + Math.round(w * 0.055) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Pertumbuhan", w / 2, h * 0.16);
}`;

const TEMPLATES = [
  { id: "bintang", label: "Bintang & judul", code: SAMPLE_CODE },
  { id: "gelombang", label: "Gelombang gradien", code: WAVE_CODE },
  { id: "grafik", label: "Grafik batang", code: BAR_CODE },
] as const;

const CLAUDE_PROMPT = `Tolong buatkan animasi video dalam satu file HTML+JavaScript (tanpa library, tanpa gambar eksternal) untuk dirender oleh VidMaker.

Aturan wajib:
- Kanvas 2D sudah disediakan dengan id "c". Jangan membuat elemen lain.
- Definisikan \`var DURATION = <detik>;\` (5-20 detik).
- Definisikan \`function render(ctx, t, w, h)\` yang menggambar satu frame. t = waktu (detik) dari 0 sampai DURATION. Harus deterministik (tanpa Math.random atau waktu nyata).
- Semua warna, bentuk, teks, dan animasi digambar lewat ctx.
- Jangan memakai requestAnimationFrame atau setInterval.

Tema video: <TULIS TEMA DI SINI>
Kembalikan hanya kode di dalam satu blok kode.`;

export default function VidMaker() {
  const [code, setCode] = useState(SAMPLE_CODE);
  const [ratioId, setRatioId] = useState<string>(RATIOS[0].id);
  const [fps, setFps] = useState<number>(30);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState("yashub-vidmaker.webm");
  const [copied, setCopied] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

  const ratio = RATIOS.find((item) => item.id === ratioId) ?? RATIOS[0];

  const generate = async () => {
    if (!code.trim()) {
      setError("Tempel kode animasi terlebih dahulu.");
      return;
    }
    setError(null);
    setVideoUrl(null);
    setBusy(true);
    setStatus("Menjalankan kode…");
    try {
      const blob = await renderCodeToVideo({
        code,
        width: ratio.width,
        height: ratio.height,
        fps,
        onStatus: setStatus,
      });
      setVideoName(
        `yashub-vidmaker-kode-${Date.now()}.${(blob.type || "").includes("mp4") ? "mp4" : "webm"}`
      );
      setVideoUrl(URL.createObjectURL(blob));
      setStatus("Video selesai direkam.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal merender kode.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const showPreview = () => {
    if (!code.trim()) {
      setError("Tempel kode animasi terlebih dahulu.");
      return;
    }
    setError(null);
    setPreviewDoc(buildPreviewDocument(code, ratio.width, ratio.height));
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CLAUDE_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Clipboard tidak tersedia. Salin prompt secara manual.");
    }
  };

  const fieldClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";
  const labelClass = "mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[var(--yh-text-primary)]">VidMaker</h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Tempel kode animasi HTML/Canvas (hasil Claude atau AI lain), lalu VidMaker merendernya
          menjadi video yang bisa diunduh — gratis, langsung di browser.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="vid-code" className={labelClass}>
                Kode animasi (HTML/Canvas) *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => setCode(template.code)}
                    className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                  >
                    {template.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="vid-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              rows={14}
              spellCheck={false}
              className={`${fieldClass} font-mono text-xs`}
            />
            <p className="mt-1.5 text-xs text-[var(--yh-text-muted)]">
              Wajib: <code>var DURATION = detik;</code> dan{" "}
              <code>function render(ctx, t, w, h)</code>. Kanvas 2D tersedia di variabel
              <code> ctx</code>, tanpa library eksternal. Artifact HTML lengkap yang punya
              <code> &lt;canvas&gt;</code> sendiri juga bisa ditempel — animasinya direkam
              real-time selama <code>DURATION</code> detik.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vid-ratio" className={labelClass}>
                Rasio
              </label>
              <select
                id="vid-ratio"
                value={ratioId}
                onChange={(event) => setRatioId(event.target.value)}
                className={fieldClass}
              >
                {RATIOS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vid-fps" className={labelClass}>
                FPS
              </label>
              <select
                id="vid-fps"
                value={fps}
                onChange={(event) => setFps(Number(event.target.value))}
                className={fieldClass}
              >
                {[24, 30, 60].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={generate}
              disabled={busy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Code2 className="h-4 w-4" aria-hidden="true" />
              )}
              {busy ? "Merender video…" : "Render jadi video"}
            </button>
            <button
              type="button"
              onClick={showPreview}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2.5 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Pratinjau
            </button>
          </div>

          {status ? (
            <p className="text-xs text-[var(--yh-text-secondary)]">{status}</p>
          ) : null}
          {error ? (
            <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          {previewDoc ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--yh-text-primary)]">
                Pratinjau animasi (loop, tidak direkam)
              </p>
              <iframe
                title="Pratinjau animasi"
                srcDoc={previewDoc}
                sandbox="allow-scripts"
                className="w-full rounded-2xl border border-[var(--yh-border-surface)] bg-black"
                style={{ aspectRatio: `${ratio.width} / ${ratio.height}` }}
              />
            </div>
          ) : null}

          <div className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--yh-text-primary)]">
                Prompt untuk Claude / AI lain
              </p>
              <button
                type="button"
                onClick={copyPrompt}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
              >
                {copied ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                {copied ? "Tersalin" : "Salin prompt"}
              </button>
            </div>
            <pre className="max-h-52 overflow-auto whitespace-pre-wrap text-[11px] leading-relaxed text-[var(--yh-text-secondary)]">
              {CLAUDE_PROMPT}
            </pre>
          </div>

          {videoUrl ? (
            <div className="space-y-3">
              <video
                src={videoUrl}
                controls
                playsInline
                className="w-full rounded-2xl border border-[var(--yh-border-surface)] bg-black"
              />
              <a
                href={videoUrl}
                download={videoName}
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] px-4 py-2 text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:bg-[var(--yh-accent-soft)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Unduh video
              </a>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-dashed border-[var(--yh-border-surface)] p-4 text-xs text-[var(--yh-text-muted)]">
              <Play className="h-4 w-4" aria-hidden="true" />
              Tempel kode hasil Claude lalu tekan Render jadi video.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
