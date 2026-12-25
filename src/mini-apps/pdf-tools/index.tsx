"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  RotateCw,
  Upload,
} from "lucide-react";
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
  const [pageThumbs, setPageThumbs] = useState<string[]>([]);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [previewBusy, setPreviewBusy] = useState(false);

  const resetStatus = () => {
    setError(null);
    setMessage(null);
  };

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles(Array.from(list));
    // Berkas baru: bersihkan pratinjau lama di sini, bukan di dalam effect.
    setPageThumbs([]);
    setPageOrder([]);
    setPageRotations({});
    resetStatus();
  };

  const readPdf = async (file: File) => {
    const buf = await file.arrayBuffer();
    return PDFDocument.load(buf);
  };

  const pdfFile = files.find((file) => file.type === "application/pdf");

  // Pratinjau halaman (maksimal 20) sebelum digabung/dipecah/diatur.
  useEffect(() => {
    let active = true;
    if (!pdfFile) return;
    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        if (!active) return;
        setPreviewBusy(true);
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        const data = await pdfFile.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data }).promise;
        const total = Math.min(pdf.numPages, 20);
        const thumbs: string[] = [];
        for (let i = 1; i <= total; i += 1) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 0.35 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          thumbs.push(canvas.toDataURL("image/jpeg", 0.65));
        }
        if (!active) return;
        setPageThumbs(thumbs);
        setPageOrder(Array.from({ length: pdf.numPages }, (_, index) => index + 1));
        setPageRotations({});
      } catch {
        if (active) setPageThumbs([]);
      } finally {
        if (active) setPreviewBusy(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [pdfFile]);

  const movePage = (index: number, direction: -1 | 1) => {
    setPageOrder((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const rotatePreviewPage = (pageNumber: number) => {
    setPageRotations((prev) => ({
      ...prev,
      [pageNumber]: ((prev[pageNumber] ?? 0) + 90) % 360,
    }));
  };

  /** Terapkan urutan dan rotasi halaman yang dipilih ke PDF pertama. */
  const applyPageLayout = async () => {
    if (!pdfFile) {
      setError("Pilih 1 file PDF.");
      return;
    }
    setBusy(true);
    resetStatus();
    try {
      const doc = await readPdf(pdfFile);
      const order = pageOrder.length > 0 ? pageOrder : doc.getPageIndices().map((i) => i + 1);
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        doc,
        order.map((pageNumber) => pageNumber - 1)
      );
      copied.forEach((page, index) => {
        const rotation = pageRotations[order[index]] ?? 0;
        if (rotation) {
          page.setRotation(degrees((page.getRotation().angle + rotation) % 360));
        }
        out.addPage(page);
      });
      const bytes = await out.save();
      downloadBytes(bytes, "page-layout.pdf");
      setMessage("Urutan dan rotasi halaman diterapkan.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menerapkan tata letak halaman.");
    } finally {
      setBusy(false);
    }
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

      {pdfFile && tool !== "pdf2img" && tool !== "img2pdf" && (
        <section
          aria-labelledby="pdf-preview-heading"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 id="pdf-preview-heading" className="text-sm font-semibold text-[var(--yh-text-primary)]">
              Pratinjau & tata letak halaman
            </h3>
            {tool === "rotate" && pageOrder.length > 0 && (
              <button
                type="button"
                onClick={() => void applyPageLayout()}
                className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-btn-primary-fg)]"
              >
                Terapkan urutan & rotasi
              </button>
            )}
          </div>
          {previewBusy && (
            <p className="flex items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Menyiapkan pratinjau…
            </p>
          )}
          {!previewBusy && pageThumbs.length === 0 && (
            <p className="text-xs text-[var(--yh-text-muted)]">Pratinjau halaman tidak tersedia untuk berkas ini.</p>
          )}
          {pageThumbs.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {pageOrder.map((pageNumber, index) => {
                const thumb = pageThumbs[pageNumber - 1];
                const rotation = pageRotations[pageNumber] ?? 0;
                return (
                  <li
                    key={pageNumber}
                    className="overflow-hidden rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)]"
                  >
                    <div className="relative bg-[var(--yh-bg-muted)]">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={`Pratinjau halaman ${pageNumber}`}
                          className="h-36 w-full object-contain"
                          style={{ transform: `rotate(${rotation}deg)` }}
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-center text-xs text-[var(--yh-text-muted)]">
                          Halaman {pageNumber}
                        </div>
                      )}
                      <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {index + 1} · hal. {pageNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 p-1.5">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => movePage(index, -1)}
                          disabled={index === 0}
                          aria-label={`Naikkan halaman ${pageNumber}`}
                          className="rounded border border-[var(--yh-border-surface)] p-1 text-[var(--yh-text-secondary)] disabled:opacity-40"
                        >
                          <ChevronUp className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePage(index, 1)}
                          disabled={index === pageOrder.length - 1}
                          aria-label={`Turunkan halaman ${pageNumber}`}
                          className="rounded border border-[var(--yh-border-surface)] p-1 text-[var(--yh-text-secondary)] disabled:opacity-40"
                        >
                          <ChevronDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => rotatePreviewPage(pageNumber)}
                        aria-label={`Putar halaman ${pageNumber}`}
                        className="rounded border border-[var(--yh-border-surface)] p-1 text-[var(--yh-text-secondary)]"
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-2 text-[11px] text-[var(--yh-text-muted)]">
            Pratinjau maksimal 20 halaman pertama. Gunakan alat Putar Halaman untuk menerapkan urutan dan rotasi.
          </p>
        </section>
      )}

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