import Link from "next/link"
import AnnouncementBanner from "@/components/announcements/AnnouncementBanner"
import InstalledStrip from "@/components/dashboard/InstalledStrip"
import {
  getDynamicImplementedMiniApps,
  getRoute,
} from "@/mini-apps/dynamic-registry"

export default async function DashboardOverview() {
  const apps = (await getDynamicImplementedMiniApps()).filter(
    (app) => app.availabilityStatus === "active"
  )

  return (
    <section className="min-h-screen pb-24 pt-6 sm:pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <AnnouncementBanner />

        <header className="relative isolate overflow-hidden rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 -z-10 h-44 w-44 rounded-full bg-[var(--yh-accent-soft)] blur-3xl"
          />
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
            Yas-Hub
          </p>
          <h1 className="mb-3 text-3xl font-bold text-[var(--yh-text-primary)] sm:text-4xl">
            Selamat datang di Yas-Hub.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--yh-text-secondary)] sm:text-lg">
            Satu Hub, Banyak Dunia. Akses berbagai MiniApp dari satu tempat dan
            lanjutkan ke alat yang Anda butuhkan.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-medium text-[var(--yh-text-secondary)]">
            <span className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-3 py-1">
              {apps.length} MiniApp Tersedia
            </span>
            <span className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-3 py-1">
              Pemrosesan Lokal Rp0
            </span>
          </div>
        </header>

        <InstalledStrip allApps={apps} />

        <section className="mt-10" aria-labelledby="quick-access-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="quick-access-heading"
                className="text-2xl font-bold text-[var(--yh-text-primary)]"
              >
                Akses Cepat
              </h2>
              <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
                MiniApp yang tersedia saat ini.
              </p>
            </div>
            <Link
              href="/apps"
              className="rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Jelajahi semua MiniApp
            </Link>
          </div>

          {apps.length > 0 ? (
            <div className="grid gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
              {apps.map((app) => (
                <Link
                  key={app.id}
                  href={getRoute(app.slug)}
                  className="group rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-all duration-[var(--yh-duration)] hover:[transform:var(--yh-hover-transform)] hover:border-[var(--yh-accent)] hover:shadow-[var(--yh-shadow-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <span
                    aria-hidden="true"
                    className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-2xl text-[var(--yh-accent-text)]"
                  >
                    {app.icon}
                  </span>
                  <h3 className="text-lg font-semibold text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] group-hover:text-[var(--yh-accent-text)]">
                    {app.name}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
                    {app.description}
                  </p>
                  <span className="mt-4 inline-block text-sm font-medium text-[var(--yh-accent-text)]">
                    Buka MiniApp
                    <span aria-hidden="true"> →</span>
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

        <div className="mt-10 grid gap-[var(--yh-gap-grid)] md:grid-cols-2">
          <section
            aria-labelledby="explore-heading"
            className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
          >
            <h2
              id="explore-heading"
              className="text-xl font-bold text-[var(--yh-text-primary)]"
            >
              Jelajahi MiniApps
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--yh-text-secondary)]">
              Buka katalog untuk mencari dan memfilter aplikasi berdasarkan
              kebutuhan Anda.
            </p>
            <Link
              href="/apps"
              className="mt-5 inline-flex rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Buka katalog
            </Link>
          </section>

          <section
            aria-labelledby="favorites-heading"
            className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
          >
            <h2
              id="favorites-heading"
              className="text-xl font-bold text-[var(--yh-text-primary)]"
            >
              MiniApp Favorit
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--yh-text-secondary)]">
              Simpan alat yang paling sering digunakan agar mudah dibuka kembali
              dari akun Anda.
            </p>
            <Link
              href="/favorit"
              className="mt-5 inline-flex rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Lihat favorit
            </Link>
          </section>
        </div>
      </div>
    </section>
  )
}