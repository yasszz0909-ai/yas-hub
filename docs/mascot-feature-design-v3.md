# Mascot Feature Design Document - Yas-Hub v3
**Tech Stack**: `iki` (Live2D alternative) + `VOICEVOX` (Japanese TTS) + Original Characters

---

## Executive Summary

Menggantikan sistem mascot SVG statis dengan **Live2D-like runtime (iki)** + **Japanese TTS (VOICEVOX)** + **3 karakter original** yang fully animated, voiced, dan interactive.

| Komponen | Teknologi | Lisensi | Status |
|----------|-----------|---------|--------|
| **2D Runtime** | iki (WebGL2) | MIT | ✅ Production-ready |
| **Voice** | VOICEVOX | Free commercial | ✅ 20+ JP voices |
| **Characters** | Original (VRoid/Picrew/Commission) | Owned | 🔄 Perlu dibuat |
| **Lip-sync** | iki built-in + VOICEVOX phonemes | - | 🔄 Integrasi custom |
| **Physics** | iki built-in (hair, clothes, breast) | - | ✅ Ready |

---

## 1. Character Design Specification

### 1.1 Three Original Characters

| ID | Archetype | Personality | Voice (VOICEVOX) | Unlock |
|----|-----------|-------------|------------------|--------|
| **`yas-hub-haru`** | **Genki Girl**<br>Orange hair, green eyes, hoodie + skirt | Cheerful, clingy, calls user "Senpai", loves snacks | **VOICEVOX: No.7 (Kirishima Haru)**<br>Bright, energetic, teenage girl | Default |
| **`yas-hub-ren`** | **Cool Guy**<br>Dark blue hair, gray eyes, jacket | Calm, helpful, dry humor, calls user "Partner" | **VOICEVOX: No.11 (Kumo)**<br>Deep, calm, young male | Default |
| **`yas-hub-chibi`** | **Mascot Chibi**<br>Round, floating, color-shifting | Playful, mischievous, speaks in 3rd person | **VOICEVOX: No.22 (Shikoku Metan)**<br>High, cute, robotic | 7-day streak |

### 1.2 Character Layer Structure (iki-compatible)

```
character/
├── model.json              # iki model config
├── textures/
│   ├── body_base.png
│   ├── face_base.png
│   ├── hair_back.png
│   ├── hair_front.png
│   ├── hair_side_L.png
│   ├── hair_side_R.png
│   ├── eyes_normal.png
│   ├── eyes_blink.png
│   ├── eyes_look_*.png     # 8 directions
│   ├── eyebrows_*.png      # 6 expressions
│   ├── mouth_*.png         # 15 visemes (A-I-U-E-O + N + silent)
│   ├── blush.png
│   ├── outfit_base.png
│   ├── outfit_physics.png  # Skirt, sleeves, ribbons
│   └── accessories/        # Headphones, hair clips, etc.
├── physics/
│   ├── hair_back.yaml      # 4-bone chain
│   ├── hair_front.yaml     # 3-bone chain
│   ├── hair_side_L.yaml
│   ├── hair_side_R.yaml
│   ├── outfit_skirt.yaml   # 3-bone chain
│   └── outfit_sleeves.yaml
└── expressions.yaml        # Expression → texture mapping
```

### 1.3 Expression System (Per Character)

| Expression | Layers Affected | Trigger |
|------------|-----------------|---------|
| `neutral` | eyes_normal, eyebrows_neutral, mouth_closed | Default |
| `happy` | eyes_happy, eyebrows_up, mouth_smile | Positive events |
| `excited` | eyes_sparkle, eyebrows_up, mouth_open_smile | Achievement, new ep |
| `shy` | eyes_down, eyebrows_worried, mouth_small, blush | Compliment, close hover |
| `sleepy` | eyes_half, eyebrows_relaxed, mouth_slight_open | Late night, idle long |
| `thinking` | eyes_look_up, eyebrows_thinking, mouth_closed | Search, loading |
| `surprised` | eyes_wide, eyebrows_up, mouth_O | Plot twist, error |
| `angry` | eyes_sharp, eyebrows_down, mouth_frown | Repeated poking |
| `sad` | eyes_down, eyebrows_worried, mouth_down | Anime ended, error |
| `loving` | eyes_heart, eyebrows_relaxed, mouth_smile, blush | High affinity, Valentine |
| `annoyed` | eyes_narrow, eyebrows_down, mouth_flat | Spam click, drag throw |
| `confused` | eyes_asymmetrical, eyebrows_asym, mouth_slight | Unknown command |

