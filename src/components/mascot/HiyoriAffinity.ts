/**
 * Hiyori Affinity System - Relationship progression with unlocks
 */

export type AffinityTitle = 
  | "Stranger" 
  | "Acquaintance" 
  | "Friend" 
  | "Close Friend" 
  | "Best Friend" 
  | "Partner" 
  | "Soulmate";

export interface AffinityThreshold {
  level: number;
  title: AffinityTitle;
  requiredAffinity: number;
  unlocks: AffinityUnlock[];
  description: string;
}

export interface AffinityUnlock {
  type: "dialog" | "outfit" | "accessory" | "voice_variant" | "motion" | "feature";
  id: string;
  name: string;
  description: string;
}

export interface AffinityState {
  level: number;           // 0-100
  title: AffinityTitle;
  totalPoints: number;     // Lifetime points earned
  dailyPoints: number;     // Points earned today
  lastInteractionDate: string; // YYYY-MM-DD
  streakDays: number;
  unlockedItems: string[];
  firstUnlockDates: Record<string, string>; // itemId -> date
}

const AFFINITY_THRESHOLDS: AffinityThreshold[] = [
  {
    level: 0,
    title: "Stranger",
    requiredAffinity: 0,
    unlocks: [],
    description: "Just met. Hiyori is polite but reserved.",
  },
  {
    level: 1,
    title: "Acquaintance",
    requiredAffinity: 10,
    unlocks: [
      { type: "dialog", id: "greet_casual", name: "Casual Greetings", description: "More relaxed greeting dialogs" },
      { type: "feature", id: "name_tag", name: "Name Tag", description: "Hiyori shows her name" },
    ],
    description: "Starting to recognize each other.",
  },
  {
    level: 2,
    title: "Friend",
    requiredAffinity: 30,
    unlocks: [
      { type: "dialog", id: "friend_talk", name: "Friend Dialogs", description: "Personal conversations unlocked" },
      { type: "accessory", id: "hairclip", name: "Hair Clip", description: "Cute hair clip accessory" },
      { type: "outfit", id: "casual", name: "Casual Outfit", description: "Relaxed casual clothes" },
    ],
    description: "Comfortable enough to chat casually.",
  },
  {
    level: 3,
    title: "Close Friend",
    requiredAffinity: 60,
    unlocks: [
      { type: "dialog", id: "deep_talk", name: "Deep Conversations", description: "Personal thoughts and feelings" },
      { type: "voice_variant", id: "soft_voice", name: "Soft Voice", description: "Gentler, more intimate voice tone" },
      { type: "motion", id: "head_pat", name: "Head Pat Reaction", description: "Special reaction to head pats" },
      { type: "accessory", id: "ribbon", name: "Ribbon", description: "Pretty ribbon accessory" },
    ],
    description: "Trust and warmth in every interaction.",
  },
  {
    level: 4,
    title: "Best Friend",
    requiredAffinity: 100,
    unlocks: [
      { type: "dialog", id: "best_friend", name: "Best Friend Dialogs", description: "Inside jokes and deep trust" },
      { type: "outfit", id: "maid", name: "Maid Outfit", description: "Cute maid costume" },
      { type: "motion", id: "hug", name: "Hug Motion", description: "Hiyori gives virtual hugs" },
      { type: "feature", id: "custom_name", name: "Custom Nickname", description: "Hiyori uses your special name" },
    ],
    description: "Inseparable bond. Always there for each other.",
  },
  {
    level: 5,
    title: "Partner",
    requiredAffinity: 150,
    unlocks: [
      { type: "dialog", id: "partner", name: "Partner Dialogs", description: "Romantic and devoted conversations" },
      { type: "voice_variant", id: "loving_voice", name: "Loving Voice", description: "Warm, affectionate voice variant" },
      { type: "outfit", id: "winter", name: "Winter Outfit", description: "Cozy winter clothes" },
      { type: "accessory", id: "cat_ears", name: "Cat Ears", description: "Adorable cat ear headband" },
      { type: "motion", id: "kiss", name: "Blow Kiss", description: "Playful kiss reaction" },
    ],
    description: "A special connection beyond friendship.",
  },
  {
    level: 6,
    title: "Soulmate",
    requiredAffinity: 250,
    unlocks: [
      { type: "dialog", id: "soulmate", name: "Soulmate Dialogs", description: "Ultimate intimate conversations" },
      { type: "voice_variant", id: "whisper", name: "Whisper Voice", description: "Intimate whisper voice" },
      { type: "outfit", id: "summer", name: "Summer Outfit", description: "Breezy summer dress" },
      { type: "accessory", id: "wings", name: "Angel Wings", description: "Ethereal angel wings" },
      { type: "motion", id: "heart_float", name: "Hearts Float", description: "Hearts float around when happy" },
      { type: "feature", id: "exclusive_dialogs", name: "Exclusive Dialog Pool", description: "Unique dialogs only for soulmates" },
    ],
    description: "Destined connection. Maximum affinity achieved.",
  },
];

