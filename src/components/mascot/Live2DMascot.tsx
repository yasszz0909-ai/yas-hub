"use client";

import { useEffect, useRef, useState } from "react";
import {
  CHATTER_MAX_MS,
  CHATTER_MIN_MS,
  DOUBLE_TAP_MS,
  DRAG_THRESHOLD,
  LONG_PRESS_MS,
  MASCOT_HEIGHT,
  MASCOT_SIZE_SCALE,
  MASCOT_POSITION_RESET_EVENT,
  MASCOT_SETTINGS_EVENT,
  MASCOT_WIDTH,
  POSITION_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  classifyPointerRelease,
  clampPosition,
  defaultPosition,
  parseMascotSettings,
  parseStoredPosition,
  shouldSleep,
  snapPosition,
  type MascotSettings,
  type Position,
} from "./mascot-helpers";

declare global {
  interface Window {
    L2Dwidget?: {
      init: (config: Record<string, unknown>) => void;
      on?: (event: string, handler: (...args: unknown[]) => void) => void;
      destroy?: () => void;
    };
    webpackJsonpL2Dwidget?: (...args: unknown[]) => unknown;
  }
}

const WIDGET_SCRIPT = "https://cdn.jsdelivr.net/npm/live2d-widget@3.1.4/lib/L2Dwidget.min.js";
const WIDGET_ID = "live2d-widget";

const REACTIONS = [
  "Senyum~",
  "Hehe~",
  "Lompat!",
  "Bicara sedikit...",
  "Emote acak!",
];

const TAP_MESSAGES = ["Hai~", "Apa?", "Hmm?", "Hehe~"];

const CHATTER_MESSAGES = [
  "Coba jelajahi MiniApp lain, yuk!",
  "Jangan lupa istirahat~",
  "Ada anime baru di AnimeHub!",
  "Ketuk dua kali aku untuk kejutan~",
  "Geser aku ke mana saja!",
];

/** Pesan obrolan sesuai halaman yang sedang dibuka. */
function getContextualChatter(pathname: string): readonly string[] {
  if (pathname.startsWith("/pengaturan")) {
    return [
      "Atur tampilan sesuai selera, ya~",
      "Ukuran maskot bisa diubah di sini!",
      "Coba gaya lain, siapa tahu cocok~",
    ];
  }
  if (pathname.includes("/apps/anime-hub")) {
    return [
      "Tekan putar dan nikmati episodenya~",
      "Kalau server macet, coba server lain ya.",
      "Jangan lupa lanjutkan tontonan!" ,
    ];
  }
  if (pathname.startsWith("/favorit")) {
    return [
      "Favoritmu tersimpan rapi di sini~",
      "Hapus favorit? Tenang, bisa diurungkan.",
    ];
  }
  if (pathname === "/") {
    return [
      "Selamat datang kembali!",
      "Mau mulai dari MiniApp mana hari ini?",
      "Klik pencarian untuk menemukan MiniApp.",
    ];
  }
  return CHATTER_MESSAGES;
}

let widgetInitialized = false;
let headPatched = false;
let audioPatched = false;

interface Live2DModelLike {
  update?: () => void;
  setParamFloat?: (id: string, value: number, weight?: number) => void;
  __yhSleepPatched?: boolean;
}

interface Live2DManagerLike {
  models?: Live2DModelLike[];
  getModel?: (index: number) => Live2DModelLike | null;
}

let capturedManager: Live2DManagerLike | null = null;
let modelSleeping = false;

/**
 * live2d-widget 3.1.4 loads a chunk that runs `document.head.innerHTML += "<style>..."`
 * Replacing the head's innerHTML detaches every node React owns there (<meta charset>,
 * <title>, <link>), so the next client navigation crashes with
 * "Cannot read properties of null (reading 'removeChild')" in React's deletion phase.
 * Intercept += on <head> and append only the new markup instead.
 */
