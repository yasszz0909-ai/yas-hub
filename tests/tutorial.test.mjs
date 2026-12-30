import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  INTRO_TOUR_ID,
  TOURS,
  TOUR_STORAGE_KEY,
  tourIdForSlug,
} from "../src/lib/tutorial/tours.ts";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(process.cwd(), rel));

test("tur tutorial tersedia untuk pengenalan dan tiap mini app", () => {
  assert.ok(TOURS[INTRO_TOUR_ID].steps.length >= 3);
  for (const slug of ["anime-hub", "esloader", "file-converter", "pdf-tools", "qr-generator", "weather", "shell"]) {
    assert.equal(tourIdForSlug(slug), slug, `Tur untuk ${slug} tidak ada`);
    assert.ok(TOURS[slug].steps.every((step) => step.title && step.body));
  }
  assert.equal(tourIdForSlug("tidak-ada"), null);
  assert.equal(tourIdForSlug(null), null);
});

test("tutorial overlay mendukung keyboard, focus trap, dan aria", () => {
  const overlay = read("src/components/tutorial/TourOverlay.tsx");
  assert.match(overlay, /role="dialog"/);
  assert.match(overlay, /aria-modal="true"/);
  assert.match(overlay, /aria-labelledby="tour-step-title"/);
  assert.match(overlay, /event\.key === "Escape"/);
  assert.match(overlay, /event\.key === "ArrowRight"/);
  assert.match(overlay, /event\.key === "ArrowLeft"/);
  assert.match(overlay, /trapFocus/);
  assert.match(overlay, /data-tour/);
});

test("tur pengenalan otomatis hanya sekali lewat penyimpanan lokal", () => {
  const provider = read("src/components/tutorial/TutorialProvider.tsx");
  assert.match(provider, /TOUR_STORAGE_KEY/);
  assert.match(provider, /readIntroSeen\(\)/);
  assert.match(provider, /writeIntroSeen\(\)/);
  assert.match(provider, /setTourId\(INTRO_TOUR_ID\)/);

  assert.equal(TOUR_STORAGE_KEY, "yas-hub:tutorial:v2");
});

test("tombol panduan terpasang di halaman mini app, bukan tur lama", () => {
  const appPage = read("src/app/apps/[slug]/page.tsx");
  assert.match(appPage, /MiniAppHelpButton/);
  const watchPage = read("src/app/apps/anime-hub/watch/[slug]/page.tsx");
  assert.match(watchPage, /MiniAppHelpButton/);

  assert.equal(exists("src/components/onboarding/WelcomeTour.tsx"), false);
  const shell = read("src/components/dashboard/DashboardClientShell.tsx");
  assert.doesNotMatch(shell, /WelcomeTour/);
});

test("Pengaturan bisa memutar ulang tur pengenalan dan tur mini app", () => {
  const page = read("src/app/pengaturan/page.tsx");
  assert.match(page, /TourReplayButton/);
  assert.match(page, /TourList/);
  const list = read("src/components/tutorial/TourList.tsx");
  assert.match(list, /useTutorial/);
  assert.match(list, /start\(tour\.id\)/);
});
