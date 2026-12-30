import {
  Activity,
  Bell,
  Grid2x2,
  History,
  Home,
  Megaphone,
  Settings,
  Shield,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  exact?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "utama",
    label: "Utama",
    items: [
      { href: "/", label: "Beranda", icon: Home, exact: true, description: "Halaman utama Yas Hub" },
      { href: "/favorit", label: "Favorit", icon: Star, description: "MiniApp dan konten yang Anda simpan" },
      { href: "/stories", label: "Stories", icon: Sparkles, description: "Cerita dan konten pilihan" },
      { href: "/pengumuman", label: "Pengumuman", icon: Megaphone, description: "Informasi terbaru untuk pengguna" },
      { href: "/changelog", label: "Changelog", icon: History, description: "Riwayat perubahan Yas Hub" },
      { href: "/status", label: "Status", icon: Activity, description: "Status katalog AnimeHub" },
    ],
  },
  {
    id: "mini-app",
    label: "Mini-App",
    items: [
      { href: "/apps", label: "Semua MiniApp", icon: Grid2x2, description: "Jelajahi katalog MiniApp" },
    ],
  },
  {
    id: "akun",
    label: "Akun",
    items: [
      { href: "/akun", label: "Akun", icon: User, description: "Profil dan preferensi akun" },
      { href: "/notifikasi", label: "Notifikasi", icon: Bell, description: "Pengumuman dan aktivitas terbaru" },
      { href: "/pengaturan", label: "Pengaturan", icon: Settings, description: "Tampilan, bahasa, dan aksesibilitas" },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    items: [
      { href: "/admin", label: "Admin Center", icon: Shield, description: "Kelola MiniApp, pengumuman, dan audit" },
    ],
  },
];

export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Beranda", icon: Home, exact: true },
  { href: "/apps", label: "MiniApp", icon: Grid2x2 },
  { href: "/pengumuman", label: "Info", icon: Megaphone },
  { href: "/akun", label: "Akun", icon: User },
];

export function isNavActive(pathname: string, item: { href: string; exact?: boolean }): boolean {
  if (item.exact) return pathname === item.href;
  if (item.href === "/") return pathname === "/";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
