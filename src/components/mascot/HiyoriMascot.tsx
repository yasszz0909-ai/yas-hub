"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { hiyoriDialogEngine, DialogContext, HiyoriDialog, HIYORI_DIALOGS } from "./HiyoriDialogs";
import { hiyoriVoice, playCharacterVoice, queueCharacterVoice } from "./HiyoriVoice";
import { hiyoriAffinity, AffinityState, AFFINITY_POINTS, getAffinityEmoji } from "./HiyoriAffinity";
import { HiyoriSettingsPanel, HiyoriSettings, DEFAULT_SETTINGS, STORAGE_KEY as SETTINGS_KEY } from "./HiyoriSettings";

interface HiyoriMascotProps {
  currentPage?: string;
  isLoading?: boolean;
  hasError?: boolean;
  isOnline?: boolean;
  watchProgress?: number;
  watchDuration?: number;
  watchCompleted?: boolean;
  episodeNumber?: number;
  streakDays?: number;
}

const POSITION_KEY = "yas-hub:hiyori:position:v1";

declare global {
  interface Window {
    initWidget: any;
    live2dWidget: {
      showMessage: (text: string, duration?: number, priority?: number) => void;
      hideMessage: () => void;
      modelId: number;
      loadModel: (msg?: string) => void;
      loadNextModel: () => void;
    };
    __switchMascotCharacter: (idx: number) => void;
  }
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    if (src.endsWith("waifu-tips.js")) s.type = "module";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function loadCss(href: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`link[href="${href}"]`)) {
      resolve();
      return;
    }
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    l.onload = () => resolve();
    l.onerror = () => reject(new Error(`Failed to load ${href}`));
    document.head.appendChild(l);
  });
}

