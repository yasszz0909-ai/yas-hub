"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    L2Dwidget?: {
      init: (config: Record<string, unknown>) => void;
      destroy?: () => void;
    };
  }
}

const WIDGET_SCRIPT = "https://cdn.jsdelivr.net/npm/live2d-widget@3.1.4/lib/L2Dwidget.min.js";
const STORAGE_KEY = "yas-hub:mascot:position";
const SLEEP_AFTER_MS = 5 * 60 * 1000;
const SNAP_THRESHOLD = 48;
const DOUBLE_TAP_MS = 320;
const LONG_PRESS_MS = 520;
const DRAG_THRESHOLD = 6;

interface Position {
  x: number;
  y: number;
}

const REACTIONS = [
  "Senyum~",
  "Hehe~",
  "Lompat!",
  "Bicara sedikit...",
  "Emote acak!",
];

let widgetInitialized = false;
let headPatched = false;

/**
 * live2d-widget 3.1.4 loads a chunk that runs `document.head.innerHTML += "<style>..."`.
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
  if (!descriptor?.get || !descriptor.set) return;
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

export function Live2DMascot() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position>(() => {
    if (typeof window === "undefined") return { x: 0, y: 0 };
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { x: 0, y: 0 };
  });
  const [isDragging, setIsDragging] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const lastInteractionRef = useRef<number>(Date.now());
  const lastTapRef = useRef<number>(0);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (widgetInitialized) return;
    let cancelled = false;

    protectDocumentHead();

    const initWidget = () => {
      if (cancelled || !window.L2Dwidget || widgetInitialized) return;
      widgetInitialized = true;
      window.L2Dwidget.init({
        model: { jsonPath: "/live2d/models/umaru/model.json" },
        display: {
          position: "right",
          width: 180,
          height: 260,
        },
        mobile: { show: true, scale: 0.5 },
        react: { opacity: 1 },
        dialog: { enable: true },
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

  const showBubble = (text: string, ms = 2200) => {
    setBubble(text);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => setBubble(null), ms);
  };

  const markInteraction = () => {
    lastInteractionRef.current = Date.now();
    if (sleeping) {
      setSleeping(false);
      showBubble("Ngantuk...", 1800);
    }
  };

  // Idle -> sleep timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (Date.now() - lastInteractionRef.current >= SLEEP_AFTER_MS) {
        setSleeping(true);
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const container = containerRef.current;
    if (!container) return;
    e.preventDefault();
    try {
      container.setPointerCapture(e.pointerId);
    } catch {}
    const rect = container.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    setIsDragging(true);
    markInteraction();

    // Double-tap detection
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_MS && !sleeping) {
      showBubble(REACTIONS[Math.floor(Math.random() * REACTIONS.length)], 2000);
    }
    lastTapRef.current = now;

    // Long-press reaction
    clearLongPress();
    longPressTimerRef.current = setTimeout(() => {
      if (dragRef.current && !dragRef.current.moved && !sleeping) {
        showBubble("Senyum~", 1800);
      }
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      drag.moved = true;
      clearLongPress();
    }
    const nextX = Math.round(drag.originX + dx);
    const nextY = Math.round(drag.originY + dy);
    const maxX = window.innerWidth - 180;
    const maxY = window.innerHeight - 260;
    const clampedX = Math.max(0, Math.min(maxX, nextX));
    const clampedY = Math.max(0, Math.min(maxY, nextY));
    setPosition({ x: clampedX, y: clampedY });
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    clearLongPress();
    if (drag) {
      try {
        // Snap to edge
        const maxX = window.innerWidth - 180;
        setPosition((prev) => {
          let x = prev.x;
          if (x < SNAP_THRESHOLD) x = 0;
          else if (x > maxX - SNAP_THRESHOLD) x = maxX;
          const next = { x, y: prev.y };
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      } catch {}
    }
    dragRef.current = null;
    setIsDragging(false);
    markInteraction();
  };

  const containerStyle: React.CSSProperties = {
    position: "fixed",
    left: position.x,
    top: position.y,
    right: "auto",
    bottom: "auto",
    zIndex: 100000,
    pointerEvents: "none",
    width: 180,
    height: 260,
    touchAction: "none",
  };

  return (
    <div ref={containerRef} style={containerStyle} className="transition-none">
      <div
        className="absolute inset-0 z-10"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ cursor: isDragging ? "grabbing" : "grab", pointerEvents: "auto" }}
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
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-800 shadow"
          aria-live="polite"
        >
          {bubble}
        </div>
      )}
    </div>
  );
}