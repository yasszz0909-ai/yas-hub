"use client";

import { useState } from "react";
import { HiyoriSettingsPanel } from "./HiyoriSettings";

// Standalone wrapper so the /maskot page can render the full settings panel.
export default function MascotSettings() {
  const [open, setOpen] = useState(true);
  return (
    <HiyoriSettingsPanel
      isOpen={open}
      onClose={() => setOpen(false)}
      onSettingsChange={() => {}}
    />
  );
}

export { HiyoriSettingsPanel as MascotSettingsAlias } from "./HiyoriSettings";
