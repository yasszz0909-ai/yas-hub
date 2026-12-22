"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { hiyoriDialogEngine, DialogContext, HiyoriDialog } from "./HiyoriDialogs";
import { voicevoxClient, SpeakResult, VisemeEvent, applyVisemeToModel } from "./VoicevoxClient";
import { hiyoriAffinity, AffinityState } from "./HiyoriAffinity";
import { HiyoriSettingsPanel, HiyoriSettings, DEFAULT_SETTINGS, STORAGE_KEY as SETTINGS_KEY } from "./HiyoriSettings";
import { getAffinityColor, getAffinityEmoji } from "./HiyoriAffinity";

interface HiyoriMascotProps {
  userRole?: string | null;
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

export default function HiyoriMascot({
  userRole,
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentDialog, setCurrentDialog] = useState<HiyoriDialog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [affinityState, setAffinityState] = useState<AffinityState>(hiyoriAffinity.getState());
  const [showAffinityPopup, setShowAffinityPopup] = useState(false);
  const [dragState, setDragState] = useState<{ x: number; y: number; isDragging: boolean }>({ x: 0, y: 0, isDragging: false });

  // Load settings from localStorage
  const [settings, setSettings] = useState<HiyoriSettings>(() => {
    if (typeof localStorage === "undefined") return DEFAULT_SETTINGS;
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  // Load saved position
  const [savedPosition, setSavedPosition] = useState<{ x: number; y: number } | null>(() => {
    if (typeof localStorage === "undefined") return null;
    try {
      const stored = localStorage.getItem(POSITION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Refs for animation loop
  const appRef = useRef<any>(null);
  const modelRef = useRef<any>(null);
  const spritesRef = useRef<any[]>([]);
  const modelMatrixRef = useRef<any>(null);
  const animationFrameRef = useRef<number>(0);
  const visemeScheduleRef = useRef<VisemeEvent[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const speechQueueRef = useRef<SpeakResult[]>([]);
  const isProcessingSpeechRef = useRef(false);
  const lastAutoDialogRef = useRef<number>(Date.now());
  const affinityUpdateTimerRef = useRef<number>(0);

  // Computed values from settings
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
    // Use default viewport during SSR
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    switch (settings.position) {
      case "bottom-right": return { x: vw - canvasW - margin, y: vh - canvasH - margin };
      case "top-left": return { x: margin, y: margin + 64 };
      case "top-right": return { x: vw - canvasW - margin, y: margin + 64 };
      default: return { x: margin, y: vh - canvasH - margin };
    }
  }, [settings.position, settings.size, savedPosition]);

  // Save settings to localStorage
  const saveSettings = useCallback((newSettings: HiyoriSettings) => {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (e) {
      console.error("Failed to save settings:", e);
    }
  }, []);

  // Save position
  const savePosition = useCallback((pos: { x: number; y: number }) => {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(POSITION_KEY, JSON.stringify(pos));
      setSavedPosition(pos);
    } catch (e) {
      console.error("Failed to save position:", e);
    }
  }, []);

  // Update affinity state periodically
  useEffect(() => {
    const updateAffinity = () => setAffinityState(hiyoriAffinity.getState());
    updateAffinity();
    affinityUpdateTimerRef.current = window.setInterval(updateAffinity, 5000);
    return () => clearInterval(affinityUpdateTimerRef.current);
  }, []);

  // Initialize PIXI + Live2D
  useEffect(() => {
    if (typeof window === "undefined" || !settings.enabled) return;

    let cancelled = false;

    const initLive2D = async () => {
      try {
        await loadScript("/live2d-widget/live2d.min.js");
        if (cancelled) return;

        const PIXI = window.PIXI;
        const Live2DCubismCore = window.Live2DCubismCore;

        if (!PIXI || !Live2DCubismCore) {
          throw new Error("PIXI or Live2DCubismCore not loaded");
        }

        const canvas = canvasRef.current!;
        const app = new PIXI.Application({
          view: canvas,
          width: canvasSize.w,
          height: canvasSize.h,
          transparent: true,
          antialias: true,
          resolution: window.devicePixelRatio || 1,
          autoDensity: true,
        });
        appRef.current = app;

        const modelPath = "/models/live2d/hiyori/Hiyori.model3.json";
        const response = await fetch(modelPath);
        if (!response.ok) throw new Error(`Failed to load model: ${response.status}`);
        const modelJson = await response.json();

        const mocResponse = await fetch("/models/live2d/hiyori/Hiyori.moc3");
        const mocArrayBuffer = await mocResponse.arrayBuffer();
        const moc = Live2DCubismCore.Moc.fromArrayBuffer(mocArrayBuffer);

        const model = moc.createModel();
        model.saveParameters();
        modelRef.current = model;

        const texturePromises = modelJson.FileReferences.Textures.map((texturePath: string) => {
          return PIXI.BaseTexture.from(`/models/live2d/hiyori/${texturePath}`);
        });
        const textures = await Promise.all(texturePromises);

        const modelMatrix = new PIXI.Matrix();
        const scale = Math.min(canvasSize.w / 2.0, canvasSize.h / 2.0) * 0.9;
        modelMatrix.scale(scale, scale);
        modelMatrix.translate(canvasSize.w / 2 / scale, canvasSize.h / 2 / scale);
        modelMatrixRef.current = modelMatrix;

        const drawableCount = model.getDrawableCount();
        const sprites: any[] = [];
        for (let i = 0; i < drawableCount; i++) {
          const textureIndex = model.getDrawableTextureIndices(i)[0];
          const texture = textures[textureIndex];
          const sprite = new PIXI.Sprite(texture);
          sprite.anchor.set(0.5, 0.5);
          app.stage.addChild(sprite);
          sprites.push(sprite);
        }
        spritesRef.current = sprites;

        const motions: Map<string, any[]> = new Map();
        const motionGroups = modelJson.FileReferences.Motions;
        for (const [groupName, motionList] of Object.entries(motionGroups)) {
          const motionsArray: any[] = [];
          for (const motionInfo of motionList as any[]) {
            try {
              const motionResponse = await fetch(`/models/live2d/hiyori/${motionInfo.File}`);
              const motionJson = await motionResponse.json();
              motionsArray.push({ ...motionJson, fadeIn: motionInfo.FadeInTime, fadeOut: motionInfo.FadeOutTime });
            } catch (e) {
              console.warn(`Failed to load motion ${motionInfo.File}:`, e);
            }
          }
          motions.set(groupName, motionsArray);
        }

        let currentMotion: any = null;
        let motionStartTime = 0;
        let isPlayingMotion = false;
        let motionQueue: any[] = [];

        const playMotion = (groupName: string, priority = 0) => {
          const groupMotions = motions.get(groupName);
          if (!groupMotions || groupMotions.length === 0) return;
          const motion = groupMotions[Math.floor(Math.random() * groupMotions.length)];
          if (priority > 0 || !isPlayingMotion) {
            currentMotion = motion;
            motionStartTime = performance.now();
            isPlayingMotion = true;
          } else {
            motionQueue.push({ motion, priority, time: performance.now() });
          }
        };

        playMotion("Idle");

        let physics: any = null;
        try {
          const physicsResponse = await fetch("/models/live2d/hiyori/Hiyori.physics3.json");
          physics = await physicsResponse.json();
        } catch (e) {
          console.warn("Physics not loaded:", e);
        }

        const initAudioContext = () => {
          if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          if (audioContextRef.current.state === "suspended") {
            audioContextRef.current.resume();
          }
        };

        const processSpeechQueue = async () => {
          if (isProcessingSpeechRef.current || speechQueueRef.current.length === 0) return;
          isProcessingSpeechRef.current = true;
          initAudioContext();
          
          const speech = speechQueueRef.current.shift()!;
          setIsSpeaking(true);
          visemeScheduleRef.current = speech.visemes;
          
          const audioBuffer = await audioContextRef.current!.decodeAudioData(speech.audioData);
          const source = audioContextRef.current!.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(audioContextRef.current!.destination);
          source.start(0);
          
          await new Promise(resolve => {
            source.onended = resolve;
            setTimeout(resolve, speech.duration + 1000);
          });
          
          visemeScheduleRef.current = [];
          setIsSpeaking(false);
          isProcessingSpeechRef.current = false;
          
          if (speechQueueRef.current.length > 0) {
            processSpeechQueue();
          } else {
            playMotion("Idle");
          }
        };

        const speak = async (dialog: HiyoriDialog) => {
          if (!settings.voiceEnabled) {
            setCurrentDialog(dialog);
            setTimeout(() => setCurrentDialog(null), 3000);
            return;
          }

          // Check quiet hours
          if (settings.quietHours.enabled) {
            const now = new Date();
            const current = now.getHours() * 60 + now.getMinutes();
            const [startH, startM] = settings.quietHours.start.split(":").map(Number);
            const [endH, endM] = settings.quietHours.end.split(":").map(Number);
            const start = startH * 60 + startM;
            const end = endH * 60 + endM;
            const isQuiet = start <= end 
              ? current >= start && current <= end
              : current >= start || current <= end;
            if (isQuiet) {
              setCurrentDialog(dialog);
              setTimeout(() => setCurrentDialog(null), 3000);
              return;
            }
          }

          try {
            const params = {
              speaker: dialog.voiceParams?.speaker || 7,
              speedScale: dialog.voiceParams?.speedScale ?? settings.voiceSpeed,
              pitchScale: dialog.voiceParams?.pitchScale ?? settings.voicePitch,
              intonationScale: dialog.voiceParams?.intonationScale ?? 1.0,
              volumeScale: (dialog.voiceParams?.volumeScale ?? 1.0) * (settings.voiceVolume / 100),
            };

            const result = await voicevoxClient.speak(dialog.ja, params);
            speechQueueRef.current.push(result);
            setCurrentDialog(dialog);
            
            if (dialog.motion) {
              playMotion(dialog.motion, 10);
            }

            setTimeout(() => setCurrentDialog(null), result.duration + 500);
            processSpeechQueue();
          } catch (e) {
            console.error("Speech failed:", e);
            setCurrentDialog(dialog);
            setTimeout(() => setCurrentDialog(null), 3000);
          }
        };

        const animate = (time: number) => {
          if (cancelled) return;

          // Viseme updates
          if (visemeScheduleRef.current.length > 0 && modelRef.current) {
            const speechElapsed = time - (performance.now() - time); // Approximation
            for (const viseme of visemeScheduleRef.current) {
              if (viseme.startTime <= speechElapsed && viseme.endTime >= speechElapsed) {
                applyVisemeToModel(modelRef.current, viseme.viseme, 1.0);
                break;
              }
            }
          } else if (modelRef.current) {
            const mouthParamIndex = modelRef.current.getParameterIndex("ParamMouthOpenY");
            if (mouthParamIndex >= 0) {
              modelRef.current.setParameterValueByIndex(mouthParamIndex, 0);
            }
          }

          // Motion updates
          if (currentMotion && isPlayingMotion && modelRef.current) {
            const deltaTime = (time - motionStartTime) / 1000;
            const duration = currentMotion.Meta?.Duration || 5;
            const progress = deltaTime / duration;

            if (progress >= 1) {
              isPlayingMotion = false;
              currentMotion = null;
              if (motionQueue.length > 0) {
                motionQueue.sort((a, b) => b.priority - a.priority);
                const next = motionQueue.shift();
                currentMotion = next.motion;
                motionStartTime = time;
                isPlayingMotion = true;
              } else {
                playMotion("Idle");
              }
            } else if (currentMotion.Curves) {
              for (const curve of currentMotion.Curves) {
                const targetId = curve.Target;
                const paramIndex = modelRef.current.getParameterIndex(targetId);
                if (paramIndex >= 0) {
                  const segments = curve.Segments;
                  if (segments && segments.length >= 3) {
                    const t = Math.min(progress * duration / (segments[2] - segments[0]), 1);
                    const value = segments[1] + (segments[3] - segments[1]) * t;
                    modelRef.current.setParameterValueByIndex(paramIndex, value);
                  }
                }
              }
            }
          }

          // Auto idle motion
          if (!isPlayingMotion && motionQueue.length === 0 && modelRef.current) {
            if (time - lastAutoDialogRef.current > 10000 + Math.random() * 20000) {
              playMotion("Idle");
              lastAutoDialogRef.current = time;
            }
          }

          // Physics (simplified)
          if (physics && modelRef.current && settings.physicsEnabled) {
            // Physics would update model parameters here
          }

          modelRef.current?.update();

          // Render drawables
          const drawableCount = modelRef.current?.getDrawableCount() || 0;
          for (let i = 0; i < drawableCount; i++) {
            const sprite = spritesRef.current[i];
            if (!sprite) continue;
            const vertices = modelRef.current.getDrawableVertices(i);
            const opacity = modelRef.current.getDrawableOpacity(i);
            if (vertices && vertices.length >= 2) {
              const x = vertices[0];
              const y = vertices[1];
              const transformed = modelMatrixRef.current.apply({ x, y });
              sprite.position.set(transformed.x, -transformed.y);
              sprite.alpha = opacity * (settings.opacity / 100);
            }
          }

          app.render();
          animationFrameRef.current = requestAnimationFrame(animate);
        };

        requestAnimationFrame(animate);

        // Interactions
        const interactionCanvas = canvasRef.current!;

        interactionCanvas.addEventListener("click", (e) => {
          e.stopPropagation();
          playMotion("TapBody", 5);
          
          const context = buildDialogContext();
          const dialog = hiyoriDialogEngine.selectDialog({ ...context, trigger: "click" });
          if (dialog) speak(dialog);
          
          // Affinity: gentle click
          hiyoriAffinity.addPoints("gentle_click");
          setAffinityState(hiyoriAffinity.getState());
        });

        interactionCanvas.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          setDragState({ x: e.clientX, y: e.clientY, isDragging: true });
          interactionCanvas.style.cursor = "grabbing";
        });

        const handlePointerMove = (e: PointerEvent) => {
          if (!dragState.isDragging) return;
          const dx = e.clientX - dragState.x;
          const dy = e.clientY - dragState.y;
          interactionCanvas.style.transform = `translate(${dx}px, ${dy}px)`;
        };

        const handlePointerUp = (e: PointerEvent) => {
          if (!dragState.isDragging) return;
          const dx = e.clientX - dragState.x;
          const dy = e.clientY - dragState.y;
          const speed = Math.sqrt(dx * dx + dy * dy);
          
          setDragState({ x: 0, y: 0, isDragging: false });
          interactionCanvas.style.cursor = "grab";
          interactionCanvas.style.transform = "";
          
          const newPos = { x: basePosition.x + dx, y: basePosition.y + dy };
          savePosition(newPos);
          setSavedPosition(newPos);
          
          // Affinity based on drag
          if (speed > 500) {
            hiyoriAffinity.addPoints("throw_hard");
          } else {
            hiyoriAffinity.addPoints("drag_gentle");
          }
          setAffinityState(hiyoriAffinity.getState());
          
          const context = buildDialogContext();
          const dialog = hiyoriDialogEngine.selectDialog({ ...context, trigger: "drag" });
          if (dialog) speak(dialog);
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);

        // Right-click for settings
        interactionCanvas.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          e.stopPropagation();
          setSettingsOpen(true);
        });

        // Check VOICEVOX
        voicevoxClient.isAvailable().then(available => {
          if (!available) console.warn("VOICEVOX not running at localhost:50021");
        });

        setModelLoaded(true);

      } catch (e) {
        console.error("Live2D init failed:", e);
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    };

    initLive2D();

    return () => {
      cancelled = true;
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (appRef.current) appRef.current.destroy(true);
      if (audioContextRef.current) audioContextRef.current.close();
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.transform = "";
        canvas.style.cursor = "";
      }
    };
  }, [settings.enabled, settings.voiceEnabled, settings.voiceSpeed, settings.voicePitch, settings.voiceVolume, settings.quietHours, settings.physicsEnabled, settings.opacity, settings.size, settings.position, basePosition, dragState.isDragging]);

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

  // Auto dialog system
  useEffect(() => {
    if (!modelLoaded || isSpeaking || !settings.autoSpeak) return;

    const interval = setInterval(() => {
      if (isSpeaking) return;
      
      const context = buildDialogContext();
      
      // Priority system dialogs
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

      // Time-based (check every hour)
      const hour = new Date().getHours();
      if (hour !== lastAutoDialogRef.current % 24) {
        const timeDialogs = ["time_morning", "time_noon", "time_afternoon", "time_evening", "time_night", "time_late"];
        const timeDialog = timeDialogs.find(d => {
          const dialog = hiyoriDialogEngine.forceDialog(d);
          return dialog && hiyoriDialogEngine.selectDialog({ ...context, trigger: "time" })?.id === d;
        });
        if (timeDialog) {
          const dialog = hiyoriDialogEngine.forceDialog(timeDialog);
          if (dialog) { speak(dialog); lastAutoDialogRef.current = Date.now(); return; }
        }
      }

      // Random idle dialog (based on frequency setting)
      if (Math.random() < (settings.idleChatterFrequency / 100) * 0.02) {
        const dialog = hiyoriDialogEngine.selectDialog(context);
        if (dialog) { speak(dialog); }
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [modelLoaded, isSpeaking, settings.autoSpeak, settings.idleChatterFrequency, isLoading, hasError, isOnline, buildDialogContext]);

  const speak = useCallback(async (dialog: HiyoriDialog) => {
    if (!settings.voiceEnabled) {
      setCurrentDialog(dialog);
      setTimeout(() => setCurrentDialog(null), 3000);
      return;
    }

    try {
      const params = {
        speaker: dialog.voiceParams?.speaker || 7,
        speedScale: dialog.voiceParams?.speedScale ?? settings.voiceSpeed,
        pitchScale: dialog.voiceParams?.pitchScale ?? settings.voicePitch,
        intonationScale: dialog.voiceParams?.intonationScale ?? 1.0,
        volumeScale: (dialog.voiceParams?.volumeScale ?? 1.0) * (settings.voiceVolume / 100),
      };

      const result = await voicevoxClient.speak(dialog.ja, params);
      speechQueueRef.current.push(result);
      setCurrentDialog(dialog);
      setTimeout(() => setCurrentDialog(null), result.duration + 500);
    } catch (e) {
      console.error("Speech failed:", e);
      setCurrentDialog(dialog);
      setTimeout(() => setCurrentDialog(null), 3000);
    }
  }, [settings.voiceEnabled, settings.voiceSpeed, settings.voicePitch, settings.voiceVolume]);

  function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  // Compute container position from settings
  const containerStyle = useMemo(() => {
    const pos = savedPosition || basePosition;
    const positions: Record<string, React.CSSProperties> = {
      "bottom-left": { bottom: pos.y, left: pos.x },
      "bottom-right": { bottom: pos.y, right: pos.x },
      "top-left": { top: pos.y, left: pos.x },
      "top-right": { top: pos.y, right: pos.x },
    };
    return { ...positions[settings.position], zIndex: 9999, pointerEvents: "auto" as const };
  }, [settings.position, basePosition, savedPosition]);

  if (error) {
    return (
      <div style={{ padding: 20, color: "red", fontSize: 12, position: "fixed", bottom: 20, left: 20, zIndex: 9999 }}>
        Failed to load Hiyori: {error}
      </div>
    );
  }

  if (!settings.enabled) return null;

  return (
    <>
      <div style={containerStyle}>
        <canvas
          ref={canvasRef}
          width={canvasSize.w}
          height={canvasSize.h}
          style={{
            cursor: dragState.isDragging ? "grabbing" : "grab",
            userSelect: "none",
            transform: dragState.isDragging ? `translate(${dragState.x}px, ${dragState.y}px)` : "none",
            transition: dragState.isDragging ? "none" : "transform 0.2s ease-out",
            borderRadius: settings.reducedMotion ? 0 : 8,
            filter: settings.highContrast ? "contrast(1.5)" : "none",
          }}
          aria-label={settings.customName}
          role="button"
          tabIndex={0}
        />
        {!modelLoaded && (
          <div style={{ 
            position: "absolute", top: 0, left: 0, 
            width: canvasSize.w, height: canvasSize.h, 
            display: "flex", alignItems: "center", justifyContent: "center", 
            color: "#666", fontSize: 12,
            background: "rgba(255,255,255,0.9)", borderRadius: 8,
          }}>
            Loading {settings.customName}...
          </div>
        )}

        {/* Speech Bubble */}
        {currentDialog && settings.showSubtitles && (
          <div
            style={{
              position: "absolute",
              bottom: canvasSize.h + 10,
              left: -20,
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
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 4, color: settings.highContrast ? "#ff6b9d" : "#e91e63" }}>
              {currentDialog.ja}
            </div>
            <div style={{ fontSize: 10, color: settings.highContrast ? "#aaa" : "#888" }}>
              {currentDialog.id}
            </div>
            <div style={{ position: "absolute", bottom: -8, left: 60, width: 0, height: 0, borderLeft: "8px solid transparent", borderRight: "8px solid transparent", borderTop: `8px solid ${settings.highContrast ? "#000" : "white"}` }} />
          </div>
        )}

        {/* Name Tag */}
        {settings.showNameTag && (
          <div
            style={{
              position: "absolute",
              top: -24,
              left: 50,
              transform: "translateX(-50%)",
              padding: "2px 8px",
              background: settings.highContrast ? "#000" : "rgba(255,107,157,0.9)",
              color: "white",
              borderRadius: 10,
              fontSize: 10,
              fontWeight: 600,
              whiteSpace: "nowrap",
              zIndex: 10001,
            }}
          >
            {getAffinityEmoji(affinityState.title)} {settings.customName}
          </div>
        )}

        {/* Voice Status */}
        <div
          style={{
            position: "absolute",
            top: -28,
            right: 0,
            padding: "2px 8px",
            background: settings.voiceEnabled ? "#4caf50" : "#f44336",
            color: "white",
            borderRadius: 10,
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          {settings.voiceEnabled ? "🔊" : "🔇"}
        </div>

        {/* Affinity Badge */}
        <div
          style={{
            position: "absolute",
            top: -48,
            right: 0,
            padding: "2px 8px",
            background: "linear-gradient(90deg, #ff6b9d, #4ecdc4)",
            color: "white",
            borderRadius: 10,
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          {getAffinityEmoji(affinityState.title)} Lv.{affinityState.level} {affinityState.title}
        </div>

        <style jsx>{`
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>

      {/* Settings Panel */}
      <HiyoriSettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSettingsChange={saveSettings}
      />

      {/* Affinity Popup */}
      {showAffinityPopup && (
        <AffinityPopup
          affinity={affinityState}
          onClose={() => setShowAffinityPopup(false)}
        />
      )}
    </>
  );
}

// Affinity Popup Component
function AffinityPopup({ affinity, onClose }: { affinity: AffinityState; onClose: () => void }) {
  const nextThreshold = hiyoriAffinity.getNextThreshold();
  const progress = hiyoriAffinity.getProgressToNext();

  return (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span className="text-2xl">{getAffinityEmoji(affinity.title)}</span>
            Affinity: {affinity.title}
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-center">
            <div className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-cyan-400 bg-clip-text text-transparent">
              Lv.{affinity.level}
            </div>
            <div className="text-gray-600 mt-1">{affinity.totalPoints} total affinity points</div>
          </div>

          {nextThreshold && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Progress to {nextThreshold.title}</span>
                <span>{progress.current}/{progress.required} ({progress.percentage.toFixed(1)}%)</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-pink-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-gray-200">
            <h3 className="font-semibold mb-3">Unlocked Items</h3>
            <div className="flex flex-wrap gap-2">
              {affinity.unlockedItems.length > 0 ? (
                affinity.unlockedItems.map(item => (
                  <span key={item} className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm">
                    ✓ {item}
                  </span>
                ))
              ) : (
                <span className="text-gray-500 text-sm">No items unlocked yet</span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <h3 className="font-semibold mb-3">Available Unlocks</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {hiyoriAffinity.getAvailableUnlocks().slice(0, 10).map(unlock => (
                <div key={unlock.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium capitalize">{unlock.type}</span>
                      <span className="text-gray-500 text-sm ml-2">(Lv.{unlock.threshold.level} {unlock.threshold.title})</span>
                    </div>
                    <span className="text-gray-400">🔒</span>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{unlock.name}: {unlock.description}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 text-center text-sm text-gray-500">
            Daily: {affinity.dailyPoints} pts | Streak: {affinity.streakDays} days
          </div>
        </div>
      </div>
    </div>
  );
}

export { getAffinityColor, getAffinityEmoji };