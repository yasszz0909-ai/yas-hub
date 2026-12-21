"use client";

import { useEffect, useState } from "react";
import { Languages } from "lucide-react";
import { getInitialLocale, setLocale, type Locale } from "@/lib/i18n";

export default function LanguageSwitcher() {
  const [locale, setLocaleState] = useState<Locale>("id");

  useEffect(() => {
    const t = window.setTimeout(() => setLocaleState(getInitialLocale()), 0);
    return () => window.clearTimeout(t);
  }, []);

  const handleChange = (next: Locale) => {
    setLocaleState(next);
    setLocale(next);
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <div className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2.5 py-1.5">
      <Languages className="h-4 w-4 text-[var(--yh-text-muted)]" aria-hidden="true" />
      <select
        value={locale}
        onChange={(e) => handleChange(e.target.value as Locale)}
        aria-label="Pilih bahasa"
        className="bg-transparent text-xs font-medium text-[var(--yh-text-primary)] focus:outline-none"
      >
        <option value="id">ID</option>
        <option value="en">EN</option>
      </select>
    </div>
  );
}