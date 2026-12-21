/**
 * SpeechBubble Component
 * Speech bubble with directional tail for mascot messages
 */

interface SpeechBubbleProps {
  visible: boolean;
  text: string;
  x: number;
  y: number;
  size: "small" | "medium" | "large";
}

const SIZE_MAP = {
  small: { width: 120, height: 40 },
  medium: { width: 160, height: 48 },
  large: { width: 200, height: 56 },
};

export function SpeechBubble({
  visible,
  text,
  x,
  y,
  size = "medium",
}: SpeechBubbleProps) {
  if (!visible || !text) return null;

  const dims = SIZE_MAP[size];

  return (
    <div
      className="fixed z-[70] pointer-events-none"
      style={{
        left: x + 40 - dims.width / 2,
        top: y - dims.height - 12,
        width: dims.width,
      }}
    >
      <div className="bg-[var(--yh-accent)] text-white px-3 py-1.5 rounded-[var(--yh-radius-control)] text-xs font-medium shadow-[var(--yh-shadow-card)] whitespace-normal">
        {text}
      </div>
      {/* Bubble tail */}
      <div
        className="w-0 h-0 border-4 border-t-[var(--yh-accent)] border-r-transparent border-b-transparent border-l-transparent"
        style={{
          position: "absolute",
          bottom: "-8px",
          left: "50%",
          transform: "translateX(-50%)",
        }}
      />
    </div>
  );
}
