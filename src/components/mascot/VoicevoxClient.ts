/**
 * VOICEVOX Client - Local Japanese TTS with phoneme timing for lip-sync
 * Runs on http://localhost:50021 (Docker or binary)
 */

export interface VoicevoxSpeaker {
  name: string;
  speakerUuid: string;
  styles: VoicevoxStyle[];
  version: string;
}

export interface VoicevoxStyle {
  name: string;
  id: number;
}

export interface AudioQuery {
  accentPhrases: AccentPhrase[];
  speedScale: number;
  pitchScale: number;
  intonationScale: number;
  volumeScale: number;
  prePhonemeLength: number;
  postPhonemeLength: number;
  outputSamplingRate: number;
  outputStereo: boolean;
  kana: string;
}

export interface AccentPhrase {
  moras: Mora[];
  accent: number;
  pauseMora?: Mora;
  isInterrogative: boolean;
}

export interface Mora {
  text: string;
  consonant: string | null;
  consonantLength: number;
  vowel: string;
  vowelLength: number;
  pitch: number;
}

export interface VisemeEvent {
  viseme: VisemeType;
  startTime: number;    // ms from audio start
  endTime: number;      // ms from audio start
  moraIndex: number;
  phraseIndex: number;
}

export type VisemeType = 
  | "a" | "i" | "u" | "e" | "o" | "n" 
  | "k" | "s" | "t" | "n_" | "h" | "m" | "y" | "r" | "w" 
  | "g" | "z" | "d" | "b" | "p" | "cl" | "sil" | "pau";

export interface VoiceParams {
  speaker: number;      // Style ID
  speedScale?: number;
  pitchScale?: number;
  intonationScale?: number;
  volumeScale?: number;
}

const VOICEVOX_ENDPOINT = "http://localhost:50021";

// Hiyori uses VOICEVOX Speaker #7 (Kirishima Haru) - bright energetic girl
export const HIYORI_SPEAKER = 7;

export class VoicevoxClient {
  private endpoint: string;
  private speakersCache: VoicevoxSpeaker[] | null = null;
  private audioCache: Map<string, ArrayBuffer> = new Map();

  constructor(endpoint: string = VOICEVOX_ENDPOINT) {
    this.endpoint = endpoint;
  }

