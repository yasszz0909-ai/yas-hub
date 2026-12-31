"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { X, CheckCircle2, AlertCircle, Info, RotateCcw } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastAction {
  label: string;
  onAction: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
  action?: ToastAction;
}

interface ToastContextType {
  show: (message: string, type?: ToastType, duration?: number) => string;
  /** Tampilkan toast dengan tombol aksi, mis. "Urungkan" untuk hapus. */
  showWithAction: (
    message: string,
    actionLabel: string,
    onAction: () => void,
    options?: { type?: ToastType; duration?: number }
  ) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType>({
  show: () => "",
  showWithAction: () => "",
  dismiss: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

const ICONS: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />,
  error: <AlertCircle className="h-4 w-4 text-red-500" aria-hidden="true" />,
  info: <Info className="h-4 w-4 text-blue-500" aria-hidden="true" />,
  warning: <AlertCircle className="h-4 w-4 text-amber-500" aria-hidden="true" />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (item: Omit<ToastItem, "id">): string => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setToasts((prev) => [...prev, { ...item, id }]);
      if (item.duration && item.duration > 0) {
        window.setTimeout(() => dismiss(id), item.duration);
      }
      return id;
    },
    [dismiss]
  );

  const show = useCallback(
    (message: string, type: ToastType = "info", duration = 3000) =>
      push({ message, type, duration }),
    [push]
  );

  const showWithAction = useCallback(
    (
      message: string,
      actionLabel: string,
      onAction: () => void,
      options?: { type?: ToastType; duration?: number }
    ) =>
      push({
        message,
        type: options?.type ?? "info",
        duration: options?.duration ?? 8000,
        action: { label: actionLabel, onAction },
      }),
    [push]
  );

  const value = useMemo(
    () => ({ show, showWithAction, dismiss }),
    [show, showWithAction, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="yh-enter-item pointer-events-auto flex items-start gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 shadow-lg backdrop-blur-[var(--yh-blur)]"
          >
            {ICONS[toast.type]}
            <p className="flex-1 text-sm text-[var(--yh-text-primary)]">
              {toast.message}
            </p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onAction();
                  dismiss(toast.id);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2 py-1 text-xs font-semibold text-[var(--yh-accent-text)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="rounded p-0.5 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
