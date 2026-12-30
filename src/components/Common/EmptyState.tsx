import Link from "next/link";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}

export default function EmptyState({
  title = "Tidak ada data",
  description = "Belum ada item untuk ditampilkan.",
  icon = <Inbox aria-hidden="true" className="h-10 w-10 text-[var(--yh-accent-text)]" />,
  actionHref,
  actionLabel,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={`col-span-full flex flex-col items-center justify-center rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-6 py-16 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] ${className ?? ""}`}
    >
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-4xl">
        <span aria-hidden="true">{icon}</span>
      </div>
      <h2 className="mb-2 text-xl font-semibold text-[var(--yh-text-primary)]">
        {title}
      </h2>
      <p className="mx-auto mb-8 max-w-sm text-sm text-[var(--yh-text-secondary)]">
        {description}
      </p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
