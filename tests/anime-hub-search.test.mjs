import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_RECENT_SEARCHES,
  RECENT_SEARCHES_KEY,
  addRecentSearch,
  buildSearchUrl,
  clearRecentSearches,
  filterRecentByQuery,
  getPopularSuggestions,
  highlightParts,
  normalizeSearchQuery,
  readQueryFromUrl,
  readRecentSearches,
} from "../src/mini-apps/anime-hub/utils/search.ts";

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}

class ThrowingStorage extends MemoryStorage {
  getItem() {
    throw new Error("blocked");
  }
  setItem() {
    throw new Error("blocked");
  }
  removeItem() {
    throw new Error("blocked");
  }
}

test("Search query normalization trims and collapses whitespace", () => {
  assert.equal(normalizeSearchQuery("  one   piece  "), "one piece");
  assert.equal(normalizeSearchQuery(""), "");
  assert.equal(normalizeSearchQuery("   "), "");
});

test("Recent searches keep newest first, dedupe case-insensitively, and cap at max", () => {
  const storage = new MemoryStorage();
  assert.deepEqual(readRecentSearches(storage), []);

  addRecentSearch("Naruto", storage);
  addRecentSearch("  one   piece ", storage);
  addRecentSearch("naruto", storage);
  assert.deepEqual(readRecentSearches(storage), ["naruto", "one piece"]);
  assert.equal(MAX_RECENT_SEARCHES, 5);

  for (const q of ["a", "b", "c", "d"]) addRecentSearch(q, storage);
  const recent = readRecentSearches(storage);
  assert.equal(recent.length, MAX_RECENT_SEARCHES);
  assert.equal(recent[0], "d");
  assert.equal(recent.includes("one piece"), false);
  assert.equal(recent[4], "naruto");

  // Empty query does not change the list.
  addRecentSearch("   ", storage);
  assert.deepEqual(readRecentSearches(storage), recent);

  clearRecentSearches(storage);
  assert.deepEqual(readRecentSearches(storage), []);
  assert.equal(storage.getItem(RECENT_SEARCHES_KEY), null);
});

test("Recent searches tolerate missing, broken, and locked storage", () => {
  assert.deepEqual(readRecentSearches(null), []);
  assert.equal(addRecentSearch("x", null).length, 0);

  const broken = new MemoryStorage();
  broken.setItem(RECENT_SEARCHES_KEY, "{not json");
  assert.deepEqual(readRecentSearches(broken), []);

  broken.setItem(RECENT_SEARCHES_KEY, JSON.stringify(["ok", 42, null, "", "  ok  ", "dua"]));
  assert.deepEqual(readRecentSearches(broken), ["ok", "dua"]);

  const throwing = new ThrowingStorage();
  assert.deepEqual(readRecentSearches(throwing), []);
  assert.deepEqual(addRecentSearch("x", throwing), []);
  clearRecentSearches(throwing);
});

test("Popular suggestions and recent filter match by prefix and substring", () => {
  assert.deepEqual(getPopularSuggestions("", 3), ["One Piece", "Naruto", "Attack on Titan"]);
  assert.deepEqual(getPopularSuggestions("one", 5), ["One Piece"]);
  assert.deepEqual(getPopularSuggestions("hero", 5), ["My Hero Academia"]);
  // Exact query is not suggested again.
  assert.deepEqual(getPopularSuggestions("naruto", 5), []);
  assert.deepEqual(getPopularSuggestions("zzz", 5), []);

  const recent = ["Naruto", "One Piece", "Naruto Shippuden"];
  assert.deepEqual(filterRecentByQuery(recent, "", 2), ["Naruto", "One Piece"]);
  assert.deepEqual(filterRecentByQuery(recent, "NARU", 5), ["Naruto", "Naruto Shippuden"]);
});

test("Highlight parts split text case-insensitively and escape regex characters", () => {
  assert.deepEqual(highlightParts("One Piece", "one"), [
    { text: "One", match: true },
    { text: " Piece", match: false },
  ]);
  assert.deepEqual(highlightParts("Naruto", ""), [{ text: "Naruto", match: false }]);
  assert.deepEqual(highlightParts("Naruto", "zzz"), [{ text: "Naruto", match: false }]);
  assert.deepEqual(highlightParts("a+b (test)", "+b ("), [
    { text: "a", match: false },
    { text: "+b (", match: true },
    { text: "test)", match: false },
  ]);
  // Repeated matches are all highlighted.
  assert.deepEqual(highlightParts("abab", "ab"), [
    { text: "ab", match: true },
    { text: "ab", match: true },
  ]);
  assert.deepEqual(highlightParts("", "abc"), [{ text: "", match: false }]);
});

test("URL helpers read and write the q parameter while keeping other params", () => {
  assert.equal(readQueryFromUrl("?view=explore&q=  one+piece "), "one piece");
  assert.equal(readQueryFromUrl(""), "");
  assert.equal(readQueryFromUrl("?view=explore"), "");

  assert.equal(
    buildSearchUrl("?view=explore&p=anilist", "  naruto ", "/apps/anime-hub"),
    "/apps/anime-hub?view=explore&p=anilist&q=naruto"
  );
  // Clearing the query removes q but keeps the rest.
  assert.equal(
    buildSearchUrl("?view=explore&p=anilist&q=naruto", "  ", "/apps/anime-hub"),
    "/apps/anime-hub?view=explore&p=anilist"
  );
  assert.equal(buildSearchUrl("", "one piece", "/apps/anime-hub"), "/apps/anime-hub?q=one+piece");
  assert.equal(buildSearchUrl("?q=naruto", "", "/apps/anime-hub"), "/apps/anime-hub");
});
