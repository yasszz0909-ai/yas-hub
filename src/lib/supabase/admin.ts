import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Checks whether server-side Supabase Admin operations are configured.
 * Strictly requires both NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 * Never expose SUPABASE_SERVICE_ROLE_KEY to the browser or NEXT_PUBLIC_*.
 */
export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      serviceKey &&
      !url.includes("your-project-ref") &&
      !serviceKey.includes("your-service-role-key")
  );
}

/**
 * Creates a stateless server-only Supabase Admin client using service role key.
 * Must ONLY be called after verifying server-side admin authorization via checkAdminStatus().
 */
export function createAdminClient(): SupabaseClient {
  if (!isSupabaseAdminConfigured()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi pada environment server."
    );
  }

  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
