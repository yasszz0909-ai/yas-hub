import test from "node:test";
import assert from "node:assert/strict";

import { canPlay, VERIFIED_MATCH_SCORE } from "../src/lib/anime-stream/match-gate.ts";

test("canPlay menerima judul yang sama persis", () => {
  const d = canPlay({ queryTitle: "Naruto", sourceTitle: "Naruto" });
  assert.equal(d.allowed, true);
  assert.equal(d.score, 1);
  assert.equal(d.reason, "cocok");
});

test("canPlay menolak judul yang sangat berbeda", () => {
  const d = canPlay({ queryTitle: "Naruto", sourceTitle: "Bleach" });
  assert.equal(d.allowed, false);
  assert.equal(d.reason, "skor-rendah");
});

test("canPlay menolak beda jenis karya", () => {
  const cases = [
    ["Nezha: Zhi Mo Tong Jiang Shi", "nezha zhi mo tong jiang shi movie"],
    ["Kimetsu no Yaiba", "kimetsu no yaiba ova"],
    ["Bleach", "bleach special"],
  ];
  for (const [a, b] of cases) {
    const d = canPlay({ queryTitle: a, sourceTitle: b });
    assert.equal(d.allowed, false, `${a} vs ${b}`);
    assert.equal(d.reason, "jenis-berbeda", `${a} vs ${b} = ${d.reason}`);
  }
});

test("canPlay menolak beda musim", () => {
  const d = canPlay({ queryTitle: "Jujutsu Kaisen S1", sourceTitle: "Jujutsu Kaisen S2" });
  assert.equal(d.allowed, false);
  assert.equal(d.reason, "musim-berbeda");
});

test("canPlay menerima S1 bila sumber tidak menulis musim", () => {
  const d = canPlay({ queryTitle: "Jujutsu Kaisen S1", sourceTitle: "Jujutsu Kaisen" });
  assert.equal(d.allowed, true);
});

test("canPlay menolak judul kosong", () => {
  assert.equal(canPlay({ queryTitle: "", sourceTitle: "Naruto" }).reason, "judul-kosong");
  assert.equal(canPlay({ queryTitle: "Naruto", sourceTitle: "" }).allowed, false);
});

test("canPlay memakai ambang 0.9", () => {
  assert.equal(VERIFIED_MATCH_SCORE, 0.9);
});