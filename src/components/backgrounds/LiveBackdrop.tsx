"use client";

import { useEffect, useRef } from "react";

/**
 * Latar belakang "hidup" berbasis kanvas.
 *
 * - varian `anime`: kelopak sakura melayang pelan.
 * - varian `hub`: butiran cahaya naik halus.
 *
 * Aturan hemat: jumlah partikel dibatasi, DPR maksimal 1.5, berhenti saat tab
 * tidak terlihat, dan sama sekali tidak berjalan saat prefers-reduced-motion.
 * Tanpa aset eksternal — semua digambar di kanvas.
 */
export type LiveBackdropVariant = "anime" | "hub";

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  alpha: number;
  rotation: number;
  spin: number;
  sway: number;
  phase: number;
}

const ACCENT: Record<LiveBackdropVariant, string> = {
  anime: "249, 115, 22",
  hub: "20, 184, 166",
};

function makeParticle(width: number, height: number, variant: LiveBackdropVariant): Particle {
  const big = variant === "anime";
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    size: big ? 4 + Math.random() * 7 : 1 + Math.random() * 2.2,
    speedX: big ? -0.18 - Math.random() * 0.32 : (Math.random() - 0.5) * 0.12,
    speedY: big ? 0.22 + Math.random() * 0.5 : -0.16 - Math.random() * 0.3,
    alpha: big ? 0.16 + Math.random() * 0.3 : 0.18 + Math.random() * 0.4,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.012,
    sway: big ? 0.2 + Math.random() * 0.5 : 0.06,
    phase: Math.random() * Math.PI * 2,
  };
}

export default function LiveBackdrop({
  variant = "hub",
  className,
}: {
  variant?: LiveBackdropVariant;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let lastTime = performance.now();
    let visible = !document.hidden;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const accent = ACCENT[variant];

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(
        Math.min(variant === "anime" ? 46 : 70, Math.max(18, (width * height) / 32000)),
      );
      particles = Array.from({ length: target }, () => makeParticle(width, height, variant));
    };

    const step = (now: number) => {
      if (!visible) return;
      const delta = Math.min(48, now - lastTime);
      lastTime = now;
      const factor = delta / 16.67;

      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        particle.phase += 0.01 * factor;
        particle.x += (particle.speedX + Math.sin(particle.phase) * particle.sway) * factor;
        particle.y += particle.speedY * factor;
        particle.rotation += particle.spin * factor;

        if (particle.y > height + 24) {
          particle.y = -24;
          particle.x = Math.random() * width;
        } else if (particle.y < -24) {
          particle.y = height + 24;
          particle.x = Math.random() * width;
        }
        if (particle.x < -24) particle.x = width + 24;
        else if (particle.x > width + 24) particle.x = -24;

        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);

        if (variant === "anime") {
          context.beginPath();
          context.ellipse(0, 0, particle.size, particle.size * 0.55, 0, 0, Math.PI * 2);
          context.fillStyle = `rgba(${accent}, ${particle.alpha})`;
          context.fill();
        } else {
          const gradient = context.createRadialGradient(0, 0, 0, 0, 0, particle.size * 4);
          gradient.addColorStop(0, `rgba(${accent}, ${particle.alpha})`);
          gradient.addColorStop(1, `rgba(${accent}, 0)`);
          context.fillStyle = gradient;
          context.beginPath();
          context.arc(0, 0, particle.size * 4, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
      }

      frame = window.requestAnimationFrame(step);
    };

    const start = () => {
      if (frame) return;
      lastTime = performance.now();
      frame = window.requestAnimationFrame(step);
    };

    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else stop();
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-variant={variant}
      className={`yh-live-backdrop ${className ?? ""}`}
    />
  );
}
