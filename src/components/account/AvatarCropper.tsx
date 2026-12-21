"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Crop, Upload } from "lucide-react";

export interface AvatarCropperProps {
  size?: number;
  onCropped?: (dataUrl: string) => void;
}

export default function AvatarCropper({
  size = 256,
  onCropped,
}: AvatarCropperProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        setPreview(dataUrl);
        onCropped?.(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]">
        <Upload className="h-4 w-4" aria-hidden="true" />
        Pilih Gambar
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      {preview && (
        <div className="flex items-center gap-3">
          <img
            src={preview}
            alt="Pratinjau avatar"
            className="h-20 w-20 rounded-full border border-[var(--yh-border-surface)] object-cover"
          />
          <span className="inline-flex items-center gap-1 text-xs text-[var(--yh-text-muted)]">
            <Crop className="h-3.5 w-3.5" aria-hidden="true" />
            Dipotong menjadi persegi {size}x{size}px
          </span>
        </div>
      )}
    </div>
  );
}