/**
 * ContextMenu Component
 * Right-click context menu for mascot options
 */

interface ContextMenuProps {
  visible: boolean;
  x: number;
  y: number;
  onClose: () => void;
  onToggleMascot: () => void;
  onOpenSettings: () => void;
  onToggleQuietMode: () => void;
  onToggleSpeech: () => void;
}

export function ContextMenu({
  visible,
  x,
  y,
  onClose,
  onToggleMascot,
  onOpenSettings,
  onToggleQuietMode,
  onToggleSpeech,
}: ContextMenuProps) {
  if (!visible) return null;

  return (
    <div
      className="absolute z-[70] bg-[var(--yh-bg-card)] border border-[var(--yh-border-surface)] rounded-[var(--yh-radius-card)] shadow-[var(--yh-shadow-card)] p-1"
      style={{ left: x, top: y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="px-2 py-1">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onClose();
            onToggleMascot();
          }}
          className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--yh-text-primary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] rounded-[var(--yh-radius-control)] transition-colors"
        >
          👁️ Tampilkan/Sembunyikan
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onClose();
            onOpenSettings();
          }}
          className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--yh-text-primary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] rounded-[var(--yh-radius-control)] transition-colors"
        >
          ⚙️ Pengaturan
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onClose();
            onToggleQuietMode();
          }}
          className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] rounded-[var(--yh-radius-control)] transition-colors"
        >
          🤫 Mode Tenang
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onClose();
            onToggleSpeech();
          }}
          className="flex items-center gap-2 w-full px-3 py-2 text-xs text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] rounded-[var(--yh-radius-control)] transition-colors"
        >
          💬 Bicara
        </button>
      </div>
    </div>
  );
}
