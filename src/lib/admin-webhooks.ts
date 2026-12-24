import { createHmac } from "node:crypto";

/**
 * Webhook keluar untuk admin. URL dan rahasia diambil dari environment:
 * - ADMIN_WEBHOOK_URL   (wajib agar webhook aktif)
 * - ADMIN_WEBHOOK_SECRET (opsional, untuk tanda tangan HMAC)
 *
 * Pengiriman tidak pernah melempar error: kegagalan webhook tidak boleh
 * menggagalkan aksi utama (pengumuman, bug report, pendaftaran pengguna).
 */

export type AdminWebhookEvent =
  | "announcement.created"
  | "bug_report.created"
  | "user.created";

export interface AdminWebhookPayload {
  event: AdminWebhookEvent;
  createdAt: string;
  data: Record<string, unknown>;
}

const TIMEOUT_MS = 5000;
const MAX_ATTEMPTS = 2;

function getWebhookConfig(): { url: string; secret: string } | null {
  const url = (process.env.ADMIN_WEBHOOK_URL || "").trim();
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  } catch {
    return null;
  }
  return { url, secret: (process.env.ADMIN_WEBHOOK_SECRET || "").trim() };
}

function sign(secret: string, body: string): string {
  if (!secret) return "";
  return createHmac("sha256", secret).update(body).digest("hex");
}

export async function sendAdminWebhook(
  event: AdminWebhookEvent,
  data: Record<string, unknown>
): Promise<boolean> {
  const config = getWebhookConfig();
  if (!config) return false;

  const payload: AdminWebhookPayload = {
    event,
    createdAt: new Date().toISOString(),
    data,
  };
  const body = JSON.stringify(payload);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const signature = sign(config.secret, body);
      const response = await fetch(config.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Yas-Hub-Webhook/1.0",
          ...(signature ? { "X-Yas-Hub-Signature": `sha256=${signature}` } : {}),
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return true;
    } catch {
      // Coba lagi pada percobaan berikutnya.
    }
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
    }
  }
  return false;
}
