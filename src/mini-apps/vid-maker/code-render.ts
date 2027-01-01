/**
 * Menjalankan kode animasi (gaya "Claude" / artifact) di iframe terisolasi
 * lalu merekam kanvasnya menjadi video memakai MediaRecorder.
 * Mendukung beberapa adegan berurutan, musik latar, dan subtitle.
 */

export interface RenderVideoOptions {
  scenes: string[];
  width: number;
  height: number;
  fps: number;
  music?: File | null;
  subtitles?: string[];
  onStatus?: (message: string) => void;
}

interface ArtifactWindow extends Window {
  DURATION?: number;
  render?: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void;
}

const MAX_DURATION_SECONDS = 60;
const MAX_TOTAL_SECONDS = 120;

/** Artifact HTML lengkap (mis. hasil Claude) dipakai apa adanya. */
function isFullDocument(code: string): boolean {
  return /<canvas/i.test(code) || /<html[\s>]/i.test(code) || /<body[\s>]/i.test(code);
}

function buildDocument(code: string, width: number, height: number): string {
  if (isFullDocument(code)) {
    const hasDoc = /<html[\s>]/i.test(code);
    return hasDoc
      ? code
      : `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000">${code}</body></html>`;
  }
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#000;overflow:hidden}canvas{display:block}</style></head>
<body>
<canvas id="c" width="${width}" height="${height}"></canvas>
<script>
window.addEventListener("error", function (event) {
  window.__artifactError = String(event.message || event.error || "Kesalahan kode");
});
try {
${code}
} catch (error) {
  window.__artifactError = String(error && error.message ? error.message : error);
}
</script>
</body>
</html>`;
}

/**
 * Dokumen HTML untuk pratinjau langsung di layar: kode dijalankan di iframe
 * yang sama seperti saat render, tetapi fungsinya dipanggil loop terus-menerus
 * agar animasi terlihat (tanpa merekam apa pun).
 */
export function buildPreviewDocument(code: string, width: number, height: number): string {
  if (isFullDocument(code)) return buildDocument(code, width, height);
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#000;overflow:hidden}canvas{display:block;width:100%;height:100%}</style></head>
<body>
<canvas id="c" width="${width}" height="${height}"></canvas>
<script>
window.addEventListener("error", function (event) {
  window.__artifactError = String(event.message || event.error || "Kesalahan kode");
});
try {
${code}
} catch (error) {
  window.__artifactError = String(error && error.message ? error.message : error);
}
(function startPreview() {
  var canvas = document.getElementById("c");
  var ctx = canvas && canvas.getContext("2d");
  var duration = Number(window.DURATION) > 0 ? Number(window.DURATION) : 5;
  var started = performance.now();
  function frame() {
    if (ctx && typeof window.render === "function") {
      try {
        window.render(ctx, ((performance.now() - started) / 1000) % duration, canvas.width, canvas.height);
      } catch (error) {
        window.__artifactError = String(error && error.message ? error.message : error);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
</script>
</body>
</html>`;
}

function chooseMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

interface MountedScene {
  frame: HTMLIFrameElement;
  canvas: HTMLCanvasElement;
  render: ((ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void) | null;
  duration: number;
}

async function mountScene(code: string, width: number, height: number): Promise<MountedScene> {
  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.left = "-10000px";
  frame.style.top = "0";
  frame.style.width = `${width}px`;
  frame.style.height = `${height}px`;
  frame.setAttribute("aria-hidden", "true");
  frame.setAttribute("tabindex", "-1");

  const loaded = new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Kode tidak selesai dimuat.")), 8000);
    frame.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
  });

  frame.srcdoc = buildDocument(code, width, height);
  document.body.appendChild(frame);
  await loaded;

  const win = frame.contentWindow as ArtifactWindow | null;
  const doc = frame.contentDocument;
  if (!win || !doc) throw new Error("Iframe kode tidak dapat diakses.");

  const artifactError = (win as unknown as { __artifactError?: string }).__artifactError;
  if (artifactError) throw new Error(artifactError);

  const render = typeof win.render === "function" ? win.render.bind(win) : null;
  const canvas =
    (doc.getElementById("c") as HTMLCanvasElement | null) ??
    (doc.querySelector("canvas") as HTMLCanvasElement | null);
  if (!canvas) throw new Error("Kanvas tidak ditemukan di kode.");
  if (!render && !isFullDocument(code)) {
    throw new Error("Kode harus mendefinisikan function render(ctx, t, w, h).");
  }

  const rawDuration = Number(win.DURATION);
  const duration =
    Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.min(MAX_DURATION_SECONDS, rawDuration)
      : 5;

  return { frame, canvas, render, duration };
}