  // Check if VOICEVOX is running
  async isAvailable(): Promise<boolean> {
    try {
      const res = await fetch(`${this.endpoint}/version`, { 
        method: "GET",
        signal: AbortSignal.timeout(2000)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // Get available speakers
  async getSpeakers(): Promise<VoicevoxSpeaker[]> {
    if (this.speakersCache) return this.speakersCache;
    
    const res = await fetch(`${this.endpoint}/speakers`);
    if (!res.ok) throw new Error("Failed to fetch speakers");
    this.speakersCache = await res.json();
    return this.speakersCache!;
  }

  // Create audio query (returns phoneme timing)
  async createAudioQuery(text: string, speaker: number, params?: Partial<VoiceParams>): Promise<AudioQuery> {
    const queryParams = new URLSearchParams({
      text: text,
      speaker: speaker.toString(),
    });

    const res = await fetch(`${this.endpoint}/audio_query?${queryParams}`, { method: "POST" });
    if (!res.ok) throw new Error("Failed to create audio query");
    
    const query = await res.json();
    
    // Apply custom params
    if (params) {
      if (params.speedScale !== undefined) query.speedScale = params.speedScale;
      if (params.pitchScale !== undefined) query.pitchScale = params.pitchScale;
      if (params.intonationScale !== undefined) query.intonationScale = params.intonationScale;
      if (params.volumeScale !== undefined) query.volumeScale = params.volumeScale;
    }
    
    return query;
  }

  // Synthesize audio from query
  async synthesize(query: AudioQuery, speaker: number): Promise<ArrayBuffer> {
    const res = await fetch(`${this.endpoint}/synthesis?speaker=${speaker}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query),
    });
    if (!res.ok) throw new Error("Failed to synthesize audio");
    return res.arrayBuffer();
  }

  // Full pipeline: text -> audio + visemes
  async speak(text: string, params?: Partial<VoiceParams>): Promise<SpeakResult> {
    const speaker = params?.speaker || HIYORI_SPEAKER;
    
    // Create cache key
    const cacheKey = `${speaker}:${text}:${JSON.stringify(params)}`;
    if (this.audioCache.has(cacheKey)) {
      const audioData = this.audioCache.get(cacheKey)!;
      const query = await this.createAudioQuery(text, speaker, params);
      const visemes = this.extractVisemes(query);
      return { audioData, visemes, duration: this.estimateDuration(query) };
    }

    const query = await this.createAudioQuery(text, speaker, params);
    const audioData = await this.synthesize(query, speaker);
    const visemes = this.extractVisemes(query);
    const duration = this.estimateDuration(query);

    // Cache (limit cache size)
    if (this.audioCache.size > 100) {
      const firstKey = this.audioCache.keys().next().value;
      if (firstKey) this.audioCache.delete(firstKey);
    }
    this.audioCache.set(cacheKey, audioData);

    return { audioData, visemes, duration };
  }

  // Extract viseme schedule from audio query
  extractVisemes(query: AudioQuery): VisemeEvent[] {
    const visemes: VisemeEvent[] = [];
    let currentTime = 0;

    for (let phraseIndex = 0; phraseIndex < query.accentPhrases.length; phraseIndex++) {
      const phrase = query.accentPhrases[phraseIndex];
      
      for (let moraIndex = 0; moraIndex < phrase.moras.length; moraIndex++) {
        const mora = phrase.moras[moraIndex];
        const viseme = this.moraToViseme(mora);
        const duration = (mora.vowelLength + mora.consonantLength) * 1000; // Convert to ms
        
        if (viseme !== "sil") {
          visemes.push({
            viseme,
            startTime: currentTime,
            endTime: currentTime + duration,
            moraIndex,
            phraseIndex,
          });
        }
        
        currentTime += duration;
      }

      // Add pause between phrases
      if (phrase.pauseMora) {
        const pauseDuration = (phrase.pauseMora.vowelLength + phrase.pauseMora.consonantLength) * 1000;
        currentTime += pauseDuration;
      }
    }

    return visemes;
  }

  // Map mora to viseme type
  private moraToViseme(mora: Mora): VisemeType {
    const vowel = mora.vowel;
    const consonant = mora.consonant;

    // Vowel-based visemes (primary)
    switch (vowel) {
      case "a": return "a";
      case "i": return "i";
      case "u": return "u";
      case "e": return "e";
      case "o": return "o";
      case "N": return "n";
    }

    // Consonant + vowel combinations
    if (consonant) {
      switch (consonant) {
        case "k": return vowel === "a" ? "k" : "k";
        case "s": return "s";
        case "t": return "t";
        case "n": return "n_";
        case "h": return "h";
        case "m": return "m";
        case "y": return "y";
        case "r": return "r";
        case "w": return "w";
        case "g": return "g";
        case "z": return "z";
        case "d": return "d";
        case "b": return "b";
        case "p": return "p";
        case "cl": return "cl"; // glottal stop (small tsu)
        default: return "sil";
      }
    }

    return "sil";
  }

  // Estimate audio duration from query
  estimateDuration(query: AudioQuery): number {
    let total = 0;
    for (const phrase of query.accentPhrases) {
      for (const mora of phrase.moras) {
        total += (mora.vowelLength + mora.consonantLength) * 1000;
      }
      if (phrase.pauseMora) {
        total += (phrase.pauseMora.vowelLength + phrase.pauseMora.consonantLength) * 1000;
      }
    }
    return total + 500; // Buffer
  }

  // Clear cache
  clearCache(): void {
    this.audioCache.clear();
  }
}

export interface SpeakResult {
  audioData: ArrayBuffer;
  visemes: VisemeEvent[];
  duration: number;
}

// Singleton
export const voicevoxClient = new VoicevoxClient();

// ===== VISMEME TO LIVE2D PARAMETER MAPPING =====
export const VISEME_TO_PARAM: Record<VisemeType, { param: string; value: number }> = {
  a: { param: "ParamMouthOpenY", value: 1.0 },
  i: { param: "ParamMouthForm", value: 0.8 }, // Wide
  u: { param: "ParamMouthOpenY", value: 0.3 }, // Round
  e: { param: "ParamMouthOpenY", value: 0.6 },
  o: { param: "ParamMouthOpenY", value: 0.7 },
  n: { param: "ParamMouthOpenY", value: 0.1 },
  k: { param: "ParamMouthOpenY", value: 0.2 },
  s: { param: "ParamMouthForm", value: 0.3 },
  t: { param: "ParamMouthOpenY", value: 0.2 },
  n_: { param: "ParamMouthOpenY", value: 0.1 },
  h: { param: "ParamMouthOpenY", value: 0.4 },
  m: { param: "ParamMouthOpenY", value: 0.0 },
  y: { param: "ParamMouthForm", value: 0.5 },
  r: { param: "ParamMouthOpenY", value: 0.3 },
  w: { param: "ParamMouthOpenY", value: 0.3 },
  g: { param: "ParamMouthOpenY", value: 0.2 },
  z: { param: "ParamMouthForm", value: 0.3 },
  d: { param: "ParamMouthOpenY", value: 0.2 },
  b: { param: "ParamMouthOpenY", value: 0.0 },
  p: { param: "ParamMouthOpenY", value: 0.0 },
  cl: { param: "ParamMouthOpenY", value: 0.1 },
  sil: { param: "ParamMouthOpenY", value: 0.0 },
  pau: { param: "ParamMouthOpenY", value: 0.0 },
};

export function applyVisemeToModel(model: any, viseme: VisemeType, intensity: number = 1.0): void {
  const mapping = VISEME_TO_PARAM[viseme];
  if (mapping && model) {
    const paramIndex = model.getParameterIndex(mapping.param);
    if (paramIndex >= 0) {
      model.setParameterValueByIndex(paramIndex, mapping.value * intensity);
    }
  }
}