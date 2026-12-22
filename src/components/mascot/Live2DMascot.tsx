"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { useAppearance } from "@/app/providers";
import { CHARACTERS, type MascotCharacterId } from "./characters";
import {
  selectDialogClip,
  type DialogTrigger,
  type VoiceCharacter,
  type VoiceClip,
  type VoiceManifest,
} from "./dialogs";
import type { MascotPosition } from "./settings";
import { useMascotSettings } from "./useMascotSettings";

const CUBISM_CORE_PATH = "/live2d/core/live2dcubismcore.min.js";
const VOICES_MANIFEST_PATH = "/live2d/voices/manifest.json";
const CANVAS_WIDTH = 480;
const CANVAS_HEIGHT = 640;
const LOAD_TIMEOUT_MS = 15000;
const DRAG_THRESHOLD_PX = 5;
const MIN_SPEAK_INTERVAL_MS = 900;
const IDLE_MIN_MS = 45000;
const IDLE_MAX_MS = 75000;
const IDLE_ACTIVITY_QUIET_MS = 30000;
const RETURN_HIDDEN_MS = 3 * 60 * 1000;
const WELCOME_DISPLAY_MS = 3200;
const BUBBLE_SAFE_TOP_PX = 110;

type MascotStatus = "loading" | "ready" | "unavailable";
type AnimationMode = "on" | "reduced" | "off";
type Live2DModelInstance = InstanceType<
  typeof import("live2d-renderer").Live2DCubismModel
>;

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  width: number;
  height: number;
  moved: boolean;
  latest: MascotPosition | null;
}

// Serialize model loading so overlapping mounts (e.g. React strict mode) do not
// initialize two renderers on the same canvas at the same time.
let loadQueue: Promise<void> = Promise.resolve();

let manifestPromise: Promise<VoiceManifest> | null = null;

function loadVoiceManifest(): Promise<VoiceManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(VOICES_MANIFEST_PATH)
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.json()) as VoiceManifest;
      })
      .catch((error) => {
        manifestPromise = null;
        throw error;
      });
  }
  return manifestPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Waktu memuat maskot habis")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function clampMascotPosition(
  x: number,
  y: number,
  width: number,
  height: number,
): MascotPosition {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const maxX = Math.max(0, viewportWidth - width);
  const maxY = Math.max(0, viewportHeight - height);
  return {
    x: Math.round(Math.min(maxX, Math.max(0, x))),
    y: Math.round(Math.min(maxY, Math.max(0, y))),
  };
}

function applyAnimationMode(model: Live2DModelInstance, mode: AnimationMode) {
  try {
    if (mode === "off") {
      model.paused = true;
      model.speed = 1;
    } else {
      model.paused = false;
      model.speed = mode === "reduced" ? 0.6 : 1;
    }
  } catch {
    // Ignore renderer errors when the model is not ready yet.
  }
}

