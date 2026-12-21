/**
 * MascotDisplay Component
 * Renders the mascot SVG with animation frames
 */

import type { CharacterDefinition } from "../characters";
import type { AnimationState } from "../animations";
import type { PhysicsState } from "../types";

interface MascotDisplayProps {
  character: CharacterDefinition;
  animation: AnimationState;
  physics: PhysicsState;
  size: "small" | "medium" | "large";
  opacity: number;
  flipped: boolean;
}

const SIZE_MAP = {
  small: { width: 80, height: 80 },
  medium: { width: 120, height: 120 },
  large: { width: 160, height: 160 },
};

export function MascotDisplay({
  character,
  animation,
  physics,
  size,
  opacity,
  flipped,
}: MascotDisplayProps) {
  const dims = SIZE_MAP[size];

  // Calculate position from physics
  const style = {
    left: physics.x,
    top: physics.y,
    width: dims.width,
    height: dims.height,
    opacity,
    transform: flipped ? "scaleX(-1)" : "scaleX(1)",
  };

  return (
    <div
      style={style}
      className="absolute pointer-events-none z-[60]"
    >
      <div
        dangerouslySetInnerHTML={{ __html: character.svg }}
        className="w-full h-full"
      />
    </div>
  );
}
