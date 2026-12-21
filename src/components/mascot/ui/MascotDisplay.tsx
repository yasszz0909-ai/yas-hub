/**
 * MascotDisplay Component
 * Renders the mascot SVG with animation frames
 */

import type { CharacterDefinition, PhysicsState } from "../types";
import type { AnimationState } from "../animations";

interface MascotDisplayProps {
  character: CharacterDefinition;
  animation: AnimationState;
  physics: PhysicsState;
  size: "small" | "medium" | "large";
  opacity: number;
  flipped: boolean;
}

export function MascotDisplay({
  character,
  flipped,
}: MascotDisplayProps) {
  return (
    <div
      style={{ transform: flipped ? "scaleX(-1)" : "scaleX(1)" }}
      className="w-full h-full pointer-events-none"
    >
      {character.imageUrl ? (
        <img
          src={character.imageUrl}
          alt={character.name}
          draggable={false}
          className="w-full h-full object-contain select-none"
        />
      ) : (
        <div
          className="w-full h-full"
          dangerouslySetInnerHTML={{ __html: character.svg }}
        />
      )}
    </div>
  );
}
