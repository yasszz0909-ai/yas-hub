import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseSchemaMissingError, redactSensitiveFields } from "./api-utils";

export interface AuditLogInput {
  adminUserId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
}

/**
 * Best-effort audit log writer for server-side admin routes.
 * Redacts sensitive fields before persisting and safely skips if the
 * admin_audit_logs table is not yet provisioned.
 */
export async function recordAdminAuditLog(
  supabase: SupabaseClient,
  input: AuditLogInput
): Promise<void> {
  try {
    const { error } = await supabase.from("admin_audit_logs").insert({
      admin_user_id: input.adminUserId,
      action: input.action,
      resource_type: input.resourceType,
      resource_id: input.resourceId,
      before_data: input.beforeData ? redactSensitiveFields(input.beforeData) : null,
      after_data: input.afterData ? redactSensitiveFields(input.afterData) : null,
    });

    if (error && !isSupabaseSchemaMissingError(error)) {
      console.warn("Unable to write admin audit log:", error.message);
    }
  } catch (err) {
    console.warn(
      "Unexpected error writing admin audit log:",
      err instanceof Error ? err.message : "unknown"
    );
  }
}
