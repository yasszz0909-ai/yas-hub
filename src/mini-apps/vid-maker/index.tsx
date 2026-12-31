"use client";

import { useMemo, useRef, useState } from "react";
import { Clapperboard, Download, Loader2, Play, TriangleAlert } from "lucide-react";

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

      setStatus("Merangkai video…");
      const stream = canvas.captureStream(fps);
      const candidates = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ];
      const mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      const finished = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
      });

      recorder.start(100);
      const totalMs = scenes.length * seconds * 1000;
      const started = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () => {
          const elapsed = performance.now() - started;
          if (elapsed >= totalMs) {
            resolve();
            return;
          }
          const sceneIndex = Math.min(scenes.length - 1, Math.floor(elapsed / (seconds * 1000)));
          const local = (elapsed - sceneIndex * seconds * 1000) / (seconds * 1000);
          drawFrame(context, images[sceneIndex], ratio.width, ratio.height, local, scenes[sceneIndex]);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      recorder.stop();
      const blob = await finished;
      setVideoType(blob.type || "video/webm");
      setVideoUrl(URL.createObjectURL(blob));
      setStatus(`Video selesai (${scenes.length} adegan, ${Math.round(scenes.length * seconds)} detik).`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuat video.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const fieldClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";
  const labelClass = "mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]";
  const extension = videoType.includes("mp4") ? "mp4" : "webm";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-[var(--yh-text-primary)]">VidMaker</h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Tulis naskah (satu baris = satu adegan). Setiap adegan dibuat menjadi gambar lalu
          dianimasikan menjadi video pendek langsung di browser — tanpa server render berbayar.
        </p>
      </div>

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
    </div>
  );
}
