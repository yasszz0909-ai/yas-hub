import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";

export interface DeveloperCheckResult {
  isDeveloper: boolean;
  verificationStatus: "none" | "pending" | "approved" | "suspended" | "rejected";
  userId: string | null;
  error: string | null;
  schemaReady: boolean;
}

/**
 * Checks whether the current authenticated user is an approved, active Developer.
 * Never trusts user_metadata or client-supplied roles; always queries Supabase RPC / RLS table.
 * Note: Being a Developer NEVER grants Admin privileges.
 */
export async function checkDeveloperStatus(): Promise<DeveloperCheckResult> {
  if (!isSupabaseConfigured()) {
    return {
      isDeveloper: false,
      verificationStatus: "none",
      userId: null,
      error: "Supabase not configured",
      schemaReady: false,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        isDeveloper: false,
        verificationStatus: "none",
        userId: null,
        error: "Unauthenticated",
        schemaReady: true,
      };
    }

    const { data: profile, error: profileError } = await supabase
      .from("developer_profiles")
      .select("verification_status, is_active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      if (isSupabaseSchemaMissingError(profileError)) {
        return {
          isDeveloper: false,
          verificationStatus: "none",
          userId: user.id,
          error: null,
          schemaReady: false,
        };
      }
      return {
        isDeveloper: false,
        verificationStatus: "none",
        userId: user.id,
        error: "Developer check failed",
        schemaReady: true,
      };
    }

    if (!profile) {
      return {
        isDeveloper: false,
        verificationStatus: "none",
        userId: user.id,
        error: null,
        schemaReady: true,
      };
    }

    const status = profile.verification_status as DeveloperCheckResult["verificationStatus"];
    const approved = status === "approved" && profile.is_active === true;

    return {
      isDeveloper: approved,
      verificationStatus: status,
      userId: user.id,
      error: null,
      schemaReady: true,
    };
  } catch {
    return {
      isDeveloper: false,
      verificationStatus: "none",
      userId: null,
      error: "Internal error",
      schemaReady: true,
    };
  }
}

export async function requireAuthenticatedUser(): Promise<
  { ok: true; userId: string } | { ok: false; redirect: string }
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, redirect: "/login?next=/developer" };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, redirect: "/login?next=/developer" };
  }
  return { ok: true, userId: user.id };
}