---

## 2. Voice System Architecture (VOICEVOX Integration)

### 2.1 VOICEVOX Setup

```typescript
// Local HTTP API (Docker or binary)
const VOICEVOX_ENDPOINT = "http://localhost:50021";

// Voice mapping per character
const CHARACTER_VOICES = {
  "yas-hub-haru": { speaker: 7, name: "Kirishima Haru", style: "normal" },
  "yas-hub-ren":  { speaker: 11, name: "Kumo", style: "normal" },
  "yas-hub-chibi": { speaker: 22, name: "Shikoku Metan", style: "normal" },
};

// Emotion styles available per speaker (VOICEVOX)
// Check via GET /speakers for full list
```

### 2.2 Voice Parameter Mapping

| Mood | speedScale | pitchScale | intonationScale | volumeScale |
|------|------------|------------|-----------------|-------------|
| `happy` | 1.15 | +0.15 | 1.2 | 1.0 |
| `excited` | 1.25 | +0.25 | 1.4 | 1.1 |
| `shy` | 0.85 | -0.1 | 0.8 | 0.8 |
| `sleepy` | 0.7 | -0.2 | 0.6 | 0.7 |
| `thinking` | 0.9 | 0.0 | 0.9 | 0.9 |
| `surprised` | 1.2 | +0.2 | 1.3 | 1.0 |
| `angry` | 1.1 | +0.1 | 1.1 | 1.0 |
| `sad` | 0.75 | -0.15 | 0.7 | 0.8 |
| `loving` | 0.95 | +0.1 | 1.1 | 0.9 |
| `annoyed` | 1.05 | +0.05 | 1.0 | 1.0 |
| `confused` | 0.9 | 0.0 | 0.85 | 0.9 |

### 2.3 Speech Pipeline

```
DialogEngine.select(context)
        │
        ▼
Text + Mood + Character
        │
        ▼
VOICEVOXClient.synthesize(text, speaker, emotionParams)
        │
        ├──▶ audioQuery (POST /audio_query) → phoneme timing
        │
        ├──▶ synthesis (POST /synthesis) → WAV audio
        │
        ▼
SpeechScheduler
        │
        ├──▶ Play audio (Web Audio API)
        │
        ├──▶ Parse phoneme timing → VisemeSchedule[]
        │
        ├──▶ Send to IkiRuntime.setVisemeSchedule(schedule)
        │
        ├──▶ Trigger expression change (mood)
        │
        └──▶ Show speech bubble (sync with audio duration)
```

### 2.4 Viseme Mapping (VOICEVOX → iki Mouth Shapes)

| VOICEVOX Phoneme | iki Mouth Texture | Duration Hint |
|------------------|-------------------|---------------|
| `a, a:` | `mouth_A` | Wide open |
| `i, i:` | `mouth_I` | Wide horizontal |
| `u, u:` | `mouth_U` | Small round |
| `e, e:` | `mouth_E` | Medium open |
| `o, o:` | `mouth_O` | Round open |
| `n, n:` | `mouth_N` | Closed, nasal |
| `sil, pau` | `mouth_closed` | Silent |
| `k, g` | `mouth_k` | Brief closure |
| `s, z, sh` | `mouth_s` | Teeth visible |
| `t, d` | `mouth_t` | Tongue touch |
| `h` | `mouth_h` | Slight open |
| `r` | `mouth_r` | Slight curl |
| `w` | `mouth_w` | Round small |
| `y` | `mouth_y` | Wide smile |
| `p, b, m` | `mouth_p` | Lips together |

---

## 3. Iki Runtime Integration

### 3.1 Iki Model Loading

