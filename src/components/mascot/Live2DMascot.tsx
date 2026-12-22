"use client";

import { useEffect } from "react";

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
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      try {
        await loadCss("/live2d-widget/waifu.css");
        await loadScript("/live2d-widget/live2d.min.js");
        await loadScript("/live2d-widget/waifu-tips.js");
        if (cancelled) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const init = (window as any).initWidget;
        if (typeof init === "function") {
          init({
            waifuPath: "/live2d-widget/waifu-tips.json",
            cubism2Path: "/live2d-widget/live2d.min.js",
            cdnPath: "https://fastly.jsdelivr.net/gh/fghrsh/live2d_api/",
            modelId: 0,
            drag: true,
            showToggleAfterQuit: true,
            logLevel: "error",
          });
        }
      } catch (e) {
        console.error("Live2D init failed", e);
      }
    })();
    return () => {
      cancelled = true;
      const el = document.getElementById("waifu");
      if (el && el.parentNode) el.parentNode.removeChild(el);
    };
  }, []);

  return null;
}