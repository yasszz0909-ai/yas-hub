import { APP_ICON_COMPONENTS } from "@/components/icons/AppIcon";
import { YasMark, YasWordmark } from "@/components/icons/YasLogo";

const SIZES = [16, 20, 24, 32, 48] as const;

export default function DevIconsPage() {
  const entries = Object.entries(APP_ICON_COMPONENTS) as [string, React.ComponentType<{ size?: number }>][];

  return (
    <section className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 text-[var(--yh-text-primary)]">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Pratinjau Ikon</h1>
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Grid 24, stroke 1.75, memakai currentColor. Uji di ukuran 16–48 px pada tema terang dan gelap.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-6">
        <YasMark size={32} className="text-[var(--yh-accent-text)]" />
        <YasWordmark size={32} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {entries.map(([key, Icon]) => (
          <div
            key={key}
            className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
          >
            <p className="font-mono text-xs text-[var(--yh-text-muted)]">{key}</p>
            <div className="flex flex-wrap items-end gap-4 text-[var(--yh-text-primary)]">
              {SIZES.map((size) => (
                <div key={size} className="flex flex-col items-center gap-1">
                  <Icon size={size} />
                  <span className="text-[10px] text-[var(--yh-text-muted)]">{size}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-4 rounded-[var(--yh-radius-control)] bg-zinc-900 p-3 text-white">
              {[16, 24, 32, 48].map((size) => (
                <div key={size} className="flex flex-col items-center gap-1">
                  <Icon size={size} />
                  <span className="text-[10px] text-zinc-400">{size}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
