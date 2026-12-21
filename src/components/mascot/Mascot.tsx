"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Play, Smile, X } from "lucide-react";

const MASCOT_STORAGE_KEY = "yas-hub:mascot:v1";

interface MascotConfig {
  enabled: boolean;
  characterId: string;
  name: string;
  position: "bottom-left" | "bottom-right" | "top-left" | "top-right" | "hidden";
  size: "small" | "medium" | "large";
  opacity: number;
}

const DEFAULT_CONFIG: MascotConfig = {
  enabled: true,
  characterId: "yh-cat",
  name: "Yoko",
  position: "bottom-left",
  size: "medium",
  opacity: 100,
};

// SVG characters - inline, no external dependencies
const CHARACTERS: Record<string, { name: string; svg: string }> = {
  "yh-cat": {
    name: "Yoko (Kucing)",
    svg: `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="catGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fbbf24" />
            <stop offset="100%" stop-color="#d97706" />
          </radialGradient>
        </defs>
        <!-- Body -->
        <ellipse cx="100" cy="130" rx="45" ry="55" fill="url(#catGrad)" />
        <!-- Head -->
        <circle cx="100" cy="85" rx="42" fill="url(#catGrad)" />
        <!-- Ears -->
        <path d="M65 70 Q50 40 70 60 Q90 45 100 70 Q110 45 130 60 Q135 40 120 70 Z" fill="url(#catGrad)" />
        <path d="M75 65 Q80 50 85 65 Q100 60 115 65 Q120 50 125 65 Z" fill="#f59e0b" />
        <!-- Eyes -->
        <circle cx="82" cy="80" r="6" fill="#1e293b" />
        <circle cx="118" cy="80" r="6" fill="#1e293b" />
        <circle cx="84" cy="78" r="2" fill="white" />
        <circle cx="120" cy="78" r="2" fill="white" />
        <!-- Nose -->
        <circle cx="100" cy="90" r="4" fill="#f97316" />
        <!-- Mouth -->
        <path d="M95 95 Q100 100 105 95" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round" />
        <!-- Whiskers -->
        <path d="M60 90 Q80 88 100 90" fill="none" stroke="#f59e0b" stroke-width="1" opacity="0.5" />
        <path d="M140 90 Q120 88 100 90" fill="none" stroke="#f59e0b" stroke-width="1" opacity="0.5" />
        <!-- Tail -->
        <path d="M145 140 Q170 140 165 110 Q160 90 140 100" fill="none" stroke="url(#catGrad)" stroke-width="12" stroke-linecap="round" />
        <!-- Paws -->
        <ellipse cx="75" cy="165" rx="12" ry="8" fill="#f59e0b" />
        <ellipse cx="125" cy="165" rx="12" ry="8" fill="#f59e0b" />
      </svg>
    `,
  },
  "yh-robot": {
    name: "Robo-YH",
    svg: `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="robotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#94a3b8" />
            <stop offset="100%" stop-color="#475569" />
          </linearGradient>
        </defs>
        <!-- Body -->
        <rect x="65" y="100" width="70" height="70" rx="12" fill="url(#robotGrad)" />
        <!-- Head -->
        <rect x="75" y="45" width="50" height="55" rx="8" fill="url(#robotGrad)" />
        <!-- Eyes (screen) -->
        <rect x="85" y="60" width="30" height="20" rx="4" fill="#0f172a" />
        <rect x="88" y="63" width="6" height="6" fill="#22d3ee" />
        <rect x="106" y="63" width="6" height="6" fill="#22d3ee" />
        <!-- Antenna -->
        <line x1="100" y1="45" x2="100" y2="30" stroke="#64748b" stroke-width="3" />
        <circle cx="100" cy="27" r="4" fill="#f59e0b" />
        <!-- Arms -->
        <rect x="50" y="110" width="15" height="35" rx="6" fill="url(#robotGrad)" />
        <rect x="135" y="110" width="15" height="35" rx="6" fill="url(#robotGrad)" />
        <!-- Legs -->
        <rect x="75" y="160" width="20" height="30" rx="6" fill="url(#robotGrad)" />
        <rect x="105" y="160" width="20" height="30" rx="6" fill="url(#robotGrad)" />
        <!-- Chest detail -->
        <rect x="85" y="115" width="30" height="20" rx="4" fill="#475569" />
        <rect x="92" y="122" width="16" height="6" rx="3" fill="#22d3ee" />
      </svg>
    `,
  },
  "yh-abstract": {
    name: "Abstrak-YH",
    svg: `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="absGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#818cf8" />
            <stop offset="50%" stop-color="#c084fc" />
            <stop offset="100%" stop-color="#f472b6" />
          </linearGradient>
        </defs>
        <!-- Abstract face -->
        <circle cx="100" cy="100" r="45" fill="url(#absGrad)" />
        <!-- Eyes -->
        <circle cx="80" cy="95" r="8" fill="#1e1b4b" />
        <circle cx="120" cy="95" r="8" fill="#1e1b4b" />
        <circle cx="82" cy="93" r="3" fill="white" />
        <circle cx="122" cy="93" r="3" fill="white" />
        <!-- Smile -->
        <path d="M80 115 Q100 125 120 115" fill="none" stroke="#1e1b4b" stroke-width="3" stroke-linecap="round" />
        <!-- Cheeks -->
        <circle cx="65" cy="105" r="6" fill="#f472b6" opacity="0.6" />
        <circle cx="135" cy="105" r="6" fill="#f472b6" opacity="0.6" />
        <!-- Decorative elements -->
        <circle cx="30" cy="30" r="15" fill="#c084fc" opacity="0.4" />
        <circle cx="170" cy="170" r="20" fill="#818cf8" opacity="0.4" />
        <circle cx="30" cy="170" r="10" fill="#f472b6" opacity="0.4" />
        <circle cx="170" cy="30" r="12" fill="#818cf8" opacity="0.4" />
        <!-- Floating dots -->
        <circle cx="110" cy="60" r="3" fill="#22d3ee" />
        <circle cx="90" cy="140" r="3" fill="#22d3ee" />
        <circle cx="140" cy="80" r="2" fill="#f472b6" />
      </svg>
    `,
  },
};