```typescript
// Iki runtime initialization
import { IkiRuntime } from 'iki';

const runtime = new IkiRuntime({
  canvas: canvasRef.current,
  modelPath: '/mascot/models/yas-hub-haru/model.json',
  // Or load from blob for dynamic character switching
});

// Auto-rigging already done in model.json
// Physics, expressions, lip-sync built-in
```

### 3.2 Iki Control API (Wrapper)

```typescript
interface IkiController {
  // Model management
  loadModel(characterId: string): Promise<void>;
  unloadModel(): void;
  getCurrentModel(): CharacterId | null;
  
  // Animation
  setExpression(expression: ExpressionId, fadeMs?: number): void;
  setMotion(motion: MotionId, loop?: boolean, priority?: number): void;
  playRandomIdle(): void;
  
  // Physics
  setPhysicsEnabled(enabled: boolean): void;
  setPhysicsWind(x: number, y: number): void;  // Cursor influence
  
  // Lip-sync
  setVisemeSchedule(schedule: VisemeEvent[]): void;
  setVisemeImmediate(viseme: VisemeId): void;
  
  // Head/eye tracking
  setLookAt(x: number, y: number): void;  // Normalized -1 to 1
  setAutoLookAt(enabled: boolean): void;
  
  // Rendering
  setScale(scale: number): void;
  setPosition(x: number, y: number): void;
  setOpacity(opacity: number): void;
  
  // Events
  on(event: 'motionStart' | 'motionEnd' | 'expressionChange', cb: Function): void;
  off(event: string, cb: Function): void;
}
```

### 3.3 Motion Definitions (Per Character)

| Motion ID | Description | Loop | Priority | Triggers |
|-----------|-------------|------|----------|----------|
| `idle_breathing` | Subtle breathing | ✅ | 0 | Always (base layer) |
| `idle_blink` | Random blink | ❌ | 1 | Every 3-5s |
| `idle_look_around` | Head turn left/right | ❌ | 1 | Every 8-15s |
| `idle_hair_sway` | Hair physics idle | ✅ | 0 | Continuous |
| `idle_tail_sway` | If character has tail | ✅ | 0 | Continuous |
| `greeting` | Wave + smile | ❌ | 3 | App start, return |
| `happy_bounce` | Small jump + clap | ❌ | 3 | Achievement, compliment |
| `thinking_pose` | Hand on chin, head tilt | ❌ | 2 | Loading, search |
| `sleepy_sway` | Slow side sway, eyelids heavy | ✅ | 1 | Late night, AFK |
| `excited_shake` | Body shake, arms up | ❌ | 3 | New episode, streak |
| `shy_hide` | Hands on face, peek | ❌ | 3 | Close hover, compliment |
| `angry_pout` | Cross arms, look away | ❌ | 3 | Repeated poke |
| `sad_slump` | Shoulders drop, head down | ❌ | 2 | Anime ended, error |
| `surprised_jump` | Quick jump back | ❌ | 4 | Plot twist, sudden sound |
| `loving_heart` | Heart particles, sway | ❌ | 3 | High affinity, events |
| `drag_float` | Limps loose, follow cursor | ✅ | 5 | Dragging |
| `throw_spin` | Fast spin, dizzy | ❌ | 4 | Throw release |
| `wall_hit` | Bounce back, dizzy stars | ❌ | 4 | Wall collision |
| `click_pop` | Quick scale pop | ❌ | 2 | Click/tap |
| `double_click_spin` | 360 spin | ❌ | 3 | Double click |
| `long_press_shrink` | Shrink down, glow | ❌ | 2 | Hold 1s |

---

## 4. Dialog System (Enhanced for Voice)

### 4.1 Dialog Entry with Voice Parameters

```typescript
interface DialogEntryV3 {
  id: string;
  category: DialogCategory;
  characterId: CharacterId;           // Specific or 'all'
  text: string;                       // Japanese text for VOICEVOX
  textId: string;                     // Indonesian translation key
  mood: MascotMood;
  motion?: MotionId;                  // Forced motion during speech
  expression?: ExpressionId;          // Override expression
  particle?: ParticleEffectId;
  soundEffect?: SfxId;                // Non-voice SFX
  conditions: DialogCondition[];
  weight: number;
  cooldownMs: number;
  // Voice-specific
  voiceParams?: Partial<VoiceParams>; // Override speed/pitch/etc
  visemeOverride?: VisemeSchedule;    // Manual viseme for key phrases
}
```

