"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_MASCOT_SETTINGS,
  getMascotSettings,
  setMascotSettings,
  subscribeMascotSettings,
  type MascotSettings,
} from "./settings";

function getServerSettings(): MascotSettings {
  return DEFAULT_MASCOT_SETTINGS;
}

export function useMascotSettings() {
  const settings = useSyncExternalStore(
    subscribeMascotSettings,
    getMascotSettings,
    getServerSettings,
  );

  return {
    settings,
    updateSettings: setMascotSettings,
  };
}
