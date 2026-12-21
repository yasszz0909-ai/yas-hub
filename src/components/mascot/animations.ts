/**
 * Animation State Machine - Versi 2.0
 * Fitur:
 * - Weighted random state transitions
 * - Activity level-based adjustments
 * - Keyframe-based frame animation
 * - Mood-based animation overrides
 * - Easing functions
 * - Particle effects support
 */

import type { MascotConfig } from "./types";

// Animation configuration per state
const ANIMATION_CONFIGS: Record<string, AnimationConfig> = {
  idle: { minDuration: 2000, maxDuration: 5000, weight: 40, frameSpeed: 200 },
  walk: { minDuration: 3000, maxDuration: 8000, weight: 25, frameSpeed: 100 },
  wave: { minDuration: 2000, maxDuration: 4000, weight: 10, frameSpeed: 150 },
  think: { minDuration: 2000, maxDuration: 4000, weight: 10, frameSpeed: 300 },
  sleep: { minDuration: 5000, maxDuration: 10000, weight: 5, frameSpeed: 400 },
  shy: { minDuration: 2000, maxDuration: 4000, weight: 5, frameSpeed: 250 },
  game: { minDuration: 3000, maxDuration: 6000, weight: 3, frameSpeed: 100 },
  stretch: { minDuration: 2000, maxDuration: 4000, weight: 2, frameSpeed: 300 },
  dance: { minDuration: 3000, maxDuration: 6000, weight: 2, frameSpeed: 80 },
  jump: { minDuration: 1000, maxDuration: 2000, weight: 1, frameSpeed: 50 },
  pout: { minDuration: 2000, maxDuration: 4000, weight: 1, frameSpeed: 200 },
  wink: { minDuration: 1000, maxDuration: 2000, weight: 1, frameSpeed: 150 },
};

interface AnimationConfig {
  minDuration: number;
  maxDuration: number;
  weight: number;
  frameSpeed: number;
}

export interface AnimationState {
  current: AnimationStateType;
  frame: number;
  frameTime: number;
  flipped: boolean;
  mood: MascotMood;
}

export type AnimationStateType =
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

export type MascotMood =
  | "happy"
  | "neutral"
  | "shy"
  | "sleepy"
  | "thinking"
  | "excited"
  | "loving"
  | "angry";

// Easing functions
const easings = {
  linear: (t: number) => t,
  easeIn: (t: number) => t * t,
  easeOut: (t: number) => 1 - (1 - t) * (1 - t),
  easeInOut: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  easeInOutQuart: (t: number) =>
    t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,
  easeInOutQuint: (t: number) =>
    t < 0.5 ? 16 * t * t * t * t * t : 1 + Math.pow(-2 * t + 2, 5) / 2,
  easeInBack: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  easeOutBack: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeInOutBack: (t: number) => {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (2 * t - 2) + c2) + 2) / 2;
  },
  easeOutElastic: (t: number) => {
    const c4 = (2 * Math.PI) / 3;
    return t === 0
      ? 0
      : t === 1
      ? 1
      : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
  easeOutBounce: (t: number) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) {
      return n1 * t * t;
    } else if (t < 2 / d1) {
      return n1 * (t -= 1.5 / d1) * t + 0.75;
    } else if (t < 2.5 / d1) {
      return n1 * (t -= 2.25 / d1) * t + 0.9375;
    } else {
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
  },
};

export class AnimationStateMachine {
  private config: AnimationState;
  private activityLevel: "low" | "medium" | "high";
  private mood: MascotMood;

  constructor(activityLevel: "low" | "medium" | "high" = "medium") {
    this.activityLevel = activityLevel;
    this.mood = "neutral";
    this.config = {
      current: "idle",
      frame: 0,
      frameTime: 0,
      flipped: false,
      mood: "neutral",
    };
  }

