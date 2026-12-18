import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAdmin, isAdminResult } from "@/lib/admin-auth";
import SectionTitle from "@/components/Common/SectionTitle";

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
        <header className="mb-8">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-sm">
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
          <SectionTitle
            title="Admin Center"
            paragraph="Kelola MiniApp, pantau platform, dan lihat audit log."
            center
            width="640px"
            mb="8px"
            as="h1"
          />
        </header>

        <nav aria-label="Admin navigation" className="mb-8 flex flex-wrap gap-3">
          <Link
            href="/admin"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
            aria-current="page"
          >
            Overview
          </Link>
          <Link
            href="/admin/mini-apps"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            MiniApp Management
          </Link>
          <Link
            href="/admin/audit-logs"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            Audit Logs
          </Link>
        </nav>

        <div className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
          {children}
        </div>
      </div>
    </div>
  );
}