import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));

test("Mascot: shared types and base files exist", () => {
  assert.equal(exists("src/components/mascot/types.ts"), true);
  assert.equal(exists("src/components/mascot/utils.ts"), true);
  assert.equal(exists("src/components/mascot/MascotBase.tsx"), true);
  assert.equal(exists("src/components/mascot/index.ts"), true);
});

test("Mascot: Hiyori implementation files exist", () => {
  for (const f of [
    "src/components/mascot/HiyoriMascot.tsx",
    "src/components/mascot/HiyoriVoice.ts",
    "src/components/mascot/HiyoriDialogs.ts",
    "src/components/mascot/HiyoriAffinity.ts",
    "src/components/mascot/HiyoriSettings.tsx",
  ]) {
    assert.equal(exists(f), true, `${f} must exist`);
  }
});

test("Mascot: no TTS / Voicevox imports in mascot source", () => {
  const files = [
    "src/components/mascot/HiyoriMascot.tsx",
    "src/components/mascot/HiyoriVoice.ts",
    "src/components/mascot/HiyoriDialogs.ts",
    "src/components/mascot/HiyoriAffinity.ts",
  ];
  for (const f of files) {
    const c = read(f);
    assert.doesNotMatch(c, /speechSynthesis/i, `${f} must not use speechSynthesis`);
    assert.doesNotMatch(c, /VoicevoxClient|voicevoxClient/i, `${f} must not import Voicevox`);
    assert.doesNotMatch(c, /ElevenLabs|OpenAI/i, `${f} must not use AI TTS`);
  }
});

test("Mascot: HiyoriVoice exports pre-recorded MP3 player (no TTS)", () => {
  const c = read("src/components/mascot/HiyoriVoice.ts");
  assert.match(c, /VOICE_MANIFEST/);
  assert.match(c, /\.mp3/);
  assert.doesNotMatch(c, /speechSynthesis/i);
});

test("Mascot: model assets present at live2d path", () => {
  assert.equal(exists("public/models/live2d/hiyori/Hiyori.model3.json"), true);
  assert.equal(exists("public/models/live2d/hiyori/Hiyori.moc3"), true);
  assert.equal(exists("public/models/live2d/hiyori/Hiyori.physics3.json"), true);
  assert.equal(exists("public/models/live2d/hiyori/Hiyori.2048/texture_00.png"), true);
});

test("Mascot: widget assets present", () => {
  assert.equal(exists("public/live2d-widget/waifu-tips.js"), true);
  assert.equal(exists("public/live2d-widget/live2d.min.js"), true);
  assert.equal(exists("public/live2d-widget/waifu.css"), true);
});

test("Mascot: MascotSettings backward-compat alias exists", () => {
  const c = read("src/components/mascot/MascotSettings.tsx");
  assert.match(c, /HiyoriSettingsPanel/);
});

test("Mascot: index exports HiyoriSettingsPanel and shared types", () => {
  const c = read("src/components/mascot/index.ts");
  assert.match(c, /HiyoriSettingsPanel/);
  assert.match(c, /export \* from "\.\/types"/);
  assert.match(c, /useMascotBase/);
});
