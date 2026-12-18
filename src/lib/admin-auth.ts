import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export interface AdminCheckResult {
  isAdmin: boolean;
  userId: string | null;
  error: string | null;
}

/**
 * Memeriksa apakah user saat ini adalah Admin.
 * Menggunakan fungsi RPC is_admin() di Supabase yang mengakses sumber otoritatif.
 * Tidak mempercayai role dari client state atau request body.
 */
export async function checkAdminStatus(): Promise<AdminCheckResult> {
  if (!isSupabaseConfigured()) {
    return { isAdmin: false, userId: null, error: "Supabase not configured" };
  }

  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { isAdmin: false, userId: null, error: "Unauthenticated" };
    }

    // Panggil fungsi RPC is_admin() yang ada di database
    // Fungsi ini menggunakan SECURITY DEFINER dan auth.uid() untuk mengakses profiles
    // Tidak memasukkan user_id dari client untuk mencegah privilege escalation
    const { data, error } = await supabase.rpc("is_admin");

    if (error) {
      const isSchemaMissing =
        error.code === "PGRST202" ||
        error.message?.includes("schema cache") ||
        error.message?.includes("does not exist");
      if (!isSchemaMissing) {
        console.error("Error checking admin status:", error);
      }
      return { isAdmin: false, userId: user.id, error: "Admin check failed" };
    }

    return { isAdmin: data === true, userId: user.id, error: null };
  } catch (error) {
    console.error("Unexpected error in checkAdminStatus:", error);
    return { isAdmin: false, userId: null, error: "Internal error" };
  }
}

/**
 * Middleware helper untuk melindungi route Admin.
 * Mengembalikan redirect ke login jika bukan admin.
 */
export async function requireAdmin(): Promise<
  { isAdmin: true; userId: string } | { isAdmin: false; redirect: string }
> {
  const result = await checkAdminStatus();

  if (!result.isAdmin) {
    return { isAdmin: false, redirect: "/login?next=/admin" };
  }

  return { isAdmin: true, userId: result.userId! };
}

export function isAdminResult(
  result: { isAdmin: true; userId: string } | { isAdmin: false; redirect: string }
): result is { isAdmin: true; userId: string } {
  return result.isAdmin;
}

/**
 * Type guard untuk memastikan user adalah admin di Server Components
 */
export async function assertAdmin(): Promise<string> {
  const result = await requireAdmin();
  const redirectUrl = result.isAdmin ? null : (result as { isAdmin: false; redirect: string }).redirect;
  if (!result.isAdmin && redirectUrl) {
    // Di Server Component, kita bisa redirect langsung
    const { redirect } = await import("next/navigation");
    redirect(redirectUrl);
  }
  return (result as { isAdmin: true; userId: string }).userId;
}