/**
 * Hiyori Character Voice System
 * Uses pre-recorded character voice files instead of TTS
 * Voice files expected at: /voices/hiyori/{dialogId}.mp3
 */

export interface VoiceLine {
  dialogId: string;
  url: string;
  duration: number; // seconds
  volume?: number;  // 0-1
}

const VOICE_BASE_PATH = "/voices/hiyori";
const AUDIO_EXTENSION = ".mp3";

// Voice line mappings - add entries here when voice files are available
// Format: dialogId -> { duration, volume }
const VOICE_MANIFEST: Record<string, { duration: number; volume?: number }> = {
  // Greetings
  "greet_01": { duration: 2.5 },
  "greet_02": { duration: 2.0 },
  "greet_03": { duration: 2.5 },
  "greet_04": { duration: 1.5 },

  // Explore
  "explore_01": { duration: 1.8 },
  "explore_02": { duration: 1.5 },
  "explore_03": { duration: 1.5 },
  "explore_04": { duration: 1.3 },

  // Watch
  "watch_01": { duration: 1.5 },
  "watch_02": { duration: 1.8 },
  "watch_03": { duration: 2.0 },
  "watch_04": { duration: 1.3 },
  "watch_05": { duration: 2.5 },

  // Click interactions
  "click_01": { duration: 0.8 },
  "click_02": { duration: 0.8 },
  "click_03": { duration: 1.0 },
  "click_04": { duration: 1.0 },
  "click_05": { duration: 1.0 },
  "click_06": { duration: 1.2 },
  "click_07": { duration: 1.0 },

  // Drag interactions
  "drag_01": { duration: 1.5 },
  "drag_02": { duration: 1.2 },
  "drag_03": { duration: 1.3 },
  "drag_04": { duration: 1.0 },

  // Time-based
  "time_morning": { duration: 2.5 },
  "time_noon": { duration: 1.8 },
  "time_afternoon": { duration: 1.5 },
  "time_evening": { duration: 2.0 },
  "time_night": { duration: 2.0 },
  "time_late": { duration: 1.8 },

  // Achievements
  "ach_first": { duration: 2.5 },
  "ach_streak_3": { duration: 2.0 },
  "ach_streak_7": { duration: 2.2 },
  "ach_10eps": { duration: 1.8 },

  // System
  "sys_loading": { duration: 1.5 },
  "sys_error": { duration: 1.5 },
  "sys_offline": { duration: 1.5 },

  // Seasonal
  "season_newyear": { duration: 3.0 },
  "season_valentine": { duration: 2.0 },
  "season_christmas": { duration: 2.5 },

  // Easter eggs
  "egg_senpai": { duration: 1.0 },
  "egg_nani": { duration: 0.8 },
  "egg_konami": { duration: 1.5 },
};

class HiyoriVoicePlayer {
  private audioContext: AudioContext | null = null;
  private audioCache: Map<string, AudioBuffer> = new Map();
  private currentSource: AudioBufferSourceNode | null = null;
  private queue: VoiceLine[] = [];
  private isPlaying = false;
  private volume = 1.0;
  private onEndCallback: (() => void) | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private getVoiceUrl(dialogId: string): string {
    return `${VOICE_BASE_PATH}/${dialogId}${AUDIO_EXTENSION}`;
  }

