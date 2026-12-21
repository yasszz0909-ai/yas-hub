/**
 * Spring Drag Physics Engine
 * Implements spring-based dragging, throw physics, wall collision, and gravity.
 * Inspired by zhibai-desktop-pet spring drag physics.
 */

export type { PhysicsState };
import type { PhysicsState, MascotConfig } from "./types";

// Physics constants
const SPRING_STIFFNESS = 0.15;
const SPRING_DAMPING = 0.88;
const GRAVITY = 0.5;
const FRICTION = 0.97;
const WALL_BOUNCE = 0.6;
const GROUND_BOUNCE = 0.5;
const MIN_VELOCITY = 0.1;

export class SpringPhysics {
  private stiffness: number;
  private damping: number;
  private gravity: number;
  private friction: number;
  private wallBounce: number;

  constructor(
    stiffness: number = SPRING_STIFFNESS,
    damping: number = SPRING_DAMPING,
    gravity: number = GRAVITY,
    friction: number = FRICTION,
    wallBounce: number = WALL_BOUNCE
  ) {
    this.stiffness = stiffness;
    this.damping = damping;
    this.gravity = gravity;
    this.friction = friction;
    this.wallBounce = wallBounce;
  }

  /**
   * Spring drag: character follows target with spring effect
   */
  updateSpring(state: PhysicsState, targetX: number, targetY: number): PhysicsState {
    state.ax = (targetX - state.x) * this.stiffness;
    state.ay = (targetY - state.y) * this.stiffness;
    state.vx += state.ax;
    state.vy += state.ay;
    state.vx *= this.damping;
    state.vy *= this.damping;
    state.x += state.vx;
    state.y += state.vy;
    return state;
  }

  /**
   * Throw physics: character moves with momentum after being released
   */
  updateThrow(state: PhysicsState): PhysicsState {
    state.vy += this.gravity;
    state.vx *= this.friction;
    state.vy *= this.friction;
    state.x += state.vx;
    state.y += state.vy;
    return state;
  }

  /**
   * Wall collision detection and bounce
   */
  checkWallCollision(
    state: PhysicsState,
    bounds: { width: number; height: number },
    offsetX: number = 0,
    offsetY: number = 0
  ): PhysicsState {
    let bounced = false;

    // Left wall
    if (state.x < offsetX) {
      state.x = offsetX;
      state.vx = -state.vx * this.wallBounce;
      bounced = true;
    }
    // Right wall
    if (state.x > bounds.width - offsetX) {
      state.x = bounds.width - offsetX;
      state.vx = -state.vx * this.wallBounce;
      bounced = true;
    }
    // Top wall
    if (state.y < offsetY) {
      state.y = offsetY;
      state.vy = -state.vy * this.wallBounce;
      bounced = true;
    }
    // Bottom wall
    if (state.y > bounds.height - offsetY) {
      state.y = bounds.height - offsetY;
      state.vy = -state.vy * GROUND_BOUNCE;
      state.vx *= 0.9; // Friction on ground contact
      bounced = true;
    }

    // Stop tiny movements
    if (Math.abs(state.vx) < MIN_VELOCITY) state.vx = 0;
    if (Math.abs(state.vy) < MIN_VELOCITY) state.vy = 0;

    return state;
  }

  /**
   * Start dragging
   */
  startDrag(state: PhysicsState, mouseX: number, mouseY: number): PhysicsState {
    return {
      ...state,
      isDragging: true,
      dragStartX: mouseX,
      dragStartY: mouseY,
      lastMouseX: mouseX,
      lastMouseY: mouseY,
      lastMouseTime: Date.now(),
    };
  }

  /**
   * Update during drag
   */
  updateDrag(state: PhysicsState, mouseX: number, mouseY: number): PhysicsState {
    // Calculate velocity from mouse movement
    const dx = mouseX - state.lastMouseX;
    const dy = mouseY - state.lastMouseY;
    const dt = Date.now() - state.lastMouseTime;

    state.vx = dx / Math.max(dt, 1);
    state.vy = dy / Math.max(dt, 1);

    state.lastMouseX = mouseX;
    state.lastMouseY = mouseY;
    state.lastMouseTime = Date.now();

    state.x = mouseX;
    state.y = mouseY;

    return state;
  }

  /**
   * End drag and start throw
   */
  endDrag(state: PhysicsState): PhysicsState {
    return {
      ...state,
      isDragging: false,
      isThrowing: true,
    };
  }

  /**
   * Calculate throw velocity from drag
   */
  getThrowVelocity(state: PhysicsState): { vx: number; vy: number } {
    return { vx: state.vx, vy: state.vy };
  }

  /**
   * Reset physics state
   */
  reset(state: PhysicsState): PhysicsState {
    return {
      ...state,
      vx: 0,
      vy: 0,
      ax: 0,
      ay: 0,
      isDragging: false,
      isThrowing: false,
    };
  }
}

export const springPhysics = new SpringPhysics();