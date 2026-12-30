import Link from "next/link"
import AnnouncementBanner from "@/components/announcements/AnnouncementBanner"
import LiveBackdrop from "@/components/backgrounds/LiveBackdrop"
import { AppIcon } from "@/components/icons/AppIcon"
import InstalledStrip from "@/components/dashboard/InstalledStrip"
import DashboardClientShell from "@/components/dashboard/DashboardClientShell"
import {
  getDynamicImplementedMiniApps,
  getRoute,
} from "@/mini-apps/dynamic-registry"

export default async function DashboardOverview() {
  const apps = (await getDynamicImplementedMiniApps()).filter(
    (app) => app.availabilityStatus === "active"
  )

  return (
    <>
      <LiveBackdrop variant="hub" />
      <section className="relative z-10 min-h-screen pb-24 pt-6 sm:pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
        <AnnouncementBanner />

        <DashboardClientShell activeCount={apps.length} />

        <InstalledStrip allApps={apps} />

        <section aria-labelledby="quick-access-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="quick-access-heading"
                className="text-2xl font-bold text-[var(--yh-text-primary)]"
              >
                Rekomendasi & Akses Cepat
              </h2>
              <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
                MiniApp aktif yang siap digunakan langsung dari katalog Yas-Hub.
              </p>
            </div>
            <Link
              href="/apps"
              className="rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline"
            >
              Jelajahi semua MiniApp
            </Link>
          </div>

          {apps.length > 0 ? (
            <div className="yh-stagger grid gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
              {apps.map((app) => (
                <Link
                  key={app.id}
                  href={getRoute(app.slug)}
                  className="group rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-all duration-[var(--yh-duration)] hover:[transform:var(--yh-hover-transform)] hover:border-[var(--yh-accent)] hover:shadow-[var(--yh-shadow-card-hover)]"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-xl text-[var(--yh-accent-text)]"
                    >
                      <AppIcon name={app.icon} size={24} />
                    </span>
                    <span className="text-xs font-medium text-[var(--yh-text-muted)]">
                      v{app.version ?? "1.0.0"}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] group-hover:text-[var(--yh-accent-text)]">
                    {app.name}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
                    {app.description}
                  </p>
                  <span className="mt-4 inline-block text-sm font-medium text-[var(--yh-accent-text)]">
                    Buka MiniApp →
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] text-[var(--yh-text-secondary)]">
              Belum ada MiniApp aktif di registry. Katalog tetap tersedia untuk
              melihat status aplikasi.
            </div>
          )}
        </section>

        <section
          aria-labelledby="appearance-cta-heading"
          className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2
            id="appearance-cta-heading"
            className="text-xl font-bold text-[var(--yh-text-primary)]"
          >
            Personalisasi Tampilan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--yh-text-secondary)]">
            Atur 5 gaya UI, mode terang/gelap, aksen, radius, kepadatan, dan animasi dengan sinkronisasi cloud.
          </p>
          <Link
            href="/pengaturan"
            className="mt-5 inline-flex rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            Buka Appearance Studio
          </Link>
        </section>
      </div>
      </section>
    </>
  )
}