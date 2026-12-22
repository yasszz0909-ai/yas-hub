# Mascot Feature Design Document - Yas-Hub

## Current State Summary

Sistem mascot sudah terimplementasi dengan:
- **3 Karakter**: Kanna (anime-girl), Ren (anime-boy), Chibi-YH
- **Physics Engine**: Spring dragging, throw momentum, wall collision, shake detection
- **Animation State Machine**: 12 state animasi, weighted random transitions, mood/activity-level aware
- **UI**: Speech bubble, settings panel, context menu, PNGTuber-style cursor following
- **Persistence**: localStorage (v3 key)
- **Interactions**: Click, double-click, drag, hover proximity, keyboard shortcuts (Alt+H, Alt+C)

---

## Proposed Enhancements (Phase 1-3)

---

### Phase 1: Character & Visual Depth (Week 1-2)

#### 1.1 Multi-Layer SVG Characters (Live2D-lite)
```
Structure per character:
├── Base layer (body, head)
├── Face layer (eyes, eyebrows, mouth) - swappable per expression
├── Hair layer (front, back, strands) - physics-enabled
├── Outfit layer (base, accessories)
└── Effect layer (blush, tears, sparkles, sweat drops)
```

**Implementation**:
- Refactor `CharacterDefinition` → `CharacterLayer[]` with z-index
- Add `expressionOverrides: Record<Mood, Partial<LayerConfig>>`
- Support blink/mouth-sync frames (2-3 frames per expression)
- Hair physics: simple spring bones (3-4 segments) using existing physics engine

#### 1.2 New Characters (Target: 6 total)
| ID | Name | Archetype | Unlock Condition |
|---|---|---|---|
| `yh-anime-girl` | Kanna | Default | - |
| `yh-anime-boy` | Ren | Default | - |
| `yh-anime-chibi` | Chibi-YH | Default | - |
| `yh-cat-girl` | Neko | Nekomimi | 7 hari login |
| `yh-fox-spirit` | Kon | Kitsune | Complete 50 anime |
| `yh-robot` | Unit-00 | Mecha | Developer mode |

#### 1.3 Character Customization System
```typescript
interface CharacterCustomization {
  // Color palette (HSL for easy shifting)
  hairColor: { h: number; s: number; l: number };
  eyeColor: { h: number; s: number; l: number };
  skinColor: { h: number; s: number; l: number };
  outfitColor: { h: number; s: number; l: number };
  
  // Modular accessories (slot-based)
  accessories: {
    head?: AccessoryId;
    face?: AccessoryId;
    body?: AccessoryId;
    back?: AccessoryId;
    pet?: AccessoryId;
  };
  
  // Visual effects
  effects: {
    sparkle: boolean;
    glow: boolean;
    particles: ParticleType[];
  };
}
```

---

### Phase 2: Intelligence & Context Awareness (Week 2-3)

#### 2.1 Context-Aware Behavior Engine
```typescript
interface ContextSignal {
  // App context
  currentPage: PageType;
  currentAnime?: AnimeId;
  watchProgress?: number;
  
  // User state
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  sessionDuration: number;
  lastInteraction: number;
  streakDays: number;
  
  // System state
  isLoading: boolean;
  hasNotifications: boolean;
  networkStatus: 'online' | 'slow' | 'offline';
}

interface BehaviorRule {
  id: string;
  condition: (ctx: ContextSignal) => boolean;
  priority: number;
  actions: BehaviorAction[];
  cooldown: number; // ms
}

type BehaviorAction = 
  | { type: 'speak'; text: string; mood: MascotMood }
  | { type: 'animate'; state: AnimationStateType; duration?: number }
  | { type: 'mood'; mood: MascotMood }
  | { type: 'move'; position: MascotPosition }
  | { type: 'particle'; emoji: string; count: number }
  | { type: 'callback'; fn: () => void };
```

