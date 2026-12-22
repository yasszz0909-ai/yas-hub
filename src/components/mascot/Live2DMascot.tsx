"use client";

import { useEffect, useRef, useState } from "react";

const MODEL_MAP: Record<string, { path: string; name: string }> = {
  haru: { path: "/models/haru/Haru.model3.json", name: "Haru" },
  hiyori: { path: "/models/hiyori/Hiyori.model3.json", name: "Hiyori" },
  mao: { path: "/models/mao/Mao.model3.json", name: "Mao" },
  natori: { path: "/models/natori/Natori.model3.json", name: "Natori" },
  rice: { path: "/models/rice/Rice.model3.json", name: "Rice" },
  senko: { path: "/models/senko/senko.model3.json", name: "Senko" },
};

const GREETINGS = [
  "こんにちは！今日は何をしますか？",
  "やあ！元気ですか？",
  "いらっしゃい！",
  "おはようございます！",
];

const TAP_REACTIONS = [
  "きゃっ！",
  "やめてください〜",
  "くすぐったいです！",
  "あはは！",
  "何するんですか？",
  "嬉しいです！",
];

const HOVER_LINES = [
  "ん？",
  "見ないでください…",
  "何か用ですか？",
  "ふふっ",
];

const IDLE_TALK = [
  "退屈だなあ…",
  "何か話しましょう！",
  "お腹空いた…",
  "今日もいい天気！",
  "お手伝いしましょうか？",
];

const DRAG_LINES = [
  "わあ！",
  "どこに連れて行くの？",
  "やめて〜",
  "ふわあ…",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(src));
    document.body.appendChild(s);
  });
}

