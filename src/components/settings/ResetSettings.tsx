"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useTheme } from "@/app/providers";
import { useMotion } from "@/components/MotionProvider";
import {
  DEFAULT_MOTION_GAIN,
  DEFAULT_MOTION_ID,
} from "@/lib/theme/motion";

const BUTTON_IDLE =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors";

/**
 * Mengembalikan tampilan & animasi ke bawaan Yas-Hub: tema mengikuti sistem,
 * gaya animasi "Halus", kekuatan "Sedang".
 */
export default function ResetSettings() {
  const { setTheme } = useTheme();
  const { setMotion, setGain } = useMotion();
  const [done, setDone] = useState(false);

  const reset = () => {
    setTheme("system");
    setMotion(DEFAULT_MOTION_ID);
    setGain(DEFAULT_MOTION_GAIN);
    setDone(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={reset}
        className={`${BUTTON_IDLE} yh-press border-[var(--yh-border-strong)] text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]`}
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Kembalikan ke bawaan
      </button>
      <span
        role="status"
        aria-live="polite"
        className="text-xs text-[var(--yh-text-secondary)]"
      >
        {done ? "Tema, gaya, dan kekuatan animasi sudah dikembalikan." : ""}
      </span>
    </div>
  );
}
