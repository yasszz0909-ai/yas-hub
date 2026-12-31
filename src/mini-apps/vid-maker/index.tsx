"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Clapperboard, Code2, Copy, Download, Loader2, Play, TriangleAlert } from "lucide-react";

import { renderCodeToVideo } from "./code-render";

const RATIOS = [
  { id: "9:16", label: "9:16 Vertikal", width: 720, height: 1280 },
  { id: "16:9", label: "16:9 Landscape", width: 1280, height: 720 },
  { id: "1:1", label: "1:1 Persegi", width: 720, height: 720 },
] as const;

const STYLES = [
  "cinematic",
  "anime",
  "3d render",
  "realistic",
  "watercolor",
  "cyberpunk",
] as const;

const MAX_SCENES = 8;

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

const CLAUDE_PROMPT = `Tolong buatkan animasi video dalam satu file HTML+JavaScript (tanpa library, tanpa gambar eksternal) untuk dirender oleh VidMaker.

Aturan wajib:
- Kanvas 2D sudah disediakan dengan id "c". Jangan membuat elemen lain.
- Definisikan \`var DURATION = <detik>;\` (5-20 detik).
- Definisikan \`function render(ctx, t, w, h)\` yang menggambar satu frame. t = waktu (detik) dari 0 sampai DURATION. Harus deterministik (tanpa Math.random atau waktu nyata).
- Semua warna, bentuk, teks, dan animasi digambar lewat ctx.
- Jangan memakai requestAnimationFrame atau setInterval.

Tema video: <TULIS TEMA DI SINI>
Kembalikan hanya kode di dalam satu blok kode.`;

function splitScenes(input: string): string[] {
  return input
    .split(/\n+/)
    .map((line) => line.replace(/^\s*[-*•\d.)]+\s*/, "").trim())
    .filter(Boolean)
    .slice(0, MAX_SCENES);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  progress: number,
  caption: string
) {
  const zoom = 1.06 + progress * 0.1;
  const drawWidth = width * zoom;
  const drawHeight = height * zoom;
  const offsetX = (width - drawWidth) / 2 + Math.sin(progress * Math.PI) * width * 0.02;
  const offsetY = (height - drawHeight) / 2;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  try {
    ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  } catch {
    // Gambar gagal dimuat; latar hitam tetap tampil.
  }

  // Pudar masuk/keluar di setiap adegan.
  if (progress < 0.08) {
    ctx.fillStyle = `rgba(0,0,0,${1 - progress / 0.08})`;
    ctx.fillRect(0, 0, width, height);
  } else if (progress > 0.92) {
    ctx.fillStyle = `rgba(0,0,0,${(progress - 0.92) / 0.08})`;
    ctx.fillRect(0, 0, width, height);
  }

  if (caption) {
    const fontSize = Math.round(width * 0.045);
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const lines = wrapText(ctx, caption, width * 0.86);
    const lineHeight = fontSize * 1.3;
    const baseY = height - Math.round(height * 0.06);
    const gradient = ctx.createLinearGradient(0, height - lineHeight * (lines.length + 2), 0, height);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, height - lineHeight * (lines.length + 2), width, lineHeight * (lines.length + 2));
    ctx.fillStyle = "#fff";
    lines.forEach((line, index) => {
      const y = baseY - (lines.length - 1 - index) * lineHeight;
      ctx.fillText(line, width / 2, y);
    });
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Gambar adegan gagal dimuat."));
    image.src = url;
  });
}

