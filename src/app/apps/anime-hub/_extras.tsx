import MiniAppControls from "@/components/mini-apps/MiniAppControls"
import PermissionGate from "@/components/mini-apps/PermissionGate"
import MiniAppChangelog from "@/components/mini-apps/MiniAppChangelog"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"

/**
 * Kontrol, izin, dan changelog MiniApp AnimeHub untuk halaman beranda.
 */
export default async function AnimeHubExtras() {
  const app = await getDynamicMiniAppBySlug("anime-hub")
  if (!app) return null

  return (
    <>
      <MiniAppControls
        miniAppId={app.id}
        miniAppName={app.name}
        latestVersion={app.version}
      />
      <PermissionGate
        miniAppId={app.id}
        declaredPermissions={app.permissions ?? []}
      />
      <MiniAppChangelog
        version={app.version}
        changelog={app.changelog}
        sourceAttribution={app.sourceAttribution}
      />
    </>
  )
}
