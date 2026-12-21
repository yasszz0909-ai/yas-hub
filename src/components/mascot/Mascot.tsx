"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Bell, Play, Smile, X, Settings as SettingsIcon } from "lucide-react";
import type { MascotConfig, PhysicsState } from "./types";
import { CHARACTERS, DEFAULT_CHARACTER_ID } from "./characters";
import { springPhysics } from "./physics";
import { createAnimationMachine } from "./animations";
import { MascotDisplay } from "./ui/MascotDisplay";
import { SpeechBubble } from "./ui/SpeechBubble";
import { SettingsPanel } from "./ui/SettingsPanel";
import { ContextMenu } from "./ui/ContextMenu";

const MASCOT_STORAGE_KEY = "yas-hub:mascot:v3";

const DEFAULT_CONFIG: MascotConfig = {
  enabled: true,
  characterId: DEFAULT_CHARACTER_ID,
  name: "Yoko",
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

export function Mascot({ userRole }: MascotProps) {
  const [config, setConfig] = useState<MascotConfig>(DEFAULT_CONFIG);
  const [isDragging, setIsDragging] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);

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

  // Load config from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(MASCOT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setConfig({ ...DEFAULT_CONFIG, ...parsed });
          animationMachine.setActivityLevel(parsed.activityLevel || "medium");
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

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

      if (state.isDragging) {
        // Dragging - don't apply physics
      } else if (state.isThrowing) {
        springPhysics.updateThrow(state);
        springPhysics.checkWallCollision(
          state,
          { width: window.innerWidth, height: window.innerHeight },
          20,
          20
        );
      } else {
        // Idle movement - slight random wander
        if (Math.random() < 0.05) {
          state.vx += (Math.random() - 0.5) * 2;
          state.vy += (Math.random() - 0.5) * 2;
        }
        springPhysics.updateThrow(state);
        springPhysics.checkWallCollision(
          state,
          { width: window.innerWidth, height: window.innerHeight },
          20,
          20
        );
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

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Random message system
  useEffect(() => {
    if (!config.enabled || config.quietMode || !config.speechEnabled) return;

    const interval = setInterval(() => {
      if (Math.random() < 0.15) {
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
        const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
        setBubbleText(msg);
        setBubbleVisible(true);
        setTimeout(() => setBubbleVisible(false), 3000);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [config.enabled, config.quietMode, config.speechEnabled]);

  const toggleMascot = () => {
    setConfig((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const selectCharacter = (id: string) => {
    setConfig((prev) => ({ ...prev, characterId: id, name: CHARACTERS[id]?.name || id }));
  };

  const toggleBubble = () => {
    if (bubbleVisible) {
      setBubbleVisible(false);
    } else {
      const MESSAGES = [
        "Selamat datang di Yas-Hub!",
        "Coba buka MiniApp baru!",
        "Butuh bantuan? Klik saya!",
        "Jangan lupa cek Stories terbaru.",
        "Admin Center buat pengaturan lanjutan.",
        "Halo! Ada yang bisa saya bantu?",
        "Yas-Hub: Satu Hub, Banyak Dunia.",
      ];
      const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
      setBubbleText(msg);
      setBubbleVisible(true);
      setTimeout(() => setBubbleVisible(false), 3000);
    }
  };

  const setPosition = (pos: MascotConfig["position"]) => {
    setConfig((prev) => ({ ...prev, position: pos }));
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

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    physicsRef.current = springPhysics.startDrag(
      physicsRef.current,
      e.clientX,
      e.clientY
    );
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    physicsRef.current = springPhysics.updateDrag(
      physicsRef.current,
      e.clientX,
      e.clientY
    );
  };

  const handleMouseUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    physicsRef.current = springPhysics.endDrag(physicsRef.current);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleDocumentClick = (e: MouseEvent) => {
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
  const posMap = {
    "bottom-left": "bottom-6 left-6",
    "bottom-right": "bottom-6 right-6",
    "top-left": "top-6 left-6",
    "top-right": "top-6 right-6",
    hidden: "hidden",
  };

  return (
    <div
      className="fixed z-50 pointer-events-none"
      style={{ position: "fixed", ...physicsRef.current }}
    >
      <div
        className={`pointer-events-auto rounded-full bg-white/90 backdrop-blur-sm border border-[var(--yh-border-surface)] shadow-[var(--yh-shadow-card)] flex items-center justify-center overflow-hidden transition-all hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] focus-visible:outline-offset-2 ${sizeMap[config.size]} opacity-${config.opacity}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        aria-label={config.name}
        title={config.name}
      >
        <div className="w-full h-full">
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

      {/* Speech bubble */}
      {bubbleVisible && bubbleText && (
        <SpeechBubble
          visible
          text={bubbleText}
          x={physicsRef.current.x}
          y={physicsRef.current.y - 20}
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
