"use client";

import { useCallback, useEffect, useState } from "react";
import { getInitialLocale, setLocale, type Locale } from "./i18n";

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>("id");

  useEffect(() => {
    setLocaleState(getInitialLocale());
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const changeLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    setLocale(next);
  }, []);

  return [locale, changeLocale] as const;
}