export function Live2DMascot() {
  const { appearance } = useAppearance();
  const { settings, updateSettings } = useMascotSettings();
  const { enabled, characterId, scale, position, voiceEnabled, voiceVolume } = settings;

  const [status, setStatus] = useState<MascotStatus>("loading");
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [dragPosition, setDragPosition] = useState<MascotPosition | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [bubble, setBubble] = useState<{ text: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modelRef = useRef<Live2DModelInstance | null>(null);
  const voiceManifestRef = useRef<VoiceManifest | null>(null);
  const voiceBufferCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const animationModeRef = useRef<AnimationMode>("on");
  const speakRef = useRef<(trigger: DialogTrigger, options?: { allowSound?: boolean }) => void>(
    () => {},
  );
  const hasInteractedRef = useRef(false);
  const lastActivityAtRef = useRef(Date.now());
  const lastSpokenAtRef = useRef(0);
  const lastClipIdRef = useRef<string | undefined>(undefined);
  const speakTokenRef = useRef(0);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const character = CHARACTERS[characterId];
  const animationMode: AnimationMode =
    appearance.animation === "on" && systemReducedMotion
      ? "reduced"
      : appearance.animation;
  animationModeRef.current = animationMode;

  function clearBubbleTimer() {
    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
  }

  function resetExpression(model: Live2DModelInstance, id: MascotCharacterId) {
    const normal = CHARACTERS[id].normalExpression;
    if (!normal) return;
    try {
      if (model.expressions?.has(normal)) model.setExpression(normal);
    } catch {
      // Ignore expression errors.
    }
  }

  function playReaction(
    model: Live2DModelInstance,
    id: MascotCharacterId,
    clip: VoiceClip,
    trigger: DialogTrigger,
  ) {
    try {
      const expressionName = CHARACTERS[id].expressions?.[clip.mood];
      if (expressionName && model.expressions?.has(expressionName)) {
        model.setExpression(expressionName);
      }
      if (trigger === "tap") {
        void model.startRandomMotion("Tap", 3).catch(() => {});
      } else if (trigger === "drag") {
        void model.startRandomMotion("Shake", 3).catch(() => {});
      } else if (trigger === "idle" || trigger === "return") {
        void model.startRandomMotion("Idle", 2).catch(() => {});
      }
    } catch {
      // Motions and expressions are optional; ignore model errors.
    }
  }

  function resumeAudio(model: Live2DModelInstance | null) {
    const context = model?.audioContext;
    if (context && context.state === "suspended") {
      void context.resume().catch(() => {});
    }
  }

  function playClipAudio(
    model: Live2DModelInstance,
    voice: VoiceCharacter,
    clip: VoiceClip,
    token: number,
  ) {
    const basePath = voiceManifestRef.current?.basePath ?? "/live2d/voices";
    const url = `${basePath}/${clip.file}`;
    void (async () => {
      try {
        resumeAudio(model);
        let buffer = voiceBufferCacheRef.current.get(url);
        if (!buffer) {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          buffer = await response.arrayBuffer();
          if (buffer.byteLength > 0) voiceBufferCacheRef.current.set(url, buffer);
        }
        const current = settingsRef.current;
        if (
          token !== speakTokenRef.current ||
          modelRef.current !== model ||
          !current.enabled ||
          !current.voiceEnabled
        ) {
          return;
        }
        model.volume = current.voiceVolume;
        await model.stopAudio().catch(() => {});
        if (token !== speakTokenRef.current || modelRef.current !== model) return;
        // inputAudio decodes and plays the clip, and the SDK drives lip sync from it.
        // Pass a copy because decodeAudioData detaches the buffer.
        void model.inputAudio(buffer.slice(0), true).catch((error) => {
          console.warn("[mascot] Gagal memutar suara.", error);
        });
      } catch (error) {
        console.warn("[mascot] Gagal memuat suara.", error);
      }
    })();
  }

  function speak(
    trigger: DialogTrigger,
    options: { allowSound?: boolean } = {},
  ) {
    const current = settingsRef.current;
    if (!current.enabled) return;
    const voiceCharacterId = CHARACTERS[current.characterId].voiceSource ?? current.characterId;
    const voice = voiceManifestRef.current?.characters[voiceCharacterId];
    if (!voice?.clips?.length) return;

    const nowMs = Date.now();
    if (trigger !== "welcome" && nowMs - lastSpokenAtRef.current < MIN_SPEAK_INTERVAL_MS) {
      return;
    }

    const clip = selectDialogClip(voice.clips, trigger, {
      now: new Date(nowMs),
      excludeId: lastClipIdRef.current,
    });
    if (!clip) return;

    lastSpokenAtRef.current = nowMs;
    lastClipIdRef.current = clip.id;
    lastActivityAtRef.current = nowMs;
    speakTokenRef.current += 1;
    const token = speakTokenRef.current;

    clearBubbleTimer();
    setBubble({ text: clip.textId ?? clip.text });
    const displayMs =
      trigger === "welcome" ? WELCOME_DISPLAY_MS : Math.max(2000, clip.durationMs + 900);
    bubbleTimerRef.current = setTimeout(() => {
      if (speakTokenRef.current !== token) return;
      setBubble(null);
      const active = modelRef.current;
      if (active) resetExpression(active, current.characterId);
    }, displayMs);

    const model = modelRef.current;
    if (!model) return;
    playReaction(model, current.characterId, clip, trigger);

    const allowSound =
      trigger !== "welcome" &&
      (options.allowSound ?? true) &&
      current.voiceEnabled &&
      hasInteractedRef.current;
    if (allowSound) playClipAudio(model, voice, clip, token);
  }
  speakRef.current = speak;

  // System reduced-motion preference.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReducedMotion(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  // Load, mount and destroy the Live2D model for the selected character.
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setStatus("loading");
    setBubble(null);
    clearBubbleTimer();

    const probe = document.createElement("canvas");
    if (!probe.getContext("webgl2")) {
      setStatus("unavailable");
      return;
    }

    let cancelled = false;
    let released = false;
    let instance: Live2DModelInstance | undefined;
    let modelLoaded = false;
    let destroyed = false;

    const previousLoad = loadQueue;
    let releaseLoad = () => {};
    loadQueue = new Promise<void>((resolve) => {
      releaseLoad = resolve;
    });
    const release = () => {
      if (released) return;
      released = true;
      releaseLoad();
    };

    const destroyInstance = () => {
      if (!instance || destroyed) return;
      destroyed = true;
      if (modelRef.current === instance) modelRef.current = null;
      try {
        void instance.stopAudio().catch(() => {});
        instance.destroy();
      } catch {
        // The model may be only partially initialized.
      }
      instance = undefined;
    };

    const handleContextLost = () => {
      destroyInstance();
      speakTokenRef.current += 1;
      clearBubbleTimer();
      if (!cancelled) {
        setBubble(null);
        setStatus("unavailable");
      }
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    const boot = async () => {
      await previousLoad;
      if (cancelled) return;

      try {
        const mod = await withTimeout(import("live2d-renderer"), LOAD_TIMEOUT_MS);
        if (cancelled) return;

        const Live2DCubismModel = mod.Live2DCubismModel ?? mod.default;
        const nextInstance = new Live2DCubismModel(canvas, {
          cubismCorePath: CUBISM_CORE_PATH,
          autoAnimate: true,
          autoInteraction: false,
          enablePan: false,
          zoomEnabled: false,
          doubleClickReset: false,
          maxTextureSize: 2048,
        });
        instance = nextInstance;
        modelRef.current = nextInstance;

        await withTimeout(nextInstance.load(character.modelPath), LOAD_TIMEOUT_MS);
        if (cancelled) return;

        modelLoaded = true;
        nextInstance.volume = settingsRef.current.voiceVolume;
        applyAnimationMode(nextInstance, animationModeRef.current);

        try {
          voiceManifestRef.current = await loadVoiceManifest();
        } catch (error) {
          console.warn("[mascot] Gagal memuat manifest suara.", error);
        }
        if (cancelled) return;

        setStatus("ready");
        lastActivityAtRef.current = Date.now();
        speakRef.current("welcome", { allowSound: false });
      } catch (error) {
        console.error("[mascot] Gagal memuat model Live2D.", error);
        if (!cancelled) setStatus("unavailable");
      } finally {
        if (cancelled || !modelLoaded) destroyInstance();
        release();
      }
    };
    void boot();

    return () => {
      cancelled = true;
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      speakTokenRef.current += 1;
      clearBubbleTimer();
      destroyInstance();
      release();
    };
  }, [enabled, characterId, character.modelPath]);

  // Apply animation mode and voice volume changes without reloading the model.
  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    applyAnimationMode(model, animationMode);
  }, [animationMode, status]);

  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    model.volume = voiceVolume;
    if (!voiceEnabled) {
      void model.stopAudio().catch(() => {});
    }
  }, [voiceEnabled, voiceVolume, status]);

  // Clamp a saved position when the viewport or mascot size changes.
  useEffect(() => {
    if (!position || dragPosition) return;
    const element = containerRef.current;
    if (!element) return;
    const clamp = () => {
      const current = settingsRef.current.position;
      if (!current) return;
      const next = clampMascotPosition(
        current.x,
        current.y,
        element.offsetWidth,
        element.offsetHeight,
      );
      if (next.x !== current.x || next.y !== current.y) {
        updateSettings({ position: next });
      }
    };
    clamp();
    window.addEventListener("resize", clamp);
    window.addEventListener("orientationchange", clamp);
    return () => {
      window.removeEventListener("resize", clamp);
      window.removeEventListener("orientationchange", clamp);
    };
  }, [position, dragPosition, scale, status, updateSettings]);

  // Idle chatter (only in normal animation mode) and return greeting.
  useEffect(() => {
    if (!enabled || status !== "ready" || animationMode !== "on") {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      return;
    }

    let stopped = false;
    const scheduleIdle = () => {
      const delay = IDLE_MIN_MS + Math.floor(Math.random() * (IDLE_MAX_MS - IDLE_MIN_MS));
      idleTimerRef.current = setTimeout(() => {
        if (stopped) return;
        const quietFor = Date.now() - lastActivityAtRef.current;
        if (
          document.visibilityState === "visible" &&
          quietFor >= IDLE_ACTIVITY_QUIET_MS &&
          settingsRef.current.enabled
        ) {
          speakRef.current("idle", { allowSound: hasInteractedRef.current });
        }
        scheduleIdle();
      }, delay);
    };
    scheduleIdle();

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (
        hiddenAt &&
        Date.now() - hiddenAt >= RETURN_HIDDEN_MS &&
        settingsRef.current.enabled
      ) {
        speakRef.current("return", { allowSound: hasInteractedRef.current });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [enabled, status, animationMode]);

  // Cancel leftover timers when the mascot unmounts.
  useEffect(() => {
    return () => {
      clearBubbleTimer();
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      speakTokenRef.current += 1;
    };
  }, []);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const container = containerRef.current;
    if (!container) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail if the pointer is already gone.
    }
    const rect = container.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
      latest: null,
    };
    setIsDragging(true);
    hasInteractedRef.current = true;
    lastActivityAtRef.current = Date.now();
    resumeAudio(modelRef.current);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const next = clampMascotPosition(
      drag.originX + dx,
      drag.originY + dy,
      drag.width,
      drag.height,
    );
    drag.latest = next;
    setDragPosition(next);
    lastActivityAtRef.current = Date.now();
  }

  function finishPointer(event: ReactPointerEvent<HTMLDivElement>, cancelledBySystem: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
    if (cancelledBySystem) {
      setDragPosition(null);
      return;
    }
    if (drag.moved) {
      if (drag.latest) updateSettings({ position: drag.latest });
      setDragPosition(null);
      speak("drag");
    } else {
      setDragPosition(null);
      speak("tap");
    }
  }

  if (!enabled) return null;

  const unavailable = status === "unavailable";
  const effectivePosition = dragPosition ?? position;
  const bubbleBelow =
    effectivePosition !== null && effectivePosition.y < BUBBLE_SAFE_TOP_PX;
  const containerStyle = { "--mascot-scale": String(scale) } as CSSProperties;
  if (effectivePosition) {
    containerStyle.left = `${effectivePosition.x}px`;
    containerStyle.top = `${effectivePosition.y}px`;
  }

  return (
    <div
      ref={containerRef}
      style={containerStyle}
      className={`pointer-events-none fixed z-30 aspect-[3/4] w-[calc(140px*var(--mascot-scale))] select-none sm:w-[calc(175px*var(--mascot-scale))] lg:w-[calc(220px*var(--mascot-scale))] ${
        effectivePosition ? "" : "bottom-20 left-3 sm:left-5 lg:bottom-6 lg:left-6"
      } ${unavailable ? "invisible" : ""}`}
    >
      {!unavailable && bubble && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute left-0 z-20 w-max max-w-[200px] rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm font-medium text-[var(--yh-text-primary)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] ${
            bubbleBelow ? "top-full mt-2" : "bottom-full mb-2"
          }`}
        >
          {bubble.text}
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        role="img"
        aria-label={`Maskot ${character.name}`}
        className={`pointer-events-none h-full w-full transition-opacity duration-300 ${
          status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Transparent hit area over the character body. The rest of the box lets
          clicks pass through to the page. */}
      {!unavailable && (
        <div
          aria-hidden="true"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishPointer(event, false)}
          onPointerCancel={(event) => finishPointer(event, true)}
          className={`pointer-events-auto absolute inset-x-[8%] bottom-[3%] top-[14%] z-10 touch-none rounded-[40%] ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        />
      )}
    </div>
  );
}
