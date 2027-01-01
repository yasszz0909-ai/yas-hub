"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Loader2,
  Music,
  Plus,
  Trash2,
  TriangleAlert,
  Type,
  X,
} from "lucide-react";

import { buildPreviewDocument, renderScenesToVideo } from "./code-render";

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

const PULSE_CODE = `var DURATION = 4;

function render(ctx, t, w, h) {
  ctx.fillStyle = "#140a1f";
  ctx.fillRect(0, 0, w, h);
  var cx = w / 2;
  var cy = h / 2;
  var max = Math.min(w, h) * 0.42;

  for (var i = 0; i < 5; i += 1) {
    var phase = (t * 0.6 + i / 5) % 1;
    var radius = max * phase;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(168, 85, 247, " + (1 - phase).toFixed(2) + ")";
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, max * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = "#c084fc";
  ctx.fill();
}`;

const TEMPLATES = [
  { id: "bintang", label: "Bintang & judul", code: SAMPLE_CODE },
  { id: "gelombang", label: "Gelombang gradien", code: WAVE_CODE },
  { id: "grafik", label: "Grafik batang", code: BAR_CODE },
  { id: "denyut", label: "Denyut ungu", code: PULSE_CODE },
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

interface Scene {
  id: string;
  code: string;
}

const MY_TEMPLATES_KEY = "yashub:vidmaker:templates";

interface SavedTemplate {
  id: string;
  label: string;
  code: string;
}

function encodeTemplate(code: string): string {
  try {
    return btoa(encodeURIComponent(code))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  } catch {
    return "";
  }
}

function decodeTemplate(value: string): string | null {
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padding = base64.length % 4 ? "=".repeat(4 - (base64.length % 4)) : "";
    return decodeURIComponent(atob(base64 + padding));
  } catch {
    return null;
  }
}

let sceneCounter = 0;
function nextSceneId() {
  sceneCounter += 1;
  return `scene-${Date.now()}-${sceneCounter}`;
}

