"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    L2Dwidget?: {
      init: (config: Record<string, unknown>) => void;
      destroy?: () => void;
    };
  }
}

const WIDGET_SCRIPT = "https://cdn.jsdelivr.net/npm/live2d-widget@3.1.4/lib/L2Dwidget.min.js";

let widgetInitialized = false;

export function Live2DMascot() {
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

  return null;
}
