/**
 * Hiyori Dialog Database - Japanese + Indonesian
 * Context-aware, weighted, with cooldowns
 */

export type HiyoriMood = 
  | "happy" | "excited" | "shy" | "sleepy" 
  | "thinking" | "surprised" | "annoyed" | "loving" | "neutral"
  | "curious" | "caring" | "helpful";

export interface HiyoriDialog {
  id: string;
  category: DialogCategory;
  ja: string;           // Japanese text for VOICEVOX
  idText: string;       // Indonesian translation
  mood: HiyoriMood;
  motion?: "Idle" | "TapBody";
  weight: number;
  cooldown: number;     // ms
  conditions?: DialogCondition[];
  voiceParams?: VoiceParams;
}

export type DialogCategory = 
  | "greeting" 
  | "explore" 
  | "watch" 
  | "click" 
  | "drag" 
  | "time" 
  | "achievement" 
  | "system" 
  | "seasonal" 
  | "easter_egg";

export interface DialogCondition {
  type: "page" | "time" | "streak" | "affinity" | "progress" | "idle" | "random" | "achievement" | "system" | "seasonal";
  operator: "eq" | "gt" | "lt" | "gte" | "lte" | "in";
  key: string;
  value: any;
}

export interface VoiceParams {
  speaker?: number;     // VOICEVOX style ID
  speedScale?: number;
  pitchScale?: number;
  intonationScale?: number;
  volumeScale?: number;
}