**Default Rules**:
- Page: Explore → "Mau cari anime apa hari ini?" (thinking)
- Page: Watch → "Enak nontonnya~" (happy) at 50% progress
- Time: Night → "Sudah larut, istirahat ya" (sleepy)
- Loading → "Sabar ya, loading..." (thinking + sparkle)
- Notification → "Ada notif baru!" (excited + hop)
- Offline → "Koneksi putus, coba lagi nanti" (worried)
- Streak 7 → "Wah, 7 hari berturut-turut!" (excited + dance)

#### 2.2 Personality Profiles per Character
```typescript
interface PersonalityProfile {
  characterId: string;
  traits: {
    chattiness: number;      // 0-1: how often speaks unprompted
    curiosity: number;       // 0-1: reacts to new content
    playfulness: number;     // 0-1: does random animations
    clinginess: number;      // 0-1: follows cursor aggressively
    helpfulness: number;     // 0-1: gives tips/hints
    sassiness: number;       // 0-1: playful teasing
  };
  vocabulary: {
    greetings: string[];
    farewells: string[];
    reactions: Record<string, string[]>;
    tips: string[];
  };
  specialBehaviors: BehaviorRule[];
}
```

**Example - Kanna**: High clinginess, medium sassiness, dragon-themed vocabulary
**Example - Ren**: Low chattiness, high helpfulness, calm vocabulary
**Example - Chibi**: High playfulness, high curiosity, simple vocabulary

#### 2.3 Learning/Adaptation System
- Track user preferences implicitly (which messages dismissed, which reactions liked)
- Adjust `chattiness`, `playfulness` weights over time
- Store in localStorage: `yas-hub:mascot:profile:v1`
- Privacy: No external tracking, all local

---

### Phase 3: Advanced Features (Week 3-4)

#### 3.1 Mini-Game Integration
```typescript
interface MiniGame {
  id: string;
  name: string;
  characterIds: string[]; // which chars can play
  trigger: 'click' | 'idle' | 'command' | 'achievement';
  component: React.ComponentType<MiniGameProps>;
}

interface MiniGameProps {
  onComplete: (score: number) => void;
  onClose: () => void;
  character: CharacterDefinition;
}
```

**Games**:
1. **Catch the Falling Stars** - Click/tap falling emotes (reaction time)
2. **Memory Match** - Card matching with anime thumbnails
3. **Rhythm Tap** - Tap to anime OP beat (simplified)
4. **Feed the Mascot** - Drag food items to mouth (Tamagotchi-style)

#### 3.2 Achievement & Reward System
```typescript
interface MascotAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'interaction' | 'exploration' | 'social' | 'mastery';
  condition: (stats: MascotStats) => boolean;
  reward: {
    type: 'accessory' | 'character' | 'title' | 'effect';
    value: string;
  };
}

interface MascotStats {
  totalClicks: number;
  totalDragDistance: number;
  totalSessionTime: number;
  charactersUsed: Set<string>;
  messagesRead: number;
  reactionsTriggered: Record<Reaction, number>;
  gamesPlayed: Record<string, number>;
  highestStreak: number;
}
```

#### 3.3 Social/Shared Features (Optional)
- **Mascot Visit**: Generate shareable link → friend sees your mascot on their screen for 5 min
- **Mood Sync**: If both users online, mascots can "wave" to each other (WebRTC data channel)
- **Collaborative Mini-games**: Simple turn-based games between two mascots

---

## Technical Architecture

