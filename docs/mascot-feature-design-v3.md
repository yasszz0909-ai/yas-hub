# Mascot Feature Design Document - Yas-Hub v3
**Tech Stack**: `iki` (Primary) + `Live2D Cubism 4` (Alternative) + `VOICEVOX` (Japanese TTS) + Original Characters

---

## Executive Summary

Menggantikan sistem mascot SVG statis dengan **dual-runtime architecture**: **iki** (primary, MIT, WebGL2, auto-rig) + **Live2D Cubism 4** (alternative, official SDK, motion sync ready) + **Japanese TTS (VOICEVOX)** + **3 karakter original** yang fully animated, voiced, dan interactive.

| Komponen | Primary | Alternative | Lisensi | Status |
|----------|---------|-------------|---------|--------|
| **2D Runtime** | **iki** (WebGL2) | **Live2D Cubism 4 SDK** | MIT / Proprietary* | ✅ Both ready |
| **Motion Sync** | iki built-in | **live2d-motionSync** (liyao1520) | MIT | ✅ Available |
| **Lip Sync** | iki built-in + VOICEVOX | **Live2D-lipSync-Pixijs** (Maski0) | MIT | ✅ Available |
| **Voice** | **VOICEVOX** | - | Free commercial | ✅ 20+ JP voices |
| **Characters** | Original (VRoid → iki) | Original (VRoid → Cubism) | Owned | 🔄 Perlu dibuat |

*Live2D Cubism SDK: Free for indie (<$100k revenue), paid for commercial. Use iki as primary to avoid license issues.

---

## 1. Character Design Specification

### 1.1 Three Original Characters

| ID | Archetype | Personality | Voice (VOICEVOX) | Unlock |
|----|-----------|-------------|------------------|--------|
| **`yas-hub-haru`** | **Genki Girl**<br>Orange hair, green eyes, hoodie + skirt | Cheerful, clingy, calls user "Senpai", loves snacks | **VOICEVOX: No.7 (Kirishima Haru)**<br>Bright, energetic, teenage girl | Default |
| **`yas-hub-ren`** | **Cool Guy**<br>Dark blue hair, gray eyes, jacket | Calm, helpful, dry humor, calls user "Partner" | **VOICEVOX: No.11 (Kumo)**<br>Deep, calm, young male | Default |
| **`yas-hub-chibi`** | **Mascot Chibi**<br>Round, floating, color-shifting | Playful, mischievous, speaks in 3rd person | **VOICEVOX: No.22 (Shikoku Metan)**<br>High, cute, robotic | 7-day streak |

### 1.2 Dual Model Format Support

#### A. iki Format (Primary - Auto-rigged from PSD)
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

#### B. Live2D Cubism 4 Format (Alternative - For motionSync compatibility)
```
public/models/live2d/<character-id>/
├── <character>.model3.json          # Cubism 4 model config
├── <character>.model3.json.meta     # Meta (optional)
├── textures/
│   ├── texture_00.png
│   ├── texture_01.png
│   └── ...
├── motions/
│   ├── idle/
│   │   ├── idle_01.motion3.json
│   │   └── ...
│   ├── tap/
│   │   ├── tap_body_01.motion3.json
│   │   └── ...
│   ├── flick/
│   ├── pinch/
│   └── ...
├── expressions/
│   ├── expression_01.exp3.json
│   └── ...
├── physics/
│   └── <character>.physics3.json
├── userdata/
│   └── <character>.userdata3.json
├── <character>.motionsync3.json     # MotionSync config (liyao1520)
└── audio/                           # Pre-synced audio files
    ├── greeting_01.wav
    ├── click_01.wav
    └── ...
```

### 1.3 Expression System (Per Character - Both Formats)