export const HIYORI_DIALOGS: HiyoriDialog[] = [
  // ===== GREETING =====
  {
    id: "greet_01",
    category: "greeting",
    ja: "ようこそ、ヤスハブへ！",
    idText: "Selamat datang di Yas-Hub!",
    mood: "happy",
    motion: "Idle",
    weight: 10,
    cooldown: 3600000,
    conditions: [{ type: "random", operator: "eq", key: "firstVisit", value: true }],
  },
  {
    id: "greet_02",
    category: "greeting",
    ja: "おかえりなさい！また会えて嬉しいな。",
    idText: "Welcome back! Senang bisa ketemu lagi.",
    mood: "happy",
    motion: "Idle",
    weight: 8,
    cooldown: 7200000,
    conditions: [{ type: "random", operator: "eq", key: "returning", value: true }],
  },
  {
    id: "greet_03",
    category: "greeting",
    ja: "おひさしぶり！元気だった？",
    idText: "Lama tidak ketemu! Sehat kan?",
    mood: "excited",
    motion: "Idle",
    weight: 5,
    cooldown: 86400000,
    conditions: [{ type: "streak", operator: "gt", key: "daysAbsent", value: 3 }],
  },
  {
    id: "greet_04",
    category: "greeting",
    ja: "今日は何のアニメを見る？",
    idText: "Hari ini nonton anime apa?",
    mood: "curious",
    motion: "Idle",
    weight: 6,
    cooldown: 1800000,
  },

  // ===== EXPLORE PAGE =====
  {
    id: "explore_01",
    category: "explore",
    ja: "どのアニメにするか迷っちゃうね。",
    idText: "Bingung mau pilih anime yang mana.",
    mood: "thinking",
    motion: "Idle",
    weight: 7,
    cooldown: 300000,
    conditions: [{ type: "page", operator: "eq", key: "currentPage", value: "explore" }],
  },
  {
    id: "explore_02",
    category: "explore",
    ja: "今期のアニメ、もうチェックした？",
    idText: "Anime musim ini udah dicek belum?",
    mood: "curious",
    motion: "Idle",
    weight: 5,
    cooldown: 600000,
    conditions: [{ type: "page", operator: "eq", key: "currentPage", value: "explore" }],
  },
  {
    id: "explore_03",
    category: "explore",
    ja: "ジャンルで絞ると見つけやすいよ。",
    idText: "Filter genre biar lebih gampang nemunya.",
    mood: "helpful",
    motion: "Idle",
    weight: 4,
    cooldown: 600000,
    conditions: [{ type: "page", operator: "eq", key: "currentPage", value: "explore" }],
  },
  {
    id: "explore_04",
    category: "explore",
    ja: "おすすめタブも見てみて！",
    idText: "Coba cek tab rekomendasi juga!",
    mood: "happy",
    motion: "Idle",
    weight: 3,
    cooldown: 900000,
    conditions: [{ type: "page", operator: "eq", key: "currentPage", value: "explore" }],
  },

  // ===== WATCH PAGE =====
  {
    id: "watch_01",
    category: "watch",
    ja: "このシーン、いいね！",
    idText: "Scene ini bagus banget!",
    mood: "happy",
    motion: "Idle",
    weight: 6,
    cooldown: 180000,
    conditions: [{ type: "page", operator: "eq", key: "currentPage", value: "watch" }],
  },
  {
    id: "watch_02",
    category: "watch",
    ja: "続きが気になる～！",
    idText: "Lanjutannya penasaran~",
    mood: "excited",
    motion: "Idle",
    weight: 7,
    cooldown: 120000,
    conditions: [{ type: "progress", operator: "gt", key: "watchProgress", value: 0.5 }],
  },
  {
    id: "watch_03",
    category: "watch",
    ja: "目、休ませてあげてね。",
    idText: "Mata istirahat sebentar ya.",
    mood: "caring",
    motion: "Idle",
    weight: 4,
    cooldown: 600000,
    conditions: [{ type: "idle", operator: "gt", key: "watchDuration", value: 3600000 }],
  },
  {
    id: "watch_04",
    category: "watch",
    ja: "次のエピソード、すぐ始まるよ。",
    idText: "Episode berikutnya sebentar lagi mulai.",
    mood: "neutral",
    motion: "Idle",
    weight: 5,
    cooldown: 30000,
    conditions: [{ type: "progress", operator: "gte", key: "watchProgress", value: 0.95 }],
  },
  {
    id: "watch_05",
    category: "watch",
    ja: "完走おめでとう！素敵なアニメだったね。",
    idText: "Selamat nonton selesai! Anime yang bagus ya.",
    mood: "happy",
    motion: "TapBody",
    weight: 8,
    cooldown: 0,
    conditions: [{ type: "progress", operator: "eq", key: "watchCompleted", value: true }],
  },

  // ===== CLICK INTERACTION =====
  {
    id: "click_01",
    category: "click",
    ja: "えへへ～",
    idText: "Ehehe~",
    mood: "happy",
    motion: "TapBody",
    weight: 10,
    cooldown: 5000,
  },
  {
    id: "click_02",
    category: "click",
    ja: "どうしたの？",
    idText: "Ada apa?",
    mood: "curious",
    motion: "TapBody",
    weight: 8,
    cooldown: 5000,
  },
  {
    id: "click_03",
    category: "click",
    ja: "くすぐったい～！",
    idText: "Kugeer~!",
    mood: "shy",
    motion: "TapBody",
    weight: 6,
    cooldown: 8000,
  },
  {
    id: "click_04",
    category: "click",
    ja: "もう！やめてよ～",
    idText: "Yamete yo~",
    mood: "annoyed",
    motion: "TapBody",
    weight: 3,
    cooldown: 10000,
  },
  {
    id: "click_05",
    category: "click",
    ja: "んんっ…♪",
    idText: "Nn... ♡",
    mood: "loving",
    motion: "TapBody",
    weight: 5,
    cooldown: 8000,
  },
  {
    id: "click_06",
    category: "click",
    ja: "ぽけ～っとしてた。",
    idText: "Lagi melongo.",
    mood: "sleepy",
    motion: "Idle",
    weight: 4,
    cooldown: 15000,
  },
  {
    id: "click_07",
    category: "click",
    ja: "ひより、ここにいるよ！",
    idText: "Hiyori di sini kok!",
    mood: "happy",
    motion: "TapBody",
    weight: 6,
    cooldown: 10000,
  },

  // ===== DRAG INTERACTION =====
  {
    id: "drag_01",
    category: "drag",
    ja: "わっ、どこへ連れてくの？",
    idText: "Wah, ke mana dibawa?",
    mood: "surprised",
    motion: "Idle",
    weight: 8,
    cooldown: 5000,
  },
  {
    id: "drag_02",
    category: "drag",
    ja: "優しくしてね…",
    idText: "Pelankan dong...",
    mood: "shy",
    motion: "Idle",
    weight: 5,
    cooldown: 8000,
  },
  {
    id: "drag_03",
    category: "drag",
    ja: "わぁ～！飛んでるみたい！",
    idText: "Waa~ kayak terbang!",
    mood: "excited",
    motion: "Idle",
    weight: 6,
    cooldown: 5000,
  },
  {
    id: "drag_04",
    category: "drag",
    ja: "いたた…壁にぶつかった。",
    idText: "Ita... nabrak dinding.",
    mood: "annoyed",
    motion: "Idle",
    weight: 4,
    cooldown: 5000,
  },

  // ===== TIME-BASED =====
  {
    id: "time_morning",
    category: "time",
    ja: "おはよう！今日も良い一日になりますように。",
    idText: "Ohayou! Semoga harinya menyenangkan.",
    mood: "happy",
    motion: "Idle",
    weight: 8,
    cooldown: 3600000,
    conditions: [{ type: "time", operator: "in", key: "hour", value: [5, 6, 7, 8, 9, 10] }],
  },
  {
    id: "time_noon",
    category: "time",
    ja: "お昼だね。お腹空いた？",
    idText: "Siang sudah. Lapar tidak?",
    mood: "curious",
    motion: "Idle",
    weight: 5,
    cooldown: 3600000,
    conditions: [{ type: "time", operator: "in", key: "hour", value: [11, 12, 13] }],
  },
  {
    id: "time_afternoon",
    category: "time",
    ja: "午後も頑張ろう！",
    idText: "Sore juga semangat ya!",
    mood: "excited",
    motion: "Idle",
    weight: 5,
    cooldown: 3600000,
    conditions: [{ type: "time", operator: "in", key: "hour", value: [14, 15, 16, 17] }],
  },
  {
    id: "time_evening",
    category: "time",
    ja: "夕方だね。アニメタイムの始まり～！",
    idText: "Sore hari. Waktunya nonton anime~",
    mood: "happy",
    motion: "Idle",
    weight: 7,
    cooldown: 3600000,
    conditions: [{ type: "time", operator: "in", key: "hour", value: [18, 19, 20] }],
  },
  {
    id: "time_night",
    category: "time",
    ja: "夜更かしさんだね。明日起きれる？",
    idText: "Begadang ya. Besok bangun bisa?",
    mood: "sleepy",
    motion: "Idle",
    weight: 6,
    cooldown: 3600000,
    conditions: [{ type: "time", operator: "in", key: "hour", value: [21, 22, 23, 0, 1] }],
  },
  {
    id: "time_late",
    category: "time",
    ja: "もう寝ようよ…おやすみ。",
    idText: "Tidur yuk... oyasumi.",
    mood: "sleepy",
    motion: "Idle",
    weight: 5,
    cooldown: 3600000,
    conditions: [{ type: "time", operator: "in", key: "hour", value: [2, 3, 4] }],
  },

  // ===== ACHIEVEMENT =====
  {
    id: "ach_first",
    category: "achievement",
    ja: "初視聴完走おめでとう！",
    idText: "Selamat nonton selesai yang pertama!",
    mood: "excited",
    motion: "TapBody",
    weight: 10,
    cooldown: 0,
    conditions: [{ type: "achievement", operator: "eq", key: "firstCompletion", value: true }],
  },
  {
    id: "ach_streak_3",
    category: "achievement",
    ja: "3日連続すごい！この調子で！",
    idText: "3 hari berturut-turut keren! Lanjutkan!",
    mood: "happy",
    motion: "TapBody",
    weight: 8,
    cooldown: 0,
    conditions: [{ type: "streak", operator: "eq", key: "streakDays", value: 3 }],
  },
  {
    id: "ach_streak_7",
    category: "achievement",
    ja: "一週間連続！ひよりも頑張る！",
    idText: "Seminggu streak! Hiyori juga ikut semangat!",
    mood: "excited",
    motion: "TapBody",
    weight: 8,
    cooldown: 0,
    conditions: [{ type: "streak", operator: "eq", key: "streakDays", value: 7 }],
  },
  {
    id: "ach_10eps",
    category: "achievement",
    ja: "10話達成！偉いね～",
    idText: "10 episode! Luar biasa!",
    mood: "happy",
    motion: "TapBody",
    weight: 6,
    cooldown: 0,
    conditions: [{ type: "progress", operator: "eq", key: "episodeMilestone", value: 10 }],
  },

  // ===== SYSTEM =====
  {
    id: "sys_loading",
    category: "system",
    ja: "読み込み中…待っててね。",
    idText: "Loading... sabar ya.",
    mood: "thinking",
    motion: "Idle",
    weight: 8,
    cooldown: 10000,
    conditions: [{ type: "system", operator: "eq", key: "isLoading", value: true }],
  },
  {
    id: "sys_error",
    category: "system",
    ja: "エラーみたい…もう一度試してみて？",
    idText: "Ada error... coba lagi ya?",
    mood: "annoyed",
    motion: "Idle",
    weight: 6,
    cooldown: 10000,
    conditions: [{ type: "system", operator: "eq", key: "hasError", value: true }],
  },
  {
    id: "sys_offline",
    category: "system",
    ja: "オフラインみたい。また後でね。",
    idText: "Offline nih. Nanti lagi ya.",
    mood: "sleepy",
    motion: "Idle",
    weight: 5,
    cooldown: 30000,
    conditions: [{ type: "system", operator: "eq", key: "isOnline", value: false }],
  },

  // ===== SEASONAL =====
  {
    id: "season_newyear",
    category: "seasonal",
    ja: "あけましておめでとう！今年もよろしくね！",
    idText: "Akemashite omedetou! Tahun ini juga yoroshiku!",
    mood: "excited",
    motion: "TapBody",
    weight: 10,
    cooldown: 86400000,
    conditions: [{ type: "seasonal", operator: "eq", key: "event", value: "newyear" }],
  },
  {
    id: "season_valentine",
    category: "seasonal",
    ja: "バレンタインだね…チョコ、いる？",
    idText: "Valentine ya... coklat mau?",
    mood: "shy",
    motion: "Idle",
    weight: 8,
    cooldown: 86400000,
    conditions: [{ type: "seasonal", operator: "eq", key: "event", value: "valentine" }],
  },
  {
    id: "season_christmas",
    category: "seasonal",
    ja: "メリークリスマス！プレゼント…期待しちゃう？",
    idText: "Merry Christmas! Hadiah... nanti ya?",
    mood: "happy",
    motion: "TapBody",
    weight: 8,
    cooldown: 86400000,
    conditions: [{ type: "seasonal", operator: "eq", key: "event", value: "christmas" }],
  },

  // ===== EASTER EGGS =====
  {
    id: "egg_senpai",
    category: "easter_egg",
    ja: "先輩…///",
    idText: "Senpai...///",
    mood: "shy",
    motion: "TapBody",
    weight: 1,
    cooldown: 60000,
    conditions: [{ type: "random", operator: "eq", key: "trigger", value: "senpai" }],
  },
  {
    id: "egg_nani",
    category: "easter_egg",
    ja: "なに？！",
    idText: "Nani?!",
    mood: "surprised",
    motion: "TapBody",
    weight: 1,
    cooldown: 60000,
    conditions: [{ type: "random", operator: "eq", key: "trigger", value: "nani" }],
  },
  {
    id: "egg_konami",
    category: "easter_egg",
    ja: "上上下下左右左右BA… konami codeだ！",
    idText: "Konami code...!",
    mood: "surprised",
    motion: "TapBody",
    weight: 1,
    cooldown: 60000,
    conditions: [{ type: "random", operator: "eq", key: "trigger", value: "konami" }],
  },
];

