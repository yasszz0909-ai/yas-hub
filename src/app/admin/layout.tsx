import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAdmin, isAdminResult } from "@/lib/admin-auth";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adminCheck = await requireAdmin();
  if (!isAdminResult(adminCheck)) {
    redirect(adminCheck.redirect);
  }

  return (
    <div className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/"
              className="text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)]"
            >
              Beranda
            </Link>
            <span aria-hidden="true" className="text-[var(--yh-text-muted)]">
              /
            </span>
            <span className="font-medium text-[var(--yh-accent-text)]" aria-current="page">
              Admin Center
            </span>
          </nav>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-text-primary)]"
          >
            <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
            Kembali ke situs
          </Link>
        </div>

        <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
          <aside className="mb-4 lg:mb-0">
            <div className="yh-tex rounded-2xl lg:sticky lg:top-20 lg:border lg:border-[var(--yh-border-surface)] lg:p-3 lg:shadow-[var(--yh-shadow-card)]">
              <AdminNav />
            </div>
          </aside>

          <div className="min-w-0 space-y-6">
            <Suspense fallback={null}>{children}</Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
