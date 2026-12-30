"use client";

import { useTutorial } from "@/components/tutorial/TutorialProvider";
import { INTRO_TOUR_ID, TOURS } from "@/lib/tutorial/tours";

/**
 * Daftar tur mini app yang bisa dijalankan ulang dari Pengaturan.
 */
export default function TourList() {
  const { start } = useTutorial();
  const tours = Object.values(TOURS).filter((tour) => tour.id !== INTRO_TOUR_ID);

  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {tours.map((tour) => (
        <li key={tour.id}>
          <button
            type="button"
            onClick={() => start(tour.id)}
            className="flex w-full items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2.5 text-left text-sm text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <span className="font-medium">{tour.title}</span>
            <span className="text-xs text-[var(--yh-text-muted)]">
              {tour.steps.length} langkah
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
