"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useTutorial } from "@/components/tutorial/TutorialProvider";

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const POPOVER_WIDTH = 360;
const POPOVER_MIN_HEIGHT = 230;

export default function TourOverlay() {
  const { tour, stepIndex, next, prev, stop } = useTutorial();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<TargetRect | null>(null);

  const step = tour?.steps[stepIndex];

  useEffect(() => {
    if (!step?.target) {
      setRect(null);
      return;
    }
    const update = () => {
      const el = document.querySelector<HTMLElement>(
        `[data-tour="${step.target}"]`
      );
      if (!el) {
        setRect(null);
        return;
      }
      const box = el.getBoundingClientRect();
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step]);

  useEffect(() => {
    dialogRef.current?.focus();
  }, [stepIndex]);

  const trapFocus = useCallback((event: KeyboardEvent) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = dialog.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        stop();
      } else if (event.key === "ArrowRight") {
        next();
      } else if (event.key === "ArrowLeft") {
        prev();
      } else if (event.key === "Tab") {
        trapFocus(event);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, stop, trapFocus]);

  if (!tour || !step) return null;

  const isLast = stepIndex >= tour.steps.length - 1;

  let popoverStyle: React.CSSProperties;
  if (rect) {
    const viewportWidth = typeof window === "undefined" ? 1024 : window.innerWidth;
    const viewportHeight = typeof window === "undefined" ? 768 : window.innerHeight;
    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, viewportWidth - POPOVER_WIDTH - 12)
    );
    const below = rect.top + rect.height + 16;
    const top = below + POPOVER_MIN_HEIGHT < viewportHeight
      ? below
      : Math.max(12, rect.top - POPOVER_MIN_HEIGHT - 16);
    popoverStyle = { position: "fixed", top, left, width: POPOVER_WIDTH, maxWidth: "calc(100vw - 24px)" };
  } else {
    popoverStyle = {
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: POPOVER_WIDTH,
      maxWidth: "calc(100vw - 24px)",
    };
  }

  return (
    <div className="fixed inset-0 z-[120]">
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl ring-2 ring-[var(--yh-accent)]"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.6)",
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-black/60" />
      )}

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        tabIndex={-1}
        style={popoverStyle}
        className="z-[121] rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="tour-step-title"
            className="text-base font-bold text-[var(--yh-text-primary)]"
          >
            {step.title}
          </h2>
          <button
            type="button"
            onClick={stop}
            aria-label="Tutup tutorial"
            className="rounded p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[var(--yh-text-secondary)]">
          {step.body}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--yh-text-muted)]">
            {stepIndex + 1} / {tour.steps.length}
          </span>
          <div className="flex items-center gap-2">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={prev}
                className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Kembali
              </button>
            ) : null}
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--yh-btn-primary-fg)]"
            >
              {isLast ? "Selesai" : "Lanjut"}
              {!isLast ? <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
