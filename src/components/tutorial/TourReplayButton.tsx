"use client";

import { RotateCcw } from "lucide-react";
import { useTutorial } from "@/components/tutorial/TutorialProvider";

export default function TourReplayButton() {
  const { replayIntro } = useTutorial();

  return (
    <button
      type="button"
      onClick={replayIntro}
      className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
    >
      <RotateCcw className="h-4 w-4" aria-hidden="true" />
      Putar ulang tur pengenalan
    </button>
  );
}
