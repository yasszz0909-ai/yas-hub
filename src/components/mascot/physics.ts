/**
 * Spring Drag Physics Engine - Versi 2.0
 * Fitur:
 * - Spring-based dragging dengan damping yang dapat disesuaikan
 * - Throw physics dengan momentum yang realistis
 * - Wall collision dengan bounce yang dapat dikonfigurasi
 * - Gravity yang dapat dikonfigurasi
 * - Shake detection (deteksi goyangan)
 * - Parallax mouse following
 * - Velocity tracking untuk animasi yang halus
 */

import type { PhysicsState } from "./types";

// Physics constants - dapat dikonfigurasi per karakter
const DEFAULT_PHYSICS_CONFIG = {
  stiffness: 0.15,
  damping: 0.88,
  gravity: 0.5,
  friction: 0.97,
  wallBounce: 0.6,
  groundBounce: 0.5,
  minVelocity: 0.1,
  shakeThreshold: 15, // piksel per detik untuk deteksi goyangan
  shakeTimeWindow: 500, // ms window untuk deteksi goyangan
  maxShakeCount: 3, // jumlah goyang minimum untuk dianggap shake
};

export class SpringPhysics {
  private stiffness: number;
  private damping: number;
  private gravity: number;
  private friction: number;
  private wallBounce: number;
  private shakeThreshold: number;
  private shakeTimeWindow: number;
  private maxShakeCount: number;

  // Shake detection state
  private shakePositions: Array<{ x: number; y: number; time: number }> = [];
  private shakeCount = 0;
  private lastShakeTime = 0;

  constructor(
    stiffness: number = DEFAULT_PHYSICS_CONFIG.stiffness,
    damping: number = DEFAULT_PHYSICS_CONFIG.damping,
    gravity: number = DEFAULT_PHYSICS_CONFIG.gravity,
    friction: number = DEFAULT_PHYSICS_CONFIG.friction,
    wallBounce: number = DEFAULT_PHYSICS_CONFIG.wallBounce,
    shakeThreshold: number = DEFAULT_PHYSICS_CONFIG.shakeThreshold,
    shakeTimeWindow: number = DEFAULT_PHYSICS_CONFIG.shakeTimeWindow,
    maxShakeCount: number = DEFAULT_PHYSICS_CONFIG.maxShakeCount
  ) {
    this.stiffness = stiffness;
    this.damping = damping;
    this.gravity = gravity;
    this.friction = friction;
    this.wallBounce = wallBounce;
    this.shakeThreshold = shakeThreshold;
    this.shakeTimeWindow = shakeTimeWindow;
    this.maxShakeCount = maxShakeCount;
  }

  /**
   * Spring drag: karakter mengikuti target dengan efek spring yang halus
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
   * Throw physics: karakter bergerak dengan momentum setelah dilepaskan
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
   * Wall collision detection dengan bounce yang dapat dikonfigurasi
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
      state.vy = -state.vy * DEFAULT_PHYSICS_CONFIG.groundBounce;
      state.vx *= 0.9; // Friction pada kontak tanah
      bounced = true;
    }

    // Stop gerakan yang terlalu kecil
    if (Math.abs(state.vx) < DEFAULT_PHYSICS_CONFIG.minVelocity) state.vx = 0;
    if (Math.abs(state.vy) < DEFAULT_PHYSICS_CONFIG.minVelocity) state.vy = 0;

    return state;
  }

  /**
   * Start dragging karakter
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
   * Update selama dragging
   */
  updateDrag(state: PhysicsState, mouseX: number, mouseY: number): PhysicsState {
    const dx = mouseX - state.lastMouseX;
    const dy = mouseY - state.lastMouseY;
    const dt = Date.now() - state.lastMouseTime;

    // Hitung kecepatan gerakan mouse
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
   * Akhir drag dan mulai throw
   */
  endDrag(state: PhysicsState): PhysicsState {
    return {
      ...state,
      isDragging: false,
      isThrowing: true,
    };
  }

  /**
   * Hitung kecepatan throw dari drag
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
      isShaking: false,
      shakeOffsetX: 0,
      shakeOffsetY: 0,
    };
  }

  /**
   * Deteksi goyangan (shake) karakter
   */
  detectShake(state: PhysicsState, mouseX: number, mouseY: number): {
    isShaking: boolean;
    shakeCount: number;
  } {
    const now = Date.now();

    // Tambahkan posisi saat ini
    this.shakePositions.push({ x: mouseX, y: mouseY, time: now });

    // Hapus posisi yang di luar time window
    this.shakePositions = this.shakePositions.filter(
      (p) => now - p.time < this.shakeTimeWindow
    );

    // Hitung perubahan posisi total
    if (this.shakePositions.length >= 2) {
      const first = this.shakePositions[0];
      const last = this.shakePositions[this.shakePositions.length - 1];
      const dx = Math.abs(last.x - first.x);
      const dy = Math.abs(last.y - first.y);
      const totalMovement = dx + dy;

      if (totalMovement > this.shakeThreshold) {
        this.shakeCount++;

        if (this.shakeCount >= this.maxShakeCount) {
          this.shakeCount = 0;
          this.lastShakeTime = now;
          this.shakePositions = [];
          return { isShaking: true, shakeCount: this.shakeCount };
        }
      }
    }

    return { isShaking: false, shakeCount: this.shakeCount };
  }

  /**
   * Reset shake state
   */
  resetShake(state: PhysicsState): PhysicsState {
    return {
      ...state,
      isShaking: false,
      shakeOffsetX: 0,
      shakeOffsetY: 0,
    };
  }

  /**
   * Hitung offset shake untuk animasi
   */
  getShakeOffset(state: PhysicsState, time: number): { x: number; y: number } {
    if (!state.isShaking) return { x: 0, y: 0 };

    const shakeIntensity = 5;
    const shakeFrequency = 20;
    const x = Math.sin(time * shakeFrequency) * shakeIntensity;
    const y = Math.cos(time * shakeFrequency * 0.7) * shakeIntensity;

    return { x, y };
  }

  /**
   * Reset physics state lengkap
   */
  resetAll(state: PhysicsState): PhysicsState {
    return {
      ...state,
      vx: 0,
      vy: 0,
      ax: 0,
      ay: 0,
      isDragging: false,
      isThrowing: false,
      isShaking: false,
      shakeOffsetX: 0,
      shakeOffsetY: 0,
    };
  }
}

export const springPhysics = new SpringPhysics();
