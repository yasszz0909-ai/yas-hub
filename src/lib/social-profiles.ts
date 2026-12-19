import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export interface PublicSocialProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export function getProfileFromAuthUser(user: User): PublicSocialProfile {
  const displayName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    user.email?.split("@")[0] ||
    `Pengguna #${user.id.slice(0, 6)}`;

  const avatarUrl =
    typeof user.user_metadata?.avatar_url === "string" && user.user_metadata.avatar_url.trim()
      ? user.user_metadata.avatar_url.trim()
      : typeof user.user_metadata?.picture === "string" && user.user_metadata.picture.trim()
        ? user.user_metadata.picture.trim()
        : null;

  return {
    id: user.id,
    displayName,
    avatarUrl,
  };
}

/**
 * Safely resolves non-sensitive displayName & avatarUrl for social features (Stories & Chat).
 * Never returns emails, roles, or private metadata.
 */
export async function resolvePublicSocialProfiles(
  userIds: string[],
  currentUser?: User | null
): Promise<Map<string, PublicSocialProfile>> {
  const map = new Map<string, PublicSocialProfile>();
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));

  if (currentUser) {
    map.set(currentUser.id, getProfileFromAuthUser(currentUser));
  }

  for (const id of uniqueIds) {
    if (!map.has(id)) {
      map.set(id, {
        id,
        displayName: `Pengguna #${id.slice(0, 6)}`,
        avatarUrl: null,
      });
    }
  }

  if (uniqueIds.length === 0 || !isSupabaseAdminConfigured()) {
    return map;
  }

  try {
    const admin = createAdminClient();
    const { data: profileRows } = await admin
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", uniqueIds);

    for (const row of profileRows ?? []) {
      const id = String(row.id);
      const existing = map.get(id);
      const fullName =
        typeof row.full_name === "string" && row.full_name.trim()
          ? row.full_name.trim()
          : existing?.displayName || `Pengguna #${id.slice(0, 6)}`;
      const avatarUrl =
        typeof row.avatar_url === "string" && row.avatar_url.trim()
          ? row.avatar_url.trim()
          : existing?.avatarUrl ?? null;

      map.set(id, { id, displayName: fullName, avatarUrl });
    }
  } catch {
    // Graceful fallback to default labels if lookup fails
  }

  return map;
}
