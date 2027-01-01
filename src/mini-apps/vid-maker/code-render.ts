/**
 * Menjalankan kode animasi (gaya "Claude" / artifact) di iframe terisolasi
 * lalu merekam kanvasnya menjadi video memakai MediaRecorder.
 */

export interface CodeRenderOptions {
  code: string;
  width: number;
  height: number;
  fps: number;
  onStatus?: (message: string) => void;
}

interface ArtifactWindow extends Window {
  DURATION?: number;
  render?: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void;
}

const MAX_DURATION_SECONDS = 60;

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
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export async function renderCodeToVideo(options: CodeRenderOptions): Promise<Blob> {
  const { code, width, height, fps, onStatus } = options;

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

  try {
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
    const ctx = canvas?.getContext("2d") ?? null;
    if (!canvas || !ctx) throw new Error("Kanvas tidak ditemukan di kode.");
    if (!render && !isFullDocument(code)) {
      throw new Error("Kode harus mendefinisikan function render(ctx, t, w, h).");
    }

    const rawDuration = Number(win.DURATION);
    const duration =
      Number.isFinite(rawDuration) && rawDuration > 0
        ? Math.min(MAX_DURATION_SECONDS, rawDuration)
        : 5;

    onStatus?.(`Merekam ${duration} detik…`);
    const stream = canvas.captureStream(fps);
    const mimeType = chooseMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const finished = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    });

    recorder.start(100);
    const totalMs = duration * 1000;
    const started = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = performance.now() - started;
        if (elapsed >= totalMs) {
          resolve();
          return;
        }
        try {
          render?.(ctx, elapsed / 1000, width, height);
        } catch (error) {
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, width, height);
          console.error("render() gagal", error);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    recorder.stop();
    return await finished;
  } finally {
    frame.remove();
  }
}