| Expression | iki Layers | Cubism 4 Parameters | Trigger |
|------------|------------|---------------------|---------|
| `neutral` | eyes_normal, eyebrows_neutral, mouth_closed | ParamEyeLOpen=1, ParamEyeROpen=1, ParamMouthOpenY=0 | Default |
| `happy` | eyes_happy, eyebrows_up, mouth_smile | ParamEyeLOpen=1, ParamEyeROpen=1, ParamMouthForm=0.5, ParamMouthOpenY=0.3 | Positive events |
| `excited` | eyes_sparkle, eyebrows_up, mouth_open_smile | ParamEyeLOpen=1.2, ParamEyeROpen=1.2, ParamMouthForm=0.8, ParamMouthOpenY=0.6 | Achievement, new ep |
| `shy` | eyes_down, eyebrows_worried, mouth_small, blush | ParamEyeLOpen=0.5, ParamEyeROpen=0.5, ParamEyeBallX=-0.3, ParamMouthForm=-0.3 | Compliment, close hover |
| `sleepy` | eyes_half, eyebrows_relaxed, mouth_slight_open | ParamEyeLOpen=0.3, ParamEyeROpen=0.3, ParamMouthOpenY=0.2 | Late night, idle long |
| `thinking` | eyes_look_up, eyebrows_thinking, mouth_closed | ParamEyeBallY=-0.5, ParamAngleY=-10 | Search, loading |
| `surprised` | eyes_wide, eyebrows_up, mouth_O | ParamEyeLOpen=1.5, ParamEyeROpen=1.5, ParamMouthOpenY=0.8, ParamMouthForm=0.5 | Plot twist, error |
| `angry` | eyes_sharp, eyebrows_down, mouth_frown | ParamEyeLOpen=0.8, ParamEyeROpen=0.8, ParamEyeBallX=0.3, ParamMouthForm=-0.5 | Repeated poking |
| `sad` | eyes_down, eyebrows_worried, mouth_down | ParamEyeLOpen=0.6, ParamEyeROpen=0.6, ParamEyeBallY=0.3, ParamMouthForm=-0.4 | Anime ended, error |
| `loving` | eyes_heart, eyebrows_relaxed, mouth_smile, blush | ParamEyeLOpen=1, ParamEyeROpen=1, ParamMouthForm=0.4, ParamCheek=0.5 | High affinity, Valentine |
| `annoyed` | eyes_narrow, eyebrows_down, mouth_flat | ParamEyeLOpen=0.5, ParamEyeROpen=0.5, ParamMouthForm=-0.2 | Spam click, drag throw |
| `confused` | eyes_asymmetrical, eyebrows_asym, mouth_slight | ParamEyeLOpen=1, ParamEyeROpen=0.7, ParamAngleX=5 | Unknown command |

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

### 2.3 Speech Pipeline (Dual Runtime)

```
DialogEngine.select(context)
        │
        ▼
Text + Mood + Character
        │
        ▼
VOICEVOXClient.synthesize(text, speaker, emotionParams)
        │
        ├──▶ audioQuery (POST /audio_query) → phoneme timing + accent phrases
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
        ├──▶ Runtime-specific dispatch:
        │       ├── IKI: IkiRuntime.setVisemeSchedule(schedule)
        │       └── CUBISM: Live2DLipSync.applyVisemes(schedule) + MotionSync.scheduleMotions(audio)
        │
        ├──▶ Trigger expression change (mood)
        │
        └──▶ Show speech bubble (sync with audio duration)
```

### 2.4 Viseme Mapping (VOICEVOX → Both Runtimes)

| VOICEVOX Phoneme | iki Mouth Texture | Cubism 4 Parameter | Duration Hint |
|------------------|-------------------|---------------------|---------------|
| `a, a:` | `mouth_A` | ParamMouthOpenY=1.0, ParamMouthForm=0.0 | Wide open |
| `i, i:` | `mouth_I` | ParamMouthOpenY=0.3, ParamMouthForm=1.0 | Wide horizontal |
| `u, u:` | `mouth_U` | ParamMouthOpenY=0.4, ParamMouthForm=-1.0 | Small round |
| `e, e:` | `mouth_E` | ParamMouthOpenY=0.7, ParamMouthForm=0.3 | Medium open |
| `o, o:` | `mouth_O` | ParamMouthOpenY=0.8, ParamMouthForm=-0.5 | Round open |
| `n, n:` | `mouth_N` | ParamMouthOpenY=0.0, ParamMouthForm=0.0 | Closed, nasal |
| `sil, pau` | `mouth_closed` | ParamMouthOpenY=0.0 | Silent |
| `k, g` | `mouth_k` | ParamMouthOpenY=0.1 (brief) | Brief closure |
| `s, z, sh` | `mouth_s` | ParamMouthOpenY=0.3, ParamMouthForm=0.5 | Teeth visible |
| `t, d` | `mouth_t` | ParamMouthOpenY=0.2 (brief) | Tongue touch |
| `h` | `mouth_h` | ParamMouthOpenY=0.4 | Slight open |
| `r` | `mouth_r` | ParamMouthOpenY=0.3, ParamMouthForm=0.2 | Slight curl |
| `w` | `mouth_w` | ParamMouthOpenY=0.3, ParamMouthForm=-0.8 | Round small |
| `y` | `mouth_y` | ParamMouthOpenY=0.4, ParamMouthForm=0.8 | Wide smile |
| `p, b, m` | `mouth_p` | ParamMouthOpenY=0.0 (brief) | Lips together |

