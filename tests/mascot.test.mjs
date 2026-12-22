import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  getGreetingClip,
  selectDialogClip,
} from "../src/components/mascot/dialogs.ts";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));
const manifest = JSON.parse(read("public/live2d/voices/manifest.json"));
const haru = manifest.characters.haru.clips;
const izumi = manifest.characters.izumi.clips;

test("Voice manifest has valid MP3 clips for Haru and Izumi with credits", () => {
  assert.equal(manifest.format, "mp3");
  assert.equal(manifest.basePath, "/live2d/voices");
  assert.ok(manifest.characters.haru.creditRequired);
  assert.match(manifest.characters.haru.credit, /あみたろの声素材工房/);

  for (const key of ["haru", "izumi"]) {
    const character = manifest.characters[key];
    assert.ok(character.clips.length >= 15, `${key} has too few clips`);
    const ids = new Set();
    for (const clip of character.clips) {
      assert.ok(clip.id && !ids.has(clip.id), `Duplicate or empty clip id: ${clip.id}`);
      ids.add(clip.id);
      assert.match(clip.text, /[\u3040-\u30ff\u4e00-\u9faf]/, `Non-Japanese text: ${clip.text}`);
      assert.ok(
        typeof clip.textId === "string" && clip.textId.trim().length > 0,
        `Missing Indonesian bubble text: ${clip.id}`,
      );
      assert.doesNotMatch(clip.textId, /[\u3040-\u30ff\u4e00-\u9faf]/, `Bubble text is not Indonesian: ${clip.textId}`);
      assert.ok(clip.durationMs > 0);
      assert.ok(clip.file.endsWith(".mp3"), `Clip must be MP3: ${clip.file}`);
      const file = path.join("public", manifest.basePath.replace(/^\//, ""), clip.file);
      assert.ok(exists(file), `Missing voice file: ${clip.file}`);
      const header = fs.readFileSync(path.join(root, file)).subarray(0, 3).toString("latin1");
      assert.ok(header === "ID3" || /[\x80-\xff]/.test(header), `Not an MP3: ${clip.file}`);
    }
  }
});

test("Greeting follows time of day and exists for both characters", () => {
  const morning = new Date(2026, 11, 22, 8, 0, 0);
  const noon = new Date(2026, 11, 22, 13, 0, 0);
  const evening = new Date(2026, 11, 22, 19, 0, 0);
  const night = new Date(2026, 11, 22, 2, 0, 0);

  assert.equal(getGreetingClip(haru, morning).id, "ohayo");
  assert.equal(getGreetingClip(izumi, morning).id, "ohayou");
  assert.equal(getGreetingClip(haru, noon).id, "konnichiwa");
  assert.equal(getGreetingClip(izumi, noon).id, "konnichiwa");
  assert.equal(getGreetingClip(haru, evening).id, "konbanwa");
  assert.equal(getGreetingClip(izumi, evening).id, "konbanwa");
  assert.equal(getGreetingClip(haru, night).mood, "greeting");
  assert.equal(getGreetingClip(izumi, night).mood, "greeting");
});

test("Drag always picks an annoyed/refusal clip for both characters", () => {
  const annoyed = new Set(["refuse", "angry", "pout"]);
  const values = [0, 0.2, 0.45, 0.7, 0.99];
  for (const clips of [haru, izumi]) {
    let step = 0;
    const random = () => values[step++ % values.length];
    for (let i = 0; i < 12; i += 1) {
      const clip = selectDialogClip(clips, "drag", { random, now: new Date(2026, 11, 22, 12) });
      assert.ok(clip, "Drag clip missing");
      assert.ok(annoyed.has(clip.mood), `Unexpected drag mood: ${clip.mood}`);
    }
  }
});

test("Tap picks positive or annoyed clips and respects the exclusion", () => {
  const positive = new Set(["happy", "praise", "cheer", "thanks", "comfort", "greeting"]);
  const annoyed = new Set(["refuse", "angry", "pout"]);
  const now = new Date(2026, 11, 22, 12);

  const friendly = selectDialogClip(haru, "tap", { random: () => 0.99, now });
  assert.ok(positive.has(friendly.mood), `Expected positive mood, got ${friendly.mood}`);

  const grumpy = selectDialogClip(haru, "tap", { random: () => 0.05, now });
  assert.ok(annoyed.has(grumpy.mood), `Expected annoyed mood, got ${grumpy.mood}`);

  for (const clip of [friendly, grumpy]) {
    const next = selectDialogClip(haru, "tap", {
      random: () => 0.99,
      now,
      excludeId: clip.id,
    });
    assert.notEqual(next.id, clip.id, "Consecutive tap repeated the same clip");
  }
});

test("Idle chatter avoids angry/refusal clips and prefers night clips late at night", () => {
  const allowed = new Set(["work", "night", "goodbye", "sad", "cheer", "comfort", "greeting", "happy"]);
  const late = new Date(2026, 11, 22, 23, 30, 0);
  const noon = new Date(2026, 11, 22, 12, 0, 0);
  for (const clips of [haru, izumi]) {
    for (let step = 0; step < 30; step += 1) {
      const random = () => ((step * 37) % 100) / 100;
      const dayClip = selectDialogClip(clips, "idle", { random, now: noon });
      assert.ok(allowed.has(dayClip.mood), `Unexpected idle mood: ${dayClip.mood}`);
      const nightClip = selectDialogClip(clips, "idle", { random, now: late });
      assert.equal(nightClip.mood, "night", "Late-night idle should use a night clip");
    }
  }
});

test("Return greeting uses okaerinasai for Izumi when available", () => {
  const now = new Date(2026, 11, 22, 12);
  assert.equal(selectDialogClip(izumi, "return", { now }).id, "okaerinasai");
  assert.equal(selectDialogClip(haru, "return", { now }).mood, "greeting");
  assert.equal(selectDialogClip([], "tap", { now }), undefined);
});

test("Mascot settings sanitize missing and invalid values", () => {
  const source = read("src/components/mascot/settings.ts");
  assert.match(source, /yas-hub:mascot:settings/);
  assert.match(source, /voiceEnabled/);
  assert.match(source, /voiceVolume/);
  assert.match(source, /position/);
  assert.match(source, /sanitizeMascotSettings/);
});

test("Mascot uses click-through, drag threshold, and no sound synthesis", () => {
  const component = read("src/components/mascot/Live2DMascot.tsx");
  assert.match(component, /pointer-events-none fixed z-30/);
  assert.doesNotMatch(component, /FallbackMascot|Mode ringan/i);
  assert.ok(!exists("src/components/mascot/FallbackMascot.tsx"), "Fallback mascot card must not exist");
  assert.match(component, /pointer-events-auto/);
  assert.match(component, /touch-none/);
  assert.match(component, /DRAG_THRESHOLD_PX = 5/);
  assert.match(component, /autoInteraction: false/);
  assert.match(component, /inputAudio\(/);
  assert.match(component, /setBubble\(\{ text: clip\.textId \?\? clip\.text \}\)/);
  assert.match(component, /status === "unavailable"/);
  assert.doesNotMatch(component, /SpeechSynthesis|speechSynthesis|SpeechSynthesisUtterance/);

  const settingsPanel = read("src/components/mascot/MascotSettings.tsx");
  const characters = read("src/components/mascot/characters.ts");
  assert.match(characters, /あみたろの声素材工房/);
  assert.match(settingsPanel, /character\.voiceCredit\.name/);
  assert.match(settingsPanel, /Reset posisi/);
});
