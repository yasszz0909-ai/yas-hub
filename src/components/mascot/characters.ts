export type MascotCharacterId = "haru" | "izumi" | "nito" | "shizuku" | "koharu";

export interface MascotVoiceCredit {
  name: string;
  url: string;
}

export interface MascotCharacter {
  id: MascotCharacterId;
  name: string;
  initial: string;
  description: string;
  modelPath: string;
  voiceCredit: MascotVoiceCredit;
  /**
   * Character id whose voice clips (manifest.json) are reused. Models without
   * their own voice pack borrow clips from an existing character.
   */
  voiceSource?: MascotCharacterId;
  /**
   * Expression name per voice mood. Only Izumi ships expressions; Haru
   * relies on motions and has no expression files.
   */
  expressions?: Record<string, string>;
  normalExpression?: string;
}

export const DEFAULT_CHARACTER_ID: MascotCharacterId = "haru";

export const CHARACTERS: Record<MascotCharacterId, MascotCharacter> = {
  haru: {
    id: "haru",
    name: "Haru",
    initial: "H",
    description: "Ceria dan ekspresif.",
    modelPath: "/live2d/models/haru/haru.model3.json",
    voiceCredit: {
      name: "あみたろの声素材工房",
      url: "https://amitaro.net/",
    },
  },
  izumi: {
    id: "izumi",
    name: "Izumi",
    initial: "I",
    description: "Tenang dan lembut.",
    modelPath: "/live2d/models/izumi/izumi_illust.model3.json",
    voiceCredit: {
      name: "雛乃木まや",
      url: "https://hinanogimaya.com/",
    },
    expressions: {
      greeting: "Smile.exp3.json",
      thanks: "Smile.exp3.json",
      happy: "Smile.exp3.json",
      praise: "Smile.exp3.json",
      cheer: "Smile.exp3.json",
      comfort: "Smile.exp3.json",
      goodbye: "Normal.exp3.json",
      night: "Normal.exp3.json",
      work: "Normal.exp3.json",
      apology: "Sad.exp3.json",
      sad: "Sad.exp3.json",
      refuse: "Angry.exp3.json",
      angry: "Angry.exp3.json",
      pout: "Blushing.exp3.json",
    },
    normalExpression: "Normal.exp3.json",
  },
  nito: {
    id: "nito",
    name: "Nito",
    initial: "N",
    description: "Chibi 2-kepala, ceria dan ekspresif.",
    modelPath: "/live2d/models/nito/nito.model3.json",
    voiceCredit: {
      name: "あみたろの声素材工房",
      url: "https://amitaro.net/",
    },
    voiceSource: "haru",
  },
  shizuku: {
    id: "shizuku",
    name: "Shizuku",
    initial: "S",
    description: "Tenang dan manis.",
    modelPath: "/live2d/models/shizuku/shizuku.model3.json",
    voiceCredit: {
      name: "雛乃木まや",
      url: "https://hinanogimaya.com/",
    },
    voiceSource: "izumi",
  },
  koharu: {
    id: "koharu",
    name: "Koharu",
    initial: "K",
    description: "SD chibi, ringan dan lembut.",
    modelPath: "/live2d/models/koharu/koharu.model3.json",
    voiceCredit: {
      name: "雛乃木まや",
      url: "https://hinanogimaya.com/",
    },
    voiceSource: "izumi",
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as MascotCharacterId[];

export function isCharacterId(value: unknown): value is MascotCharacterId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(CHARACTERS, value);
}