export default function VidMaker() {
  const [mode, setMode] = useState<"story" | "code">("story");
  const [scenesText, setScenesText] = useState("");
  const [style, setStyle] = useState<string>(STYLES[0]);
  const [ratioId, setRatioId] = useState<string>(RATIOS[0].id);
  const [seconds, setSeconds] = useState<number>(3);
  const [fps, setFps] = useState<number>(30);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoType, setVideoType] = useState<string>("video/webm");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [code, setCode] = useState(SAMPLE_CODE);
  const [narration, setNarration] = useState(true);
  const [ttsLang, setTtsLang] = useState("id");
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeStatus, setCodeStatus] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeVideoUrl, setCodeVideoUrl] = useState<string | null>(null);
  const [codeVideoType, setCodeVideoType] = useState<string>("video/webm");
  const [copied, setCopied] = useState(false);

  const sceneCount = useMemo(() => splitScenes(scenesText).length, [scenesText]);
  const ratio = RATIOS.find((item) => item.id === ratioId) ?? RATIOS[0];

  const generate = async () => {
    const scenes = splitScenes(scenesText);
    if (scenes.length === 0) {
      setError("Tulis minimal satu adegan. Satu baris = satu adegan.");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    setError(null);
    setVideoUrl(null);
    setBusy(true);
    try {
      canvas.width = ratio.width;
      canvas.height = ratio.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas 2D tidak tersedia di browser ini.");

      const images: HTMLImageElement[] = [];
      for (let index = 0; index < scenes.length; index += 1) {
        setStatus(`Membuat gambar adegan ${index + 1}/${scenes.length}…`);
        const prompt = `${scenes[index]}, ${style} style`;
        const url =
          `/api/vid-maker/image?prompt=${encodeURIComponent(prompt)}` +
          `&width=${ratio.width}&height=${ratio.height}&seed=${Date.now() + index}`;
        images.push(await loadImage(url));
      }

      // Narasi TTS per adegan (gratis, lewat route /api/vid-maker/tts).
      const clips: (AudioBuffer | null)[] = [];
      let audioCtx: AudioContext | null = null;
      if (narration) {
        try {
          const AudioCtor: typeof AudioContext =
            window.AudioContext ??
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtx = new AudioCtor();
          await audioCtx.resume();
          for (let index = 0; index < scenes.length; index += 1) {
            setStatus(`Menyiapkan narasi ${index + 1}/${scenes.length}…`);
            try {
              const response = await fetch(
                `/api/vid-maker/tts?text=${encodeURIComponent(scenes[index])}&lang=${ttsLang}`
              );
              if (!response.ok) throw new Error("TTS gagal");
              const data = await response.arrayBuffer();
              clips.push(await audioCtx.decodeAudioData(data));
            } catch {
              clips.push(null);
            }
          }
        } catch {
          audioCtx = null;
        }
      }

      const durations = scenes.map((_scene, index) => {
        const clip = clips[index];
        return clip ? Math.max(seconds, clip.duration + 0.4) : seconds;
      });
      const totalMs = durations.reduce((sum, value) => sum + value, 0) * 1000;
      const cumulative: number[] = [];
      let running = 0;
      for (const value of durations) {
        cumulative.push(running * 1000);
        running += value;
      }

      setStatus("Merangkai video…");
      const canvasStream = canvas.captureStream(fps);
      let recordStream: MediaStream = canvasStream;
      if (audioCtx && clips.some(Boolean)) {
        const destination = audioCtx.createMediaStreamDestination();
        recordStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...destination.stream.getAudioTracks(),
        ]);
        const baseTime = audioCtx.currentTime + 0.15;
        clips.forEach((clip, index) => {
          if (!clip) return;
          const source = audioCtx.createBufferSource();
          source.buffer = clip;
          source.connect(destination);
          const start = baseTime + cumulative[index] / 1000;
          source.start(start);
          const sceneEnd = baseTime + cumulative[index] / 1000 + durations[index];
          source.stop(Math.min(start + clip.duration, sceneEnd));
        });
      }

      const candidates = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ];
      const mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
      const recorder = new MediaRecorder(recordStream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      const finished = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      });

      recorder.start(100);
      const started = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () => {
          const elapsed = performance.now() - started;
          if (elapsed >= totalMs) {
            resolve();
            return;
          }
          let sceneIndex = scenes.length - 1;
          for (let index = scenes.length - 1; index >= 0; index -= 1) {
            if (elapsed >= cumulative[index]) {
              sceneIndex = index;
              break;
            }
          }
          const local = Math.min(
            1,
            (elapsed - cumulative[sceneIndex]) / (durations[sceneIndex] * 1000)
          );
          drawFrame(context, images[sceneIndex], ratio.width, ratio.height, local, scenes[sceneIndex]);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      recorder.stop();
      const blob = await finished;
      audioCtx?.close();
      setVideoType(blob.type || "video/webm");
      setVideoUrl(URL.createObjectURL(blob));
      const narrated = clips.filter(Boolean).length;
      setStatus(
        `Video selesai (${scenes.length} adegan, ${Math.round(totalMs / 1000)} detik` +
          `${narrated > 0 ? `, narasi ${narrated}/${scenes.length} adegan` : ""}).`
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuat video.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const generateFromCode = async () => {
    if (!code.trim()) {
      setCodeError("Tempel kode animasi terlebih dahulu.");
      return;
    }
    setCodeError(null);
    setCodeVideoUrl(null);
    setCodeBusy(true);
    setCodeStatus("Menjalankan kode…");
    try {
      const blob = await renderCodeToVideo({
        code,
        width: ratio.width,
        height: ratio.height,
        fps,
        onStatus: setCodeStatus,
      });
      setCodeVideoType(blob.type || "video/webm");
      setCodeVideoUrl(URL.createObjectURL(blob));
      setCodeStatus("Video dari kode selesai direkam.");
    } catch (caught) {
      setCodeError(caught instanceof Error ? caught.message : "Gagal merender kode.");
      setCodeStatus("");
    } finally {
      setCodeBusy(false);
    }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CLAUDE_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCodeError("Clipboard tidak tersedia. Salin prompt secara manual.");
    }
  };

  const fieldClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";
  const labelClass = "mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]";
  const extension = mode === "code"
    ? (codeVideoType.includes("mp4") ? "mp4" : "webm")
    : (videoType.includes("mp4") ? "mp4" : "webm");
  const activeVideoUrl = mode === "code" ? codeVideoUrl : videoUrl;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[var(--yh-text-primary)]">VidMaker</h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Buat video langsung di browser: dari naskah adegan (gambar AI + animasi) atau dari kode
          animasi HTML/Canvas (gaya artifact Claude). Gratis, tanpa server render berbayar.
        </p>
      </div>

      <div className="inline-flex rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-1">
        <button
          type="button"
          onClick={() => setMode("story")}
          className={
            mode === "story"
              ? "rounded-full bg-[var(--yh-bg-card)] px-4 py-1.5 text-xs font-semibold text-[var(--yh-text-primary)] shadow-sm"
              : "rounded-full px-4 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)]"
          }
        >
          Naskah → Video
        </button>
        <button
          type="button"
          onClick={() => setMode("code")}
          className={
            mode === "code"
              ? "rounded-full bg-[var(--yh-bg-card)] px-4 py-1.5 text-xs font-semibold text-[var(--yh-text-primary)] shadow-sm"
              : "rounded-full px-4 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)]"
          }
        >
          Kode → Video
        </button>
      </div>

      {mode === "story" ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="vid-scenes" className={labelClass}>
                Naskah / adegan *
              </label>
              <textarea
                id="vid-scenes"
                value={scenesText}
                onChange={(event) => setScenesText(event.target.value)}
                placeholder={
                  "Kereta melaju di tengah hujan malam\nSeorang gadis membuka payung di stasiun\nLampu kota memantul di genangan air"
                }
                rows={7}
                className={fieldClass}
              />
              <p className="mt-1.5 text-xs text-[var(--yh-text-muted)]">
                {sceneCount} adegan terdeteksi (maksimal {MAX_SCENES}).
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="vid-style" className={labelClass}>
                  Gaya visual
                </label>
                <select
                  id="vid-style"
                  value={style}
                  onChange={(event) => setStyle(event.target.value)}
                  className={fieldClass}
                >
                  {STYLES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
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
                <label htmlFor="vid-seconds" className={labelClass}>
                  Detik per adegan
                </label>
                <input
                  id="vid-seconds"
                  type="number"
                  min={1}
                  max={10}
                  step={0.5}
                  value={seconds}
                  onChange={(event) =>
                    setSeconds(Math.min(10, Math.max(1, Number(event.target.value) || 1)))
                  }
                  className={fieldClass}
                />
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

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] px-3 py-2.5">
              <label className="flex items-center gap-2 text-sm text-[var(--yh-text-primary)]">
                <input
                  type="checkbox"
                  checked={narration}
                  onChange={(event) => setNarration(event.target.checked)}
                  className="h-4 w-4 accent-[var(--yh-accent)]"
                />
                Narasi suara (TTS)
              </label>
              <select
                aria-label="Bahasa narasi"
                value={ttsLang}
                onChange={(event) => setTtsLang(event.target.value)}
                disabled={!narration}
                className="rounded-full border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-1.5 text-xs text-[var(--yh-text-primary)] disabled:opacity-50"
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
                <option value="ja">日本語</option>
                <option value="ko">한국어</option>
              </select>
            </div>

            <button
              type="button"
              onClick={generate}
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Clapperboard className="h-4 w-4" aria-hidden="true" />
              )}
              {busy ? "Membuat video…" : "Buat video"}
            </button>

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
            <div className="overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-black">
              <canvas
                ref={canvasRef}
                width={ratio.width}
                height={ratio.height}
                className="h-auto w-full"
                aria-label="Pratinjau video"
              />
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
                  download={`yashub-vidmaker-${Date.now()}.${extension}`}
                  className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] px-4 py-2 text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:bg-[var(--yh-accent-soft)]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Unduh video
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-dashed border-[var(--yh-border-surface)] p-4 text-xs text-[var(--yh-text-muted)]">
                <Play className="h-4 w-4" aria-hidden="true" />
                Hasil video akan tampil di sini setelah proses selesai.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="vid-code" className={labelClass}>
                Kode animasi (HTML/Canvas) *
              </label>
              <textarea
                id="vid-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                rows={12}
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
                <label htmlFor="vid-code-ratio" className={labelClass}>
                  Rasio
                </label>
                <select
                  id="vid-code-ratio"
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
                <label htmlFor="vid-code-fps" className={labelClass}>
                  FPS
                </label>
                <select
                  id="vid-code-fps"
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

            <button
              type="button"
              onClick={generateFromCode}
              disabled={codeBusy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            >
              {codeBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Code2 className="h-4 w-4" aria-hidden="true" />
              )}
              {codeBusy ? "Merender video…" : "Render jadi video"}
            </button>

            {codeStatus ? (
              <p className="text-xs text-[var(--yh-text-secondary)]">{codeStatus}</p>
            ) : null}
            {codeError ? (
              <p className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {codeError}
              </p>
            ) : null}
          </div>

          <div className="space-y-4">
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

            {codeVideoUrl ? (
              <div className="space-y-3">
                <video
                  src={codeVideoUrl}
                  controls
                  playsInline
                  className="w-full rounded-2xl border border-[var(--yh-border-surface)] bg-black"
                />
                <a
                  href={codeVideoUrl}
                  download={`yashub-vidmaker-kode-${Date.now()}.${extension}`}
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
      )}
    </div>
  );
}