### Module Structure (Proposed)
```
src/components/mascot/
├── core/
│   ├── MascotCore.tsx          # Main orchestrator (refactor from Mascot.tsx)
│   ├── MascotProvider.tsx      # React Context for global access
│   └── useMascotCore.ts        # Headless hook for logic reuse
├── characters/
│   ├── index.ts                # Registry + loader
│   ├── layers/                 # Multi-layer SVG definitions
│   │   ├── base/
│   │   ├── expressions/
│   │   ├── accessories/
│   │   └── effects/
│   └── definitions/            # CharacterDefinition v2
├── engine/
│   ├── behavior/
│   │   ├── BehaviorEngine.ts
│   │   ├── ContextProvider.ts
│   │   ├── rules/              # Default behavior rules
│   │   └── PersonalityEngine.ts
│   ├── animation/
│   │   ├── AnimationStateMachine.ts  (existing)
│   │   ├── FrameAnimator.ts          # New: frame-based animation
│   │   └── LayerAnimator.ts          # New: per-layer animation
│   └── physics/
│       ├── SpringPhysics.ts    (existing)
│       ├── HairPhysics.ts      # New: spring bones for hair
│       └── ClothPhysics.ts     # New: simple cloth sim for outfits
├── ui/
│   ├── MascotDisplay.tsx       (existing → enhance for layers)
│   ├── SpeechBubble.tsx        (existing)
│   ├── SettingsPanel.tsx       (existing → add customization tabs)
│   ├── ContextMenu.tsx         (existing)
│   ├── CustomizationPanel.tsx  # New: color picker, accessory slots
│   ├── AchievementPanel.tsx    # New
│   ├── MiniGameLauncher.tsx    # New
│   └── MoodIndicator.tsx       # New: small mood badge
├── games/
│   ├── index.ts
│   ├── catch-stars/
│   ├── memory-match/
│   ├── rhythm-tap/
│   └── feed-mascot/
├── storage/
│   ├── MascotStorage.ts        # Unified storage abstraction
│   ├── ProfileManager.ts       # Learning profile
│   └── AchievementTracker.ts
├── hooks/
│   ├── useMascot.ts            (existing → delegate to core)
│   ├── useMascotBehavior.ts    # New: subscribe to behavior events
│   ├── useMascotCustomization.ts
│   └── useMascotGames.ts
└── types/
    ├── index.ts                (existing → extend)
    ├── behavior.ts             # New
    ├── customization.ts        # New
    ├── games.ts                # New
    └── achievements.ts         # New
```

### Data Flow
```
User Action / System Event
        │
        ▼
ContextProvider (collects signals)
        │
        ▼
BehaviorEngine (evaluates rules)
        │
        ├──► PersonalityEngine (modifies weights)
        │
        ├──► Actions → AnimationMachine / Physics / Speech
        │
        ▼
MascotCore (renders via MascotDisplay + UI)
        │
        ▼
Storage (persists config, profile, achievements)
```

### Performance Budget
| Metric | Target |
|--------|--------|
| Initial render | < 50ms |
| Animation frame (60fps) | < 8ms |
| Memory (idle) | < 15MB |
| Memory (active) | < 30MB |
| Bundle size (mascot only) | < 80KB gzipped |

**Optimizations**:
- Lazy-load character SVGs (dynamic import)
- CSS animations for idle states (no JS tick)
- `requestAnimationFrame` only when visible/interacting
- Web Workers for behavior engine (optional, Phase 3)

---

## Migration Strategy

### Versioning
- Current: `yas-hub:mascot:v3` (localStorage)
- New: `yas-hub:mascot:v4` with migration function

```typescript
function migrateV3toV4(oldData: any): MascotConfigV4 {
  return {
    ...DEFAULT_CONFIG_V4,
    ...oldData,
    // Map old fields
    customizations: oldData.customizations || {},
    profile: {
      personalityWeights: DEFAULT_PERSONALITY,
      learnedPreferences: {},
      stats: emptyStats(),
    },
    achievements: [],
    unlockedCharacters: ['yh-anime-girl', 'yh-anime-boy', 'yh-anime-chibi'],
    unlockedAccessories: [],
  };
}
```

### Rollout
1. **Feature flag**: `mascotV2Enabled` in user preferences
2. **A/B test**: 50% users get new system
3. **Gradual migration**: On first load, migrate storage
4. **Fallback**: Old system remains as `MascotLegacy` component