export default function HiyoriMascot({
  currentPage = "home",
  isLoading = false,
  hasError = false,
  isOnline = true,
  watchProgress = 0,
  watchDuration = 0,
  watchCompleted = false,
  episodeNumber = 1,
  streakDays = 0,
}: HiyoriMascotProps) {
  const [modelLoaded, setModelLoaded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentDialog, setCurrentDialog] = useState<HiyoriDialog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [affinityState, setAffinityState] = useState<AffinityState>(() => {
    if (typeof window !== "undefined") return hiyoriAffinity.getState();
    return { level: 0, title: "Stranger", totalPoints: 0, dailyPoints: 0, lastInteractionDate: "", streakDays: 0, unlockedItems: [], firstUnlockDates: {} };
  });

  const [settings, setSettings] = useState<HiyoriSettings>(() => {
    if (typeof localStorage === "undefined") return DEFAULT_SETTINGS;
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
    } catch { return DEFAULT_SETTINGS; }
  });

  const [savedPosition, setSavedPosition] = useState<{ x: number; y: number } | null>(() => {
    if (typeof localStorage === "undefined") return null;
    try {
      const stored = localStorage.getItem(POSITION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const lastAutoDialogRef = useRef<number>(Date.now());
  const widgetInitializedRef = useRef(false);
  const lastClickTimeRef = useRef(0);
  const clickCountRef = useRef(0);
  const dragStartRef = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(null);
  const didDragRef = useRef(false);

  const CHARACTERS = [
    { name: "Haru", message: "Haru desu ~" },
    { name: "Hiyori", message: "Hiyori desu ~" },
    { name: "Mao", message: "Mao desu ~" },
    { name: "Natori", message: "Natori desu ~" },
    { name: "Rice", message: "Rice desu ~" },
    { name: "Senko", message: "Senko desu ~" },
  ];

  // Expose character switcher for settings panel
  useEffect(() => {
    (window as any).__switchMascotCharacter = (idx: number) => {
      const w = (window as any).live2dWidget;
      if (!w) return;
      try {
        w.modelId = idx;
        w.loadModel(CHARACTERS[idx].message);
      } catch (e) { console.warn("switch char failed", e); }
    };
    return () => { delete (window as any).__switchMascotCharacter; };
  }, []);

  const canvasSize = useMemo(() => ({
    small: { w: 150, h: 180 },
    medium: { w: 200, h: 250 },
    large: { w: 250, h: 310 },
    xlarge: { w: 300, h: 380 },
  }[settings.size]), [settings.size]);

  const basePosition = useMemo(() => {
    if (savedPosition) return savedPosition;
    const margin = 20;
    const canvasW = canvasSize.w;
    const canvasH = canvasSize.h;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    switch (settings.position) {
      case "bottom-right": return { x: vw - canvasW - margin, y: vh - canvasH - margin };
      case "top-left": return { x: margin, y: margin + 64 };
      case "top-right": return { x: vw - canvasW - margin, y: margin + 64 };
      default: return { x: margin, y: vh - canvasH - margin };
    }
  }, [settings.position, settings.size, savedPosition]);

  const saveSettings = useCallback((newSettings: HiyoriSettings) => {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (e) { console.error("Failed to save settings:", e); }
  }, []);

  const savePosition = useCallback((pos: { x: number; y: number }) => {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(POSITION_KEY, JSON.stringify(pos));
      setSavedPosition(pos);
    } catch (e) { console.error("Failed to save position:", e); }
  }, []);

  // Custom drag handling for the mascot (widget drag disabled)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;
      const d = dragStartRef.current;
      const dx = e.clientX - d.mx;
      const dy = e.clientY - d.my;
      if (Math.abs(dx) + Math.abs(dy) > 4) didDragRef.current = true;
      const waifu = document.getElementById("waifu");
      if (!waifu) return;
      const nx = d.ox + dx;
      const ny = d.oy + dy;
      waifu.style.left = `${nx}px`;
      waifu.style.top = `${ny}px`;
      waifu.style.bottom = "auto";
    };
    const onUp = () => {
      if (!dragStartRef.current) return;
      const waifu = document.getElementById("waifu");
      if (waifu) {
        const pos = { x: parseInt(waifu.style.left) || 0, y: parseInt(waifu.style.top) || 0 };
        savePosition(pos);
      }
      dragStartRef.current = null;
      setTimeout(() => { didDragRef.current = false; }, 0);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [savePosition]);

  // Update affinity state periodically
  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateAffinity = () => setAffinityState(hiyoriAffinity.getState());
    updateAffinity();
    const timer = window.setInterval(updateAffinity, 5000);
    return () => clearInterval(timer);
  }, []);

  // Initialize Live2D Widget
  useEffect(() => {
    if (typeof window === "undefined" || !settings.enabled || widgetInitializedRef.current) return;
    let cancelled = false;

    const initWidget = async () => {
      try {
        console.log("[Hiyori] Loading Live2D Widget assets...");
        await loadCss("/live2d-widget/waifu.css");
        if (cancelled) return;
        await loadScript("/live2d-widget/waifu-tips.js");
        if (cancelled) return;

        const waitForInitWidget = () => new Promise<void>((resolve) => {
          const check = () => {
            if (typeof window.initWidget === "function") resolve();
            else setTimeout(check, 50);
          };
          check();
        });

        await waitForInitWidget();
        if (cancelled) return;

        const waifuPath = "/live2d-widget/waifu-tips.json";
        console.log("[Hiyori] Initializing widget with model:", waifuPath);

        // @ts-ignore
        window.initWidget({
          waifuPath,
          cubism5Path: "/live2d-widget/live2d.min.js",
          modelId: 0,
          drag: false,
          showToggleAfterQuit: true,
          logLevel: settings.debugMode ? "debug" : "error",
        });

        // Override the widget's showMessage to use our dialog system
        // @ts-ignore
        if (window.live2dWidget) {
          // @ts-ignore
          window.live2dWidget.showMessage = (text: string, duration = 3000, priority = 1) => {
            const dialog = HIYORI_DIALOGS.find(d => d.ja === text || d.idText === text);
            if (dialog) {
              speak(dialog);
            } else {
              setCurrentDialog({
                id: "widget_msg",
                category: "system",
                ja: text,
                idText: text,
                mood: "neutral",
                weight: 1,
                cooldown: 0,
              });
              setTimeout(() => setCurrentDialog(null), duration);
            }
          };
        }

        widgetInitializedRef.current = true;
        // Resize the widget canvas to the configured size and disable its pointer capture
        // so clicks pass through to other UI. Interaction happens via our hit region.
        try {
          const waifu = document.getElementById("waifu");
          const live2d = document.getElementById("live2d");
          if (waifu) {
            waifu.style.width = "240px";
            waifu.style.height = "240px";
            waifu.style.pointerEvents = "none";
            waifu.style.overflow = "hidden";
          }
          if (live2d) {
            live2d.style.width = "240px";
            live2d.style.height = "240px";
            live2d.style.pointerEvents = "none";
          }
          // Restore saved drag position
          const pos = savedPosition || basePosition;
          waifu.style.bottom = "auto";
          waifu.style.top = `${pos.y}px`;
          waifu.style.left = `${pos.x}px`;
        } catch (e) { console.warn("resize failed", e); }
        setModelLoaded(true);
        console.log("[Hiyori] Widget initialized successfully");
      } catch (e) {
        console.error("Live2D Widget init failed:", e);
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    };

    initWidget();

    return () => {
      cancelled = true;
      const waifu = document.getElementById("waifu");
      if (waifu && waifu.parentNode) waifu.parentNode.removeChild(waifu);
      const waifuToggle = document.getElementById("waifu-toggle");
      if (waifuToggle && waifuToggle.parentNode) waifuToggle.parentNode.removeChild(waifuToggle);
      widgetInitializedRef.current = false;
    };
  }, [settings.enabled, settings.debugMode]);

  // Apply custom positioning to the widget's #waifu element
  useEffect(() => {
    if (!modelLoaded || !settings.enabled) return;
    const waifu = document.getElementById("waifu");
    if (!waifu) return;

    const pos = savedPosition || basePosition;
    Object.assign(waifu.style, {
      top: `${pos.y}px`,
      left: `${pos.x}px`,
      bottom: "auto",
      right: "auto",
      transition: settings.reducedMotion ? "none" : "transform 0.2s ease",
      opacity: settings.opacity / 100,
      zIndex: 9999,
      pointerEvents: "none",
      width: "240px",
      height: "240px",
      overflow: "hidden",
    });

    // Keep the widget's native canvas size (800x800) for correct rendering;
    // visual size is handled by the scale transform on #waifu.
    const canvas = waifu.querySelector("#live2d") as HTMLCanvasElement;
    if (canvas) {
      canvas.style.pointerEvents = "none";
    }

    // Hide the default toggle button since we have our own UI
    const toggle = document.getElementById("waifu-toggle");
    if (toggle) toggle.style.display = "none";

    // Hide the default tips/tool elements if we're managing dialogs ourselves
    const tips = document.getElementById("waifu-tips");
    if (tips) tips.style.display = "none";
    const tool = document.getElementById("waifu-tool");
    if (tool) tool.style.display = "none";
  }, [modelLoaded, settings.enabled, settings.position, settings.size, settings.opacity, settings.reducedMotion, basePosition, savedPosition, canvasSize]);

  // Handle drag - we let the widget handle dragging but save position
  useEffect(() => {
    if (!settings.enabled) return;
    const waifu = document.getElementById("waifu");
    if (!waifu) return;

    const handleMouseUp = () => {
      const rect = waifu.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const canvasW = canvasSize.w;
      const canvasH = canvasSize.h;
      const margin = 20;

      let x: number, y: number;
      if (settings.position === "bottom-left" || settings.position === "top-left") {
        x = rect.left;
      } else {
        x = vw - rect.right;
      }
      if (settings.position === "bottom-left" || settings.position === "bottom-right") {
        y = vh - rect.bottom;
      } else {
        y = rect.top;
      }

      // Clamp
      x = Math.max(margin, Math.min(vw - canvasW - margin, x));
      y = Math.max(margin, Math.min(vh - canvasH - margin, y));

      setSavedPosition({ x, y });
      savePosition({ x, y });
    };

    waifu.addEventListener("mouseup", handleMouseUp);
    return () => waifu.removeEventListener("mouseup", handleMouseUp);
  }, [settings.enabled, settings.position, canvasSize, savePosition]);

  // Handle click on the canvas area for interactions
  useEffect(() => {
    if (!modelLoaded) return;
    const canvas = document.querySelector("#waifu #live2d") as HTMLCanvasElement;
    if (!canvas) return;

    const handleClick = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastClickTimeRef.current < 300) {
        clickCountRef.current += 1;
        if (clickCountRef.current > 3) {
          hiyoriAffinity.addPoints("spam_click");
        }
      } else {
        clickCountRef.current = 1;
      }
      lastClickTimeRef.current = now;

      // Trigger click dialog
      const context = buildDialogContext();
      const dialog = hiyoriDialogEngine.selectDialog({ ...context, trigger: "click" });
      if (dialog) {
        speak(dialog);
      }

      // Affinity points
      hiyoriAffinity.addPoints("gentle_click");
    };

    canvas.addEventListener("click", handleClick);
    return () => canvas.removeEventListener("click", handleClick);
  }, [modelLoaded]);

  // Build dialog context
  const buildDialogContext = useCallback((): DialogContext => {
    const now = new Date();
    return {
      currentPage,
      hour: now.getHours(),
      watchProgress,
      watchDuration,
      watchCompleted,
      firstVisit: false,
      returning: false,
      daysAbsent: 0,
      streakDays,
      firstCompletion: false,
      episodeMilestone: episodeNumber,
      isLoading,
      hasError,
      isOnline,
      affinityLevel: affinityState.totalPoints,
      trigger: undefined,
    };
  }, [currentPage, watchProgress, watchDuration, watchCompleted, episodeNumber, isLoading, hasError, isOnline, streakDays, affinityState.totalPoints]);

  // Speak function - uses character voice files (not TTS)
  const speak = useCallback(async (dialog: HiyoriDialog) => {
    // Check quiet hours
    if (settings.quietHours.enabled) {
      const now = new Date();
      const current = now.getHours() * 60 + now.getMinutes();
      const [startH, startM] = settings.quietHours.start.split(":").map(Number);
      const [endH, endM] = settings.quietHours.end.split(":").map(Number);
      const start = startH * 60 + startM;
      const end = endH * 60 + endM;
      const isQuiet = start <= end ? current >= start && current <= end : current >= start || current <= end;
      if (isQuiet) {
        setCurrentDialog(dialog);
        setTimeout(() => setCurrentDialog(null), 3000);
        return;
      }
    }

    // Show dialog text immediately
    setCurrentDialog(dialog);

    // Try to play character voice file
    const voicePlayed = await playCharacterVoice(dialog.id, {
      volume: settings.voiceVolume / 100,
      onEnd: () => {
        setIsSpeaking(false);
      },
    });

    if (voicePlayed) {
      setIsSpeaking(true);
      // Auto-hide dialog after voice duration + buffer
      const manifest = (await import("./HiyoriVoice")).VOICE_MANIFEST[dialog.id];
      const duration = manifest?.duration ?? 3;
      setTimeout(() => setCurrentDialog(null), (duration + 0.5) * 1000);
    } else {
      // No voice file - show text only
      setTimeout(() => setCurrentDialog(null), 3000);
    }
  }, [settings.voiceVolume, settings.quietHours]);

  // Auto dialog system
  useEffect(() => {
    if (!modelLoaded || isSpeaking || !settings.autoSpeak) return;
    const interval = setInterval(() => {
      if (isSpeaking) return;
      const context = buildDialogContext();
      if (isLoading) {
        const dialog = hiyoriDialogEngine.forceDialog("sys_loading");
        if (dialog) { speak(dialog); return; }
      }
      if (hasError) {
        const dialog = hiyoriDialogEngine.forceDialog("sys_error");
        if (dialog) { speak(dialog); return; }
      }
      if (!isOnline) {
        const dialog = hiyoriDialogEngine.forceDialog("sys_offline");
        if (dialog) { speak(dialog); return; }
      }
      const hour = new Date().getHours();
      if (hour !== (lastAutoDialogRef.current % 24)) {
        const timeDialogs = ["time_morning", "time_noon", "time_afternoon", "time_evening", "time_night", "time_late"];
        for (const td of timeDialogs) {
          const dialog = hiyoriDialogEngine.forceDialog(td);
          if (dialog) {
            const selected = hiyoriDialogEngine.selectDialog({ ...context, trigger: "time" });
            if (selected?.id === td) {
              speak(dialog);
              lastAutoDialogRef.current = Date.now();
              return;
            }
          }
        }
      }
      if (Math.random() < (settings.idleChatterFrequency / 100) * 0.02) {
        const dialog = hiyoriDialogEngine.selectDialog(context);
        if (dialog) speak(dialog);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [modelLoaded, isSpeaking, settings.autoSpeak, settings.idleChatterFrequency, isLoading, hasError, isOnline, buildDialogContext, speak]);

  if (error) return (
    <div style={{ padding: 20, color: "red", fontSize: 12, position: "fixed", bottom: 20, left: 20, zIndex: 9999 }}>
      Failed to load Hiyori: {error}
    </div>
  );
  if (!settings.enabled) return null;

  return (
    <>
      {/* The widget creates its own #waifu element; we just manage positioning via useEffect */}
      {currentDialog && settings.showSubtitles && (
        <div
          id="hiyori-dialog-bubble"
          style={{
            position: "fixed",
            bottom: (savedPosition || basePosition).y + canvasSize.h + 10,
            left: (savedPosition || basePosition).x - 20,
            maxWidth: 280,
            padding: "10px 14px",
            background: settings.highContrast ? "#000" : "white",
            color: settings.highContrast ? "#fff" : "#333",
            borderRadius: 16,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            fontSize: settings.speechBubbleSize === "small" ? 11 : settings.speechBubbleSize === "large" ? 15 : 13,
            lineHeight: 1.5,
            zIndex: 10000,
            animation: "fadeIn 0.2s ease-out",
            border: settings.highContrast ? "2px solid #fff" : "none",
            pointerEvents: "none",
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4, color: settings.highContrast ? "#ff6b9d" : "#e91e63" }}>{currentDialog.ja}</div>
          <div style={{ fontSize: 10, color: settings.highContrast ? "#aaa" : "#888" }}>{currentDialog.idText}</div>
          <div style={{
            position: "absolute",
            bottom: -8,
            left: 60,
            width: 0,
            height: 0,
            borderLeft: "8px solid transparent",
            borderRight: "8px solid transparent",
            borderTop: `8px solid ${settings.highContrast ? "#000" : "white"}`,
          }} />
          <style jsx>{`
            @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          `}</style>
        </div>
      )}
      {/* Hit region for click/drag (pointer-events auto); rest passes through */}
      {modelLoaded && (
        <div
          id="hiyori-hit-region"
          style={{
            position: "fixed",
            top: (savedPosition || basePosition).y,
            left: (savedPosition || basePosition).x,
            width: 240,
            height: 240,
            pointerEvents: "auto",
            cursor: "grab",
            zIndex: 10001,
            background: "transparent",
          }}
          onMouseDown={(e) => {
            didDragRef.current = false;
            const waifu = document.getElementById("waifu");
            if (!waifu) return;
            dragStartRef.current = {
              mx: e.clientX,
              my: e.clientY,
              ox: parseInt(waifu.style.left) || 0,
              oy: parseInt(waifu.style.top) || 0,
            };
          }}
          onClick={() => {
            if (didDragRef.current) { didDragRef.current = false; return; }
            // Tap interaction
            hiyoriAffinity.addPoints("gentle_click", 1);
            setAffinityState(hiyoriAffinity.getState());
            const context = buildDialogContext();
            const dialog = hiyoriDialogEngine.selectDialog(context);
            if (dialog) speak(dialog);
          }}
          title="Sentuh maskot"
        />
      )}
      {settings.showNameTag && (
        <div
          id="hiyori-name-tag"
          style={{
            position: "fixed",
            bottom: (savedPosition || basePosition).y + canvasSize.h + 5,
            left: (savedPosition || basePosition).x + 50,
            transform: "translateX(-50%)",
            padding: "2px 8px",
            background: settings.highContrast ? "#000" : "rgba(255,107,157,0.9)",
            color: "white",
            borderRadius: 10,
            fontSize: 10,
            fontWeight: 600,
            whiteSpace: "nowrap",
            zIndex: 10001,
            pointerEvents: "none",
          }}
        >
          {getAffinityEmoji(affinityState.title)} {settings.customName}
        </div>
      )}
      <div
        id="hiyori-voice-indicator"
        style={{
          position: "fixed",
          bottom: (savedPosition || basePosition).y + canvasSize.h + 30,
          right: (savedPosition || basePosition).x,
          padding: "2px 8px",
          background: settings.voiceEnabled ? "#4caf50" : "#f44336",
          color: "white",
          borderRadius: 10,
          fontSize: 10,
          fontWeight: 600,
          zIndex: 10000,
          pointerEvents: "none",
        }}
      >
        {settings.voiceEnabled ? "🔊" : "🔇"}
      </div>
      <div
        id="hiyori-affinity-badge"
        style={{
          position: "fixed",
          bottom: (savedPosition || basePosition).y + canvasSize.h + 50,
          right: (savedPosition || basePosition).x,
          padding: "2px 8px",
          background: "linear-gradient(90deg, #ff6b9d, #4ecdc4)",
          color: "white",
          borderRadius: 10,
          fontSize: 10,
          fontWeight: 600,
          zIndex: 10000,
          pointerEvents: "none",
        }}
      >
        {getAffinityEmoji(affinityState.title)} Lv.{affinityState.level} {affinityState.title}
      </div>
      <HiyoriSettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} onSettingsChange={saveSettings} />
    </>
  );
}