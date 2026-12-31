import test from "node:test";
import assert from "node:assert/strict";

import { decidePublication } from "../src/lib/animehub/publication.ts";

const base = {
  sourceStatus: "COMPLETED",
  title: "Judul Uji",
  posterUrl: "https://example.test/poster.jpg",
  synopsis: "Sinopsis uji.",
  type: "TV",
  totalEpisodes: 2,
};

function episode(number, verificationStatus = "VERIFIED", kind = "regular") {
  return { number, kind, verificationStatus };
}

test("coming soon hanya butuh judul dan poster", () => {
  const result = decidePublication({
    sourceStatus: "UPCOMING",
    title: "Belum Tayang",
    posterUrl: "https://example.test/poster.jpg",
    synopsis: null,
    type: null,
    totalEpisodes: null,
    year: new Date().getFullYear(),
    episodes: [],
  });
  assert.equal(result.status, "COMING_SOON");
});

test("judul lama yang salah ditandai UPCOMING tidak tampil sebagai coming soon", () => {
  const result = decidePublication({
    sourceStatus: "UPCOMING",
    title: "Anime Lama",
    posterUrl: "https://example.test/poster.jpg",
    synopsis: null,
    type: null,
    totalEpisodes: 12,
    year: new Date().getFullYear() - 3,
    episodes: [],
  });
  assert.equal(result.status, "HIDDEN");
});

test("upcoming dengan jadwal tayang di masa depan tetap coming soon", () => {
  const result = decidePublication({
    sourceStatus: "UPCOMING",
    title: "Belum Tayang",
    posterUrl: "https://example.test/poster.jpg",
    synopsis: null,
    type: null,
    totalEpisodes: null,
    year: null,
    airingAt: Date.now() + 7 * 24 * 3600 * 1000,
    episodes: [],
  });
  assert.equal(result.status, "COMING_SOON");
});

test("coming soon tanpa poster tetap disembunyikan", () => {
  const result = decidePublication({
    sourceStatus: "UPCOMING",
    title: "Belum Tayang",
    posterUrl: null,
    synopsis: null,
    type: null,
    totalEpisodes: null,
    episodes: [],
  });
  assert.equal(result.status, "HIDDEN");
});

test("judul lengkap dan semua episode terverifikasi menjadi playable", () => {
  const result = decidePublication({
    ...base,
    episodes: [episode(1), episode(2)],
  });
  assert.equal(result.status, "PLAYABLE");
});

test("episode yang belum terverifikasi menahan publikasi", () => {
  const result = decidePublication({
    ...base,
    episodes: [episode(1), episode(2, "PENDING")],
  });
  assert.equal(result.status, "HIDDEN");
  assert.match(result.reason, /belum lolos verifikasi/);
});

test("episode gagal menahan seluruh judul", () => {
  const result = decidePublication({
    ...base,
    episodes: [episode(1), episode(2, "FAILED")],
  });
  assert.equal(result.status, "HIDDEN");
});

test("nomor episode yang bolong menahan publikasi", () => {
  const result = decidePublication({
    ...base,
    totalEpisodes: 3,
    episodes: [episode(1), episode(3)],
  });
  assert.equal(result.status, "HIDDEN");
  assert.match(result.reason, /episode 2/);
});

test("completed harus sesuai total episode", () => {
  const result = decidePublication({
    ...base,
    totalEpisodes: 3,
    episodes: [episode(1), episode(2)],
  });
  assert.equal(result.status, "HIDDEN");
  assert.match(result.reason, /belum lengkap/);
});

test("ongoing boleh tanpa total episode tetapi tetap harus lengkap", () => {
  const result = decidePublication({
    ...base,
    sourceStatus: "ONGOING",
    totalEpisodes: null,
    episodes: [episode(1), episode(2)],
  });
  assert.equal(result.status, "PLAYABLE");
});

test("ongoing tanpa episode tidak boleh playable", () => {
  const result = decidePublication({
    ...base,
    sourceStatus: "ONGOING",
    totalEpisodes: null,
    episodes: [],
  });
  assert.equal(result.status, "HIDDEN");
});

test("episode special yang gagal tetap menahan publikasi", () => {
  const result = decidePublication({
    ...base,
    episodes: [episode(1), episode(2), episode(1, "FAILED", "special")],
  });
  assert.equal(result.status, "HIDDEN");
});

test("tipe yang kosong menahan publikasi", () => {
  const result = decidePublication({
    ...base,
    type: "",
    episodes: [episode(1), episode(2)],
  });
  assert.equal(result.status, "HIDDEN");
  assert.match(result.reason, /tipe/);
});

test("ongoing tanpa sinopsis tetap bisa tampil tanpa sinopsis karangan", () => {
  const result = decidePublication({
    ...base,
    sourceStatus: "ONGOING",
    synopsis: "",
    episodes: [episode(1), episode(2)],
  });
  assert.equal(result.status, "PLAYABLE");
});

test("completed tanpa sinopsis tetap bisa tampil", () => {
  const result = decidePublication({
    ...base,
    synopsis: "",
    episodes: [episode(1), episode(2)],
  });
  assert.equal(result.status, "PLAYABLE");
});

test("nomor episode duplikat ditolak", () => {
  const result = decidePublication({
    ...base,
    episodes: [episode(1), episode(1), episode(2)],
  });
  assert.equal(result.status, "HIDDEN");
  assert.match(result.reason, /duplikat/);
});
