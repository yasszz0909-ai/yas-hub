/**
 * Character Definitions - Versi 2.0
 * 5 karakter anime-style dengan SVG yang lebih detail dan ekspresi yang bervariasi
 */

import type { CharacterDefinition } from "../types";

const YOKO_SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="yoko-hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbcfe8" />
      <stop offset="55%" stop-color="#f472b6" />
      <stop offset="100%" stop-color="#db2777" />
    </linearGradient>
    <linearGradient id="yoko-skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fff1e6" />
      <stop offset="100%" stop-color="#fbd3b6" />
    </linearGradient>
    <linearGradient id="yoko-eyeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a78bfa" />
      <stop offset="55%" stop-color="#6366f1" />
      <stop offset="100%" stop-color="#4338ca" />
    </linearGradient>
    <linearGradient id="yoko-dressGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#dbeafe" />
    </linearGradient>
  </defs>
  <!-- Long hair back -->
  <path d="M100 14 C52 14 28 50 30 96 C31 130 42 160 58 170 C67 175 76 161 80 150 L120 150 C124 161 133 175 142 170 C158 160 169 130 170 96 C172 50 148 14 100 14 Z" fill="url(#yoko-hairGrad)" />
  <!-- Chibi head -->
  <ellipse cx="100" cy="88" rx="50" ry="48" fill="url(#yoko-skinGrad)" />
  <!-- Bangs -->
  <path d="M50 80 C52 42 74 24 100 24 C126 24 148 42 150 80 C140 62 132 54 126 50 C122 65 115 74 106 78 C110 62 108 50 103 44 C96 62 82 75 62 80 C68 67 72 58 75 52 C65 62 57 71 50 80 Z" fill="url(#yoko-hairGrad)" />
  <!-- Side locks -->
  <path d="M48 78 C43 104 45 134 58 151 C56 128 58 104 66 86 Z" fill="url(#yoko-hairGrad)" />
  <path d="M152 78 C157 104 155 134 142 151 C144 128 142 104 134 86 Z" fill="url(#yoko-hairGrad)" />
  <!-- Hair shine -->
  <path d="M72 38 C82 30 94 28 102 28" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55" />
  <!-- Left eye -->
  <ellipse cx="78" cy="95" rx="16" ry="19" fill="#2e1065" />
  <circle cx="79" cy="97" r="12" fill="url(#yoko-eyeGrad)" />
  <circle cx="79" cy="97" r="5" fill="#1e1b4b" />
  <circle cx="73" cy="88" r="5" fill="#ffffff" />
  <circle cx="85" cy="103" r="2.5" fill="#ffffff" opacity="0.9" />
  <!-- Right eye -->
  <ellipse cx="122" cy="95" rx="16" ry="19" fill="#2e1065" />
  <circle cx="121" cy="97" r="12" fill="url(#yoko-eyeGrad)" />
  <circle cx="121" cy="97" r="5" fill="#1e1b4b" />
  <circle cx="115" cy="88" r="5" fill="#ffffff" />
  <circle cx="127" cy="103" r="2.5" fill="#ffffff" opacity="0.9" />
  <!-- Eyebrows -->
  <path d="M66 70 Q78 65 90 70" fill="none" stroke="#be185d" stroke-width="2.5" stroke-linecap="round" />
  <path d="M110 70 Q122 65 134 70" fill="none" stroke="#be185d" stroke-width="2.5" stroke-linecap="round" />
  <!-- Blush -->
  <ellipse cx="62" cy="112" rx="10" ry="5" fill="#fb7185" opacity="0.55" />
  <ellipse cx="138" cy="112" rx="10" ry="5" fill="#fb7185" opacity="0.55" />
  <!-- Mouth -->
  <path d="M92 117 Q100 126 108 117 Q100 121 92 117 Z" fill="#fb7185" stroke="#e11d48" stroke-width="2" stroke-linejoin="round" />
  <!-- Chibi body (sailor dress) -->
  <path d="M82 132 C82 128 118 128 118 132 L128 172 C128 179 72 179 72 172 Z" fill="url(#yoko-dressGrad)" stroke="#bfdbfe" stroke-width="2" />
  <!-- Collar -->
  <path d="M82 132 L100 148 L118 132 L112 154 L88 154 Z" fill="#4f46e5" />
  <!-- Bow -->
  <path d="M100 154 L87 147 L87 162 Z" fill="#f43f5e" />
  <path d="M100 154 L113 147 L113 162 Z" fill="#f43f5e" />
  <circle cx="100" cy="154" r="4" fill="#fb7185" />
  <!-- Arms -->
  <ellipse cx="65" cy="148" rx="8" ry="16" transform="rotate(18 65 148)" fill="url(#yoko-skinGrad)" />
  <ellipse cx="135" cy="148" rx="8" ry="16" transform="rotate(-18 135 148)" fill="url(#yoko-skinGrad)" />
  <!-- Legs and shoes -->
  <rect x="86" y="176" width="10" height="16" rx="5" fill="url(#yoko-skinGrad)" />
  <rect x="104" y="176" width="10" height="16" rx="5" fill="url(#yoko-skinGrad)" />
  <ellipse cx="91" cy="193" rx="9" ry="5" fill="#be123c" />
  <ellipse cx="109" cy="193" rx="9" ry="5" fill="#be123c" />
  <!-- Hair ornament -->
  <g transform="translate(148 46)">
    <ellipse cx="-7" cy="0" rx="7" ry="5" fill="#f43f5e" />
    <ellipse cx="7" cy="0" rx="7" ry="5" fill="#f43f5e" />
    <circle cx="0" cy="0" r="5" fill="#fb7185" />
  </g>
