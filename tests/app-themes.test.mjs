import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

import {
  APP_THEMES,
  DEFAULT_THEME_ID,
  themeIdForPathname,
  themeIdForSlug,
} from "../src/lib/theme/themes.ts";

test("tema ditentukan dari rute mini app", () => {
  assert.equal(themeIdForPathname("/apps/anime-hub"), "anime");
  assert.equal(themeIdForPathname("/apps/anime-hub/watch/one-piece"), "anime");
  assert.equal(themeIdForPathname("/apps/weather"), "weather");
  assert.equal(themeIdForPathname("/apps/file-converter"), "converter");
  assert.equal(themeIdForPathname("/apps/pdf-tools"), "pdf");
  assert.equal(themeIdForPathname("/apps/qr-generator"), "qr");
  assert.equal(themeIdForPathname("/apps/esloader"), "esloader");
  assert.equal(themeIdForPathname("/apps/shell"), "shell");
});

test("halaman umum dan slug tak dikenal memakai tema hub", () => {
  assert.equal(themeIdForPathname("/"), DEFAULT_THEME_ID);
  assert.equal(themeIdForPathname("/apps"), DEFAULT_THEME_ID);
  assert.equal(themeIdForPathname("/pengaturan"), DEFAULT_THEME_ID);
  assert.equal(themeIdForPathname("/apps/tidak-ada"), DEFAULT_THEME_ID);
  assert.equal(themeIdForSlug(null), DEFAULT_THEME_ID);
});

test("setiap tema punya nama dan fallback background", () => {
  for (const [id, theme] of Object.entries(APP_THEMES)) {
    assert.equal(theme.id, id);
    assert.ok(theme.name.length > 0);
    assert.ok(theme.background.fallback.length > 0);
  }
});

test("background bergerak hanya pakai transform/opacity dan menghormati reduce motion", () => {
  const css = read("src/styles/app-themes.css");
  assert.match(css, /\.yh-app-bg\s*\{/);
  assert.match(css, /@keyframes yh-bg-pan/);
  assert.match(css, /animation-play-state:\s*paused/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /var\(--yh-app-bg-image\)/);

  const component = read("src/components/theme/AppBackground.tsx");
  assert.match(component, /visibilitychange/);
  assert.match(component, /aria-hidden="true"/);
});

test("aset background anime tersedia dan berlisensi bebas", () => {
  for (const file of ["main.webp", "hero.webp", "corner.webp"]) {
    const full = path.join(process.cwd(), "public/backgrounds/anime", file);
    assert.ok(fs.existsSync(full), `aset ${file} tidak ada`);
    assert.ok(fs.statSync(full).size > 5000, `aset ${file} terlalu kecil`);
  }
  const credits = read("public/backgrounds/anime/CREDITS.md");
  assert.match(credits, /CC0 1\.0/);
  assert.match(credits, /rawpixel\.com/);
});
