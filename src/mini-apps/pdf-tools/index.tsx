"use client";

import { useState } from "react";
import { Download, FileText, Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";

type Tool =
  | "merge"
  | "split"
  | "rotate"
  | "delete"
  | "extract"
  | "img2pdf"
  | "pdf2img"
  | "watermark"
  | "pagenum"
  | "compress";

const TOOLS: { id: Tool; label: string }[] = [
  { id: "merge", label: "Gabung PDF" },
  { id: "split", label: "Pisah PDF" },
  { id: "rotate", label: "Putar Halaman" },
  { id: "delete", label: "Hapus Halaman" },
  { id: "extract", label: "Ekstrak Halaman" },
  { id: "img2pdf", label: "Gambar ke PDF" },
  { id: "pdf2img", label: "PDF ke Gambar" },
  { id: "watermark", label: "Watermark" },
  { id: "pagenum", label: "Nomor Halaman" },
  { id: "compress", label: "Kompresi Dasar" },
];

function parsePageRanges(input: string, totalPages: number): number[] {
  const result = new Set<number>();
  const parts = input.split(",").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const range = part.split("-").map((x) => x.trim());
    if (range.length === 1) {
      const n = Number(range[0]);
      if (Number.isInteger(n) && n >= 1 && n <= totalPages) result.add(n - 1);
    } else if (range.length === 2) {
      const start = Number(range[0]);
      const end = Number(range[1]);
      if (Number.isInteger(start) && Number.isInteger(end)) {
        for (let i = Math.max(1, start); i <= Math.min(totalPages, end); i += 1) {
          result.add(i - 1);
        }
      }
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

function downloadBytes(bytes: Uint8Array, filename: string, mime = "application/pdf") {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function PdfTools() {
  const [tool, setTool] = useState<Tool>("merge");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [pagesInput, setPagesInput] = useState("");
  const [rotateDeg, setRotateDeg] = useState("90");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [everyN, setEveryN] = useState("1");

  const resetStatus = () => {
    setError(null);
    setMessage(null);
  };

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles(Array.from(list));
    resetStatus();
  };

  const readPdf = async (file: File) => {
    const buf = await file.arrayBuffer();
    return PDFDocument.load(buf);
  };

  const mergePdfs = async () => {
    if (files.length < 2) {
      setError("Pilih minimal 2 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const merged = await PDFDocument.create();
      for (const file of files) {
        const doc = await readPdf(file);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadBytes(bytes, "merged.pdf");
      setMessage("PDF berhasil digabung.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menggabungkan PDF.");
    } finally {
      setBusy(false);
    }
  };

  const splitPdf = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(files[0]);
      const total = doc.getPageCount();
      const indices = parsePageRanges(pagesInput || `1-${total}`, total);
      if (indices.length === 0) {
        setError("Rentang halaman tidak valid.");
        return;
      }
      const part = await PDFDocument.create();
      const pages = await part.copyPages(doc, indices);
      pages.forEach((p) => part.addPage(p));
      const bytes = await part.save();
      downloadBytes(bytes, "split.pdf");
      setMessage(`Berhasil mengekstrak ${indices.length} halaman.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memisah PDF.");
    } finally {
      setBusy(false);
    }
  };

  const rotatePages = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(files[0]);
      const total = doc.getPageCount();
      const indices =
        pagesInput.trim() === "" ? doc.getPageIndices() : parsePageRanges(pagesInput, total);
      const deg = Number(rotateDeg) || 90;
      for (const idx of indices) {
        const page = doc.getPage(idx);
        page.setRotation(degrees((page.getRotation().angle + deg) % 360));
      }
      const bytes = await doc.save();
      downloadBytes(bytes, "rotated.pdf");
      setMessage("Halaman berhasil diputar.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memutar halaman.");
    } finally {
      setBusy(false);
    }
  };

  const deletePages = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(files[0]);
      const total = doc.getPageCount();
      const toDelete = new Set(parsePageRanges(pagesInput, total));
      if (toDelete.size === 0 || toDelete.size >= total) {
        setError("Pilih halaman yang valid untuk dihapus.");
        return;
      }
      const keep = doc.getPageIndices().filter((i) => !toDelete.has(i));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(doc, keep);
      pages.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadBytes(bytes, "deleted.pdf");
      setMessage("Halaman berhasil dihapus.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus halaman.");
    } finally {
      setBusy(false);
    }
  };

  const extractPages = async () => {
    await splitPdf();
  };

  const imagesToPdf = async () => {
    if (files.length === 0) {
      setError("Pilih gambar.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const out = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const img = file.type === "image/png"
          ? await out.embedPng(bytes)
          : await out.embedJpg(bytes);
        const page = out.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const result = await out.save();
      downloadBytes(result, "images.pdf");
      setMessage("Gambar berhasil dikonversi ke PDF.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal konversi gambar ke PDF.");
    } finally {
      setBusy(false);
    }
  };

  const pdfToImages = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
      const data = await files[0].arrayBuffer();
      const pdf = await pdfjs.getDocument({ data }).promise;
      for (let i = 1; i <= pdf.numPages; i += 1) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `page-${i}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      }
      setMessage(`Berhasil mengekspor ${pdf.numPages} halaman.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal konversi PDF ke gambar.");
    } finally {
      setBusy(false);
    }
  };

  const addWatermark = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(files[0]);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const text = watermarkText || "WATERMARK";
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        page.drawText(text, {
          x: width / 2 - (text.length * 6),
          y: height / 2,
          size: 36,
          font,
          color: rgb(0.7, 0.7, 0.7),
          opacity: 0.35,
          rotate: degrees(45),
        });
      }
      const bytes = await doc.save();
      downloadBytes(bytes, "watermarked.pdf");
      setMessage("Watermark ditambahkan.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menambahkan watermark.");
    } finally {
      setBusy(false);
    }
  };

  const addPageNumbers = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(files[0]);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      pages.forEach((page, idx) => {
        const { width } = page.getSize();
        page.drawText(`${idx + 1}`, {
          x: width / 2 - 4,
          y: 24,
          size: 10,
          font,
          color: rgb(0.3, 0.3, 0.3),
        });
      });
      const bytes = await doc.save();
      downloadBytes(bytes, "numbered.pdf");
      setMessage("Nomor halaman ditambahkan.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menambahkan nomor halaman.");
    } finally {
      setBusy(false);
    }
  };

  const compressPdf = async () => {
    if (files.length !== 1) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(files[0]);
      const bytes = await doc.save({ useObjectStreams: true });
      downloadBytes(bytes, "compressed.pdf");
      setMessage("Kompresi dasar selesai.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal kompresi PDF.");
    } finally {
      setBusy(false);
    }
  };

  const runTool = async () => {
    switch (tool) {
      case "merge":
        await mergePdfs();
        break;
      case "split":
      case "extract":
        await (tool === "extract" ? extractPages() : splitPdf());
        break;
      case "rotate":
        await rotatePages();
        break;
      case "delete":
        await deletePages();
        break;
      case "img2pdf":
        await imagesToPdf();
        break;
      case "pdf2img":
        await pdfToImages();
        break;
      case "watermark":
        await addWatermark();
        break;
      case "pagenum":
        await addPageNumbers();
        break;
      case "compress":
        await compressPdf();
        break;
      default:
        break;
    }
  };

  const accept =
    tool === "img2pdf" ? "image/png,image/jpeg" : "application/pdf";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTool(t.id);
              resetStatus();
            }}
            className={`rounded-[var(--yh-radius-control)] border px-3 py-1.5 text-xs font-medium transition-colors ${
              tool === t.id
                ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <label className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]">
          {tool === "img2pdf" ? "Pilih gambar (PNG/JPG)" : "Pilih file PDF"}
        </label>
        <input
          type="file"
          accept={accept}
          multiple={tool === "merge" || tool === "img2pdf"}
          onChange={(e) => handleFiles(e.target.files)}
          className="block w-full text-sm text-[var(--yh-text-secondary)]"
        />
        {files.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs text-[var(--yh-text-muted)]">
            {files.map((f, i) => (
              <li key={i}>
                {f.name} ({Math.round(f.size / 1024)} KB)
              </li>
            ))}
          </ul>
        )}
      </div>

      {(tool === "split" || tool === "extract" || tool === "rotate" || tool === "delete") && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
              Halaman (contoh: 1-3,5) (kosong = semua)
            </label>
            <input
              type="text"
              value={pagesInput}
              onChange={(e) => setPagesInput(e.target.value)}
              placeholder="1-3,5"
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
            />
          </div>
          {tool === "rotate" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                Derajat
              </label>
              <select
                value={rotateDeg}
                onChange={(e) => setRotateDeg(e.target.value)}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
              >
                <option value="90">90°</option>
                <option value="180">180°</option>
                <option value="270">270°</option>
              </select>
            </div>
          )}
        </div>
      )}

      {tool === "watermark" && (
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
            Teks Watermark
          </label>
          <input
            type="text"
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
            className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
          />
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
      {message && (
        <p className="text-sm text-emerald-600 dark:text-emerald-400">{message}</p>
      )}

      <button
        type="button"
        onClick={() => void runTool()}
        disabled={busy || files.length === 0}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        {busy ? "Memproses..." : "Proses"}
      </button>

      <p className="text-xs text-[var(--yh-text-muted)]">
        Semua proses PDF dilakukan lokal di browser. File tidak diunggah ke server.
      </p>
    </div>
  );
}