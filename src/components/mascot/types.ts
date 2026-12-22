// Shared TypeScript interfaces for the Yas-Hub mascot system.

export interface MascotCharacter {
  id: string;
  name: string;
  modelPath: string;
  voicePath: string;
  defaultPosition: Position;
  defaultSize: Size;
  availableOutfits: string[];
  availableAccessories: string[];
}

export type Position = "bottom-left" | "bottom-right" | "top-left" | "top-right";
export type Size = "small" | "medium" | "large" | "xlarge";

export interface MascotSettings {
  enabled: boolean;
  position: Position;
  customPosition: { x: number; y: number };
  size: Size;
  opacity: number;
  voiceEnabled: boolean;
  voiceVolume: number;
  autoSpeak: boolean;
  quietHours: { enabled: boolean; start: string; end: string };
  activityLevel: "low" | "medium" | "high";
  idleChatterFrequency: number;
  physicsEnabled: boolean;
  autoLookAtCursor: boolean;
  clickThroughWhenDisabled: boolean;
  outfit: string;
  accessories: string[];
  colorTint: { hair: string; eyes: string; clothes: string };
  showNameTag: boolean;
  customName: string;
  reducedMotion: boolean;
  highContrast: boolean;
  showSubtitles: boolean;
  speechBubbleSize: "small" | "medium" | "large";
  debugMode: boolean;
  logLevel: "error" | "warn" | "info" | "debug";
}

export type DialogCategory =
  | "greeting" | "explore" | "watch" | "click" | "drag"
  | "time" | "achievement" | "system" | "seasonal" | "easter_egg";

export type Mood =
  | "happy" | "excited" | "shy" | "sleepy" | "thinking"
  | "surprised" | "annoyed" | "loving" | "neutral"
  | "curious" | "caring" | "helpful";

export interface DialogCondition {
  type: "page" | "time" | "streak" | "affinity" | "progress"
    | "idle" | "random" | "achievement" | "system" | "seasonal";
  operator: "eq" | "gt" | "lt" | "gte" | "lte" | "in";
  key: string;
  value: any;
}

export interface Dialog {
  id: string;
  category: DialogCategory;
  ja: string;
  idText: string;
  mood: Mood;
  motion?: "Idle" | "TapBody";
  weight: number;
  cooldown: number;
  conditions?: DialogCondition[];
  voiceParams?: Record<string, any>;
}

export interface DialogContext {
  currentPage: string;
  hour: number;
  watchProgress: number;
  watchDuration: number;
  watchCompleted: boolean;
  firstVisit: boolean;
  returning: boolean;
  daysAbsent: number;
  streakDays: number;
  firstCompletion: boolean;
  episodeMilestone: number;
  isLoading: boolean;
  hasError: boolean;
  isOnline: boolean;
  event?: string;
  trigger?: string;
  affinityLevel: number;
}

export type AffinityTitle =
  | "Stranger" | "Acquaintance" | "Friend"
  | "Close Friend" | "Best Friend" | "Partner" | "Soulmate";

export interface AffinityState {
  level: number;
  title: AffinityTitle;
  totalPoints: number;
  dailyPoints: number;
  lastInteractionDate: string;
  streakDays: number;
  unlockedItems: string[];
  firstUnlockDates: Record<string, string>;
}

export interface AffinityUnlock {
  type: "dialog" | "outfit" | "accessory" | "voice_variant" | "motion" | "feature";
  id: string;
  name: string;
  description: string;
}

export interface AffinityThreshold {
  level: number;
  title: AffinityTitle;
  requiredAffinity: number;
  unlocks: AffinityUnlock[];
  description: string;
}
