"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";

import { miniAppsBySlug } from "@/mini-apps/registry";

const LABELS: Record<string, string> = {
  apps: "MiniApp",
  pengumuman: "Pengumuman",
  changelog: "Changelog",
  stories: "Stories",
  favorit: "Favorit",
  notifikasi: "Notifikasi",
  akun: "Akun",
  pengaturan: "Pengaturan",
  admin: "Admin",
  watch: "Tonton",
  announcements: "Announcements",
  monitoring: "Monitoring",
  kesehatan: "Kesehatan",
  users: "Users",
  submissions: "Submissions",
  developers: "Developers",
  "mini-apps": "MiniApp",
  "audit-logs": "Audit Logs",
};

function pretty(segment: string): string {
  const decoded = decodeURIComponent(segment);
  return decoded
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function Breadcrumbs() {
  const pathname = usePathname();
  const router = useRouter();

  if (!pathname || pathname === "/") return null;

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const label = LABELS[segment] ?? miniAppsBySlug[segment]?.name ?? pretty(segment);
    return { href, label };
  });

  return (
    <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 pt-4 text-xs sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 font-semibold text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Kembali
      </button>
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex flex-wrap items-center gap-1 text-[var(--yh-text-muted)]">
          <li>
            <Link href="/" className="hover:text-[var(--yh-accent-text)]">
              Beranda
            </Link>
          </li>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <li key={crumb.href} className="flex min-w-0 items-center gap-1">
                <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                {isLast ? (
                  <span aria-current="page" className="truncate font-semibold text-[var(--yh-text-secondary)]">
                    {crumb.label}
                  </span>
                ) : (
                  <Link href={crumb.href} className="truncate hover:text-[var(--yh-accent-text)]">
                    {crumb.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
