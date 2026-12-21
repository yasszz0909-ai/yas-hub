/**
 * Mascot Type Definitions
 */

export interface MascotConfig {
  enabled: boolean;
  characterId: string;
  name: string;
  position: "bottom-left" | "bottom-right" | "top-left" | "top-right" | "hidden";
  size: "small" | "medium" | "large";
  opacity: number;
  activityLevel: "low" | "medium" | "high";
  quietMode: boolean;
  speechEnabled: boolean;
}

export interface MascotPosition {
  x: number;
  y: number;
}

export interface PhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  isDragging: boolean;
  isThrowing: boolean;
  dragStartX: number;
  dragStartY: number;
  lastMouseX: number;
  lastMouseY: number;
  lastMouseTime: number;
}

export interface AnimationState {
  current: "idle" | "walk" | "wave" | "think" | "sleep" | "shy" | "game" | "stretch";
  frame: number;
  frameTime: number;
  flipped: boolean;
}

export interface MascotInstance {
  id: string;
  config: MascotConfig;
  physics: PhysicsState;
  animation: AnimationState;
}

export interface CharacterDefinition {
  id: string;
  name: string;
  svg: string;
  viewBox: string;
  width: number;
  height: number;
  defaultSize: "small" | "medium" | "large";
}

export interface SpeechBubbleState {
  visible: boolean;
  text: string;
  x: number;
  y: number;
}

export type Mood = "happy" | "neutral" | "shy" | "sleepy" | "thinking" | "excited";