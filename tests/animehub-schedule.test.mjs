import test from "node:test";
import assert from "node:assert/strict";

import { buildSchedule, normalizeAiringTime, wibDayIndex } from "../src/lib/animehub/schedule.ts";

function anime(overrides) {
  return {
    id: "a1",
    title: "Judul Uji",
    posterUrl: null,
    publicationStatus: "PLAYABLE",
    sourceStatus: "ONGOING",
    airingDay: 0,
    airingTime: "19:00",
    airingStatus: "RELEASING",
    ...overrides,
  };
}

test("wibDayIndex: 0=Senin .. 6=Minggu, batas tengah malam WIB benar", () => {
  assert.equal(wibDayIndex(Date.parse("2026-12-31T04:24:41Z")), 3); // Kamis 11:24 WIB
  assert.equal(wibDayIndex(Date.parse("2026-12-31T16:59:59Z")), 3); // Kamis 23:59:59 WIB
  assert.equal(wibDayIndex(Date.parse("2026-12-31T17:00:00Z")), 4); // Jumat 00:00 WIB
  assert.equal(wibDayIndex(Date.parse("2027-01-03T17:00:00Z")), 0); // Senin 00:00 WIB
  assert.equal(wibDayIndex(Date.parse("2027-01-03T16:59:00Z")), 6); // Minggu 23:59 WIB
});

test("normalizeAiringTime menolak format tidak valid", () => {
  assert.equal(normalizeAiringTime("7:5"), null);
  assert.equal(normalizeAiringTime("24:00"), null);
  assert.equal(normalizeAiringTime("12:60"), null);
  assert.equal(normalizeAiringTime("19:05"), "19:05");
  assert.equal(normalizeAiringTime("7:05"), "07:05");
  assert.equal(normalizeAiringTime(null), null);
});

test("buildSchedule membuang anime tamat, tersembunyi, dan waktu tidak valid", () => {
  const items = [
    anime({ id: "ok", title: "Tayang", airingDay: 3, airingTime: "21:30" }),
    anime({ id: "done", title: "Tamat", sourceStatus: "COMPLETED" }),
    anime({ id: "hidden", title: "Sembunyi", publicationStatus: "HIDDEN" }),
    anime({ id: "bad-time", title: "Jam Rusak", airingDay: 3, airingTime: "99:99" }),
    anime({ id: "no-day", title: "Tanpa Hari", airingDay: null }),
    anime({ id: "old-status", title: "Sisa Lama", airingStatus: null }),
    anime({ id: "finished", title: "Sudah Tamat", airingStatus: "FINISHED" }),
    anime({ id: "upcoming", title: "Belum Tayang", airingStatus: "NOT_YET_RELEASED" }),
  ];
  const schedule = buildSchedule(items, Date.parse("2026-12-31T04:24:41Z"));
  const ids = schedule.days.flatMap((day) => day.items.map((item) => item.id));
  assert.deepEqual(ids, ["ok"]);
  assert.equal(schedule.today, 3);
  assert.equal(schedule.days.length, 7);
  assert.equal(schedule.days[0].label, "Senin");
  assert.equal(schedule.days[6].label, "Minggu");
});

test("buildSchedule mengurutkan item satu hari menurut jam lalu judul", () => {
  const items = [
    anime({ id: "c", title: "C", airingDay: 1, airingTime: "20:00" }),
    anime({ id: "b", title: "B", airingDay: 1, airingTime: "08:00" }),
    anime({ id: "a", title: "A", airingDay: 1, airingTime: "08:00" }),
    anime({ id: "z", title: "Z", airingDay: 1, airingTime: null }),
  ];
  const schedule = buildSchedule(items, Date.parse("2026-12-31T04:24:41Z"));
  assert.deepEqual(
    schedule.days[1].items.map((item) => item.id),
    ["a", "b", "c", "z"],
  );
});