---

## 3. Runtime Integration

### 3.1 Iki Runtime (Primary)

```typescript
// Iki runtime initialization
import { IkiRuntime } from 'iki';

const runtime = new IkiRuntime({
  canvas: canvasRef.current,
  modelPath: '/mascot/models/yas-hub-haru/model.json',
});

// Auto-rigging already done in model.json
// Physics, expressions, lip-sync built-in
```

### 3.2 Live2D Cubism 4 Runtime (Alternative - for MotionSync)

```typescript
// Cubism 4 SDK initialization
import * as Live2DCubismCore from 'live2dcubismcore';
import { CubismUserModel } from './cubism/CubismUserModel';
import { MotionSync } from './motionsync/MotionSync';  // liyao1520/live2d-motionSync
import { LipSync } from './lipsync/LipSync';           // Maski0/Live2D-lipSync-Pixijs

const model = await CubismUserModel.load('/models/live2d/yas-hub-haru/haru.model3.json');
const motionSync = new MotionSync(model, '/models/live2d/yas-hub-haru/haru.motionsync3.json');
const lipSync = new LipSync(model);  // PixiJS-based, adapt for WebGL

// MotionSync: Analyzes audio → generates motion queues
// LipSync: Real-time viseme application from phoneme schedule
```

### 3.3 Unified Controller Interface

```typescript
interface MascotRuntimeController {
  // Runtime management
  readonly runtimeType: 'iki' | 'cubism4';
  switchRuntime(type: 'iki' | 'cubism4'): Promise<void>;
  
  // Model management
  loadModel(characterId: string): Promise<void>;
  unloadModel(): void;
  getCurrentModel(): CharacterId | null;
  
  // Animation (unified API)
  setExpression(expression: ExpressionId, fadeMs?: number): void;
  setMotion(motion: MotionId, loop?: boolean, priority?: number): void;
  playRandomIdle(): void;
  
  // Physics
  setPhysicsEnabled(enabled: boolean): void;
  setPhysicsWind(x: number, y: number): void;
  
  // Lip-sync (unified)
  setVisemeSchedule(schedule: VisemeEvent[]): void;
  setVisemeImmediate(viseme: VisemeId): void;
  
  // MotionSync (Cubism 4 only)
  scheduleMotionFromAudio(audioBuffer: AudioBuffer): Promise<void>;
  cancelScheduledMotions(): void;
  
  // Head/eye tracking
  setLookAt(x: number, y: number): void;
  setAutoLookAt(enabled: boolean): void;
  
  // Rendering
  setScale(scale: number): void;
  setPosition(x: number, y: number): void;
  setOpacity(opacity: number): void;
  
  // Events
  on(event: 'motionStart' | 'motionEnd' | 'expressionChange' | 'audioEnd', cb: Function): void;
  off(event: string, cb: Function): void;
}
```

### 3.4 Motion Definitions (Per Character - Both Formats)