### 4.2 Japanese Dialog Database (Sample)

#### Greeting (挨拶)
| ID | Japanese | Indonesian | Mood | Motion | Weight |
|----|----------|------------|------|--------|--------|
| greet_01 | "ようこそ、ヤスハブへ！" | "Selamat datang di Yas-Hub!" | happy | greeting | 10 |
| greet_02 | "おかえりなさい、先輩！" | "Welcome back, Senpai!" | excited | happy_bounce | 8 |
| greet_03 | "また会えたね。嬉しいな。" | "Ketemu lagi, senang banget." | loving | loving_heart | 6 |
| greet_04 | "おはよう！今日もアニメ見る？" | "Ohayou! Hari ini nonton anime?" | happy | greeting | 7 |
| greet_05 | "こんばんは。夜更かし？" | "Konbanwa. Begadang ya?" | sleepy | sleepy_sway | 5 |

#### Page: Explore (探索)
| ID | Japanese | Indonesian | Mood | Motion | Weight |
|----|----------|------------|------|--------|--------|
| explore_01 | "どのアニメにする？迷っちゃうね。" | "Mau anime apa? Bingung nih." | thinking | thinking_pose | 6 |
| explore_02 | "今期のアニメ、チェックした？" | "Anime musim ini sudah cek?" | curious | idle_look_around | 5 |
| explore_03 | "ジャンルで絞ると見つけやすいよ。" | "Filter genre biar gampang nemu." | helpful | idle_look_around | 4 |

#### Page: Watch (視聴)
| ID | Japanese | Indonesian | Mood | Motion | Weight |
|----|----------|------------|------|--------|--------|
| watch_01 | "いいとこだよね、このシーン。" | "Scene ini bagus banget." | happy | idle_breathing | 5 |
| watch_02 | "続き、気になる～！" | "Lanjutannya penasaran~" | excited | excited_shake | 6 |
| watch_03 | "そろそろ休憩しよっか。目、悪くなるよ。" | "Istirahat yuk, mata jadi minus." | caring | sleepy_sway | 4 |

#### Interaction: Click (クリック)
| ID | Japanese | Indonesian | Mood | Motion | Particle | Weight |
|----|----------|------------|------|--------|----------|--------|
| click_01 | "えへへ～" | "Ehehe~" | happy | click_pop | heart | 8 |
| click_02 | "どうしたの？" | "Ada apa?" | curious | idle_look_around | sparkle | 7 |
| click_03 | "そこ、くすぐったい！" | "Itu kugeer~" | shy | shy_hide | sweat | 6 |
| click_04 | "もう！やめた！" | "Yamete~!" | annoyed | angry_pout | anger_mark | 4 |
| click_05 | "んんっ…♪" | "Nn~ ♡" | loving | loving_heart | heart | 5 |

#### Time-based (時間帯)
| ID | Japanese | Indonesian | Mood | Time | Weight |
|----|----------|------------|------|------|--------|
| time_morning | "おはよう！朝から元気だね。" | "Ohayou! Pagi sudah semangat." | happy | 5-10 | 6 |
| time_noon | "お昼だね。ランチは？" | "Siang sudah. Makan apa?" | curious | 11-13 | 4 |
| time_evening | "夕方だ。アニメタイム！" | "Sore. Waktunya anime!" | excited | 17-20 | 6 |
| time_night | "夜更かしさんだね。明日起きれる？" | "Begadang ya. Besok bangun bisa?" | sleepy | 22-2 | 5 |
| time_late | "もう寝ようよ…ね？" | "Tidur yuk... please?" | sleepy | 2-5 | 5 |

#### Achievement (実績)
| ID | Japanese | Indonesian | Mood | Motion | Weight |
|----|----------|------------|------|--------|--------|
| ach_first | "初視聴完走！おめでとう！" | "First watch complete! Selamat!" | excited | happy_bounce | 10 |
| ach_streak_7 | "一週間連続！すごいね！" | "7 hari streak! Keren!" | excited | excited_shake | 8 |
| ach_100eps | "100話達成…尊敬する。" | "100 episode... Respect." | impressed | thinking_pose | 5 |

