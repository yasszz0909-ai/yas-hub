export type Locale = "id" | "en";

export const SUPPORTED_LOCALES: Locale[] = ["id", "en"];

export const messages: Record<Locale, Record<string, string>> = {
  id: {
    "app.name": "Yas-Hub",
    "nav.home": "Beranda",
    "nav.apps": "Apps",
    "nav.notifications": "Notifikasi",
    "nav.account": "Akun",
    "nav.menu": "Menu",
    "nav.quickSearch": "Cari cepat",
    "nav.appsSection": "Aplikasi",
    "nav.group.main": "Utama",
    "nav.group.miniapp": "Mini-App",
    "nav.group.account": "Akun",
    "nav.group.admin": "Admin",
    "nav.item./": "Beranda",
    "nav.item./favorit": "Favorit",
    "nav.item./stories": "Stories",
    "nav.item./pengumuman": "Pengumuman",
    "nav.item./changelog": "Changelog",
    "nav.item./apps": "Semua MiniApp",
    "nav.item./akun": "Akun",
    "nav.item./notifikasi": "Notifikasi",
    "nav.item./pengaturan": "Pengaturan",
    "nav.item./admin": "Admin Center",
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
    "nav.menu": "Menu",
    "nav.quickSearch": "Quick search",
    "nav.appsSection": "Applications",
    "nav.group.main": "Main",
    "nav.group.miniapp": "Mini-Apps",
    "nav.group.account": "Account",
    "nav.group.admin": "Admin",
    "nav.item./": "Home",
    "nav.item./favorit": "Favorites",
    "nav.item./stories": "Stories",
    "nav.item./pengumuman": "Announcements",
    "nav.item./changelog": "Changelog",
    "nav.item./apps": "All MiniApps",
    "nav.item./akun": "Account",
    "nav.item./notifikasi": "Notifications",
    "nav.item./pengaturan": "Settings",
    "nav.item./admin": "Admin Center",
    "common.loading": "Loading...",
    "common.error": "Something went wrong.",
    "common.retry": "Retry",
    "common.cancel": "Cancel",
    "common.save": "Save",
  },
};

export function navLabel(locale: Locale, href: string, fallback: string): string {
  const key = `nav.item.${href}`;
  return messages[locale]?.[key] ?? messages.id[key] ?? fallback;
}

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