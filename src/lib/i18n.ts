export type Locale = "id" | "en";

export const SUPPORTED_LOCALES: Locale[] = ["id", "en"];

export const messages: Record<Locale, Record<string, string>> = {
  id: {
    "app.name": "Yas-Hub",
    "nav.home": "Beranda",
    "nav.apps": "Apps",
    "nav.notifications": "Notifikasi",
    "nav.account": "Akun",
    "common.loading": "Memuat...",
    "common.error": "Terjadi kesalahan.",
    "common.retry": "Coba Lagi",
    "common.cancel": "Batal",
    "common.save": "Simpan",
  },
  en: {
    "app.name": "Yas-Hub",
    "nav.home": "Home",
    "nav.apps": "Apps",
    "nav.notifications": "Notifications",
    "nav.account": "Account",
    "common.loading": "Loading...",
    "common.error": "Something went wrong.",
    "common.retry": "Retry",
    "common.cancel": "Cancel",
    "common.save": "Save",
  },
};

export function t(locale: Locale, key: string): string {
  return messages[locale]?.[key] ?? messages.id[key] ?? key;
}

export function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "id";
  try {
    const stored = window.localStorage.getItem("yh-locale");
    if (stored === "id" || stored === "en") return stored;
  } catch {
    // ignore
  }
  return "id";
}

export function setLocale(locale: Locale): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("yh-locale", locale);
  } catch {
    // ignore
  }
}