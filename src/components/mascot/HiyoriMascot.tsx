"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { hiyoriDialogEngine, DialogContext, HiyoriDialog } from "./HiyoriDialogs";
import { voicevoxClient, SpeakResult, VisemeEvent, applyVisemeToModel } from "./VoicevoxClient";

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
  affinityLevel?: number;
  streakDays?: number;
}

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
  affinityLevel = 0,
  streakDays = 0,
}: HiyoriMascotProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentDialog, setCurrentDialog] = useState<HiyoriDialog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [dragState, setDragState] = useState<{ x: number; y: number; isDragging: boolean }>({ x: 0, y: 0, isDragging: false });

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
  const idleMotionTimerRef = useRef<number>(0);

  // Initialize PIXI + Live2D
  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;

    const initLive2D = async () => {
      try {
        // Load Cubism 4 SDK from live2d-widget
        await loadScript("/live2d-widget/live2d.min.js");
        if (cancelled) return;

        // @ts-ignore
        const PIXI = window.PIXI;
        // @ts-ignore
        const Live2DCubismCore = window.Live2DCubismCore;

        if (!PIXI || !Live2DCubismCore) {
          throw new Error("PIXI or Live2DCubismCore not loaded");
        }

        // Create PIXI application
        const canvas = canvasRef.current!;
        const app = new PIXI.Application({
          view: canvas,
          width: 200,
          height: 250,
          transparent: true,
          antialias: true,
          resolution: window.devicePixelRatio || 1,
          autoDensity: true,
        });
        appRef.current = app;

        // Load Hiyori model
        const modelPath = "/models/live2d/hiyori/Hiyori.model3.json";
        const response = await fetch(modelPath);
        if (!response.ok) throw new Error(`Failed to load model: ${response.status}`);
        const modelJson = await response.json();

        // Load moc3 file
        const mocResponse = await fetch("/models/live2d/hiyori/Hiyori.moc3");
        const mocArrayBuffer = await mocResponse.arrayBuffer();
        const moc = Live2DCubismCore.Moc.fromArrayBuffer(mocArrayBuffer);

        // Create model
        const model = moc.createModel();
        model.saveParameters();
        modelRef.current = model;

        // Load textures
        const texturePromises = modelJson.FileReferences.Textures.map((texturePath: string) => {
          return PIXI.BaseTexture.from(`/models/live2d/hiyori/${texturePath}`);
        });
        const textures = await Promise.all(texturePromises);

        // Create model matrix
        const modelMatrix = new PIXI.Matrix();
        const canvasWidth = app.view.width;
        const canvasHeight = app.view.height;
        const modelWidth = 2.0;
        const modelHeight = 2.0;
        const scale = Math.min(canvasWidth / modelWidth, canvasHeight / modelHeight) * 0.9;
        modelMatrix.scale(scale, scale);
        modelMatrix.translate(canvasWidth / 2 / scale, canvasHeight / 2 / scale);
        modelMatrixRef.current = modelMatrix;

        // Create sprites for each drawable
        const drawableCount = model.getDrawableCount();
        const drawableIds = model.getDrawableIds();
        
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

        // Load motions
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

        // Motion state
        let currentMotion: any = null;
        let motionStartTime = 0;
        let isPlayingMotion = false;
        let motionQueue: any[] = [];

        const playMotion = useCallback((groupName: string, priority = 0) => {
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
        }, []);

        // Start with idle motion
        playMotion("Idle");

        // Load physics
        let physics: any = null;
        try {
          const physicsResponse = await fetch("/models/live2d/hiyori/Hiyori.physics3.json");
          const physicsJson = await physicsResponse.json();
          physics = physicsJson;
        } catch (e) {
          console.warn("Physics not loaded:", e);
        }

        // Initialize AudioContext for VOICEVOX
        const initAudioContext = () => {
          if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          if (audioContextRef.current.state === "suspended") {
            audioContextRef.current.resume();
          }
        };

        // Speech processing
        const processSpeechQueue = async () => {
          if (isProcessingSpeechRef.current || speechQueueRef.current.length === 0) return;
          
          isProcessingSpeechRef.current = true;
          initAudioContext();
          
          const speech = speechQueueRef.current.shift()!;
          setIsSpeaking(true);
          
          // Set viseme schedule
          visemeScheduleRef.current = speech.visemes;
          
          // Play audio
          const audioBuffer = await audioContextRef.current!.decodeAudioData(speech.audioData);
          const source = audioContextRef.current!.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(audioContextRef.current!.destination);
          source.start(0);
          
          const speechStartTime = performance.now();
          
          // Wait for audio to finish
          await new Promise(resolve => {
            source.onended = resolve;
            // Fallback timeout
            setTimeout(resolve, speech.duration + 1000);
          });
          
          visemeScheduleRef.current = [];
          setIsSpeaking(false);
          isProcessingSpeechRef.current = false;
          
          // Process next in queue
          if (speechQueueRef.current.length > 0) {
            processSpeechQueue();
          } else {
            // Resume idle motion
            playMotion("Idle");
          }
        };

        // Animation loop
        const animate = (time: number) => {
          if (cancelled) return;

          // Update model parameters for visemes
          if (visemeScheduleRef.current.length > 0) {
            const now = time - (performance.now() - time); // Approximate
            for (const viseme of visemeScheduleRef.current) {
              // Simplified: apply current viseme based on time
              // In production, use proper audio context time
              if (viseme.startTime <= now && viseme.endTime >= now) {
                applyVisemeToModel(modelRef.current, viseme.viseme, 1.0);
                break;
              }
            }
          } else {
            // Reset mouth when not speaking
            const mouthParamIndex = modelRef.current?.getParameterIndex("ParamMouthOpenY");
            if (mouthParamIndex >= 0) {
              modelRef.current.setParameterValueByIndex(mouthParamIndex, 0);
            }
          }

          // Update motion
          if (currentMotion && isPlayingMotion) {
            const deltaTime = (time - motionStartTime) / 1000;
            const duration = currentMotion.Meta?.Duration || 5;
            const progress = deltaTime / duration;

            if (progress >= 1) {
              isPlayingMotion = false;
              currentMotion = null;
              
              // Play next queued motion or idle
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
              // Apply motion curves (simplified)
              for (const curve of currentMotion.Curves) {
                const targetId = curve.Target;
                const paramIndex = modelRef.current.getParameterIndex(targetId);
                if (paramIndex >= 0) {
                  const segments = curve.Segments;
                  if (segments && segments.length >= 3) {
                    // Simple linear interpolation between first two points
                    const t = Math.min(progress * duration / (segments[2] - segments[0]), 1);
                    const value = segments[1] + (segments[3] - segments[1]) * t;
                    modelRef.current.setParameterValueByIndex(paramIndex, value);
                  }
                }
              }
            }
          }

          // Auto idle motions
          if (!isPlayingMotion && motionQueue.length === 0) {
            if (time - lastAutoDialogRef.current > 10000 + Math.random() * 20000) {
              playMotion("Idle");
              lastAutoDialogRef.current = time;
            }
          }

          // Update physics (simplified)
          if (physics) {
            // Physics update would go here
          }

          // Update model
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
              sprite.alpha = opacity;
            }
          }

          app.render();
          animationFrameRef.current = requestAnimationFrame(animate);
        };

        animationFrameRef.current = requestAnimationFrame(animate);

        // Handle interactions
        // Click - play tap motion + dialog
        canvas.addEventListener("click", (e) => {
          e.stopPropagation();
          playMotion("TapBody", 5);
          
          // Trigger click dialog
          const context = buildDialogContext();
          const dialog = hiyoriDialogEngine.selectDialog({ ...context, trigger: "click" });
          if (dialog) {
            speak(dialog);
          }
        });

        // Drag
        canvas.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          setDragState({ x: e.clientX, y: e.clientY, isDragging: true });
          canvas.style.cursor = "grabbing";
        });

        const handlePointerMove = (e: PointerEvent) => {
          if (!dragState.isDragging) return;
          const dx = e.clientX - dragState.x;
          const dy = e.clientY - dragState.y;
          canvas.style.transform = `translate(${dx}px, ${dy}px)`;
        };

        const handlePointerUp = () => {
          if (dragState.isDragging) {
            setDragState({ x: 0, y: 0, isDragging: false });
            canvas.style.cursor = "grab";
            canvas.style.transform = "";
            
            // Trigger drag dialog
            const context = buildDialogContext();
            const dialog = hiyoriDialogEngine.selectDialog({ ...context, trigger: "drag" });
            if (dialog) {
              speak(dialog);
            }
          }
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);

        // Context menu
        canvas.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          e.stopPropagation();
          // Could show context menu here
        });

        // Check VOICEVOX availability
        voicevoxClient.isAvailable().then(available => {
          if (!available) {
            console.warn("VOICEVOX not running at localhost:50021. Voice disabled.");
            setVoiceEnabled(false);
          }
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
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (appRef.current) {
        appRef.current.destroy(true);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      const cleanupCanvas = canvasRef.current;
      if (cleanupCanvas) {
        cleanupCanvas.style.transform = "";
        cleanupCanvas.style.cursor = "";
      }
    };
  }, [voiceEnabled, dragState.isDragging]);

  // Build dialog context from props
  const buildDialogContext = useCallback((): DialogContext => {
    const now = new Date();
    return {
      currentPage,
      hour: now.getHours(),
      watchProgress,
      watchDuration,
      watchCompleted,
      firstVisit: false, // Could track in localStorage
      returning: false,
      daysAbsent: 0,
      streakDays,
      firstCompletion: false,
      episodeMilestone: episodeNumber,
      isLoading,
      hasError,
      isOnline,
      affinityLevel,
    };
  }, [currentPage, watchProgress, watchDuration, watchCompleted, episodeNumber, isLoading, hasError, isOnline, streakDays, affinityLevel]);

  // Speak function (component level for useEffect access)
  const speak = useCallback(async (dialog: HiyoriDialog) => {
    if (!voiceEnabled) {
      setCurrentDialog(dialog);
      setTimeout(() => setCurrentDialog(null), 3000);
      return;
    }

    try {
      const params = {
        speaker: dialog.voiceParams?.speaker || 7,
        speedScale: dialog.voiceParams?.speedScale,
        pitchScale: dialog.voiceParams?.pitchScale,
        intonationScale: dialog.voiceParams?.intonationScale,
        volumeScale: dialog.voiceParams?.volumeScale,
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
  }, [voiceEnabled]);

  function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  if (error) {
    return (
      <div style={{ padding: 20, color: "red", fontSize: 12, position: "fixed", bottom: 20, left: 20, zIndex: 9999 }}>
        Failed to load Hiyori: {error}
      </div>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: 20,
        left: 20,
        zIndex: 9999,
        pointerEvents: "auto",
      }}
    >
      <canvas
        ref={canvasRef}
        width={200}
        height={250}
        style={{
          cursor: dragState.isDragging ? "grabbing" : "grab",
          userSelect: "none",
          transform: dragState.isDragging ? `translate(${dragState.x}px, ${dragState.y}px)` : "none",
          transition: dragState.isDragging ? "none" : "transform 0.2s ease-out",
        }}
      />
      {!modelLoaded && (
        <div style={{ 
          position: "absolute", 
          top: 0, 
          left: 0, 
          width: 200, 
          height: 250, 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center", 
          color: "#666", 
          fontSize: 12,
          background: "rgba(255,255,255,0.9)",
          borderRadius: 8,
        }}>
          Loading Hiyori...
        </div>
      )}

      {/* Speech Bubble */}
      {currentDialog && (
        <div
          style={{
            position: "absolute",
            bottom: 260,
            left: -50,
            maxWidth: 250,
            padding: "10px 14px",
            background: "white",
            borderRadius: 16,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            fontSize: 13,
            lineHeight: 1.5,
            color: "#333",
            zIndex: 10000,
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4, color: "#e91e63" }}>
            {currentDialog.ja}
          </div>
          <div style={{ fontSize: 11, color: "#888" }}>
            {currentDialog.id}
          </div>
          <div 
            style={{
              position: "absolute",
              bottom: -8,
              left: 60,
              width: 0,
              height: 0,
              borderLeft: "8px solid transparent",
              borderRight: "8px solid transparent",
              borderTop: "8px solid white",
            }}
          />
        </div>
      )}

      {/* Voice Status Indicator */}
      <div
        style={{
          position: "absolute",
          top: -28,
          right: 0,
          padding: "2px 8px",
          background: voiceEnabled ? "#4caf50" : "#f44336",
          color: "white",
          borderRadius: 10,
          fontSize: 10,
          fontWeight: 600,
        }}
      >
        {voiceEnabled ? "🔊 ON" : "🔇 OFF"}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}