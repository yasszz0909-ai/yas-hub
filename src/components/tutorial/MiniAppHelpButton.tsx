"use client";

import { HelpCircle } from "lucide-react";
import { useTutorial } from "@/components/tutorial/TutorialProvider";
import { tourIdForSlug } from "@/lib/tutorial/tours";

/**
 * Tombol "?" mengambang untuk memutar panduan mini app yang sedang dibuka.
 */
export default function MiniAppHelpButton({ slug }: { slug: string }) {
  const { start } = useTutorial();
  const tourId = tourIdForSlug(slug);
  if (!tourId) return null;

  return (
    <button
      type="button"
      onClick={() => start(tourId)}
      aria-label="Buka panduan mini app"
      title="Panduan"
      className="fixed bottom-24 right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-accent-text)] shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] lg:bottom-6 lg:right-20"
    >
      <HelpCircle className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