export default function VidMaker() {
  const [scenes, setScenes] = useState<Scene[]>([{ id: "scene-1", code: SAMPLE_CODE }]);
  const [activeId, setActiveId] = useState("scene-1");
  const [ratioId, setRatioId] = useState<string>(RATIOS[0].id);
  const [fps, setFps] = useState<number>(30);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState("yashub-vidmaker.webm");
  const [copied, setCopied] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);
  const [music, setMusic] = useState<File | null>(null);
  const [subtitles, setSubtitles] = useState("");
  const [myTemplates, setMyTemplates] = useState<SavedTemplate[]>([]);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(MY_TEMPLATES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setMyTemplates(
            (parsed as SavedTemplate[])
              .filter(
                (item) =>
                  item &&
                  typeof item.id === "string" &&
                  typeof item.label === "string" &&
                  typeof item.code === "string",
              )
              .slice(0, 20),
          );
        }
      }
    } catch {
      // localStorage tidak tersedia
    }
    const shared = new URLSearchParams(window.location.search).get("t");
    if (shared) {
      const code = decodeTemplate(shared);
      if (code) {
        const id = nextSceneId();
        setScenes([{ id, code }]);
        setActiveId(id);
        setShareNotice("Template dari tautan dimuat.");
      }
    }
  }, []);
  const musicInputRef = useRef<HTMLInputElement | null>(null);

  const ratio = RATIOS.find((item) => item.id === ratioId) ?? RATIOS[0];
  const activeScene = scenes.find((scene) => scene.id === activeId) ?? scenes[0];
  const activeCode = activeScene?.code ?? "";

  const setActiveCode = (value: string) => {
    setScenes((previous) =>
      previous.map((scene) => (scene.id === activeScene?.id ? { ...scene, code: value } : scene))
    );
  };

  const saveMyTemplate = () => {
    const label = window.prompt("Nama template", "Template saya");
    if (!label || !label.trim()) return;
    const next: SavedTemplate[] = [
      { id: `t-${Date.now()}`, label: label.trim().slice(0, 40), code: activeCode },
      ...myTemplates,
    ].slice(0, 20);
    setMyTemplates(next);
    try {
      window.localStorage.setItem(MY_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // localStorage tidak tersedia
    }
    setShareNotice("Template disimpan di perangkat ini.");
  };

  const removeMyTemplate = (id: string) => {
    const next = myTemplates.filter((item) => item.id !== id);
    setMyTemplates(next);
    try {
      window.localStorage.setItem(MY_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // abaikan
    }
  };

  const shareTemplate = async () => {
    const encoded = encodeTemplate(activeCode);
    if (!encoded) {
      setShareNotice("Kode tidak bisa dibagikan.");
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}?t=${encoded}`;
    if (url.length > 7000) {
      setShareNotice("Kode terlalu panjang untuk tautan.");
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareNotice("Tautan template disalin.");
    } catch {
      setShareNotice("Gagal menyalin tautan.");
    }
  };

  const addScene = (copyOfActive: boolean) => {
    const source = activeScene;
    const scene: Scene = {
      id: nextSceneId(),
      code: copyOfActive && source ? source.code : SAMPLE_CODE,
    };
    setScenes((previous) => {
      const index = previous.findIndex((item) => item.id === scene.id);
      if (index >= 0) return previous;
      const currentIndex = source
        ? previous.findIndex((item) => item.id === source.id)
        : previous.length - 1;
      const next = [...previous];
      next.splice(currentIndex + 1, 0, scene);
      return next;
    });
    setActiveId(scene.id);
  };

  const removeScene = (id: string) => {
    setScenes((previous) => {
      if (previous.length <= 1) return previous;
      const index = previous.findIndex((item) => item.id === id);
      if (index < 0) return previous;
      const next = previous.filter((item) => item.id !== id);
      if (id === activeId) {
        const fallback = next[Math.max(0, index - 1)] ?? next[0];
        if (fallback) setActiveId(fallback.id);
      }
      return next;
    });
  };

  const moveScene = (id: string, direction: -1 | 1) => {
    setScenes((previous) => {
      const index = previous.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= previous.length) return previous;
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const generate = async () => {
    if (scenes.some((scene) => !scene.code.trim())) {
      setError("Setiap adegan harus berisi kode animasi.");
      return;
    }
    setError(null);
    setVideoUrl(null);
    setBusy(true);
    setStatus("Menjalankan kode…");
    try {
      const blob = await renderScenesToVideo({
        scenes: scenes.map((scene) => scene.code),
        width: ratio.width,
        height: ratio.height,
        fps,
        music,
        subtitles: subtitles.split("\n"),
        onStatus: setStatus,
      });
      setVideoName(
        `yashub-vidmaker-${scenes.length}-adegan-${Date.now()}.${(blob.type || "").includes("mp4") ? "mp4" : "webm"}`
      );
      setVideoUrl(URL.createObjectURL(blob));
      setStatus(`Video selesai direkam (${scenes.length} adegan).`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal merender kode.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const showPreview = () => {
    if (!activeCode.trim()) {
      setError("Tempel kode animasi terlebih dahulu.");
      return;
    }
    setError(null);
    setPreviewDoc(buildPreviewDocument(activeCode, ratio.width, ratio.height));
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
          Tempel kode animasi HTML/Canvas (hasil Claude atau AI lain), susun beberapa adegan,
          tambah musik & subtitle, lalu VidMaker merendernya menjadi video — gratis, di browser.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Adegan (urutan diputar atas ke bawah)</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => addScene(false)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Adegan
                </button>
                <button
                  type="button"
                  onClick={() => addScene(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Duplikat
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {scenes.map((scene, index) => {
                const isActive = scene.id === activeScene?.id;
                return (
                  <span
                    key={scene.id}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      isActive
                        ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                        : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)]"
                    }`}
                  >
                    <button type="button" onClick={() => setActiveId(scene.id)}>
                      Adegan {index + 1}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveScene(scene.id, -1)}
                      aria-label="Pindah adegan ke atas"
                      className="opacity-60 hover:opacity-100"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveScene(scene.id, 1)}
                      aria-label="Pindah adegan ke bawah"
                      className="opacity-60 hover:opacity-100"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                    {scenes.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeScene(scene.id)}
                        aria-label="Hapus adegan"
                        className="opacity-60 hover:text-red-400 hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </span>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="vid-code" className={labelClass}>
                Kode animasi adegan aktif *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => setActiveCode(template.code)}
                    className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                  >
                    {template.label}
                  </button>
                ))}
                {myTemplates.map((template) => (
                  <span
                    key={template.id}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] text-[var(--yh-text-secondary)]"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCode(template.code)}
                      className="hover:text-[var(--yh-accent-text)]"
                    >
                      {template.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeMyTemplate(template.id)}
                      aria-label={`Hapus template ${template.label}`}
                      className="opacity-60 hover:text-red-400"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={saveMyTemplate}
                  className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  Simpan template
                </button>
                <button
                  type="button"
                  onClick={() => void shareTemplate()}
                  className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                >
                  Bagikan tautan
                </button>
              </div>
            </div>
            <textarea
              id="vid-code"
              value={activeCode}
              onChange={(event) => setActiveCode(event.target.value)}
              rows={14}
              spellCheck={false}
              className={`${fieldClass} font-mono text-xs`}
            />
            <p className="mt-1.5 text-xs text-[var(--yh-text-muted)]">
              Wajib: <code>var DURATION = detik;</code> dan{" "}
              <code>function render(ctx, t, w, h)</code>. Kanvas 2D tersedia di variabel
              <code> ctx</code>, tanpa library eksternal. Artifact HTML lengkap yang punya
              <code> &lt;canvas&gt;</code> sendiri juga bisa ditempel.
            </p>
            {shareNotice ? (
              <p role="status" className="mt-1.5 text-xs text-[var(--yh-accent-text)]">
                {shareNotice}
              </p>
            ) : null}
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

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="vid-music" className={labelClass}>
                Musik latar (opsional)
              </label>
              {music ? (
                <button
                  type="button"
                  onClick={() => {
                    setMusic(null);
                    if (musicInputRef.current) musicInputRef.current.value = "";
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-secondary)] hover:border-red-400 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Hapus
                </button>
              ) : null}
            </div>
            <input
              ref={musicInputRef}
              id="vid-music"
              type="file"
              accept="audio/*"
              onChange={(event) => setMusic(event.target.files?.[0] ?? null)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-xs text-[var(--yh-text-secondary)]"
            />
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--yh-text-muted)]">
              <Music className="h-3 w-3" aria-hidden="true" />
              {music
                ? `Terpasang: ${music.name}`
                : "File audio dari perangkatmu; diputar berulang selama video."}
            </p>
          </div>

          <div>
            <label htmlFor="vid-subtitles" className={labelClass}>
              Subtitle (opsional, satu baris per potongan)
            </label>
            <textarea
              id="vid-subtitles"
              value={subtitles}
              onChange={(event) => setSubtitles(event.target.value)}
              rows={3}
              placeholder={"Baris pertama\nBaris kedua\nBaris ketiga"}
              className={fieldClass}
            />
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--yh-text-muted)]">
              <Type className="h-3 w-3" aria-hidden="true" />
              Baris dibagi rata sepanjang durasi total video.
            </p>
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
              Pratinjau adegan aktif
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
              <Eye className="h-4 w-4" aria-hidden="true" />
              Tempel kode, susun adegan, lalu tekan Render jadi video.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
