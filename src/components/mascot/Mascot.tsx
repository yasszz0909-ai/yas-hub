"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MascotConfig } from "./types";
import { CHARACTERS, DEFAULT_CHARACTER_ID } from "./characters";
import { springPhysics } from "./physics";
import { createAnimationMachine } from "./animations";
import { MascotDisplay } from "./ui/MascotDisplay";
import { SpeechBubble } from "./ui/SpeechBubble";
import { SettingsPanel } from "./ui/SettingsPanel";
import { ContextMenu } from "./ui/ContextMenu";

const MASCOT_STORAGE_KEY = "yas-hub:mascot:v3";

const MESSAGES = [
  "Selamat datang di Yas-Hub!",
  "Coba buka MiniApp baru!",
  "Butuh bantuan? Klik saya!",
  "Jangan lupa cek Stories terbaru.",
  "Admin Center buat pengaturan lanjutan.",
  "Halo! Ada yang bisa saya bantu?",
  "Yas-Hub: Satu Hub, Banyak Dunia.",
  "Aku di sini selalu menemanimu.",
  "Coba klik saya lagi!",
  "Hari ini juga cerah, kan?",
];

const CLICK_MESSAGES = [
  "Ehehe~",
  "Ada apa?",
  "Jangan dicolek-colek ya~",
  "Aku di sini!",
  "Mau main apa?",
  "Hai hai~",
  "Kanna siap menemani!",
];

const EMOTES = ["✨", "💗", "🎵", "⭐", "😊", "🌸"];
const REACTIONS = ["hop", "wiggle", "squash", "spin"] as const;
type Reaction = (typeof REACTIONS)[number];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

const DEFAULT_CONFIG: MascotConfig = {
  enabled: true,
  characterId: DEFAULT_CHARACTER_ID,
  name: "Kanna",
  position: "bottom-left",
  size: "medium",
  opacity: 100,
  activityLevel: "medium",
  quietMode: false,
  speechEnabled: true,
  mood: "neutral",
  customizations: {},
};

interface MascotProps {
  userRole?: string | null;
}

const SIZE_PX = { small: 64, medium: 80, large: 96 } as const;

function cornerFor(position: MascotConfig["position"], size: MascotConfig["size"]) {
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const box = SIZE_PX[size];
  const margin = 24;
  const top = margin + 64;
  switch (position) {
    case "bottom-right":
      return { x: vw - box - margin, y: vh - box - margin };
    case "top-left":
      return { x: margin, y: top };
    case "top-right":
      return { x: vw - box - margin, y: top };
    default:
      return { x: margin, y: vh - box - margin };
  }
}

