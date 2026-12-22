export type DialogTrigger = "welcome" | "tap" | "drag" | "idle" | "return";

export interface VoiceClip {
  id: string;
  file: string;
  text: string;
  /** Indonesian text shown in the bubble. */
  textId?: string;
  mood: string;
  durationMs: number;
  sourceUrl?: string;
}

export interface VoiceCharacter {
  name: string;
  model: string;
  voice: string;
  credit: string;
  creditUrl?: string;
  creditRequired?: boolean;
  licenseUrl?: string;
  clips: VoiceClip[];
}

export interface VoiceManifest {
  version: number;
  basePath: string;
  format: string;
  characters: Record<string, VoiceCharacter>;
}

const POSITIVE_TAP_MOODS = [
  "happy",
  "praise",
  "cheer",
  "thanks",
  "comfort",
  "greeting",
];

const ANNOYED_MOODS = ["refuse", "angry", "pout"];

const IDLE_MOODS = [
  "work",
  "night",
  "goodbye",
  "sad",
  "cheer",
  "comfort",
  "greeting",
  "happy",
];

function randomItem<T>(items: T[], random: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(random() * items.length));
  return items[Math.max(0, index)];
}

function pickByMoods(
  clips: VoiceClip[],
  moods: string[],
  random: () => number,
  excludeId?: string,
): VoiceClip | undefined {
  let pool = clips.filter((clip) => moods.includes(clip.mood) && clip.id !== excludeId);
  if (!pool.length) pool = clips.filter((clip) => moods.includes(clip.mood));
  if (!pool.length) pool = clips.filter((clip) => clip.id !== excludeId);
  if (!pool.length) pool = clips;
  return pool.length ? randomItem(pool, random) : undefined;
}

export function getGreetingClip(
  clips: VoiceClip[],
  now: Date = new Date(),
  excludeId?: string,
): VoiceClip | undefined {
  if (!clips.length) return undefined;
  const hour = now.getHours();
  let preferredIds: string[];
  if (hour >= 5 && hour <= 10) {
    preferredIds = ["ohayo", "ohayou"];
  } else if (hour >= 11 && hour <= 16) {
    preferredIds = ["konnichiwa"];
  } else if (hour >= 17 && hour <= 21) {
    preferredIds = ["konbanwa"];
  } else {
    preferredIds = ["konbanwa", "oyasuminasai", "oyasumi"];
  }

  for (const id of preferredIds) {
    const clip = clips.find((item) => item.id === id && item.id !== excludeId);
    if (clip) return clip;
  }

  const greeting = clips.filter((item) => item.mood === "greeting" && item.id !== excludeId);
  if (greeting.length) return greeting[0];

  return clips.find((item) => item.id !== excludeId) ?? clips[0];
}

export interface SelectDialogOptions {
  now?: Date;
  random?: () => number;
  excludeId?: string;
}

export function selectDialogClip(
  clips: VoiceClip[],
  trigger: DialogTrigger,
  options: SelectDialogOptions = {},
): VoiceClip | undefined {
  if (!clips.length) return undefined;
  const { now = new Date(), random = Math.random, excludeId } = options;

  switch (trigger) {
    case "welcome":
      return getGreetingClip(clips, now, excludeId);

    case "return": {
      const welcomeBack = clips.find(
        (clip) => clip.id === "okaerinasai" && clip.id !== excludeId,
      );
      return welcomeBack ?? getGreetingClip(clips, now, excludeId);
    }

    case "drag":
      return pickByMoods(clips, ANNOYED_MOODS, random, excludeId);

    case "idle": {
      const hour = now.getHours();
      if (hour >= 22 || hour < 5) {
        const night = pickByMoods(clips, ["night"], random, excludeId);
        if (night) return night;
      }
      return pickByMoods(clips, IDLE_MOODS, random, excludeId);
    }

    case "tap": {
      const annoyed = random() < 0.22;
      return pickByMoods(
        clips,
        annoyed ? ANNOYED_MOODS : POSITIVE_TAP_MOODS,
        random,
        excludeId,
      );
    }

    default:
      return undefined;
  }
}