  private async loadAudioBuffer(url: string): Promise<AudioBuffer> {
    if (this.audioCache.has(url)) {
      return this.audioCache.get(url)!;
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Voice file not found: ${url}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await this.audioContext!.decodeAudioData(arrayBuffer);
    // LRU: evict oldest entry when cache exceeds 100.
    if (this.audioCache.size >= 100) {
      const firstKey = this.audioCache.keys().next().value;
      if (firstKey) this.audioCache.delete(firstKey);
    }
    this.audioCache.set(url, audioBuffer);
    return audioBuffer;
  }

  async preload(dialogIds: string[]): Promise<void> {
    await Promise.allSettled(
      dialogIds.map(id => this.loadAudioBuffer(this.getVoiceUrl(id)).catch(() => {}))
    );
  }

  async play(dialogId: string, options?: { volume?: number; onEnd?: () => void }): Promise<boolean> {
    // Stop any currently playing voice to prevent overlap.
    this.stop();
    const manifest = VOICE_MANIFEST[dialogId];
    if (!manifest) {
      console.log(`[HiyoriVoice] No voice manifest for: ${dialogId}`);
      return false;
    }

    const url = this.getVoiceUrl(dialogId);
    try {
      const audioBuffer = await this.loadAudioBuffer(url);
      return this.playBuffer(audioBuffer, {
        volume: options?.volume ?? manifest.volume ?? this.volume,
        onEnd: options?.onEnd,
      });
    } catch (e) {
      console.log(`[HiyoriVoice] Voice file not found for ${dialogId}, falling back to text-only`);
      return false;
    }
  }

  private playBuffer(buffer: AudioBuffer, options: { volume?: number; onEnd?: () => void }): boolean {
    if (!this.audioContext) return false;

    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }

    this.currentSource = this.audioContext.createBufferSource();
    this.currentSource.buffer = buffer;

    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = options.volume ?? this.volume;
    this.currentSource.connect(gainNode).connect(this.audioContext.destination);

    this.currentSource.onended = () => {
      this.currentSource = null;
      this.isPlaying = false;
      options.onEnd?.();
      this.processQueue();
    };

    this.currentSource.start(0);
    this.isPlaying = true;
    return true;
  }

  queueVoice(dialogId: string, options?: { volume?: number }): void {
    const manifest = VOICE_MANIFEST[dialogId];
    if (!manifest) return;

    const url = this.getVoiceUrl(dialogId);
    this.queue.push({
      dialogId,
      url,
      duration: manifest.duration,
      volume: options?.volume ?? manifest.volume,
    });
    this.processQueue();
  }

  private async processQueue(): Promise<void> {
    if (this.isPlaying || this.queue.length === 0) return;

    const next = this.queue.shift()!;
    try {
      const audioBuffer = await this.loadAudioBuffer(next.url);
      this.playBuffer(audioBuffer, {
        volume: next.volume,
        onEnd: () => this.processQueue(),
      });
    } catch (e) {
      console.log(`[HiyoriVoice] Failed to play queued voice: ${next.dialogId}`);
      this.processQueue();
    }
  }

  stop(): void {
    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
      this.isPlaying = false;
    }
    this.queue = [];
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  clearCache(): void {
    this.audioCache.clear();
  }

  // Check if voice file exists for a dialog
  async hasVoice(dialogId: string): Promise<boolean> {
    if (!VOICE_MANIFEST[dialogId]) return false;
    const url = this.getVoiceUrl(dialogId);
    try {
      const response = await fetch(url, { method: "HEAD" });
      return response.ok;
    } catch {
      return false;
    }
  }

  // Get list of available voice files
  async getAvailableVoices(): Promise<string[]> {
    const available: string[] = [];
    for (const dialogId of Object.keys(VOICE_MANIFEST)) {
      if (await this.hasVoice(dialogId)) {
        available.push(dialogId);
      }
    }
    return available;
  }
}

// Singleton instance
export const hiyoriVoice = new HiyoriVoicePlayer();

// Helper to play dialog with character voice
export async function playCharacterVoice(
  dialogId: string,
  options?: { volume?: number; onEnd?: () => void }
): Promise<boolean> {
  return hiyoriVoice.play(dialogId, options);
}

// Helper to queue multiple voices
export function queueCharacterVoice(dialogId: string, options?: { volume?: number }): void {
  hiyoriVoice.queueVoice(dialogId, options);
}

export { VOICE_MANIFEST, VOICE_BASE_PATH };