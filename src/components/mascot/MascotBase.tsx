"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { MascotCharacter, MascotSettings, Dialog, DialogContext } from "./types";

export interface MascotBaseProps {
  character: MascotCharacter;
  currentPage?: string;
  isLoading?: boolean;
  hasError?: boolean;
  isOnline?: boolean;
  watchProgress?: number;
  watchDuration?: number;
  watchCompleted?: boolean;
  episodeNumber?: number;
  streakDays?: number;
}

// Shared base hook: SSR guard + mounted flag. Character implementations keep
// their own widget init / positioning / drag logic on top of this.
export function useMascotBase({
  currentPage = "home",
  isLoading = false,
  hasError = false,
  isOnline = true,
}: MascotBaseProps & { currentPage?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  return {
    mounted,
    currentPage,
    isLoading,
    hasError,
    isOnline,
  };
}

export { loadScript, loadCss, clampPosition, isQuietHours } from "./utils";
