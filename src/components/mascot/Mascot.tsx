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
  characterId: "yh-anime-girl",
  name: "Yoko",
  position: "bottom-left",
  size: "medium",
  opacity: 100,
};

// Anime-style SVG characters
const CHARACTERS: Record<string, { name: string; svg: string }> = {
  "yh-anime-girl": {
    name: "Yoko (Anime Girl)",
    svg: `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f472b6" />
            <stop offset="100%" stop-color="#ec4899" />
          </linearGradient>
          <linearGradient id="skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fcd34d" />
            <stop offset="100%" stop-color="#fbbf24" />
          </linearGradient>
          <linearGradient id="eyeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#22d3ee" />
            <stop offset="100%" stop-color="#0891b2" />
          </linearGradient>
        </defs>
        <!-- Hair back -->
        <path d="M55 60 Q40 80 45 120 Q50 140 70 145 Q90 150 110 140 Q130 130 145 100 Q155 80 150 60 Q140 40 110 35 Q90 30 70 45 Q60 50 55 60 Z" fill="url(#hairGrad)" />
        <!-- Face -->
        <path d="M70 50 Q70 30 95 30 Q120 30 120 50 Q120 70 100 90 Q80 70 70 50 Z" fill="url(#skinGrad)" />
        <!-- Neck -->
        <path d="M85 90 Q90 100 90 115 Q85 120 80 120 Q75 110 80 95 Z" fill="url(#skinGrad)" />
        <!-- Left eye -->
        <ellipse cx="80" cy="65" rx="12" ry="14" fill="#1e1b4b" />
        <circle cx="82" cy="62" r="6" fill="url(#eyeGrad)" />
        <circle cx="84" cy="63" r="2.5" fill="white" />
        <!-- Right eye -->
        <ellipse cx="120" cy="65" rx="12" ry="14" fill="#1e1b4b" />
        <circle cx="118" cy="62" r="6" fill="url(#eyeGrad)" />
        <circle cx="116" cy="63" r="2.5" fill="white" />
        <!-- Eyebrows -->
        <path d="M68 55 Q80 50 92 55" fill="none" stroke="#713f12" stroke-width="3" stroke-linecap="round" />
        <path d="M108 55 Q120 50 132 55" fill="none" stroke="#713f12" stroke-width="3" stroke-linecap="round" />
        <!-- Nose -->
        <path d="M95 75 Q100 78 105 75" fill="none" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
        <!-- Mouth -->
        <path d="M90 85 Q100 92 110 85" fill="none" stroke="#be123c" stroke-width="2" stroke-linecap="round" />
        <!-- Blush -->
        <circle cx="72" cy="75" r="5" fill="#f472b6" opacity="0.6" />
        <circle cx="128" cy="75" r="5" fill="#f472b6" opacity="0.6" />
        <!-- Hair front strands -->
        <path d="M80 30 Q75 45 80 60 Q85 45 90 60 Q95 45 100 60 Q105 45 110 60 Q115 45 120 60" fill="none" stroke="url(#hairGrad)" stroke-width="14" stroke-linecap="round" />
        <!-- Ears -->
        <path d="M65 70 Q60 80 65 90 Q70 90 70 80 Z" fill="url(#skinGrad)" />
        <path d="M135 70 Q140 80 135 90 Q130 90 130 80 Z" fill="url(#skinGrad)" />
        <!-- Hair accessory -->
        <circle cx="100" cy="40" r="6" fill="#fbbf24" />
        <path d="M94 36 Q100 42 106 36" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" />
      </svg>
    `,
  },
  "yh-anime-boy": {
    name: "Ren (Anime Boy)",
    svg: `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="boyHairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="100%" stop-color="#475569" />
          </linearGradient>
          <linearGradient id="boySkinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fcd34d" />
            <stop offset="100%" stop-color="#fbbf24" />
          </linearGradient>
          <linearGradient id="boyEyeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#818cf8" />
            <stop offset="100%" stop-color="#4f46e5" />
          </linearGradient>
        </defs>
        <!-- Hair back -->
        <path d="M50 55 Q40 70 45 110 Q50 130 70 135 Q90 140 110 130 Q130 110 145 80 Q155 60 150 40 Q145 30 125 30 Q105 25 85 45 Q70 55 55 65 Q50 60 50 55 Z" fill="url(#boyHairGrad)" />
        <!-- Face -->
        <path d="M75 45 Q75 30 95 28 Q115 28 115 45 Q115 65 95 85 Q75 65 75 45 Z" fill="url(#boySkinGrad)" />
        <!-- Neck -->
        <path d="M88 85 Q92 95 92 110 Q88 115 82 115 Q78 105 82 90 Z" fill="url(#boySkinGrad)" />
        <!-- Left eye -->
        <ellipse cx="80" cy="62" rx="11" ry="13" fill="#1e1b4b" />
        <circle cx="82" cy="59" r="5" fill="url(#boyEyeGrad)" />
        <circle cx="84" cy="60" r="2" fill="white" />
        <!-- Right eye -->
        <ellipse cx="120" cy="62" rx="11" ry="13" fill="#1e1b4b" />
        <circle cx="118" cy="59" r="5" fill="url(#boyEyeGrad)" />
        <circle cx="116" cy="60" r="2" fill="white" />
        <!-- Eyebrows -->
        <path d="M70 52 Q80 48 90 52" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" />
        <path d="M110 52 Q120 48 130 52" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" />
        <!-- Nose -->
        <path d="M95 72 Q100 75 105 72" fill="none" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
        <!-- Mouth -->
        <path d="M92 82 Q100 88 108 82" fill="none" stroke="#be123c" stroke-width="2" stroke-linecap="round" />
        <!-- Hair front -->
        <path d="M80 25 Q75 40 80 55 Q85 40 90 55 Q95 40 100 55 Q105 40 110 55 Q115 40 120 55 Q120 40 125 55" fill="none" stroke="url(#boyHairGrad)" stroke-width="12" stroke-linecap="round" />
        <!-- Accessory -->
        <path d="M92 38 Q100 46 108 38" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" />
        <circle cx="100" cy="46" r="4" fill="#fbbf24" />
      </svg>
    `,
  },
  "yh-anime-chibi": {
    name: "Chibi-YH",
    svg: `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="chibiGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#a78bfa" />
            <stop offset="100%" stop-color="#7c3aed" />
          </radialGradient>
          <linearGradient id="chibiSkinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fcd34d" />
            <stop offset="100%" stop-color="#fbbf24" />
          </linearGradient>
        </defs>
        <!-- Big head -->
        <circle cx="100" cy="75" r="55" fill="url(#chibiSkinGrad)" />
        <!-- Hair -->
        <path d="M45 30 Q30 50 40 80 Q45 100 60 110 Q75 115 90 105 Q105 115 120 105 Q135 115 150 100 Q160 80 155 60 Q145 40 130 30 Q115 25 100 25 Q85 25 70 40 Q60 50 50 60 Q50 45 45 30 Z" fill="url(#chibiGrad)" />
        <!-- Eyes -->
        <ellipse cx="78" cy="70" rx="14" ry="16" fill="#1e1b4b" />
        <circle cx="80" cy="66" r="7" fill="#22d3ee" />
        <circle cx="83" cy="64" r="3" fill="white" />
        <circle cx="122" cy="70" rx="14" ry="16" fill="#1e1b4b" />
        <circle cx="120" cy="66" r="7" fill="#22d3ee" />
        <circle cx="117" cy="64" r="3" fill="white" />
        <!-- Blush -->
        <circle cx="65" cy="80" r="7" fill="#f472b6" opacity="0.7" />
        <circle cx="135" cy="80" r="7" fill="#f472b6" opacity="0.7" />
        <!-- Mouth -->
        <path d="M92 88 Q100 94 108 88" fill="none" stroke="#f97316" stroke-width="3" stroke-linecap="round" />
        <!-- Body -->
        <ellipse cx="100" cy="135" rx="40" ry="35" fill="url(#chibiGrad)" />
        <!-- Arms -->
        <ellipse cx="65" cy="130" rx="12" ry="25" fill="url(#chibiSkinGrad)" />
        <ellipse cx="135" cy="130" rx="12" ry="25" fill="url(#chibiSkinGrad)" />
        <!-- Legs -->
        <ellipse cx="85" cy="165" rx="12" ry="20" fill="url(#chibiSkinGrad)" />
        <ellipse cx="115" cy="165" rx="12" ry="20" fill="url(#chibiSkinGrad)" />
        <!-- Details -->
        <circle cx="30" cy="160" r="15" fill="#f472b6" opacity="0.4" />
        <circle cx="170" cy="140" r="12" fill="#818cf8" opacity="0.4" />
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

  const Char = CHARACTERS[config.characterId] || CHARACTERS["yh-anime-girl"];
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
    </div>
  );
}