#### Easter Eggs (隠し)
| ID | Trigger | Japanese | Indonesian | Mood |
|----|---------|----------|------------|------|
| egg_konami | Konami code | "上上下下左右左右BA…！" | "Konami code...!" | surprised |
| egg_senpai | Type "senpai" | "先輩…///" | "Senpai...///" | shy |
| egg_nani | Type "nani" | "なに？！" | "Nani?!" | surprised |

---

## 5. Behavior Engine (Context-Aware)

### 5.1 Context Signals

```typescript
interface MascotContext {
  // App state
  currentPage: PageType;
  currentAnime?: AnimeInfo;
  watchProgress?: number;        // 0-1
  episodeNumber?: number;
  isLoading: boolean;
  hasError: boolean;
  
  // User state
  timeOfDay: 'dawn' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night' | 'late';
  sessionDurationMs: number;
  lastInteractionMs: number;
  streakDays: number;
  totalWatchTimeMs: number;
  completedCount: number;
  affinityLevel: number;         // 0-100 per character
  
  // System
  isOnline: boolean;
  batteryLevel?: number;
  reducedMotion: boolean;
  
  // Character
  currentCharacter: CharacterId;
  characterPosition: { x: number; y: number };
  isDragging: boolean;
  isHovering: boolean;
}
```

### 5.2 Behavior Rules (Priority-Based)

| Priority | Rule | Condition | Action |
|----------|------|-----------|--------|
| 100 | **Critical** | `isLoading` | `thinking_pose` + "Loading..." voice |
| 90 | **Error** | `hasError` | `sad_slump` + "Error..." voice |
| 80 | **Offline** | `!isOnline` | `sleepy_sway` + "Offline..." voice |
| 70 | **AFK** | `lastInteractionMs > 60000` | `sleepy_sway` + periodic "Nemui..." |
| 60 | **Watch Milestone** | `watchProgress in [0.25, 0.5, 0.75, 1.0]` | Contextual comment + motion |
| 50 | **Episode End** | `episodeEnd` | `excited_shake` + "Next ep?" voice |
| 40 | **Achievement** | `newAchievement` | `happy_bounce` + celebration voice |
| 30 | **Time Context** | `timeOfDay changed` | Greeting + time-appropriate motion |
| 20 | **Page Context** | `pageChanged` | Page-specific comment |
| 10 | **Idle Chatter** | `random(0.02/min)` | Random dialog from category |
| 5 | **Hover** | `isHovering && !wasHovering` | `shy_hide` or `happy_bounce` |
| 1 | **Breathing** | `always` | `idle_breathing` (base layer) |

### 5.3 Affinity System

```typescript
interface AffinityState {
  characterId: CharacterId;
  level: number;           // 0-100
  title: AffinityTitle;    // 'Stranger' → 'Friend' → 'Close' → 'Partner' → 'Soulmate'
  unlockedDialogs: string[];      // Special dialogs at thresholds
  unlockedExpressions: string[];  // Special expressions
  unlockedAccessories: string[];  // Cosmetic rewards
  voicePitchOffset: number;       // Slight pitch change per level
}

const AFFINITY_THRESHOLDS = [
  { level: 0, title: 'Stranger', unlocks: [] },
  { level: 10, title: 'Acquaintance', unlocks: ['greet_casual'] },
  { level: 25, title: 'Friend', unlocks: ['expression_shy', 'accessory_hairclip'] },
  { level: 50, title: 'Close Friend', unlocks: ['dialog_deep', 'expression_loving', 'voice_soft'] },
  { level: 75, title: 'Partner', unlocks: ['dialog_intimate', 'motion_heart', 'outfit_casual'] },
  { level: 100, title: 'Soulmate', unlocks: ['all_dialogs', 'special_voice_pack', 'custom_name'] },
];
```

**Affinity Gain**:
- Click (gentle): +1
- Click (rough): -2
- Drag (gentle): +2
- Throw: -5
- Watch anime together: +0.1/min
- Complete anime: +5
- Daily login: +3
- Streak bonus: +streakDays
- Achievement: +10

---