function drawSubtitles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  lines: string[],
  total: number
) {
  if (lines.length === 0 || total <= 0) return;
  const slot = total / lines.length;
  const index = Math.min(lines.length - 1, Math.floor(time / slot));
  const text = lines[index]?.trim();
  if (!text) return;

  const fontSize = Math.round(width * 0.045);
  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, fontSize * 0.12);
  ctx.strokeStyle = "rgba(0,0,0,0.85)";
  ctx.fillStyle = "#ffffff";

  // Bungkus teks agar muat di 86% lebar video.
  const maxWidth = width * 0.86;
  const words = text.split(/\s+/);
  const rows: string[] = [];
  let current = "";
  for (const word of words) {
    const attempt = current ? `${current} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && current) {
      rows.push(current);
      current = word;
    } else {
      current = attempt;
    }
  }
  if (current) rows.push(current);

  const lineHeight = fontSize * 1.25;
  const startY = height * 0.9 - (rows.length - 1) * lineHeight;
  rows.forEach((row, rowIndex) => {
    const y = startY + rowIndex * lineHeight;
    ctx.strokeText(row, width / 2, y);
    ctx.fillText(row, width / 2, y);
  });
  ctx.restore();
}

export async function renderScenesToVideo(options: RenderVideoOptions): Promise<Blob> {
  const { scenes, width, height, fps, music, subtitles, onStatus } = options;
  if (scenes.length === 0) throw new Error("Tambahkan minimal satu adegan.");

  const mounted: MountedScene[] = [];
  try {
    onStatus?.("Menyiapkan adegan…");
    for (const code of scenes) {
      mounted.push(await mountScene(code, width, height));
    }

    const durations = mounted.map((scene) => scene.duration);
    const total = Math.min(
      MAX_TOTAL_SECONDS,
      durations.reduce((sum, value) => sum + value, 0)
    );

    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const outCtx = out.getContext("2d");
    if (!outCtx) throw new Error("Canvas 2D tidak tersedia.");
    outCtx.fillStyle = "#000";
    outCtx.fillRect(0, 0, width, height);

    const stream = out.captureStream(fps);

    let audioCtx: AudioContext | null = null;
    let audioSource: AudioBufferSourceNode | null = null;
    if (music) {
      try {
        audioCtx = new AudioContext();
        const buffer = await audioCtx.decodeAudioData(await music.arrayBuffer());
        const destination = audioCtx.createMediaStreamDestination();
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = buffer;
        audioSource.loop = true;
        audioSource.connect(destination);
        destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
        await audioCtx.resume();
      } catch {
        audioCtx = null;
        audioSource = null;
      }
    }

    const mimeType = chooseMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const finished = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    });

    onStatus?.(`Merekam ${total.toFixed(1)} detik…`);
    recorder.start(100);
    audioSource?.start();
    const recordStart = performance.now();
    const subtitleLines = (subtitles ?? []).map((line) => line.trim()).filter(Boolean);

    let sceneStart = 0;
    for (let index = 0; index < mounted.length; index += 1) {
      const scene = mounted[index];
      const sceneDuration = Math.max(0, Math.min(scene.duration, total - sceneStart));
      if (sceneDuration <= 0) break;
      const ctx = scene.canvas.getContext("2d");
      await new Promise<void>((resolve) => {
        const started = performance.now();
        const tick = () => {
          const elapsed = (performance.now() - recordStart) / 1000;
          const local = (performance.now() - started) / 1000;
          if (local >= sceneDuration || elapsed >= total) {
            resolve();
            return;
          }
          try {
            scene.render?.(ctx as CanvasRenderingContext2D, local, width, height);
          } catch (error) {
            console.error("render() gagal", error);
          }
          try {
            outCtx.drawImage(scene.canvas, 0, 0, width, height);
          } catch (error) {
            console.error("drawImage gagal", error);
          }
          drawSubtitles(outCtx, width, height, elapsed, subtitleLines, total);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      sceneStart += sceneDuration;
    }

    recorder.stop();
    try {
      audioSource?.stop();
      await audioCtx?.close();
    } catch {
      // Abaikan kesalahan penutupan audio.
    }
    return await finished;
  } finally {
    mounted.forEach((scene) => scene.frame.remove());
  }
}

export interface CodeRenderOptions {
  code: string;
  width: number;
  height: number;
  fps: number;
  onStatus?: (message: string) => void;
}

/** Kompatibilitas: satu adegan tanpa musik/subtitle. */
export async function renderCodeToVideo(options: CodeRenderOptions): Promise<Blob> {
  return renderScenesToVideo({
    scenes: [options.code],
    width: options.width,
    height: options.height,
    fps: options.fps,
    onStatus: options.onStatus,
  });
}