| Motion ID | Description | Loop | Priority | iki Trigger | Cubism 4 Motion File |
|-----------|-------------|------|----------|-------------|----------------------|
| `idle_breathing` | Subtle breathing | ✅ | 0 | Always | motions/idle/idle_breathing.motion3.json |
| `idle_blink` | Random blink | ❌ | 1 | Every 3-5s | Built-in (ParamEyeLOpen/ROpen) |
| `idle_look_around` | Head turn left/right | ❌ | 1 | Every 8-15s | motions/idle/idle_look.motion3.json |
| `idle_hair_sway` | Hair physics idle | ✅ | 0 | Continuous | Physics3.json (hair) |
| `greeting` | Wave + smile | ❌ | 3 | App start | motions/tap/tap_greet.motion3.json |
| `happy_bounce` | Small jump + clap | ❌ | 3 | Achievement | motions/tap/tap_happy.motion3.json |
| `thinking_pose` | Hand on chin, head tilt | ❌ | 2 | Loading | motions/idle/idle_think.motion3.json |
| `sleepy_sway` | Slow side sway | ✅ | 1 | Late night | motions/idle/idle_sleepy.motion3.json |
| `excited_shake` | Body shake, arms up | ❌ | 3 | New episode | motions/tap/tap_excited.motion3.json |
| `shy_hide` | Hands on face, peek | ❌ | 3 | Close hover | motions/tap/tap_shy.motion3.json |
| `angry_pout` | Cross arms, look away | ❌ | 3 | Repeated poke | motions/tap/tap_angry.motion3.json |
| `sad_slump` | Shoulders drop | ❌ | 2 | Anime ended | motions/idle/idle_sad.motion3.json |
| `surprised_jump` | Quick jump back | ❌ | 4 | Plot twist | motions/tap/tap_surprised.motion3.json |
| `loving_heart` | Heart particles, sway | ❌ | 3 | High affinity | motions/tap/tap_love.motion3.json |
| `drag_float` | Limps loose, follow cursor | ✅ | 5 | Dragging | N/A (physics-driven) |
| `throw_spin` | Fast spin, dizzy | ❌ | 4 | Throw release | motions/flick/flick_spin.motion3.json |
| `wall_hit` | Bounce back, dizzy | ❌ | 4 | Wall collision | motions/tap/tap_hit.motion3.json |
| `click_pop` | Quick scale pop | ❌ | 2 | Click/tap | motions/tap/tap_click.motion3.json |
| `double_click_spin` | 360 spin | ❌ | 3 | Double click | motions/tap/tap_spin.motion3.json |
| `long_press_shrink` | Shrink down, glow | ❌ | 2 | Hold 1s | motions/pinch/pinch_shrink.motion3.json |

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
  // MotionSync-specific
  motionSyncPreset?: 'gentle' | 'energetic' | 'dramatic' | 'subtle';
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
│   ├─ Runtime Selector (iki/Cubism4) │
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
│   ├─ MotionSync Enabled (Cubism4)   │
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
│   ├── iki/                        # Primary runtime (MIT)
│   │   ├── IkiRuntime.ts           # Wrapper for iki
│   │   ├── IkiModelLoader.ts       # Load/switch models
│   │   ├── IkiController.ts        # Control API
│   │   └── IkiEventBridge.ts       # iki events → our events
│   ├── cubism4/                    # Alternative runtime (Live2D SDK)
│   │   ├── CubismRuntime.ts        # Cubism 4 SDK wrapper
│   │   ├── CubismModelLoader.ts    # Load .model3.json + assets
│   │   ├── CubismController.ts     # Control API
│   │   ├── MotionSyncBridge.ts     # liyao1520/live2d-motionSync wrapper
│   │   ├── LipSyncBridge.ts        # Maski0/Live2D-lipSync-Pixijs wrapper
│   │   └── PixiJSAdapter.ts        # PixiJS → WebGL adapter
│   ├── runtime-factory.ts          # Factory: choose runtime at runtime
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
│   ├── MascotCanvas.tsx            # WebGL canvas wrapper (unified)
│   ├── SpeechBubble.tsx            # Enhanced with subtitle
│   ├── SettingsPanelV3.tsx         # Tabbed settings
│   ├── ContextMenu.tsx             # Right-click menu
│   ├── AffinityDisplay.tsx         # Affinity UI
│   ├── OutfitPicker.tsx            # Visual picker
│   └── AccessorySlots.tsx          # Drag-drop accessories
├── assets/
│   ├── models/                     # iki models (primary)
│   ├── live2d/                     # Cubism 4 models (alternative)
│   ├── sfx/                        # Non-voice sound effects
│   └── dialogs/                    # JSON dialog database
├── hooks/
│   ├── useMascotCore.ts            # Core state
│   ├── useMascotVoice.ts           # Voice synthesis
│   ├── useMascotBehavior.ts        # Behavior events
│   ├── useMascotAffinity.ts        # Affinity state
│   ├── useMascotCustomization.ts   # Appearance settings
│   └── useMascotRuntime.ts         # Runtime switching
└── types/
    ├── character.ts
    ├── voice.ts
    ├── behavior.ts
    ├── dialog.ts
    ├── iki.ts
    └── cubism4.ts