// ===== VOICE PARAMETERS PER MOOD =====
export const MOOD_VOICE_PARAMS: Record<HiyoriMood, VoiceParams> = {
  happy: { speedScale: 1.1, pitchScale: 0.05, intonationScale: 1.1, volumeScale: 1.0 },
  excited: { speedScale: 1.2, pitchScale: 0.1, intonationScale: 1.3, volumeScale: 1.1 },
  shy: { speedScale: 0.85, pitchScale: -0.05, intonationScale: 0.8, volumeScale: 0.85 },
  sleepy: { speedScale: 0.7, pitchScale: -0.1, intonationScale: 0.6, volumeScale: 0.7 },
  thinking: { speedScale: 0.9, pitchScale: 0, intonationScale: 0.9, volumeScale: 0.9 },
  surprised: { speedScale: 1.15, pitchScale: 0.1, intonationScale: 1.2, volumeScale: 1.0 },
  annoyed: { speedScale: 1.05, pitchScale: 0.05, intonationScale: 1.0, volumeScale: 1.0 },
  loving: { speedScale: 0.95, pitchScale: 0.05, intonationScale: 1.1, volumeScale: 0.9 },
  neutral: { speedScale: 1.0, pitchScale: 0, intonationScale: 1.0, volumeScale: 1.0 },
  curious: { speedScale: 1.0, pitchScale: 0.02, intonationScale: 1.05, volumeScale: 1.0 },
  caring: { speedScale: 0.9, pitchScale: -0.02, intonationScale: 1.0, volumeScale: 0.95 },
  helpful: { speedScale: 1.0, pitchScale: 0, intonationScale: 1.0, volumeScale: 1.0 },
};