// Points for various actions
export const AFFINITY_POINTS = {
  // Positive interactions
  gentle_click: 1,
  click_compliment: 2,      // Click during happy/excited dialog
  drag_gentle: 2,
  drag_carry: 3,            // Carry to a specific spot
  head_pat: 5,              // Click on head area (if implemented)
  watch_together: 1,        // Per minute watching anime
  anime_complete: 10,       // Complete an anime together
  daily_login: 5,
  streak_bonus: 2,          // Per streak day (multiplier)
  achievement_unlock: 15,
  gift_item: 10,            // Give accessory/outfit
  seasonal_event: 20,       // Participate in seasonal event
  
  // Negative interactions
  rough_click: -2,          // Rapid/spam clicking
  throw_hard: -5,           // Throw with high velocity
  wall_slam: -3,            // Slam into wall
  ignore_long: -1,          // Per day of no interaction (after 3 days)
  spam_click: -1,           // Per spam click beyond threshold
};

const STORAGE_KEY = "yas-hub:hiyori:affinity:v1";

export class HiyoriAffinityManager {
  private state: AffinityState;

  constructor() {
    if (typeof window !== "undefined") {
      this.state = this.loadState();
    } else {
      this.state = this.getDefaultState();
    }
  }

  private loadState(): AffinityState {
    if (typeof localStorage === "undefined") return this.getDefaultState();
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Check daily reset
        const today = new Date().toISOString().split("T")[0];
        if (parsed.lastInteractionDate !== today) {
          parsed.dailyPoints = 0;
        }
        return { ...this.getDefaultState(), ...parsed };
      }
    } catch (e) {
      console.warn("Failed to load affinity state:", e);
    }
    return this.getDefaultState();
  }

  private getDefaultState(): AffinityState {
    return {
      level: 0,
      title: "Stranger",
      totalPoints: 0,
      dailyPoints: 0,
      lastInteractionDate: new Date().toISOString().split("T")[0],
      streakDays: 0,
      unlockedItems: [],
      firstUnlockDates: {},
    };
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error("Failed to save affinity state:", e);
    }
  }

  private updateLevel(): void {
    for (let i = AFFINITY_THRESHOLDS.length - 1; i >= 0; i--) {
      const threshold = AFFINITY_THRESHOLDS[i];
      if (this.state.totalPoints >= threshold.requiredAffinity) {
        if (this.state.level !== threshold.level) {
          this.state.level = threshold.level;
          this.state.title = threshold.title;
          // Auto-unlock items at this level
          for (const unlock of threshold.unlocks) {
            this.unlockItem(unlock.id);
          }
        }
        break;
      }
    }
    this.saveState();
  }

  // Public API
  getState(): AffinityState {
    return { ...this.state };
  }

  getCurrentThreshold(): AffinityThreshold {
    return AFFINITY_THRESHOLDS.find(t => t.level === this.state.level) || AFFINITY_THRESHOLDS[0];
  }

  getNextThreshold(): AffinityThreshold | null {
    const next = AFFINITY_THRESHOLDS.find(t => t.level === this.state.level + 1);
    return next || null;
  }

  getProgressToNext(): { current: number; required: number; percentage: number } {
    const current = this.getCurrentThreshold();
    const next = this.getNextThreshold();
    if (!next) return { current: this.state.totalPoints, required: current.requiredAffinity, percentage: 100 };
    
    const progress = this.state.totalPoints - current.requiredAffinity;
    const needed = next.requiredAffinity - current.requiredAffinity;
    return {
      current: progress,
      required: needed,
      percentage: Math.min(100, Math.max(0, (progress / needed) * 100)),
    };
  }

  addPoints(action: keyof typeof AFFINITY_POINTS, multiplier: number = 1): number {
    const basePoints = AFFINITY_POINTS[action] || 0;
    const points = Math.round(basePoints * multiplier);
    
    // Daily streak bonus
    const today = new Date().toISOString().split("T")[0];
    if (this.state.lastInteractionDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
      if (this.state.lastInteractionDate === yesterday) {
        this.state.streakDays += 1;
      } else {
        this.state.streakDays = 1;
      }
      this.state.lastInteractionDate = today;
      this.state.dailyPoints = 0;
    }

    // Apply streak multiplier (max 2x)
    const streakMultiplier = Math.min(2, 1 + this.state.streakDays * 0.1);
    const finalPoints = Math.round(points * streakMultiplier);

    this.state.totalPoints += finalPoints;
    this.state.dailyPoints += finalPoints;
    
    this.updateLevel();
    return finalPoints;
  }

  unlockItem(itemId: string): boolean {
    if (!this.state.unlockedItems.includes(itemId)) {
      this.state.unlockedItems.push(itemId);
      this.state.firstUnlockDates[itemId] = new Date().toISOString().split("T")[0];
      this.saveState();
      return true; // Newly unlocked
    }
    return false; // Already unlocked
  }

  isUnlocked(itemId: string): boolean {
    return this.state.unlockedItems.includes(itemId);
  }

  getUnlockedItems(): string[] {
    return [...this.state.unlockedItems];
  }

  getAvailableUnlocks(): (AffinityUnlock & { threshold: AffinityThreshold })[] {
    const results: (AffinityUnlock & { threshold: AffinityThreshold })[] = [];
    for (const threshold of AFFINITY_THRESHOLDS) {
      for (const unlock of threshold.unlocks) {
        if (!this.isUnlocked(unlock.id)) {
          results.push({ ...unlock, threshold });
        }
      }
    }
    return results;
  }

  getTotalUnlockedCount(): number {
    return this.state.unlockedItems.length;
  }

  // Get affinity as percentage (0-100) for UI
  getAffinityPercent(): number {
    return Math.min(100, Math.round((this.state.totalPoints / 250) * 100));
  }

  // Reset (for testing)
  reset(): void {
    this.state = this.getDefaultState();
    this.saveState();
  }
}

// Singleton
export const hiyoriAffinity = new HiyoriAffinityManager();

// Helper to get affinity title color
export function getAffinityColor(title: AffinityTitle): string {
  switch (title) {
    case "Stranger": return "text-gray-500";
    case "Acquaintance": return "text-blue-500";
    case "Friend": return "text-green-500";
    case "Close Friend": return "text-emerald-500";
    case "Best Friend": return "text-purple-500";
    case "Partner": return "text-pink-500";
    case "Soulmate": return "text-rose-500";
    default: return "text-gray-500";
  }
}

export function getAffinityEmoji(title: AffinityTitle): string {
  switch (title) {
    case "Stranger": return "👤";
    case "Acquaintance": return "🤝";
    case "Friend": return "😊";
    case "Close Friend": return "💚";
    case "Best Friend": return "💜";
    case "Partner": return "💖";
    case "Soulmate": return "💫";
    default: return "✨";
  }
}