```

### 7.2 Data Flow (Dual Runtime)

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
         │ │ VOICEVOX    │         │ RUNTIME     │  │
         │ │ Synthesize  │────────▶│ FACTORY     │  │
         │ │ (async)     │  viseme │ (iki /      │  │
         │ └─────────────┘  schedule│ Cubism 4)   │  │
         │                      └──────┬────────┘  │
         │                             │           │
         └─────────────────────────────┼───────────┘
                                       ▼
                          ┌────────────────────────┐
                          │   SPEECH SCHEDULER     │
                          │  (Sync: Audio + Anim +  │
                          │   Bubble + Particles)  │
                          │   Dispatch to active   │
                          │   runtime controller   │
                          └────────────┬───────────┘
                                       ▼
                          ┌────────────────────────┐
                          │   ACTIVE RUNTIME       │
                          │  ┌─────────────────┐   │
                          │  │ IKI             │   │
                          │  │ - setViseme()   │   │
                          │  │ - setExpression()│  │
                          │  │ - setMotion()   │   │
                          │  └─────────────────┘   │
                          │  ┌─────────────────┐   │
                          │  │ CUBISM 4        │   │
                          │  │ - LipSync.apply()│  │
                          │  │ - MotionSync.   │   │
                          │  │   schedule()    │   │
                          │  │ - setExpression()│  │
                          │  │ - setMotion()   │   │
                          │  └─────────────────┘   │
                          └────────────┬───────────┘
                                       ▼
                          ┌────────────────────────┐
                          │     RENDER (React)     │
                          │  Canvas + UI Overlays  │
                          └────────────────────────┘
```

---

## 8. Asset Pipeline

### 8.1 Character Creation Workflow (Dual Format)

```
1. DESIGN (VRoid Studio / Picrew / Artist)
   └── Export: PSD with layers named per iki convention
   └── Export: VRM → Convert to Cubism 4 (using Cubism Editor)

2A. PREP FOR IKI (Primary)
    └── Run: iki-cli auto-rig input.psd output/
    └── Generates: model.json + textures/ + physics/ + expressions.yaml

2B. PREP FOR CUBISM 4 (Alternative - MotionSync)
    └── Import PSD/VRM into Live2D Cubism Editor 4
    └── Setup: Parameters, Parts, Physics, Expressions, Motions
    └── Create: .model3.json, .physics3.json, .motions3.json, .exp3.json
    └── Run: MotionSync CLI → generates .motionsync3.json
    └── Place audio files in /audio/ for pre-synced motions

3. VOICE SELECTION
   └── Test VOICEVOX speakers → pick per character
   └── Document: speaker ID + emotion params

4. DIALOG WRITING
   └── Write Japanese dialogs (300+)
   └── Add Indonesian translations
   └── Map to categories/conditions

5. INTEGRATION
   └── iki: Place in /public/mascot/models/{charId}/
   └── Cubism 4: Place in /public/models/live2d/{charId}/
   └── Register in character registry (both formats)
   └── Test: load → speak → animate → physics (both runtimes)

6. OPTIMIZATION
   └── Compress textures (WebP, max 1024px)
   └── Lazy-load models on character switch
   └── Cache synthesized audio (IndexedDB)
   └── Preload MotionSync data for Cubism 4
```

### 8.2 File Structure (Public)

```
public/
├── mascot/                         # iki format (primary)
│   ├── models/
│   │   ├── yas-hub-haru/
│   │   │   ├── model.json
│   │   │   ├── textures/
│   │   │   ├── physics/
│   │   │   └── expressions.yaml
│   │   ├── yas-hub-ren/
│   │   └── yas-hub-chibi/
│   ├── dialogs/
│   │   ├── index.json
│   │   ├── by-category/
│   │   └── by-character/
│   ├── sfx/
│   └── voice-cache/
└── models/live2d/                  # Cubism 4 format (alternative)
    ├── yas-hub-haru/
    │   ├── haru.model3.json
    │   ├── haru.motionsync3.json
    │   ├── textures/
    │   ├── motions/
    │   ├── expressions/
    │   ├── physics/
    │   ├── userdata/
    │   └── audio/
    ├── yas-hub-ren/
    └── yas-hub-chibi/
```