function protectDocumentHead() {
  if (headPatched || typeof document === "undefined" || !document.head) return;
  headPatched = true;
  const head = document.head;
  const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  if (!descriptor?.get || !descriptor?.set) return;
  try {
    Object.defineProperty(head, "innerHTML", {
      configurable: true,
      get() {
        return descriptor.get!.call(this);
      },
      set(value: string) {
        const next = String(value);
        const current = descriptor.get!.call(this) as string;
        if (next.startsWith(current)) {
          const addition = next.slice(current.length);
          if (addition) head.insertAdjacentHTML("beforeend", addition);
          return;
        }
        descriptor.set!.call(this, next);
      },
    });
  } catch {
    // If the head cannot be patched, keep the widget working as before.
  }
}

function isMascotMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return parseMascotSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).muted;
  } catch {
    return false;
  }
}

/**
 * The widget plays voice clips with `document.createElement("audio")` and `.play()`.
 * Mute only audio that comes from the Live2D model folder.
 */
function protectWidgetAudio() {
  if (audioPatched || typeof HTMLMediaElement === "undefined") return;
  audioPatched = true;
  const originalPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    try {
      const src = this.currentSrc || this.getAttribute("src") || "";
      if (src.includes("/live2d/") && isMascotMuted()) {
        return Promise.resolve();
      }
    } catch {
      // Fall through to normal playback.
    }
    return originalPlay.call(this);
  };
}

function wrapManagerExport(exports: Record<string, unknown>) {
  try {
    if (!exports || typeof exports !== "object") return;
    const Original = exports.cManager;
    if (typeof Original !== "function" || (Original as { __yhWrapped?: boolean }).__yhWrapped) {
      return;
    }
    const Base = Original as new (...args: unknown[]) => Live2DManagerLike;
    function Wrapped(this: unknown, ...args: unknown[]) {
      const instance = new Base(...args);
      capturedManager = instance;
      return instance;
    }
    Wrapped.prototype = Base.prototype;
    Object.setPrototypeOf(Wrapped, Base);
    (Wrapped as { __yhWrapped?: boolean }).__yhWrapped = true;
    exports.cManager = Wrapped;
  } catch {
    // If the export cannot be wrapped, sleeping still works through CSS.
  }
}

/**
 * Capture the internal Live2D model manager so the mascot can close its eyes
 * while asleep. The widget does not expose the model on its public API.
 */
function installModelCapture() {
  if (typeof window === "undefined") return;
  const previous = window.webpackJsonpL2Dwidget;
  if (!previous || (previous as { __yhPatched?: boolean }).__yhPatched) return;

  const installer = function (
    this: unknown,
    chunks: unknown,
    modules: unknown,
    ...rest: unknown[]
  ) {
    let nextModules = modules;
    try {
      if (modules && typeof modules === "object") {
        const source = modules as Record<string, unknown>;
        nextModules = Object.fromEntries(
          Object.entries(source).map(([id, factory]) => {
            if (typeof factory !== "function") return [id, factory];
            return [
              id,
              function (
                this: unknown,
                module: unknown,
                exports: Record<string, unknown>,
                require: unknown
              ) {
                (factory as (...args: unknown[]) => unknown).call(
                  this,
                  module,
                  exports,
                  require
                );
                wrapManagerExport(exports);
              },
            ];
          })
        );
      }
    } catch {
      nextModules = modules;
    }
    return previous.call(this, chunks, nextModules, ...rest);
  };
  (installer as { __yhPatched?: boolean }).__yhPatched = true;
  window.webpackJsonpL2Dwidget = installer;
}

function getCapturedModel(): Live2DModelLike | null {
  const manager = capturedManager;
  if (!manager) return null;
  try {
    return manager.getModel?.(0) ?? manager.models?.[0] ?? null;
  } catch {
    return null;
  }
}