export function Mascot({ userRole }: MascotProps) {
  void userRole;
  const [, setRenderTick] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const sizeRef = useRef<MascotConfig["size"]>(DEFAULT_CONFIG.size);
  const lastAnimSigRef = useRef("");
  const bubbleTimerRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const wasNearRef = useRef(false);
  const lastNearReactionRef = useRef(0);
  const [config, setConfig] = useState<MascotConfig>(DEFAULT_CONFIG);
  const [isDragging, setIsDragging] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [reaction, setReaction] = useState<{ name: Reaction; key: number } | null>(null);
  const [particles, setParticles] = useState<
    Array<{ id: number; emoji: string; left: number; top: number }>
  >([]);

  // Physics state
  const physicsRef = useRef({
    x: 50,
    y: 50,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    isDragging: false,
    isThrowing: false,
    isShaking: false,
    dragStartX: 0,
    dragStartY: 0,
    lastMouseX: 0,
    lastMouseY: 0,
    lastMouseTime: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
  });

  // Animation machine
  const animationMachine = createAnimationMachine(config.activityLevel);

  const triggerReaction = useCallback((name: Reaction) => {
    setReaction((prev) => ({ name, key: (prev?.key ?? 0) + 1 }));
    if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = window.setTimeout(() => setReaction(null), name === "spin" ? 800 : 700);
  }, []);

  const spawnParticle = useCallback((emoji: string) => {
    const id = Date.now() + Math.random();
    setParticles((prev) => [
      ...prev.slice(-4),
      { id, emoji, left: 22 + Math.random() * 36, top: 4 },
    ]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 1500);
  }, []);

  const speak = useCallback(
    (text?: string) => {
      if (config.quietMode || !config.speechEnabled) return;
      const msg = text ?? pick(MESSAGES);
      setBubbleText(msg);
      setBubbleVisible(true);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => setBubbleVisible(false), 3200);
    },
    [config.quietMode, config.speechEnabled]
  );

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current);
    };
  }, []);

  // Load config from localStorage and place mascot at its corner
  useEffect(() => {
    const place = (pos: MascotConfig["position"], size: MascotConfig["size"]) => {
      const c = cornerFor(pos, size);
      const st = physicsRef.current;
      st.x = c.x;
      st.y = c.y;
      st.vx = 0;
      st.vy = 0;
    };
    place(DEFAULT_CONFIG.position, DEFAULT_CONFIG.size);
    try {
      const raw = localStorage.getItem(MASCOT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const next = { ...DEFAULT_CONFIG, ...parsed } as MascotConfig;
          setConfig(next);
          sizeRef.current = next.size;
          place(next.position, next.size);
          animationMachine.setActivityLevel(parsed.activityLevel || "medium");
        }
      }
    } catch {
      // Ignore storage errors
    }
    setRenderTick((t) => t + 1);
  }, []);

  useEffect(() => {
    sizeRef.current = config.size;
  }, [config.size]);

  // Save config to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(MASCOT_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }, [config]);

  // Animation loop
  useEffect(() => {
    let lastTime = Date.now();
    let rafId: number;

    const loop = () => {
      const now = Date.now();
      const deltaTime = now - lastTime;
      lastTime = now;

      const state = physicsRef.current;
      const box = SIZE_PX[sizeRef.current];
      const bounds = {
        width: window.innerWidth - box,
        height: window.innerHeight - box,
      };
      const prevX = state.x;
      const prevY = state.y;

      if (state.isDragging) {
        // Dragging - position is updated by pointer handlers
      } else {
        if (!state.isThrowing && Math.random() < 0.05) {
          state.vx += (Math.random() - 0.5) * 0.6;
        }
        springPhysics.updateThrow(state);
        springPhysics.checkWallCollision(state, bounds, 24, 24);
      }

      // Apply shake offset if shaking
      if (state.isShaking) {
        const shake = springPhysics.getShakeOffset(state, now);
        state.shakeOffsetX = shake.x;
        state.shakeOffsetY = shake.y;
      } else {
        state.shakeOffsetX = 0;
        state.shakeOffsetY = 0;
      }

      // Update animation
      animationMachine.update(deltaTime);
      const anim = animationMachine.getConfig();
      const animSig = `${anim.current}:${anim.frame}:${anim.flipped}:${anim.mood}`;
      const moved =
        Math.abs(state.x - prevX) > 0.05 || Math.abs(state.y - prevY) > 0.05;
      if (moved || animSig !== lastAnimSigRef.current) {
        lastAnimSigRef.current = animSig;
        setRenderTick((t) => (t + 1) % 1000000);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Random message system
  useEffect(() => {
    if (!config.enabled || config.quietMode || !config.speechEnabled) return;

    const interval = setInterval(() => {
      if (Math.random() < 0.15) speak();
    }, 5000);

    return () => clearInterval(interval);
  }, [config.enabled, config.quietMode, config.speechEnabled, speak]);

  // Idle reactions (PNGTuber-like liveliness)
  useEffect(() => {
    if (!config.enabled) return;
    const ms = config.activityLevel === "high" ? 5000 : config.activityLevel === "low" ? 14000 : 9000;
    const interval = setInterval(() => {
      if (physicsRef.current.isDragging || settingsVisible) return;
      triggerReaction(pick(REACTIONS));
      if (Math.random() < 0.65) spawnParticle(pick(EMOTES));
    }, ms);
    return () => clearInterval(interval);
  }, [config.enabled, config.activityLevel, settingsVisible, triggerReaction, spawnParticle]);

  // Pointer tracking: turn toward cursor and notice when it comes close
  useEffect(() => {
    if (!config.enabled) return;
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      const state = physicsRef.current;
      const box = SIZE_PX[sizeRef.current];
      const dist = Math.hypot(e.clientX - (state.x + box / 2), e.clientY - (state.y + box / 2));
      if (dist < 120) {
        if (
          !wasNearRef.current &&
          !state.isDragging &&
          Date.now() - lastNearReactionRef.current > 5000
        ) {
          lastNearReactionRef.current = Date.now();
          triggerReaction("hop");
          spawnParticle("💗");
          if (Math.random() < 0.35) speak("Hai~");
        }
        wasNearRef.current = true;
        setRenderTick((t) => (t + 1) % 1000000);
      } else {
        if (wasNearRef.current) {
          wasNearRef.current = false;
          setRenderTick((t) => (t + 1) % 1000000);
        }
        if (dist < 320) setRenderTick((t) => (t + 1) % 1000000);
      }
    };
    window.addEventListener("pointermove", onPointerMove);
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [config.enabled, triggerReaction, spawnParticle, speak]);

  const toggleMascot = () => {
    setConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const selectCharacter = (id: string) => {
    setConfig((prev) => ({ ...prev, characterId: id, name: CHARACTERS[id]?.name || id }));
  };

  const setPosition = (pos: MascotConfig["position"]) => {
    setConfig((prev) => ({ ...prev, position: pos }));
    const c = cornerFor(pos, config.size);
    const st = physicsRef.current;
    st.x = c.x;
    st.y = c.y;
    st.vx = 0;
    st.vy = 0;
    setRenderTick((t) => t + 1);
  };

  const setSize = (size: MascotConfig["size"]) => {
    setConfig((prev) => ({ ...prev, size }));
  };

  const setOpacity = (opacity: number) => {
    setConfig((prev) => ({ ...prev, opacity }));
  };

  const setActivityLevel = (level: MascotConfig["activityLevel"]) => {
    setConfig((prev) => ({ ...prev, activityLevel: level }));
    animationMachine.setActivityLevel(level);
  };

  const toggleQuietMode = () => {
    setConfig((prev) => ({ ...prev, quietMode: !prev.quietMode }));
  };

  const toggleSpeech = () => {
    setConfig((prev) => ({ ...prev, speechEnabled: !prev.speechEnabled }));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragMovedRef.current = false;
    dragOffsetRef.current = {
      x: e.clientX - physicsRef.current.x,
      y: e.clientY - physicsRef.current.y,
    };
    setIsDragging(true);
    physicsRef.current = springPhysics.startDrag(
      physicsRef.current,
      e.clientX,
      e.clientY
    );
  };

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: PointerEvent) => {
      const state = physicsRef.current;
      if (Math.hypot(e.clientX - state.dragStartX, e.clientY - state.dragStartY) > 5) {
        dragMovedRef.current = true;
      }
      const nx = e.clientX - dragOffsetRef.current.x;
      const ny = e.clientY - dragOffsetRef.current.y;
      const now = Date.now();
      const dt = Math.max(now - state.lastMouseTime, 1);
      state.vx = (nx - state.x) / dt;
      state.vy = (ny - state.y) / dt;
      state.x = nx;
      state.y = ny;
      state.lastMouseX = e.clientX;
      state.lastMouseY = e.clientY;
      state.lastMouseTime = now;
      setRenderTick((t) => t + 1);
    };
    const onUp = () => {
      const state = physicsRef.current;
      const speed = Math.hypot(state.vx, state.vy);
      setIsDragging(false);
      physicsRef.current = springPhysics.endDrag(state);
      if (!dragMovedRef.current) {
        triggerReaction(pick(REACTIONS));
        spawnParticle(pick(EMOTES));
        speak(pick(CLICK_MESSAGES));
      } else if (speed > 0.5) {
        triggerReaction("spin");
        spawnParticle("💫");
        speak("Waaah~");
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [isDragging, triggerReaction, spawnParticle, speak]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleDocumentClick = (e: MouseEvent) => {
    if (rootRef.current?.contains(e.target as Node)) return;
    setContextMenu(null);
    setSettingsVisible(false);
  };

  useEffect(() => {
    document.addEventListener("click", handleDocumentClick);
    return () => document.removeEventListener("click", handleDocumentClick);
  }, []);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.altKey && e.key === "h") {
      e.preventDefault();
      setConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
    }
    if (e.altKey && e.key === "c") {
      e.preventDefault();
      setContextMenu({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
  };

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!config.enabled) return null;

  const Char = CHARACTERS[config.characterId] || CHARACTERS[DEFAULT_CHARACTER_ID];
  const sizeMap = { small: "w-16 h-16", medium: "w-20 h-20", large: "w-24 h-24" };
  const pos = physicsRef.current;

  // Lean toward the cursor like a PNGTuber model
  let tilt = 0;
  let lean = 0;
  const pointer = pointerRef.current;
  if (pointer && !isDragging) {
    const box = SIZE_PX[config.size];
    const dx = pointer.x - (pos.x + box / 2);
    const dist = Math.hypot(dx, pointer.y - (pos.y + box / 2));
    const influence = Math.max(0, 1 - dist / 420);
    tilt = Math.max(-10, Math.min(10, (dx / 45) * influence));
    lean = Math.max(-5, Math.min(5, dx * 0.02 * influence));
  }
  const animClass = isDragging
    ? ""
    : reaction
      ? `mascot-${reaction.name}`
      : bubbleVisible
        ? "mascot-talk"
        : "mascot-idle";

  return (
    <div
      ref={rootRef}
      className="fixed z-50 pointer-events-none"
      style={{
        left: pos.x + pos.shakeOffsetX,
        top: pos.y + pos.shakeOffsetY,
      }}
    >
      <div
        className={`pointer-events-auto flex items-center justify-center transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] focus-visible:outline-offset-2 ${sizeMap[config.size]} ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ opacity: Math.max(0, Math.min(1, config.opacity / 100)) }}
        onPointerDown={handlePointerDown}
        onDoubleClick={() => {
          triggerReaction("spin");
          spawnParticle("✨");
          speak("Berputar~");
        }}
        onContextMenu={handleContextMenu}
        aria-label={config.name}
        title={config.name}
      >
        <div
          className="w-full h-full"
          style={{
            transform: `translateX(${lean}px) rotate(${tilt}deg)`,
            transition: isDragging ? "none" : "transform 140ms ease-out",
          }}
        >
          <div
            key={reaction ? `${reaction.name}-${reaction.key}` : "base"}
            className={`w-full h-full ${animClass}`}
          >
            <MascotDisplay
              character={Char}
              animation={animationMachine.getConfig()}
              physics={physicsRef.current}
              size={config.size}
              opacity={config.opacity}
              flipped={animationMachine.getConfig().flipped}
            />
          </div>
        </div>
      </div>

      {/* Floating emotes */}
      {particles.map((particle) => (
        <span
          key={particle.id}
          aria-hidden="true"
          className="mascot-float-up absolute z-[80] pointer-events-none text-lg"
          style={{ left: particle.left, top: particle.top }}
        >
          {particle.emoji}
        </span>
      ))}

      {/* Speech bubble */}
      {bubbleVisible && bubbleText && (
        <SpeechBubble
          visible
          text={bubbleText}
          x={pos.x}
          y={pos.y}
          size={config.size}
        />
      )}

      {/* Context menu */}
      {contextMenu && (
        <ContextMenu
          visible
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onToggleMascot={toggleMascot}
          onOpenSettings={() => {
            setContextMenu(null);
            setSettingsVisible(true);
          }}
          onToggleQuietMode={toggleQuietMode}
          onToggleSpeech={toggleSpeech}
        />
      )}

      {/* Settings panel */}
      {settingsVisible && (
        <SettingsPanel
          visible
          config={config}
          onClose={() => setSettingsVisible(false)}
          onSelectCharacter={selectCharacter}
          onSetPosition={setPosition}
          onSetSize={setSize}
          onSetOpacity={setOpacity}
          onSetActivityLevel={setActivityLevel}
          onToggleQuietMode={toggleQuietMode}
          onToggleSpeech={toggleSpeech}
        />
      )}
    </div>
  );
}