// ===== DIALOG ENGINE =====
export class HiyoriDialogEngine {
  private history: Map<string, number> = new Map();
  private lastCategory: string = "";
  private lastDialogId: string = "";

  selectDialog(context: DialogContext): HiyoriDialog | null {
    const now = Date.now();
    
    // Filter eligible dialogs
    const eligible = HIYORI_DIALOGS.filter(d => {
      // Check cooldown
      const lastUsed = this.history.get(d.id) || 0;
      if (now - lastUsed < d.cooldown) return false;

      // Check conditions
      if (!this.checkConditions(d.conditions, context)) return false;

      // Avoid repeating same dialog
      if (d.id === this.lastDialogId) return false;

      // Avoid same category twice in a row (unless forced)
      if (d.category === this.lastCategory && Math.random() > 0.3) return false;

      return true;
    });

    if (eligible.length === 0) return null;

    // Weighted random selection
    const totalWeight = eligible.reduce((sum, d) => sum + d.weight, 0);
    let random = Math.random() * totalWeight;

    for (const dialog of eligible) {
      random -= dialog.weight;
      if (random <= 0) {
        this.history.set(dialog.id, now);
        this.lastCategory = dialog.category;
        this.lastDialogId = dialog.id;
        return dialog;
      }
    }

    return eligible[0];
  }

