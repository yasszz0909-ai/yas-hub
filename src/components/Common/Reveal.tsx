"use client";

import { createElement, type CSSProperties, type ReactNode } from "react";
import { useInView } from "@/components/useInView";

type RevealTag = "div" | "li" | "section" | "article" | "span" | "ul" | "ol";

export interface RevealProps {
  children: ReactNode;
  as?: RevealTag;
  className?: string;
  /** Urutan untuk jeda berjenjang (0 = langsung tampil). */
  index?: number;
  style?: CSSProperties;
}

/**
 * Pembungkus `.yh-reveal` supaya animasi masuk cukup satu baris.
 * Contoh: <Reveal index={i} as="li">…</Reveal>
 */
export default function Reveal({
  children,
  as = "div",
  className = "",
  index = 0,
  style,
}: RevealProps) {
  const { ref, inView } = useInView<HTMLElement>();
  const delay = index > 0 ? `${Math.min(index, 10) * 30}ms` : undefined;

  return createElement(
    as,
    {
      ref,
      "data-revealed": inView,
      className: `yh-reveal ${className}`.trim(),
      style: { ...style, transitionDelay: delay },
    },
    children,
  );
}
