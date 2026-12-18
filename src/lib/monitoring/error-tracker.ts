/**
 * Optional error-tracking hook (Sentry-compatible interface).
 *
 * When NEXT_PUBLIC_SENTRY_DSN or SENTRY_DSN is not configured, this module
 * becomes a safe no-op with zero external calls and zero fake credentials.
 * Never pass file contents, chat messages, tokens, or secrets into context.
 */

export interface ErrorReportContext {
  area: string;
  action?: string;
  code?: string;
}

export function isErrorTrackingConfigured(): boolean {
  return Boolean(
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  );
}

export function reportError(
  error: unknown,
  context: ErrorReportContext
): void {
  if (!isErrorTrackingConfigured()) {
    return;
  }

  const message =
    error instanceof Error ? error.message.slice(0, 300) : "Unknown error";

  // Structured server/client log placeholder for Sentry SDK ingestion
  // when a real DSN and @sentry/nextjs package are added by the operator.
  console.error("[error-tracker]", {
    area: context.area,
    action: context.action ?? null,
    code: context.code ?? null,
    message,
    timestamp: new Date().toISOString(),
  });
}