  private checkConditions(conditions: DialogCondition[] | undefined, context: DialogContext): boolean {
    if (!conditions || conditions.length === 0) return true;
    
    return conditions.every(c => {
      const contextValue = this.getContextValue(context, c.key);
      switch (c.operator) {
        case "eq": return contextValue === c.value;
        case "gt": return (contextValue as number) > (c.value as number);
        case "lt": return (contextValue as number) < (c.value as number);
        case "gte": return (contextValue as number) >= (c.value as number);
        case "lte": return (contextValue as number) <= (c.value as number);
        case "in": return Array.isArray(c.value) && c.value.includes(contextValue);
        default: return true;
      }
    });
  }

  private getContextValue(context: DialogContext, key: string): any {
    switch (key) {
      case "currentPage": return context.currentPage;
      case "hour": return context.hour;
      case "watchProgress": return context.watchProgress;
      case "watchDuration": return context.watchDuration;
      case "watchCompleted": return context.watchCompleted;
      case "firstVisit": return context.firstVisit;
      case "returning": return context.returning;
      case "daysAbsent": return context.daysAbsent;
      case "streakDays": return context.streakDays;
      case "firstCompletion": return context.firstCompletion;
      case "episodeMilestone": return context.episodeMilestone;
      case "isLoading": return context.isLoading;
      case "hasError": return context.hasError;
      case "isOnline": return context.isOnline;
      case "event": return context.event;
      case "trigger": return context.trigger;
      default: return undefined;
    }
  }

  // Force a specific dialog (for easter eggs, achievements)
  forceDialog(dialogId: string): HiyoriDialog | null {
    return HIYORI_DIALOGS.find(d => d.id === dialogId) || null;
  }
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

// Singleton instance
export const hiyoriDialogEngine = new HiyoriDialogEngine();