---

## API for Other Mini-Apps

```typescript
// Global access via context
const { mascot } = useMascotContext();

// Methods
mascot.speak(text, mood?);
mascot.setMood(mood);
mascot.playAnimation(state, duration?);
mascot.moveTo(position);
mascot.triggerReaction(reaction);
mascot.showMiniGame(gameId);
mascot.unlockAccessory(accessoryId);
mascot.getStats();

// Events
mascot.on('moodChange', (mood) => {});
mascot.on('achievementUnlocked', (achievement) => {});
mascot.on('levelUp', (level) => {});
```

---

## Design Decisions Needed

| Decision | Options | Recommendation |
|----------|---------|----------------|
| **Rendering** | SVG layers vs Canvas vs WebGL | SVG layers (React-native, accessible, performant enough) |
| **State management** | Zustand vs Redux vs React Context | React Context + useReducer (lightweight, no extra dep) |
| **Animation** | CSS keyframes vs Framer Motion vs Custom | CSS keyframes + custom frame animator (zero-dep) |
| **Character format** | SVG string vs JSON (Lottie) vs Custom | SVG string + expression overrides (current approach extended) |
| **Physics** | Current spring vs Matter.js vs Rapier | Current spring + hair bones (sufficient, zero-dep) |
| **Mini-games** | Built-in vs Plugin system | Built-in first, plugin API in Phase 4 |

---

## Success Metrics

| Metric | Baseline | Target (3 months) |
|--------|----------|-------------------|
| Daily Active Users with mascot enabled | ~60% | >80% |
| Avg interactions per session | ~3 | >10 |
| Character switch rate | ~5% | >25% |
| Achievement unlock rate | N/A | >40% users unlock 1+ |
| Mini-game play rate | N/A | >15% users play 1+ |
| User retention (D7) | baseline | +5-10% lift |

---

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Performance regression on low-end devices | Medium | High | CSS-only idle mode, disable physics option, lazy-load |
| Bundle size bloat | Medium | Medium | Code-split characters/games, tree-shake unused |
| Accessibility issues | Low | High | ARIA labels, reduced motion, keyboard nav, screen reader |
| User annoyance (too chatty) | Medium | Medium | Quiet mode, learning adaptation, configurable chattiness |
| Character copyright issues | Low | High | Original designs only, no IP characters in default pack |

---

## Next Steps

1. **Approve design** → Confirm scope for Phase 1
2. **Create character design specs** → SVG layer breakdown for 3 new characters
3. **Set up module structure** → Create folders, barrel exports
4. **Implement BehaviorEngine** → Core context-aware system
5. **Build CustomizationPanel** → Color picker, accessory slots
6. **Add achievement system** → Tracker + UI panel
7. **Mini-game prototype** → Start with "Catch the Stars"
8. **Integration testing** → Cross-browser, mobile, reduced motion
9. **Rollout with feature flag** → Monitor metrics

---

## Appendix: File Inventory (Current)

| File | Lines | Purpose |
|------|-------|---------|
| `types.ts` | 139 | Type definitions |
| `characters/index.ts` | 228 | 3 character SVG definitions |
| `Mascot.tsx` | 584 | Main component (orchestrator + render) |
| `animations.ts` | 273 | Animation state machine |
| `physics.ts` | 293 | Spring physics engine |
| `ui/MascotDisplay.tsx` | ~80 | SVG renderer |
| `ui/SpeechBubble.tsx` | ~60 | Speech bubble |
| `ui/SettingsPanel.tsx` | ~80 | Settings UI |
| `ui/ContextMenu.tsx` | ~60 | Right-click menu |
| `hooks/useMascot.ts` | ~250 | Headless hook |
| `styles/index.css` | ~100 | Animations (mascot-*) |

**Total**: ~2,200 lines (well-structured, modular)