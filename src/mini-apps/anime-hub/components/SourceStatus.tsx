"use client";

interface SourceStatusProps {
  status: "youtube" | "fallback" | "unavailable" | "checking";
}

export default function SourceStatus({ status }: SourceStatusProps) {
  const config: Record<string, { label: string; color: string; bg: string }> = {
    youtube: { label: "Resmi YouTube", color: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-500/10" },
    fallback: { label: "Sumber Cadangan", color: "text-amber-700 dark:text-amber-300", bg: "bg-amber-500/10" },
    unavailable: { label: "Tidak Tersedia", color: "text-red-700 dark:text-red-300", bg: "bg-red-500/10" },
    checking: { label: "Memeriksa...", color: "text-[var(--yh-text-muted)]", bg: "bg-[var(--yh-bg-muted)]" },
  };

  const c = config[status];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-pill)] px-2.5 py-0.5 text-xs font-medium ${c.bg} ${c.color}`}>
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{
          backgroundColor:
            status === "youtube"
              ? "#10b981"
              : status === "fallback"
                ? "#f59e0b"
                : status === "unavailable"
                  ? "#ef4444"
                  : "#94a3b8",
        }}
        aria-hidden="true"
      />
      {c.label}
    </span>
  );
}
