import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";

/**
 * Penulis database server untuk AnimeHub (katalog, mapping, monitoring).
 * Memakai SUPABASE_SERVICE_ROLE_KEY karena RLS hanya memberi SELECT ke pengguna.
 * Mengembalikan null bila service role belum dikonfigurasi.
 */
export function getAnimeDbWriter(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

export function isAnimeDbWriterConfigured(): boolean {
  return isSupabaseAdminConfigured();
}

/**
 * Pembaca database server: utamakan service role, lalu klien sesi bila tersedia.
 */
export async function getAnimeReader(): Promise<SupabaseClient | null> {
  const writer = getAnimeDbWriter();
  if (writer) return writer;
  if (!isSupabaseConfigured()) return null;
  try {
    const { createClient } = await import("@/lib/supabase/server");
    return await createClient();
  } catch {
    return null;
  }
}
