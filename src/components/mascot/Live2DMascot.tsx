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

interface Position {
  x: number;
  y: number;
}

let widgetInitialized = false;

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
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  useEffect(() => {
    if (widgetInitialized) return;
    let cancelled = false;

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
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const nextX = Math.round(drag.originX + dx);
    const nextY = Math.round(drag.originY + dy);
    // Clamp to viewport
    const maxX = window.innerWidth - 180;
    const maxY = window.innerHeight - 260;
    const clampedX = Math.max(0, Math.min(maxX, nextX));
    const clampedY = Math.max(0, Math.min(maxY, nextY));
    setPosition({ x: clampedX, y: clampedY });
  };

  const handlePointerUp = () => {
    if (dragRef.current) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
      } catch {}
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const containerStyle: React.CSSProperties = {
    position: "fixed",
    left: position.x,
    top: position.y,
    right: "auto",
    bottom: "auto",
    zIndex: 9999,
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
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
      />
    </div>
  );
}