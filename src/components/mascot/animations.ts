/**
 * Animation State Machine
 * Manages mascot animation states with weighted random transitions.
 */

import type { AnimationState, MascotConfig } from "./types";

export interface AnimationConfig {
  minDuration: number;
  maxDuration: number;
  weight: number;
}

const ANIMATION_CONFIGS: Record<string, AnimationConfig> = {
  idle: { minDuration: 2000, maxDuration: 5000, weight: 40 },
  walk: { minDuration: 3000, maxDuration: 8000, weight: 25 },
  wave: { minDuration: 2000, maxDuration: 4000, weight: 10 },
  think: { minDuration: 2000, maxDuration: 4000, weight: 10 },
  sleep: { minDuration: 5000, maxDuration: 10000, weight: 5 },
  shy: { minDuration: 2000, maxDuration: 4000, weight: 5 },
  game: { minDuration: 3000, maxDuration: 6000, weight: 3 },
  stretch: { minDuration: 2000, maxDuration: 4000, weight: 2 },
};

export class AnimationStateMachine {
  private config: AnimationState;
  private activityLevel: "low" | "medium" | "high";

  constructor(activityLevel: "low" | "medium" | "high" = "medium") {
    this.activityLevel = activityLevel;
    this.config = {
      current: "idle",
      frame: 0,
      frameTime: 0,
      flipped: false,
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
        if (state === "walk" || state === "game") weight = Math.floor(weight * 0.3);
        if (state === "idle" || state === "sleep") weight = Math.floor(weight * 1.5);
      } else if (this.activityLevel === "high") {
        if (state === "walk" || state === "game") weight = Math.floor(weight * 1.5);
        if (state === "sleep") weight = Math.floor(weight * 0.3);
      }

      if (weight > 0) {
        available.push({ state: state as AnimationState["current"], weight });
      }
    }

    // Weighted random selection
    const totalWeight = available.reduce((sum, item) => sum + item.weight, 0);
    let random = Math.random() * totalWeight;

    for (const item of available) {
      if (random < item.weight) return item.state as AnimationState["current"];
      random -= item.weight;
    }

    return "idle" as AnimationState["current"];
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

  private getFrameSpeed(state: string): number {
    const speeds: Record<string, number> = {
      idle: 200,
      walk: 100,
      wave: 150,
      think: 300,
      sleep: 400,
      shy: 250,
      game: 100,
      stretch: 300,
    };
    return speeds[state] || 200;
  }

  /**
   * Set activity level
   */
  setActivityLevel(level: "low" | "medium" | "high"): void {
    this.activityLevel = level;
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

export type { AnimationState };
export const createAnimationMachine = (
  activityLevel: "low" | "medium" | "high" = "medium"
) => new AnimationStateMachine(activityLevel);