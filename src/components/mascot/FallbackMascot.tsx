import type { MascotCharacter } from "./characters";

export function FallbackMascot({ character }: { character: MascotCharacter }) {
  return (
    <div
      role="img"
      aria-label={`Maskot ${character.name} dalam mode ringan`}
      className="flex h-full w-full items-end justify-center"
    >
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-md">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-xl font-bold text-[var(--yh-accent-text)]"
        >
          {character.initial}
        </span>
        <span className="text-xs font-semibold text-[var(--yh-text-primary)]">
          {character.name}
        </span>
        <span className="text-[10px] text-[var(--yh-text-secondary)]">Mode ringan</span>
      </div>
    </div>
  );
}
