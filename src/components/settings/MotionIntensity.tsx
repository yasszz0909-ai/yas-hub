"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { useMotion } from "@/components/MotionProvider";
import { MOTION_GAINS } from "@/lib/theme/motion";

/**
 * Kekuatan gerakan + pratinjau putar.
 *
 * Gaya (`MotionPreference`) memilih *jenis* gerakan; komponen ini mengalikan
 * jarak/skala lewat `--motion-gain` sehingga pilihan benar-benar terasa.
 */
export default function MotionIntensity() {
  const { gain, setGain, motion, mounted } = useMotion();
  const [replay, setReplay] = useState(0);
  const activeGain = MOTION_GAINS.find((item) => item.id === gain);

  return (
    <div className="mt-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-[var(--yh-text-primary)]">
          Kekuatan gerakan
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {MOTION_GAINS.map((item) => {
            const isSelected = mounted && gain === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setGain(item.id)}
                className={`yh-press cursor-pointer rounded-[var(--yh-radius-control)] border p-3 text-left transition-colors ${
                  isSelected
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                    : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                }`}
              >
                <span className="block text-sm font-semibold text-[var(--yh-text-primary)]">
                  {item.label}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-[var(--yh-text-secondary)]">
                  {item.description}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-text-secondary)]">
            Pratinjau · {activeGain?.label ?? "Sedang"}
          </p>
          <button
            type="button"
            onClick={() => setReplay((value) => value + 1)}
            className="yh-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)]"
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            Putar lagi
          </button>
        </div>
        <div
          key={replay}
          data-motion-preview={motion}
          aria-hidden="true"
          className="flex items-end gap-2"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="yh-enter-item h-10 flex-1 rounded-[6px] bg-[var(--yh-accent)]"
              style={{ animationDelay: `${i * 70}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
