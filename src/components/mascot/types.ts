/**
 * Mascot Type Definitions
 * Versi 2.0 - Struktur yang lebih modular dan type-safe
 */

import type { ReactNode } from "react";

export interface MascotConfig {
  enabled: boolean;
  characterId: string;
  name: string;
  position: MascotPosition;
  size: "small" | "medium" | "large";
  opacity: number;
  activityLevel: "low" | "medium" | "high";
  quietMode: boolean;
  speechEnabled: boolean;
  mood: MascotMood;
  customizations: CharacterCustomization;
}

export type MascotPosition =
  | "bottom-left"
  | "bottom-right"
  | "top-left"
  | "top-right"
  | "hidden";

export type MascotMood =
  | "happy"
  | "neutral"
  | "shy"
  | "sleepy"
  | "thinking"
  | "excited"
  | "loving"
  | "angry";

export interface CharacterCustomization {
  hairColor?: string;
  eyeColor?: string;
  skinColor?: string;
  outfit?: string;
  accessory?: string;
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
  isShaking: boolean;
  dragStartX: number;
  dragStartY: number;
  lastMouseX: number;
  lastMouseY: number;
  lastMouseTime: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
}

export interface AnimationState {
  current: MascotAnimationState;
  frame: number;
  frameTime: number;
  flipped: boolean;
  mood: MascotMood;
}

export type MascotAnimationState =
  | "idle"
  | "walk"
  | "wave"
  | "think"
  | "sleep"
  | "shy"
  | "game"
  | "stretch"
  | "dance"
  | "jump"
  | "pout"
  | "wink";

export interface CharacterDefinition {
  id: string;
  name: string;
  svg: string;
  imageUrl?: string;
  viewBox: string;
  width: number;
  height: number;
  defaultSize: "small" | "medium" | "large";
  expressions: Record<string, string>; // mood -> svg override
  accessories: AccessoryDefinition[];
}

export interface AccessoryDefinition {
  id: string;
  name: string;
  svg: string;
  position: { x: number; y: number };
  scale: number;
}

export interface SpeechBubbleState {
  visible: boolean;
  text: string;
  x: number;
  y: number;
  mood: MascotMood;
}

export interface MascotInstance {
  id: string;
  config: MascotConfig;
  physics: PhysicsState;
  animation: AnimationState;
}

export type MascotEvent =
  | "click"
  | "doubleClick"
  | "longPress"
  | "dragStart"
  | "drag"
  | "dragEnd"
  | "throw"
  | "shake"
  | "interaction"
  | "idleStart"
  | "idleEnd";

export interface MascotEventHandler {
  (event: MascotEvent, data?: any): void;
}
