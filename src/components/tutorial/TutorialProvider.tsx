"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  INTRO_TOUR_ID,
  TOURS,
  TOUR_STORAGE_KEY,
  type Tour,
} from "@/lib/tutorial/tours";
import TourOverlay from "@/components/tutorial/TourOverlay";

interface TutorialContextValue {
  tour: Tour | null;
  stepIndex: number;
  start: (tourId: string) => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
  replayIntro: () => void;
}

const TutorialContext = createContext<TutorialContextValue | null>(null);

function readIntroSeen(): boolean {
  try {
    const raw = window.localStorage.getItem(TOUR_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { introSeen?: unknown };
    return parsed?.introSeen === true;
  } catch {
    return false;
  }
}

function writeIntroSeen(): void {
  try {
    window.localStorage.setItem(
      TOUR_STORAGE_KEY,
      JSON.stringify({ introSeen: true })
    );
  } catch {
    // penyimpanan diblokir — abaikan
  }
}

export function TutorialProvider({ children }: { children: ReactNode }) {
  const [tourId, setTourId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  const tour = tourId ? TOURS[tourId] ?? null : null;

  const start = useCallback((id: string) => {
    if (!TOURS[id]) return;
    setTourId(id);
    setStepIndex(0);
  }, []);

  const close = useCallback(() => {
    setTourId((current) => {
      if (current === INTRO_TOUR_ID) writeIntroSeen();
      return null;
    });
    setStepIndex(0);
  }, []);

  const next = useCallback(() => {
    setStepIndex((index) => {
      const active = tourId ? TOURS[tourId] : null;
      if (!active) return 0;
      if (index >= active.steps.length - 1) {
        if (tourId === INTRO_TOUR_ID) writeIntroSeen();
        setTourId(null);
        return 0;
      }
      return index + 1;
    });
  }, [tourId]);

  const prev = useCallback(() => {
    setStepIndex((index) => Math.max(0, index - 1));
  }, []);

  const replayIntro = useCallback(() => start(INTRO_TOUR_ID), [start]);

  // Tur pengenalan otomatis HANYA sekali seumur kunjungan (per perangkat).
  useEffect(() => {
    if (readIntroSeen()) return;
    const timer = window.setTimeout(() => {
      setTourId(INTRO_TOUR_ID);
      setStepIndex(0);
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  const value = useMemo<TutorialContextValue>(
    () => ({
      tour,
      stepIndex,
      start,
      stop: close,
      next,
      prev,
      replayIntro,
    }),
    [tour, stepIndex, start, close, next, prev, replayIntro]
  );

  return (
    <TutorialContext.Provider value={value}>
      {children}
      {tour ? <TourOverlay /> : null}
    </TutorialContext.Provider>
  );
}

export function useTutorial(): TutorialContextValue {
  const context = useContext(TutorialContext);
  if (!context) {
    throw new Error("useTutorial harus dipakai di dalam TutorialProvider");
  }
  return context;
}