function applyModelSleepPose(sleeping: boolean) {
  modelSleeping = sleeping;
  const model = getCapturedModel();
  if (!model) return;
  try {
    if (!model.__yhSleepPatched && typeof model.update === "function") {
      const originalUpdate = model.update.bind(model);
      model.update = function () {
        originalUpdate();
        if (modelSleeping) {
          try {
            model.setParamFloat?.("PARAM_EYE_L_OPEN", 0, 1);
            model.setParamFloat?.("PARAM_EYE_R_OPEN", 0, 1);
            model.setParamFloat?.("PARAM_EYE_L_SMILE", 0, 1);
            model.setParamFloat?.("PARAM_EYE_R_SMILE", 0, 1);
          } catch {
            // Ignore parameter errors.
          }
        }
      };
      model.__yhSleepPatched = true;
    }
  } catch {
    // Ignore model errors.
  }
}

function getWidgetElement(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.getElementById(WIDGET_ID);
}

function applyWidgetPosition(pos: Position) {
  const widget = getWidgetElement();
  if (!widget) return;
  widget.style.left = `${pos.x}px`;
  widget.style.top = `${pos.y}px`;
  widget.style.right = "auto";
  widget.style.bottom = "auto";
}

function readStoredPosition(): Position | null {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredPosition(window.localStorage.getItem(POSITION_STORAGE_KEY));
  } catch {
    return null;
  }
}

function readSettings(): MascotSettings {
  if (typeof window === "undefined")
    return { hidden: false, muted: false, chatter: true, size: "medium" };
  try {
    return parseMascotSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
  } catch {
    return { hidden: false, muted: false, chatter: true, size: "medium" };
  }
}

function toSettings(raw: unknown): MascotSettings | null {
  if (!raw || typeof raw !== "object") return null;
  try {
    return parseMascotSettings(JSON.stringify(raw));
  } catch {
    return null;
  }
}

