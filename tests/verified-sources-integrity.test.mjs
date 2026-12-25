import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  parseVerifiedSourceEntries,
  validateVerifiedSourceText,
} from "../scripts/validate-verified-sources.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceText = readFileSync(
  join(root, "src", "lib", "anime-stream", "verified-sources.ts"),
  "utf8"
);

test("peta sumber terverifikasi tidak punya URL bentrok tanpa penanda shared", () => {
  assert.deepEqual(validateVerifiedSourceText(sourceText), []);
});

test("peta sumber terverifikasi terbaca dan berisi entri", () => {
  const entries = parseVerifiedSourceEntries(sourceText);
  assert.ok(entries.length > 1000, "jumlah entri terlalu sedikit");
  for (const entry of entries) {
    assert.ok(Number.isInteger(entry.id) && entry.id > 0);
    assert.equal(entry.value.split("|").length >= 3, true);
  }
});

test("validator menolak dua ID yang memakai satu URL tanpa penanda", () => {
  const text = [
    "export const VERIFIED_SOURCE_MAP: Record<number, string> = {",
    '  1: "O|https://contoh.test/anime/a-sub-indo|judul a",',
    '  2: "O|https://contoh.test/anime/a-sub-indo|judul a",',
    "};",
  ].join("\n");
  const problems = validateVerifiedSourceText(text);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /URL dipakai 2 ID tanpa penanda shared/);
});

test("validator menerima URL bersama bila semua entri bertanda shared", () => {
  const text = [
    '  1: "O|https://contoh.test/anime/a|judul a|shared",',
    '  2: "O|https://contoh.test/anime/a|judul b|shared",',
  ].join("\n");
  assert.deepEqual(validateVerifiedSourceText(text), []);
});