---

## 9. External Resources Integration

### 9.1 live2d-motionSync (liyao1520)

**Repo**: https://github.com/liyao1520/live2d-motionSync  
**License**: MIT  
**Purpose**: Analyze audio → automatically generate synchronized motion queues for Live2D Cubism 4

**Integration**:
```typescript
// MotionSync analyzes audio frequency/amplitude
// Maps to motion groups (idle, tap, flick, pinch)
// Generates motion queue with timestamps
// Compatible with .motion3.json files

const motionSync = new MotionSync(model, motionsync3.json);
await motionSync.analyzeAudio(audioBuffer);  // Returns motion queue
motionSync.scheduleMotions(queue);           // Plays with audio sync
```

**Required Files**:
- `<character>.motionsync3.json` - Configuration mapping audio features to motions
- `motions/` folder with `.motion3.json` files categorized by type

### 9.2 Live2D-lipSync-Pixijs (Maski0)

**Repo**: https://github.com/Maski0/Live2D-lipSync-Pixijs  
**License**: MIT  
**Purpose**: Real-time lip-sync for Live2D on PixiJS using viseme schedules

**Integration**:
```typescript
// PixiJS-based, adapt for raw WebGL
// Takes viseme schedule → applies to Cubism parameters in real-time

const lipSync = new LipSync(model, {
  visemeMap: {
    'a': 'ParamMouthOpenY',
    'i': 'ParamMouthForm',
    // ...
  }
});
lipSync.applyVisemeSchedule(visemeSchedule);  // From VOICEVOX phonemes
```

**Note**: Original is PixiJS-specific. Need adapter for raw WebGL/Cubism 4 Core SDK.

### 9.3 live2d-web Topic Resources

**Key Repositories**:
- **Open-LLM-VTuber** (15k★) - Full VTuber stack with Live2D, LLM, TTS
- **imuncle/live2d** (1.2k★) - Live2D model collection + display
- **hacxy/l2d-widget** - Drop-in Live2D widget for any page
- **pixiv/three-vrm** - VRM (3D) but relevant for avatar pipeline

**Useful Patterns**:
- Model loading strategies (lazy, progressive)
- Motion management (priority queue, blending)
- Expression system (parameter blending)
- Physics integration (Cubism Physics SDK)

---

## 10. Performance Budget

| Metric | Target | Strategy |
|--------|--------|----------|
| **Model Load (iki first)** | < 2s | Progressive: textures → physics → expressions |
| **Model Load (Cubism 4 first)** | < 3s | Load .model3.json → textures → motions → motionsync |
| **Model Switch** | < 500ms | Keep previous in memory (LRU, max 2) |
| **Runtime Switch** | < 1s | Preload alternative runtime in background |
| **Voice Synthesis** | < 800ms | VOICEVOX local HTTP, cache common phrases |
| **Lip-sync Latency** | < 50ms | Pre-parse phonemes, schedule ahead |
| **MotionSync Analysis** | < 500ms | Web Worker for audio analysis |
| **Idle CPU (60fps)** | < 3% | WebGL2, RAF only when dirty |
| **Active CPU** | < 10% | Physics on GPU, audio on AudioWorklet |
| **Memory (1 model iki)** | < 50MB | Texture compression, dispose unused |
| **Memory (1 model Cubism 4)** | < 80MB | Motion data + textures + audio |
| **Bundle Size (mascot)** | < 150KB gz | Code-split: core, iki, cubism4, voice, behavior, ui |

---

## 11. Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Setup iki runtime wrapper (primary)
- [ ] Setup VOICEVOX client + phoneme parser
- [ ] Create 1 character (Haru) via VRoid → iki pipeline
- [ ] Basic load → speak → animate loop (iki)
- [ ] SpeechScheduler sync (audio + viseme + motion)

