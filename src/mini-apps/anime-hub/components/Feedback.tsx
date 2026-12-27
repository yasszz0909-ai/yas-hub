"use client";

import { AlertCircle, Loader2, RefreshCw } from "lucide-react";

export function LoadingBlock({ label = "Memuat..." }: { label?: string }) {
  return (
    <div className="ah-state" role="status" aria-live="polite">
      <Loader2
        className="h-4 w-4 animate-spin text-[var(--yh-accent-text)]"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="ah-state ah-state-error" role="alert">
      <AlertCircle
        className="h-5 w-5 shrink-0 text-amber-500"
        aria-hidden="true"
      />
      <p className="text-sm text-[var(--yh-text-secondary)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ah-btn ah-btn-secondary"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Coba Lagi
        </button>
      )}
    </div>
  );
}

export function EmptyBlock({ message }: { message: string }) {
  return <div className="ah-state">{message}</div>;
}
