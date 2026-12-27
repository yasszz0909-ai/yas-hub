import { OtakudesuAdapter } from "./sources/otakudesu";

let adapter: OtakudesuAdapter | null = null;

/**
 * One adapter instance per server process keeps the per-source rate limiter
 * state shared by traffic-triggered ticks.
 */
export function getOtakudesuAdapter(): OtakudesuAdapter {
  if (!adapter) adapter = new OtakudesuAdapter();
  return adapter;
}