## 6. Settings & Customization

### 6.1 Settings Tabs

```
┌─────────────────────────────────────┐
│ 🎭 Character                        │
│   ├─ Character Selector (3 chars)   │
│   ├─ Character Name (editable)      │
│   └─ Affinity Display               │
├─────────────────────────────────────┤
│ 🎨 Appearance                       │
│   ├─ Outfit Selector                │
│   ├─ Accessory Slots (5 slots)      │
│   ├─ Color Tint (Hair/Eye/Skin)     │
│   ├─ Size (S/M/L/XL)                │
│   └─ Opacity (0-100%)               │
├─────────────────────────────────────┤
│ 🔊 Voice & Audio                    │
│   ├─ Master Volume                  │
│   ├─ Voice Volume                   │
│   ├─ SFX Volume                     │
│   ├─ Voice Language (JP only)       │
│   ├─ Speaker Select (per character) │
│   ├─ Emotion Intensity (0-100%)     │
│   ├─ Auto-speak (On/Off)            │
│   ├─ Quiet Hours (Schedule)         │
│   └─ Spatial Audio (On/Off)         │
├─────────────────────────────────────┤
│ ⚙️ Behavior                         │
│   ├─ Activity Level (Low/Med/High)  │
│   ├─ Chattiness (0-100%)            │
│   ├─ Affinity Decay (On/Off)        │
│   ├─ Physics Enabled (On/Off)       │
│   ├─ Auto Look-at Cursor (On/Off)   │
│   ├─ Idle Animations (On/Off)       │
│   └─ Interaction Sensitivity        │
├─────────────────────────────────────┤
│ 🎮 Fun & Extras                     │
│   ├─ Mini-games                     │
│   ├─ Achievements Panel             │
│   ├─ Easter Egg Hints               │
│   ├─ Seasonal Events                │
│   └─ Screenshot Mode                │
├─────────────────────────────────────┤
│ ♿ Accessibility                    │
│   ├─ Reduced Motion                 │
│   ├─ High Contrast                  │
│   ├─ Speech Bubble Size             │
│   ├─ Text-to-Speech for Bubbles     │
│   ├─ Subtitle for Voice             │
│   └─ Keyboard Navigation            │
└─────────────────────────────────────┘
```

---

## 7. Technical Architecture

### 7.1 Module Structure

```
src/components/mascot/
├── core/
│   ├── MascotCore.tsx              # Main provider + orchestrator
│   ├── MascotContext.tsx           # React Context
│   ├── useMascot.ts                # Main hook
│   └── MascotInitializer.ts        # Boot sequence
├── engine/
│   ├── iki/
│   │   ├── IkiRuntime.ts           # Wrapper for iki
│   │   ├── IkiModelLoader.ts       # Load/switch models
│   │   ├── IkiController.ts        # Control API
│   │   └── IkiEventBridge.ts       # iki events → our events
│   ├── voicevox/
│   │   ├── VoicevoxClient.ts       # HTTP client
│   │   ├── VoiceSynthesizer.ts     # Synthesis queue
│   │   ├── PhonemeParser.ts        # audioQuery → viseme schedule
│   │   └── VoiceParams.ts          # Emotion → params mapping
│   ├── behavior/
│   │   ├── BehaviorEngine.ts       # Rule evaluation
│   │   ├── ContextProvider.ts      # Collects MascotContext
│   │   ├── AffinityManager.ts      # Affinity state
│   │   └── rules/                  # Individual rule files
│   ├── dialog/
│   │   ├── DialogEngine.ts         # Weighted selection
│   │   ├── DialogDatabase.ts       # 300+ entries
│   │   └── Localization.ts         # ID/JP text mapping
│   └── speech/
│       ├── SpeechScheduler.ts      # Coordinates voice + animation
│       └── VisemeScheduler.ts      # Lip-sync timeline
├── characters/
│   ├── definitions/
│   │   ├── yas-hub-haru/
│   │   ├── yas-hub-ren/
│   │   └── yas-hub-chibi/
│   ├── registry.ts                 # Character registry
│   └── factory.ts                  # Character creation
├── ui/
│   ├── MascotCanvas.tsx            # WebGL canvas wrapper
│   ├── SpeechBubble.tsx            # Enhanced with subtitle
│   ├── SettingsPanelV3.tsx         # Tabbed settings
│   ├── ContextMenu.tsx             # Right-click menu
│   ├── AffinityDisplay.tsx         # Affinity UI
│   ├── OutfitPicker.tsx            # Visual picker
│   └── AccessorySlots.tsx          # Drag-drop accessories
├── assets/
│   ├── models/                     # iki model.json + textures
│   ├── sfx/                        # Non-voice sound effects
│   └── dialogs/                    # JSON dialog database
├── hooks/
│   ├── useMascotCore.ts            # Core state
│   ├── useMascotVoice.ts           # Voice synthesis
│   ├── useMascotBehavior.ts        # Behavior events
│   ├── useMascotAffinity.ts        # Affinity state
│   └── useMascotCustomization.ts   # Appearance settings
└── types/
    ├── character.ts
    ├── voice.ts
    ├── behavior.ts
    ├── dialog.ts
    └── iki.ts
```