function randomChatterDelay(): number {
  return CHATTER_MIN_MS + Math.random() * (CHATTER_MAX_MS - CHATTER_MIN_MS);
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export function Live2DMascot() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
  const [settings, setSettings] = useState<MascotSettings>({
    hidden: false,
    muted: false,
    chatter: true,
    size: "medium",
  });
  const [isDragging, setIsDragging] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);

  const positionRef = useRef<Position>({ x: 0, y: 0 });
  const settingsRef = useRef<MascotSettings>({
    hidden: false,
    muted: false,
    chatter: true,
    size: "medium",
  });
  const syncedRef = useRef(false);
  const syncRef = useRef<() => void>(() => {});
  const resetRef = useRef<() => void>(() => {});
  const sleepingRef = useRef(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    longPressFired: boolean;
    woke: boolean;
  } | null>(null);
  const lastInteractionRef = useRef<number>(Date.now());
  const nextChatterAtRef = useRef<number>(Date.now() + randomChatterDelay());
  const lastTapRef = useRef<number>(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleQueueRef = useRef<Array<{ text: string; ms: number }>>([]);
  const bubbleActiveRef = useRef(false);

  const drainBubbleQueue = () => {
    const next = bubbleQueueRef.current.shift();
    if (!next) {
      bubbleActiveRef.current = false;
      setBubble(null);
      return;
    }
    bubbleActiveRef.current = true;
    setBubble(next.text);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(drainBubbleQueue, next.ms);
  };

  /** Antrekan balon obrolan agar pesan tidak saling menumpuk. */
  const showBubble = (text: string, ms = 2200) => {
    bubbleQueueRef.current.push({ text, ms });
    if (bubbleQueueRef.current.length > 4) bubbleQueueRef.current.shift();
    if (!bubbleActiveRef.current) drainBubbleQueue();
  };

  const moveTo = (next: Position) => {
    positionRef.current = next;
    setPosition(next);
    applyWidgetPosition(next);
  };

  const applyWidgetVisibility = (hidden: boolean) => {
    const widget = getWidgetElement();
    if (!widget) return;
    widget.style.display = hidden ? "none" : "";
    widget.style.zoom = String(MASCOT_SIZE_SCALE[settingsRef.current.size] ?? 1);
    if (!hidden) applyWidgetPosition(positionRef.current);
  };

  const updateSettings = (next: MascotSettings) => {
    settingsRef.current = next;
    setSettings(next);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
    try {
      window.dispatchEvent(new CustomEvent(MASCOT_SETTINGS_EVENT, { detail: next }));
    } catch {
      // Ignore event errors.
    }
    applyWidgetVisibility(next.hidden);
  };

  const markInteraction = (): boolean => {
    const now = Date.now();
    lastInteractionRef.current = now;
    nextChatterAtRef.current = now + randomChatterDelay();
    if (sleepingRef.current) {
      sleepingRef.current = false;
      setSleeping(false);
      showBubble("Aku bangun!", 1800);
      return true;
    }
    return false;
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Load widget script once.
  useEffect(() => {
    if (widgetInitialized) return;
    let cancelled = false;

    protectDocumentHead();
    protectWidgetAudio();

    const initWidget = () => {
      if (cancelled || !window.L2Dwidget || widgetInitialized) return;
      widgetInitialized = true;
      installModelCapture();
      window.L2Dwidget.on?.("create-canvas", () => syncRef.current());
      window.L2Dwidget.init({
        model: { jsonPath: "/live2d/models/umaru/model.json" },
        display: {
          position: "right",
          width: MASCOT_WIDTH,
          height: MASCOT_HEIGHT,
        },
        mobile: { show: true, scale: 0.5 },
        react: { opacity: 1 },
        dialog: { enable: false },
      });
    };

    if (window.L2Dwidget) {
      initWidget();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector(`script[src="${WIDGET_SCRIPT}"]`);
    if (existingScript) {
      existingScript.addEventListener("load", initWidget, { once: true });
      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement("script");
    script.src = WIDGET_SCRIPT;
    script.async = true;
    script.onload = initWidget;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, []);

  // Load saved settings after mount to avoid hydration mismatch.
  useEffect(() => {
    const loaded = readSettings();
    settingsRef.current = loaded;
    setSettings(loaded);
    applyWidgetVisibility(loaded.hidden);
  }, []);

  // Keep the drag handle aligned with the Live2D widget, which is appended to
  // <body> after the script loads and starts pinned to the corner.
  useEffect(() => {
    const sync = () => {
      const widget = getWidgetElement();
      if (!widget) return;
      const width = widget.offsetWidth || MASCOT_WIDTH;
      const height = widget.offsetHeight || MASCOT_HEIGHT;
      let next = positionRef.current;
      if (!syncedRef.current) {
        const stored = readStoredPosition();
        if (stored) {
          next = stored;
        } else {
          const rect = widget.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            next = { x: rect.left, y: rect.top };
          }
        }
        syncedRef.current = true;
      }
      next = clampPosition(
        next.x,
        next.y,
        width,
        height,
        window.innerWidth,
        window.innerHeight
      );
      positionRef.current = next;
      setPosition(next);
      applyWidgetPosition(next);
      applyWidgetVisibility(settingsRef.current.hidden);
      widget.style.zoom = String(MASCOT_SIZE_SCALE[settingsRef.current.size] ?? 1);
      applyModelSleepPose(sleepingRef.current);
    };

    syncRef.current = sync;
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true });
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);

  // Sync position and settings between tabs and with the settings page.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === POSITION_STORAGE_KEY) {
        const stored = parseStoredPosition(event.newValue);
        if (!stored) return;
        const widget = getWidgetElement();
        const width = widget?.offsetWidth || MASCOT_WIDTH;
        const height = widget?.offsetHeight || MASCOT_HEIGHT;
        const next = clampPosition(
          stored.x,
          stored.y,
          width,
          height,
          window.innerWidth,
          window.innerHeight
        );
        moveTo(next);
      } else if (event.key === SETTINGS_STORAGE_KEY) {
        const next = parseMascotSettings(event.newValue);
        settingsRef.current = next;
        setSettings(next);
        applyWidgetVisibility(next.hidden);
      }
    };
    const onSettingsEvent = (event: Event) => {
      const next = toSettings((event as CustomEvent<unknown>).detail);
      if (!next) return;
      settingsRef.current = next;
      setSettings(next);
      applyWidgetVisibility(next.hidden);
    };
    const onResetEvent = () => {
      resetRef.current();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(MASCOT_SETTINGS_EVENT, onSettingsEvent);
    window.addEventListener(MASCOT_POSITION_RESET_EVENT, onResetEvent);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(MASCOT_SETTINGS_EVENT, onSettingsEvent);
      window.removeEventListener(MASCOT_POSITION_RESET_EVENT, onResetEvent);
    };
  }, []);

  // Idle sleep and random chatter.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (shouldSleep(now, lastInteractionRef.current)) {
        if (!sleepingRef.current) {
          sleepingRef.current = true;
          setSleeping(true);
          setBubble(null);
        }
        return;
      }
      if (
        settingsRef.current.chatter &&
        !settingsRef.current.hidden &&
        now >= nextChatterAtRef.current
      ) {
        nextChatterAtRef.current = now + randomChatterDelay();
        showBubble(pick(getContextualChatter(window.location.pathname)), 2600);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Lay the model down and close its eyes while sleeping.
  useEffect(() => {
    applyModelSleepPose(sleeping);
    const widget = getWidgetElement();
    if (!widget) return;
    widget.style.transition =
      "opacity 300ms ease, filter 300ms ease, transform 350ms ease";
    if (sleeping) {
      const rightHalf =
        positionRef.current.x + MASCOT_WIDTH / 2 > window.innerWidth / 2;
      widget.style.transformOrigin = "center center";
      widget.style.transform = `translate(${rightHalf ? -46 : 46}px, 18px) rotate(-82deg) scale(0.9)`;
      widget.style.opacity = "0.82";
      widget.style.filter = "grayscale(0.25)";
    } else {
      widget.style.transform = "";
      widget.style.opacity = "1";
      widget.style.filter = "";
    }
  }, [sleeping, settings.hidden]);

  // Clear timers on unmount.
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const widget = getWidgetElement();
    if (!widget) return;
    // Keep mouse events flowing to the widget so it can play its own reactions.
    if (e.pointerType !== "mouse") e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    const rect = widget.getBoundingClientRect();
    const woke = markInteraction();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
      longPressFired: false,
      woke,
    };
    clearLongPress();
    longPressTimerRef.current = setTimeout(() => {
      const drag = dragRef.current;
      if (drag && !drag.moved) {
        drag.longPressFired = true;
        showBubble("Senyum~", 1800);
      }
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)) {
      drag.moved = true;
      clearLongPress();
      setIsDragging(true);
    }
    if (!drag.moved) return;
    const widget = getWidgetElement();
    const width = widget?.offsetWidth || MASCOT_WIDTH;
    const height = widget?.offsetHeight || MASCOT_HEIGHT;
    moveTo(
      clampPosition(
        drag.originX + dx,
        drag.originY + dy,
        width,
        height,
        window.innerWidth,
        window.innerHeight
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current;
    clearLongPress();
    if (drag) {
      const now = Date.now();
      const gesture = classifyPointerRelease({
        moved: drag.moved,
        longPressFired: drag.longPressFired,
        now,
        lastTapAt: lastTapRef.current,
      });
      if (gesture === "drag") {
        const widget = getWidgetElement();
        const width = widget?.offsetWidth || MASCOT_WIDTH;
        const height = widget?.offsetHeight || MASCOT_HEIGHT;
        const snapped = snapPosition(positionRef.current, width, window.innerWidth);
        const next = clampPosition(
          snapped.x,
          snapped.y,
          width,
          height,
          window.innerWidth,
          window.innerHeight
        );
        moveTo(next);
        try {
          window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors.
        }
        lastTapRef.current = 0;
      } else if (!cancelled) {
        if (drag.woke) {
          lastTapRef.current = 0;
        } else if (gesture === "double-tap") {
          lastTapRef.current = 0;
          showBubble(pick(REACTIONS), 2000);
        } else if (gesture === "tap") {
          lastTapRef.current = now;
          showBubble(pick(TAP_MESSAGES), 1600);
        } else {
          lastTapRef.current = 0;
        }
      }
    }
    dragRef.current = null;
    setIsDragging(false);
    markInteraction();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const woke = markInteraction();
      if (!woke) showBubble(pick(REACTIONS), 1800);
      return;
    }
    const step = e.shiftKey ? 40 : 16;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -step;
    else if (e.key === "ArrowRight") dx = step;
    else if (e.key === "ArrowUp") dy = -step;
    else if (e.key === "ArrowDown") dy = step;
    else return;
    e.preventDefault();
    const widget = getWidgetElement();
    const width = widget?.offsetWidth || MASCOT_WIDTH;
    const height = widget?.offsetHeight || MASCOT_HEIGHT;
    const next = clampPosition(
      positionRef.current.x + dx,
      positionRef.current.y + dy,
      width,
      height,
      window.innerWidth,
      window.innerHeight
    );
    moveTo(next);
    try {
      window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
    markInteraction();
  };

  const resetPosition = () => {
    const widget = getWidgetElement();
    const width = widget?.offsetWidth || MASCOT_WIDTH;
    const height = widget?.offsetHeight || MASCOT_HEIGHT;
    const next = defaultPosition(window.innerWidth, window.innerHeight, width, height);
    moveTo(next);
    try {
      window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
    if (!settingsRef.current.hidden) showBubble("Kembali ke pojok~", 1600);
  };
  resetRef.current = resetPosition;

  if (settings.hidden) {
    return (
      <button
        type="button"
        onClick={() => updateSettings({ ...settingsRef.current, hidden: false })}
        className="fixed bottom-24 right-4 z-[100000] inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-xs font-medium text-[var(--yh-text-primary)] shadow-[var(--yh-shadow-card)] backdrop-blur hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
      >
        Tampilkan maskot
      </button>
    );
  }

  const containerStyle: React.CSSProperties = {
    position: "fixed",
    left: position.x,
    top: position.y,
    right: "auto",
    bottom: "auto",
    zIndex: 100000,
    pointerEvents: "none",
    width: MASCOT_WIDTH,
    height: MASCOT_HEIGHT,
    touchAction: "none",
  };

  const bubbleBelow = position.y < 48;

  return (
    <div ref={containerRef} style={containerStyle} className="select-none">
      <div
        role="button"
        tabIndex={0}
        aria-label="Maskot Yas-Hub. Geser untuk memindahkan. Enter untuk reaksi."
        className="absolute inset-0 z-10 rounded-[var(--yh-radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => handlePointerUp(e)}
        onPointerCancel={(e) => handlePointerUp(e, true)}
        onKeyDown={handleKeyDown}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          cursor: isDragging ? "grabbing" : "grab",
          pointerEvents: "auto",
          touchAction: "none",
        }}
      />

      {sleeping && (
        <div
          className="pointer-events-none absolute -top-6 right-2 select-none text-2xl font-bold text-slate-500 animate-pulse"
          aria-hidden="true"
        >
          zzz
        </div>
      )}
      {bubble && !sleeping && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-800 shadow ${
            bubbleBelow ? "top-full mt-2" : "-top-8"
          }`}
          aria-live="polite"
        >
          {bubble}
        </div>
      )}
    </div>
  );
}
