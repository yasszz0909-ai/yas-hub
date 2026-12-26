"use client";

interface FallbackPlayerProps {
  sourceId?: string;
  sourceTitle?: string;
  sourceSlug?: string;
  onTryAnother?: () => void;
}

export default function FallbackPlayer({
  sourceId,
  sourceTitle,
  onTryAnother,
}: FallbackPlayerProps) {
  return (
    <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]">
      <div className="flex items-start gap-3 mb-4">
        <div className="rounded-[var(--yh-radius-control)] bg-amber-500/10 p-2 text-amber-400">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.592 2.98H5.917c-1.379 0-2.342-1.646-1.592-2.98zM9.047 8a.75.75 0 0 1 1.498.07l2.13 3.782a.75.75 0 0 1-1.048 1.048L8.54 10.141a.75.75 0 0 1-.07-1.498z" clipRule="evenodd" />
          </svg>
        </div>
        <div>
          <h3 className="font-semibold text-[var(--yh-text-primary)]">Sumber Pihak Ketiga</h3>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            {sourceTitle ? `Sumber: ${sourceTitle}` : "Streaming dari sumber cadangan."}
          </p>
        </div>
      </div>
      <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-secondary)] p-4 text-center text-sm text-[var(--yh-text-muted)]">
        Pemutar sumber cadangan tidak tersedia dalam preview. Gunakan tombol di bawah untuk mencoba sumber lain.
      </div>
      {onTryAnother && (
        <button
          key="try-another"
          onClick={onTryAnother}
          className="mt-4 inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          <span aria-hidden="true">↻</span> Coba Sumber Lain
        </button>
      )}
    </div>
  );
}