### 7.2 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
                      USER INTERACTION
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
                    CONTEXT PROVIDER
         (Collects: page, time, user, system, char state)
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│  BEHAVIOR ENGINE │ │  DIALOG ENGINE   │ │  AFFINITY MGR    │
│  (Rules → Actions)│ │  (Selects text)  │ │  (Tracks level)  │
└────────┬─────────┘ └────────┬─────────┘ └────────┬─────────┘
         │                    │                    │
         │         ┌──────────┴──────────┐        │
         │         ▼                     ▼        │
         │ ┌─────────────┐         ┌─────────────┐  │
         │ │ VOICEVOX    │         │ IKI RUNTIME │  │
         │ │ Synthesize  │────────▶│ Lip-sync +  │  │
         │ │ (async)     │  viseme │ Expression  │  │
         │ └─────────────┘  schedule│  + Motion  │  │
         │                      └──────┬────────┘  │
         │                             │           │
         └─────────────────────────────┼───────────┘
                                       ▼
                          ┌────────────────────────┐
                          │   SPEECH SCHEDULER     │
                          │  (Sync: Audio + Anim +  │
                          │   Bubble + Particles)  │
                          └────────────┬───────────┘
                                       ▼
                          ┌────────────────────────┐
                          │     RENDER (React)     │
                          │  Canvas + UI Overlays  │
                          └────────────────────────┘
```

---

## 8. Asset Pipeline

### 8.1 Character Creation Workflow

```
1. DESIGN (VRoid Studio / Picrew / Artist)
   └── Export: PSD with layers named per iki convention

2. PREP FOR IKI
   └── Run: iki-cli auto-rig input.psd output/
   └── Generates: model.json + textures/ + physics/ + expressions.yaml

3. VOICE SELECTION
   └── Test VOICEVOX speakers → pick per character
   └── Document: speaker ID + emotion params

4. DIALOG WRITING
   └── Write Japanese dialogs (300+)
   └── Add Indonesian translations
   └── Map to categories/conditions

5. INTEGRATION
   └── Place in /public/mascot/models/{charId}/
   └── Register in character registry
   └── Test: load → speak → animate → physics

6. OPTIMIZATION
   └── Compress textures (WebP, max 1024px)
   └── Lazy-load models on character switch
   └── Cache synthesized audio (IndexedDB)