export default function Mascot() {
  const [config, setConfig] = useState<MascotConfig>(DEFAULT_CONFIG);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);

  const MESSAGES = [
    "Selamat datang di Yas-Hub!",
    "Coba buka MiniApp baru!",
    "Butuh bantuan? Klik saya!",
    "Jangan lupa cek Stories terbaru.",
    "Admin Center buat pengaturan lanjutan.",
    "Halo! Ada yang bisa saya bantu?",
    "Yas-Hub: Satu Hub, Banyak Dunia.",
  ];

  // Load config from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(MASCOT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setConfig({ ...DEFAULT_CONFIG, ...parsed });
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

  const randomMessage = () => {
    const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
    setBubbleText(msg);
    setBubbleVisible(true);
    setTimeout(() => setBubbleVisible(false), 3000);
  };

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
      randomMessage();
    }
  };

  if (!config.enabled) return null;

  const Char = CHARACTERS[config.characterId] || CHARACTERS["yh-cat"];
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
      className={`fixed z-50 ${posMap[config.position]} ${sizeMap[config.size]} opacity-${config.opacity} transition-all duration-300`}
    >
      {/* Mascot button */}
      <button
        type="button"
        onClick={toggleBubble}
        className="w-full h-full rounded-full bg-white/90 backdrop-blur-sm border border-[var(--yh-border-surface)] shadow-[var(--yh-shadow-card)] flex items-center justify-center overflow-hidden transition-all hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] focus-visible:outline-offset-2"
        aria-label={config.name}
        title={config.name}
      >
        <div className="w-full h-full">
          <div
            dangerouslySetInnerHTML={{ __html: Char.svg }}
            className="w-full h-full animate-bounce-slow"
            style={{ animationDuration: "3s" }}
          />
        </div>
      </button>

      {/* Speech bubble */}
      {bubbleVisible && bubbleText && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 whitespace-nowrap"
        >
          <div className="bg-[var(--yh-accent)] text-white px-3 py-1.5 rounded-[var(--yh-radius-control)] text-xs font-medium shadow-[var(--yh-shadow-card)] whitespace-normal max-w-[200px]">
            {bubbleText}
          </div>
          {/* Bubble tail */}
          <div className="w-0 h-0 border-4 border-t-[var(--yh-accent)] border-r-transparent border-b-transparent border-l-transparent absolute bottom-[-8px] left-1/2 -translate-x-1/2" />
        </div>
      )}

      {/* Quick settings (appears on long press/hover could be added, keeping simple for now) */}
    </div>
  );
}