export default function Live2DMascot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<any>(null);
  const spriteRef = useRef<any>(null);
  const tapHandlerRef = useRef<(() => void) | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const dragStartRef = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(null);
  const didDragRef = useRef(false);
  const [hidden, setHidden] = useState(false);
  const mouthTimer = useRef<number | null>(null);
  const lastSpeak = useRef<string>("");

  useEffect(() => {
    try {
      if (sessionStorage.getItem("waifuHide") === "1") setHidden(true);
    } catch {}

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let app: any = null;
    let sprite: any = null;

    const speak = (text: string) => {
      if (!("speechSynthesis" in window)) return;
      if (text === lastSpeak.current) return;
      lastSpeak.current = text;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      u.rate = 1.0;
      u.pitch = 1.2;

      const startMouth = () => {
        if (mouthTimer.current) window.clearInterval(mouthTimer.current);
        mouthTimer.current = window.setInterval(() => {
          const s = spriteRef.current;
          if (!s) return;
          const v = Math.random() > 0.4 ? 0.7 : 0.2;
          try {
            s.setParameterValueById("ParamMouthOpenY", v);
          } catch {}
          try {
            s.setParameterValueById("PARAM_MOUTH_OPEN_Y", v);
          } catch {}
        }, 120);
      };
      const stopMouth = () => {
        if (mouthTimer.current) {
          window.clearInterval(mouthTimer.current);
          mouthTimer.current = null;
        }
        const s = spriteRef.current;
        if (s) {
          try {
            s.setParameterValueById("ParamMouthOpenY", 0);
          } catch {}
          try {
            s.setParameterValueById("PARAM_MOUTH_OPEN_Y", 0);
          } catch {}
        }
      };

      u.onstart = startMouth;
      u.onend = stopMouth;
      u.onerror = stopMouth;
      window.speechSynthesis.speak(u);
    };

    const init = async () => {
      // Cubism R5 requires WebGL 2. Skip gracefully if unavailable.
      try {
        const testCanvas = document.createElement("canvas");
        const gl = testCanvas.getContext("webgl2");
        if (!gl) {
          console.warn("WebGL 2 not available; mascot disabled.");
          return;
        }
      } catch {}
      try {
        await loadScript("/Core/live2dcubismcore.js");
      } catch (e) {
        console.error("Cubism core load failed", e);
        return;
      }
      if (cancelled) return;

      const pixi = await import("pixi.js");
      const el2d = await import("easy-live2d");
      const { Application } = pixi;
      const { Config, Live2DSprite, Priority } = el2d;

      Config.MotionGroupIdle = "Idle";
      Config.MouseFollow = true;
      Config.MotionSound = true;
      Config.DebugLogEnable = false;

      app = new Application();
      await app.init({
        canvas,
        backgroundAlpha: 0,
        autoDensity: true,
        resolution: Math.max(window.devicePixelRatio || 1, 1),
        preference: "webgl",
        webGLVersion: 2,
      });
      if (cancelled) {
        app.destroy(true);
        return;
      }
      appRef.current = app;

      let modelName = "haru";
      try {
        const m = localStorage.getItem("modelName");
        if (m && MODEL_MAP[m]) modelName = m;
      } catch {}
      const info = MODEL_MAP[modelName];

      sprite = new Live2DSprite({ modelPath: info.path, draggable: true });
      sprite.width = canvas.clientWidth || 280;
      app.stage.addChild(sprite);
      spriteRef.current = sprite;

      tapHandlerRef.current = () => {
        speak(pick(TAP_REACTIONS));
        try {
          sprite.setRandomExpression();
        } catch {}
        for (const g of ["TapBody", "Tap", "Taphead"]) {
          try {
            sprite.startRandomMotion({ group: g, priority: Priority.Force });
          } catch {}
        }
      };

      sprite.onLive2D("ready", () => {
        if (cancelled) return;
        speak(pick(GREETINGS));
        const idleTimer = window.setInterval(() => {
          if (Math.random() < 0.6) speak(pick(IDLE_TALK));
        }, 45000);
        (sprite as any).__idleTimer = idleTimer;
      });

      sprite.onLive2D("hit", () => {
        tapHandlerRef.current?.();
      });

      sprite.onLive2D("dragStart", () => {
        speak(pick(DRAG_LINES));
      });

      let lastHover = 0;
      canvas.addEventListener("mouseenter", () => {
        const now = Date.now();
        if (now - lastHover < 20000) return;
        lastHover = now;
        if (Math.random() < 0.5) speak(pick(HOVER_LINES));
      });

      try {
        await sprite.ready;
      } catch (e) {
        console.error("Model load failed", e);
        try {
          app?.destroy(true);
        } catch {}
        appRef.current = null;
      }
    };

    init();

    const onStorage = (e: StorageEvent) => {
      if (e.key === "modelName") {
        window.location.reload();
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
      if (mouthTimer.current) window.clearInterval(mouthTimer.current);
      try {
        const s = spriteRef.current as any;
        if (s && s.__idleTimer) window.clearInterval(s.__idleTimer);
      } catch {}
      try {
        spriteRef.current?.destroy();
      } catch {}
      try {
        appRef.current?.destroy(true);
      } catch {}
      spriteRef.current = null;
      appRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragStartRef.current;
      if (!d) return;
      const nx = d.ox + (e.clientX - d.mx);
      const ny = d.oy + (e.clientY - d.my);
      if (Math.abs(nx - d.ox) + Math.abs(ny - d.oy) > 4) didDragRef.current = true;
      offsetRef.current = { x: nx, y: ny };
      const w = wrapRef.current;
      if (w) {
        w.style.right = `${nx}px`;
        w.style.bottom = `${ny}px`;
      }
    };
    const onUp = () => {
      // reset dragStart after a tick so click doesn't fire
      const d = dragStartRef.current;
      if (d) {
        const moved = Math.abs(offsetRef.current.x - d.ox) + Math.abs(offsetRef.current.y - d.oy);
        if (moved > 4) {
          // suppress click
        }
      }
      dragStartRef.current = null;
      // reset didDrag after click opportunity
      setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, []);

  const toggleHide = () => {
    const next = !hidden;
    setHidden(next);
    try {
      if (next) sessionStorage.setItem("waifuHide", "1");
      else sessionStorage.removeItem("waifuHide");
    } catch {}
  };

  if (hidden) {
    return (
      <button
        onClick={() => {
          setHidden(false);
          try {
            sessionStorage.removeItem("waifuHide");
          } catch {}
        }}
        style={{
          position: "fixed",
          bottom: 8,
          right: 8,
          zIndex: 5,
          fontSize: 20,
          background: "transparent",
          border: "none",
          cursor: "pointer",
        }}
        title="Tampilkan maskot"
      >
        🎭
      </button>
    );
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .mascot-wrap { position: fixed; bottom: 0; right: 0; z-index: 5; pointer-events: none; }
        .mascot-canvas { pointer-events: none; cursor: grab; display: block; }
        .mascot-hit { position: absolute; bottom: 60px; left: 50%; transform: translateX(-50%); width: 120px; height: 160px; pointer-events: auto; cursor: grab; background: transparent; z-index: 6; }
        .mascot-hit:active { cursor: grabbing; }
        .mascot-gear { position: absolute; top: 4px; right: 4px; font-size: 16px; opacity: 0; transition: opacity .2s; text-decoration: none; pointer-events: auto; z-index: 10; }
        .mascot-wrap:hover .mascot-gear { opacity: 1; }
        @media (max-width: 1024px) {
          .mascot-wrap { transform: scale(0.7); transform-origin: bottom right; }
        }
        @media (max-width: 640px) {
          .mascot-wrap { transform: scale(0.55); transform-origin: bottom right; }
        }
      ` }} />
      <div className="mascot-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="mascot-canvas"
          width={280}
          height={380}
          style={{ width: 280, height: 380, pointerEvents: "none" }}
        />
        <div
          className="mascot-hit"
          onClick={() => {
            if (didDragRef.current) {
              didDragRef.current = false;
              return;
            }
            tapHandlerRef.current?.();
          }}
          onMouseDown={(e) => {
            didDragRef.current = false;
            dragStartRef.current = { mx: e.clientX, my: e.clientY, ox: offsetRef.current.x, oy: offsetRef.current.y };
          }}
          title="Sentuh maskot"
        />
        <a href="/maskot" className="mascot-gear" title="Pengaturan maskot">
          ⚙️
        </a>
      </div>
    </>
  );
}