### Phase 2: Cubism 4 Integration (Week 2-3)
- [ ] Setup Live2D Cubism 4 Core SDK (npm: `live2dcubismcore`)
- [ ] Setup MotionSync wrapper (liyao1520)
- [ ] Setup LipSync wrapper (Maski0 → WebGL adapter)
- [ ] Create Haru Cubism 4 model (Cubism Editor 4)
- [ ] Generate .motionsync3.json via MotionSync CLI
- [ ] Runtime factory + switching (iki ↔ Cubism 4)

### Phase 3: Dialog & Behavior (Week 3-4)
- [ ] DialogEngine with 100 pilot dialogs
- [ ] BehaviorEngine with context provider
- [ ] Affinity system
- [ ] All 3 characters created + registered (both formats)
- [ ] Settings panel (tabs, runtime selector)

### Phase 4: Polish & Features (Week 4-5)
- [ ] Full 300+ dialog database
- [ ] Customization: outfits, accessories, colors
- [ ] Mini-games (1-2)
- [ ] Achievements + notifications
- [ ] Seasonal events
- [ ] Accessibility features

### Phase 5: Advanced (Week 5+)
- [ ] Character commission (pro art)
- [ ] Custom VOICEVOX style training (Style-BERT-VITS2)
- [ ] Social features (visit, mood sync)
- [ ] Plugin API for mini-apps

---

## 12. Risk & Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| VOICEVOX API changes | Low | High | Pin version, vendor binary |
| iki WebGL2 not supported | Low | High | Fallback: Cubism 4 / PNGTuber mode |
| Cubism 4 license cost | Medium | High | Keep iki as primary, Cubism 4 optional |
| MotionSync accuracy | Medium | Medium | Manual motion authoring as fallback |
| LipSync PixiJS → WebGL adapter | Medium | Medium | Write custom viseme applier (simple) |
| Character art quality | Medium | High | Commission artist for Phase 5, use VRoid for v1 |
| Audio latency on mobile | Medium | Medium | Pre-warm AudioContext, use AudioWorklet |
| Bundle size bloat | Medium | Medium | Aggressive code-split, lazy-load all assets |
| Japanese dialog quality | Medium | Medium | Native review, start with translated templates |
| License compliance | Low | Critical | All assets: MIT/Apache/CC0/Commissioned |

---

## 13. Success Metrics

| Metric | Baseline | 3-Month Target |
|--------|----------|----------------|
| Mascot enabled rate | 60% | 85% |
| Avg interactions/session | 3 | 15 |
| Voice enabled rate | N/A | 70% |
| Character switch rate | 5% | 30% |
| Runtime switch rate (iki→Cubism) | N/A | 10% |
| Affinity > 50 (any char) | N/A | 25% users |
| Daily voice synth calls | N/A | 500+ |
| Achievement unlock rate | N/A | 40% users |

---

## 14. Immediate Next Steps

1. **Approve this design** → Confirm character archetypes + dual-runtime approach
2. **Setup dev environment**:
   ```bash
   # VOICEVOX
   docker run -d -p 50021:50021 voicevox/voicevox:latest
   
   # iki (Primary)
   git clone https://github.com/zeikar/iki
   cd iki && npm install && npm run build
   
   # Live2D Cubism 4 SDK (Alternative)
   npm install live2dcubismcore
   
   # MotionSync
   git clone https://github.com/liyao1520/live2d-motionSync
   
   # LipSync (reference for WebGL adapter)
   git clone https://github.com/Maski0/Live2D-lipSync-Pixijs
   ```
3. **Create Haru prototype (iki)**: VRoid Studio → export PSD → iki auto-rig
4. **Create Haru prototype (Cubism 4)**: VRoid → VRM → Cubism Editor 4 → setup motions/physics/expressions → export .model3.json
5. **Test voice pipeline**: Text → VOICEVOX → Phonemes → iki visemes + Cubism 4 LipSync
6. **Test MotionSync**: Audio → MotionSync CLI → .motionsync3.json → scheduled motions
7. **Build DialogEngine** with 20 pilot dialogs
8. **Integrate into Yas-Hub** behind feature flag (`mascotV3Enabled`)

---

*Document Version: 3.1 | Stack: iki (Primary) + Live2D Cubism 4 + MotionSync + LipSync + VOICEVOX + Original Characters*