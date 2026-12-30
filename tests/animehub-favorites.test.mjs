import test from "node:test";
import assert from "node:assert/strict";

import {
  ANIME_FAVORITES_KEY,
  isAnimeFavorite,
  readAnimeFavorites,
  removeAnimeFavorite,
  toggleAnimeFavorite,
} from "../src/lib/animehub/favorites.ts";

function makeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear(),
  };
}

function withWindow(storage) {
  globalThis.window = { localStorage: storage };
}

test("favorit anime: tanpa window mengembalikan daftar kosong", () => {
  delete globalThis.window;
  assert.deepEqual(readAnimeFavorites(), []);
});

test("favorit anime: toggle menambah lalu menghapus", () => {
  const storage = makeStorage();
  withWindow(storage);

  const entry = { slug: "one-piece", title: "One Piece", posterUrl: "/anime/poster" };

  assert.equal(toggleAnimeFavorite(entry), true);
  assert.equal(isAnimeFavorite("one-piece"), true);
  assert.equal(readAnimeFavorites().length, 1);
  assert.equal(readAnimeFavorites()[0].slug, "one-piece");
  assert.equal(typeof readAnimeFavorites()[0].addedAt, "number");

  assert.equal(toggleAnimeFavorite(entry), false);
  assert.equal(isAnimeFavorite("one-piece"), false);
  assert.deepEqual(readAnimeFavorites(), []);
});

test("favorit anime: entri rusak diabaikan", () => {
  const storage = makeStorage();
  withWindow(storage);
  storage.setItem(
    ANIME_FAVORITES_KEY,
    JSON.stringify([{ slug: "", title: "x" }, { slug: "valid", title: "Valid", addedAt: 5 }, "bukan objek"]),
  );

  const entries = readAnimeFavorites();
  assert.equal(entries.length, 1);
  assert.equal(entries[0].slug, "valid");
});

test("favorit anime: hapus tidak mengubah entri lain", () => {
  const storage = makeStorage();
  withWindow(storage);
  toggleAnimeFavorite({ slug: "a", title: "A", posterUrl: null });
  toggleAnimeFavorite({ slug: "b", title: "B", posterUrl: null });

  removeAnimeFavorite("a");
  assert.deepEqual(
    readAnimeFavorites().map((item) => item.slug),
    ["b"],
  );
});