</svg>
`;

const REN_SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ren-hairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#475569" />
    </linearGradient>
    <linearGradient id="ren-skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fcd34d" />
      <stop offset="100%" stop-color="#fbbf24" />
    </linearGradient>
    <linearGradient id="ren-eyeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#818cf8" />
      <stop offset="100%" stop-color="#4f46e5" />
    </linearGradient>
  </defs>
  <!-- Hair back -->
  <path d="M50 55 Q40 70 45 110 Q50 130 70 135 Q90 140 110 130 Q130 110 145 80 Q155 60 150 40 Q145 30 125 30 Q105 25 85 45 Q70 55 55 65 Q50 60 50 55 Z" fill="url(#ren-hairGrad)" />
  <!-- Face -->
  <path d="M75 45 Q75 30 95 28 Q115 28 115 45 Q115 65 95 85 Q75 65 75 45 Z" fill="url(#ren-skinGrad)" />
  <!-- Neck -->
  <path d="M88 85 Q92 95 92 110 Q88 115 82 115 Q78 105 82 90 Z" fill="url(#ren-skinGrad)" />
  <!-- Left eye -->
  <ellipse cx="80" cy="62" rx="11" ry="13" fill="#1e1b4b" />
  <circle cx="82" cy="59" r="5" fill="url(#ren-eyeGrad)" />
  <circle cx="84" cy="60" r="2" fill="white" />
  <!-- Right eye -->
  <ellipse cx="120" cy="62" rx="11" ry="13" fill="#1e1b4b" />
  <circle cx="118" cy="59" r="5" fill="url(#ren-eyeGrad)" />
  <circle cx="116" cy="60" r="2" fill="white" />
  <!-- Eyebrows -->
  <path d="M70 52 Q80 48 90 52" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" />
  <path d="M110 52 Q120 48 130 52" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" />
  <!-- Nose -->
  <path d="M95 72 Q100 75 105 72" fill="none" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
  <!-- Mouth -->
  <path d="M92 82 Q100 88 108 82" fill="none" stroke="#be123c" stroke-width="2" stroke-linecap="round" />
  <!-- Hair front -->
  <path d="M80 25 Q75 40 80 55 Q85 40 90 55 Q95 40 100 55 Q105 40 110 55 Q115 40 120 55 Q120 40 125 55" fill="none" stroke="url(#ren-hairGrad)" stroke-width="12" stroke-linecap="round" />
  <!-- Accessory -->
  <path d="M92 38 Q100 46 108 38" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" />
  <circle cx="100" cy="46" r="4" fill="#fbbf24" />
</svg>
`;

const CHIBI_SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="chibiGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#a78bfa" />
      <stop offset="100%" stop-color="#7c3aed" />
    </radialGradient>
    <linearGradient id="chibi-skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fcd34d" />
      <stop offset="100%" stop-color="#fbbf24" />
    </linearGradient>
  </defs>
  <!-- Big head -->
  <circle cx="100" cy="75" r="55" fill="url(#chibiGrad)" />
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
  <ellipse cx="65" cy="130" rx="12" ry="25" fill="url(#chibi-skinGrad)" />
  <ellipse cx="135" cy="130" rx="12" ry="25" fill="url(#chibi-skinGrad)" />
  <!-- Legs -->
  <ellipse cx="85" cy="165" rx="12" ry="20" fill="url(#chibi-skinGrad)" />
  <ellipse cx="115" cy="165" rx="12" ry="20" fill="url(#chibi-skinGrad)" />
  <!-- Details -->
  <circle cx="30" cy="160" r="15" fill="#f472b6" opacity="0.4" />
  <circle cx="170" cy="140" r="12" fill="#818cf8" opacity="0.4" />
</svg>
`;

export const CHARACTERS: Record<string, CharacterDefinition> = {
  "yh-anime-girl": {
    id: "yh-anime-girl",
    name: "Kanna (Kobayashi-san Chi no Maid Dragon)",
    svg: YOKO_SVG,
    imageUrl: "/mascot/kanna.png",
    viewBox: "0 0 200 200",
    width: 200,
    height: 200,
    defaultSize: "medium",
    expressions: {
      happy: YOKO_SVG,
      shy: YOKO_SVG,
      sleepy: YOKO_SVG,
      excited: YOKO_SVG,
      thinking: YOKO_SVG,
    },
    accessories: [],
  },
  "yh-anime-boy": {
    id: "yh-anime-boy",
    name: "Ren (Anime Boy)",
    svg: REN_SVG,
    viewBox: "0 0 200 200",
    width: 200,
    height: 200,
    defaultSize: "medium",
    expressions: {
      happy: REN_SVG,
      shy: REN_SVG,
      sleepy: REN_SVG,
      excited: REN_SVG,
      thinking: REN_SVG,
    },
    accessories: [],
  },
  "yh-anime-chibi": {
    id: "yh-anime-chibi",
    name: "Chibi-YH",
    svg: CHIBI_SVG,
    viewBox: "0 0 200 200",
    width: 200,
    height: 200,
    defaultSize: "medium",
    expressions: {
      happy: CHIBI_SVG,
      shy: CHIBI_SVG,
      sleepy: CHIBI_SVG,
      excited: CHIBI_SVG,
      thinking: CHIBI_SVG,
    },
    accessories: [],
  },
};

export const DEFAULT_CHARACTER_ID = "yh-anime-girl";
