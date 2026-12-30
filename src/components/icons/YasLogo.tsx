export function YasMark({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="2" width="28" height="28" rx="9" fill="currentColor" opacity="0.14" />
      <path
        d="M9.5 9.25 16 17.25v6.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 9.25 16 17.25"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="23.75" r="1.7" fill="currentColor" />
    </svg>
  );
}

export function YasWordmark({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <YasMark size={size} className="text-[var(--yh-accent-text)]" />
      <span className="text-[15px] font-bold tracking-tight text-[var(--yh-text-primary)]">
        Yas<span className="text-[var(--yh-accent-text)]">Hub</span>
      </span>
    </span>
  );
}
