"use client";

import { useEffect, useRef, useState } from "react";

// Type declarations for globals loaded by live2d-widget
declare global {
  interface Window {
    PIXI: any;
    Live2DCubismCore: any;
    initWidget: any;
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

export default function Live2DMascot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    let app: any = null;

    const initLive2D = async () => {
      try {
        // Load Cubism 4 SDK from live2d-widget
        await loadScript("/live2d-widget/live2d.min.js");
        if (cancelled) return;

        const PIXI = window.PIXI;
        const Live2DCubismCore = window.Live2DCubismCore;

        if (!PIXI || !Live2DCubismCore) {
          throw new Error("PIXI or Live2DCubismCore not loaded");
        }

        // Create PIXI application
        const canvas = canvasRef.current!;
        app = new PIXI.Application({
          view: canvas,
          width: 200,
          height: 250,
          transparent: true,
          antialias: true,
          resolution: window.devicePixelRatio || 1,
          autoDensity: true,
        });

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

        // Create sprites for each drawable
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

        // Animation loop
        const animate = (time: number) => {
          if (cancelled) return;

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
                const paramIndex = model.getParameterIndex(targetId);
                if (paramIndex >= 0) {
                  const segments = curve.Segments;
                  if (segments && segments.length >= 3) {
                    const t = Math.min(progress * duration / (segments[2] - segments[0]), 1);
                    const value = segments[1] + (segments[3] - segments[1]) * t;
                    model.setParameterValueByIndex(paramIndex, value);
                  }
                }
              }
            }
          }

          // Update physics (simplified)
          if (physics) {
            // Physics update would go here
          }

          // Update model
          model.update();

          // Render drawables
          const drawableCount = model.getDrawableCount();
          for (let i = 0; i < drawableCount; i++) {
            const vertices = model.getDrawableVertices(i);
            const opacity = model.getDrawableOpacity(i);
            
            if (vertices && vertices.length >= 2) {
              const x = vertices[0];
              const y = vertices[1];
              const transformed = modelMatrix.apply({ x, y });
              sprites[i].position.set(transformed.x, -transformed.y);
              sprites[i].alpha = opacity;
            }
          }

          app.render();
          requestAnimationFrame(animate);
        };

        requestAnimationFrame(animate);

        // Handle click - play tap motion
        canvas.addEventListener("click", () => {
          playMotion("TapBody");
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
      if (app) {
        app.destroy(true);
      }
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.transform = "";
      }
    };
  }, []);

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
          cursor: "grab",
          userSelect: "none",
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
    </div>
  );
}