export { default as MascotSettings } from "./MascotSettings";
export { default as HiyoriMascot } from "./HiyoriMascot";
export { HiyoriSettingsPanel } from "./HiyoriSettings";
export { hiyoriAffinity, type AffinityState, type AffinityThreshold, type AffinityUnlock, getAffinityColor, getAffinityEmoji } from "./HiyoriAffinity";

// Re-export everything from HiyoriDialogs except VoiceParams (to avoid conflict)
export {
  hiyoriDialogEngine,
  HIYORI_DIALOGS,
  type HiyoriDialog,
  type DialogCategory,
  type DialogCondition,
  type HiyoriMood,
  type DialogContext,
  MOOD_VOICE_PARAMS,
  HiyoriDialogEngine,
} from "./HiyoriDialogs";

// Character Voice System (pre-recorded voice files, not TTS)
export { hiyoriVoice, playCharacterVoice, queueCharacterVoice, type VoiceLine } from "./HiyoriVoice";

// Shared types & base
export * from "./types";
export { useMascotBase } from "./MascotBase";
export * from "./utils";