  /**
   * Get next animation state based on weights and activity level
   */
  private getNextState(): AnimationState["current"] {
    const available: Array<{ state: AnimationState["current"]; weight: number }> = [];

    for (const [state, cfg] of Object.entries(ANIMATION_CONFIGS)) {
      let weight = cfg.weight;

      // Adjust weights based on activity level
      if (this.activityLevel === "low") {
        if (state === "walk" || state === "game" || state === "dance") {
          weight = Math.floor(weight * 0.3);
        }
        if (state === "idle" || state === "sleep") weight = Math.floor(weight * 1.5);
      } else if (this.activityLevel === "high") {
        if (state === "walk" || state === "game" || state === "dance") {
          weight = Math.floor(weight * 1.5);
        }
        if (state === "sleep") weight = Math.floor(weight * 0.3);
      }

      // Adjust weights based on mood
      if (this.mood === "sleepy") {
        if (state === "sleep") weight = Math.floor(weight * 2);
        if (state === "game" || state === "dance") weight = Math.floor(weight * 0.2);
      } else if (this.mood === "excited") {
        if (state === "game" || state === "dance" || state === "wave") {
          weight = Math.floor(weight * 1.5);
        }
        if (state === "sleep") weight = Math.floor(weight * 0.2);
      } else if (this.mood === "shy") {
        if (state === "shy") weight = Math.floor(weight * 2);
        if (state === "wave" || state === "game") weight = Math.floor(weight * 0.3);
      } else if (this.mood === "angry") {
        if (state === "pout") weight = Math.floor(weight * 2);
        if (state === "wave" || state === "game") weight = Math.floor(weight * 0.3);
      }

      if (weight > 0) {
        available.push({ state: state as AnimationState["current"], weight });
      }
    }

    // Weighted random selection
    const totalWeight = available.reduce((sum, item) => sum + item.weight, 0);
    let random = Math.random() * totalWeight;

    for (const item of available) {
      if (random < item.weight) return item.state;
      random -= item.weight;
    }

    return "idle";
  }

  /**
   * Get random duration for a state
   */
  private getRandomDuration(state: AnimationState["current"]): number {
    const cfg = ANIMATION_CONFIGS[state];
    if (!cfg) return 3000;
    return cfg.minDuration + Math.random() * (cfg.maxDuration - cfg.minDuration);
  }

  /**
   * Update animation state
   */
  update(deltaTime: number): AnimationState {
    this.config.frameTime += deltaTime;

    // Check if we should transition to a new state
    if (this.config.frameTime > this.getRandomDuration(this.config.current)) {
      const nextState = this.getNextState();
      this.config.current = nextState;
      this.config.frameTime = 0;
      this.config.frame = 0;

      // Flip character horizontally for walk direction
      if (nextState === "walk") {
        this.config.flipped = Math.random() > 0.5;
      }
    }

    // Animate frames based on state
    const frameSpeed = this.getFrameSpeed(this.config.current);
    if (this.config.frameTime > frameSpeed) {
      this.config.frame = (this.config.frame + 1) % 4;
      this.config.frameTime = 0;
    }

    return { ...this.config };
  }

  private getFrameSpeed(state: AnimationState["current"]): number {
    const cfg = ANIMATION_CONFIGS[state];
    if (!cfg) return 200;
    return cfg.frameSpeed;
  }

  /**
   * Set activity level
   */
  setActivityLevel(level: "low" | "medium" | "high"): void {
    this.activityLevel = level;
  }

  /**
   * Set mood
   */
  setMood(mood: MascotMood): void {
    this.mood = mood;
    this.config.mood = mood;
  }

  /**
   * Force a specific state
   */
  setState(state: AnimationState["current"]): void {
    this.config.current = state;
    this.config.frameTime = 0;
    this.config.frame = 0;
  }

  /**
   * Get current config
   */
  getConfig(): AnimationState {
    return { ...this.config };
  }
}

export const createAnimationMachine = (
  activityLevel: "low" | "medium" | "high" = "medium"
) => new AnimationStateMachine(activityLevel);
