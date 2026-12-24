import test from "node:test";
import assert from "node:assert/strict";

import {
  DOUBLE_TAP_MS,
  MASCOT_HEIGHT,
  MASCOT_WIDTH,
  SLEEP_AFTER_MS,
  SNAP_THRESHOLD,
  classifyPointerRelease,
  clampPosition,
  defaultPosition,
  parseMascotSettings,
  parseStoredPosition,
  shouldSleep,
  snapPosition,
} from "../src/components/mascot/mascot-helpers.ts";

test("clampPosition keeps the mascot inside the viewport", () => {
  assert.deepEqual(clampPosition(100, 200, 180, 260, 1280, 900), { x: 100, y: 200 });
  assert.deepEqual(clampPosition(-50, -20, 180, 260, 1280, 900), { x: 0, y: 0 });
  assert.deepEqual(clampPosition(2000, 2000, 180, 260, 1280, 900), { x: 1100, y: 640 });
  assert.deepEqual(clampPosition(50, 50, 180, 260, 120, 200), { x: 0, y: 0 });
  assert.deepEqual(clampPosition(10.6, 20.4, 180, 260, 1280, 900), { x: 11, y: 20 });
});

test("defaultPosition starts at the bottom-right corner", () => {
  assert.deepEqual(defaultPosition(1280, 900), { x: 1280 - MASCOT_WIDTH, y: 900 - MASCOT_HEIGHT });
  assert.deepEqual(defaultPosition(390, 844), { x: 390 - MASCOT_WIDTH, y: 844 - MASCOT_HEIGHT });
  assert.deepEqual(defaultPosition(100, 100), { x: 0, y: 0 });
});

test("snapPosition snaps to the nearest horizontal edge within the threshold", () => {
  assert.deepEqual(snapPosition({ x: SNAP_THRESHOLD - 1, y: 300 }, 180, 1280), { x: 0, y: 300 });
  assert.deepEqual(snapPosition({ x: SNAP_THRESHOLD, y: 300 }, 180, 1280), { x: SNAP_THRESHOLD, y: 300 });
  assert.deepEqual(snapPosition({ x: 1100 - SNAP_THRESHOLD + 1, y: 300 }, 180, 1280), { x: 1100, y: 300 });
  assert.deepEqual(snapPosition({ x: 500, y: 300 }, 180, 1280), { x: 500, y: 300 });
});

test("classifyPointerRelease separates drag, long press, tap, and double tap", () => {
  const now = 10_000;
  assert.equal(
    classifyPointerRelease({ moved: true, longPressFired: false, now, lastTapAt: now - 100 }),
    "drag"
  );
  assert.equal(
    classifyPointerRelease({ moved: false, longPressFired: true, now, lastTapAt: 0 }),
    "none"
  );
  assert.equal(
    classifyPointerRelease({ moved: false, longPressFired: false, now, lastTapAt: now - DOUBLE_TAP_MS }),
    "double-tap"
  );
  assert.equal(
    classifyPointerRelease({ moved: false, longPressFired: false, now, lastTapAt: now - DOUBLE_TAP_MS - 1 }),
    "tap"
  );
  assert.equal(
    classifyPointerRelease({ moved: false, longPressFired: false, now, lastTapAt: 0 }),
    "tap"
  );
});

test("shouldSleep triggers only after the idle window", () => {
  assert.equal(shouldSleep(1000, 1000), false);
  assert.equal(shouldSleep(1000 + SLEEP_AFTER_MS - 1, 1000), false);
  assert.equal(shouldSleep(1000 + SLEEP_AFTER_MS, 1000), true);
});

test("parseStoredPosition accepts valid positions and rejects bad data", () => {
  assert.deepEqual(parseStoredPosition('{"x":120,"y":340}'), { x: 120, y: 340 });
  assert.equal(parseStoredPosition(null), null);
  assert.equal(parseStoredPosition(""), null);
  assert.equal(parseStoredPosition("not json"), null);
  assert.equal(parseStoredPosition('{"x":"120","y":340}'), null);
  assert.equal(parseStoredPosition('{"x":120}'), null);
});

test("parseMascotSettings uses safe defaults and keeps valid flags", () => {
  assert.deepEqual(parseMascotSettings(null), {
    hidden: false,
    muted: false,
    chatter: true,
    size: "medium",
  });
  assert.deepEqual(parseMascotSettings("bad"), {
    hidden: false,
    muted: false,
    chatter: true,
    size: "medium",
  });
  assert.deepEqual(parseMascotSettings('{"hidden":true,"muted":true,"chatter":false,"size":"large"}'), {
    hidden: true,
    muted: true,
    chatter: false,
    size: "large",
  });
  assert.deepEqual(parseMascotSettings('{"hidden":"yes","muted":1,"size":"huge"}'), {
    hidden: false,
    muted: false,
    chatter: true,
    size: "medium",
  });
});