```

### 8.2 File Structure (Public)

```
public/mascot/
├── models/
│   ├── yas-hub-haru/
│   │   ├── model.json
│   │   ├── textures/
│   │   │   ├── body_base.webp
│   │   │   ├── face_base.webp
│   │   │   ├── hair_*.webp
│   │   │   ├── eyes_*.webp
│   │   │   ├── mouth_*.webp
│   │   │   └── ...
│   │   ├── physics/
│   │   └── expressions.yaml
│   ├── yas-hub-ren/
│   └── yas-hub-chibi/
├── dialogs/
│   ├── index.json              # Manifest
│   ├── by-category/
│   │   ├── greeting.json
│   │   ├── explore.json
│   │   ├── watch.json
│   │   ├── click.json
│   │   ├── time.json
│   │   ├── achievement.json
│   │   └── easter_egg.json
│   └── by-character/
│       ├── yas-hub-haru.json
│       ├── yas-hub-ren.json
│       └── yas-hub-chibi.json
├── sfx/
│   ├── pop.webm
│   ├── bounce.webm
│   ├── whoosh.webm
│   ├── sparkle.webm
│   └── ...
└── voice-cache/                # IndexedDB (runtime)
```

---

## 9. Performance Budget

| Metric | Target | Strategy |
|--------|--------|----------|
| **Model Load (first)** | < 2s | Progressive: textures → physics → expressions |
| **Model Switch** | < 500ms | Keep previous in memory (LRU, max 2) |
| **Voice Synthesis** | < 800ms | VOICEVOX local HTTP, cache common phrases |
| **Lip-sync Latency** | < 50ms | Pre-parse phonemes, schedule ahead |
| **Idle CPU (60fps)** | < 3% | iki WebGL2, RAF only when dirty |
| **Active CPU** | < 10% | Physics on GPU, audio on AudioWorklet |
| **Memory (1 model)** | < 50MB | Texture compression, dispose unused |
| **Bundle Size (mascot)** | < 100KB gz | Code-split: core, voice, behavior, ui |

---

## 10. Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Setup iki runtime wrapper
- [ ] Setup VOICEVOX client + phoneme parser
- [ ] Create 1 character (Haru) via VRoid → iki pipeline
- [ ] Basic load → speak → animate loop
- [ ] SpeechScheduler sync (audio + viseme + motion)

### Phase 2: Dialog & Behavior (Week 2-3)
- [ ] DialogEngine with 100 pilot dialogs
- [ ] BehaviorEngine with context provider
- [ ] Affinity system
- [ ] All 3 characters created + registered
- [ ] Settings panel (tabs)

### Phase 3: Polish & Features (Week 3-4)
- [ ] Full 300+ dialog database
- [ ] Customization: outfits, accessories, colors
- [ ] Mini-games (1-2)
- [ ] Achievements + notifications
- [ ] Seasonal events
- [ ] Accessibility features

### Phase 4: Advanced (Week 4+)
- [ ] Character commission (pro art)
- [ ] Custom VOICEVOX style training (Style-BERT-VITS2)
- [ ] Social features (visit, mood sync)
- [ ] Plugin API for mini-apps

---

## 11. Risk & Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| VOICEVOX API changes | Low | High | Pin version, vendor binary |
| iki WebGL2 not supported | Low | High | Fallback: PNGTuber mode (static frames) |
| Character art quality | Medium | High | Commission artist for Phase 4, use VRoid for v1 |
| Audio latency on mobile | Medium | Medium | Pre-warm AudioContext, use AudioWorklet |
| Bundle size bloat | Medium | Medium | Aggressive code-split, lazy-load all assets |
| Japanese dialog quality | Medium | Medium | Native review, start with translated templates |
| License compliance | Low | Critical | All assets: MIT/Apache/CC0/Commissioned |

---

## 12. Success Metrics

| Metric | Baseline | 3-Month Target |
|--------|----------|----------------|
| Mascot enabled rate | 60% | 85% |
| Avg interactions/session | 3 | 15 |
| Voice enabled rate | N/A | 70% |
| Character switch rate | 5% | 30% |
| Affinity > 50 (any char) | N/A | 25% users |
| Daily voice synth calls | N/A | 500+ |
| Achievement unlock rate | N/A | 40% users |

---

## 13. Immediate Next Steps

1. **Approve this design** → Confirm character archetypes
2. **Setup dev environment**:
   ```bash
   # VOICEVOX
   docker run -d -p 50021:50021 voicevox/voicevox:latest
   
   # iki
   git clone https://github.com/zeikar/iki
   cd iki && npm install && npm run build
   ```
3. **Create Haru prototype** via VRoid Studio → iki auto-rig
4. **Test voice pipeline**: Text → VOICEVOX → Phonemes → iki visemes
5. **Build DialogEngine** with 20 pilot dialogs
6. **Integrate into Yas-Hub** behind feature flag

---

*Document Version: 3.0 | Stack: iki + VOICEVOX + Original Characters*