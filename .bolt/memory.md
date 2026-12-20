# Project memory

## Product intent & audience

- AnimeHub: Next.js mini-app catalog for discovering and watching anime from public, legal sources (primarily official YouTube channels like Muse Indonesia).
- Two catalogs: **Source Directory** (all discovered public playlists incl. unverified/unavailable) vs **Playable Catalog** (only fully verified, playable titles; no Watch button for metadata-only entries).
- Goal is maximal catalog completeness from public sources, not arbitrary target counts.
- Part of a larger MiniApp Registry (must not be changed beyond integration needs); uses Supabase, Google OAuth, Auth/RLS — all off-limits.

## Brand personality & voice

- Honest, audit-driven, no fabricated data: never claim API/streaming success without real test evidence; label untested items `NOT_TESTED`.
- User communicates in Indonesian.

## Visual design & UX direction

- Catalog sections: Explore, Trending, Popular, Ongoing, Completed, Recently Added, Search; genre/year/status filters; detail, episode list, watch pages.
- Show verification badges distinguishing "Streaming Tersedia" vs "Menunggu Verifikasi" per card/detail.
- Never render Watch button for titles failing verification; no dummy data to cover API failures; categories only shown when data exists.
- Handle empty/error states on all pages; responsive YouTube iframe with player loading state.

## Decisions, constraints & rationale

- Root cause of "only 11 titles": hardcoded 11-entry manual catalog (oEmbed-verified Muse Indonesia playlists); Explore queried metadata only for those IDs; no auto-discovery.
- Episode list bug confirmed: episodes populated only from player's `getPlaylist()` event; iframe failure empties the list. Fix: fetch playlist videos independently of playback; use `Video ke-N` label when titles missing.
- Metadata: AniList primary, Jikan fallback, Kitsu adapter exists but needs wiring as third fallback; metadata cache TTL 8h (keep). Never fabricate data on provider failure.
- Streaming providers Wajik and Sanka audited as scrapers of unofficial sites — kept as adapters but disabled/documented, not legal sources. MIT license of Sanka API code ≠ content distribution rights.
- YouTube Data API key required for sync; adapter should read key from server-only secrets, run in degraded mode without it, never hardcode keys.
- Sync system: paginated (channels/playlists/playlistItems), dedupe by playlist/video ID, per-channel error history, sync history, statuses `pending|verified|unavailable|restricted|failed`, no data deletion on API failure, idempotent updates to `source-directory.json`.
- Verification statuses (never conflate): `CHANNEL_VERIFIED`, `PLAYLIST_VERIFIED`, `VIDEO_LIST_VERIFIED`, `METADATA_VERIFIED`, `REGION_VERIFIED`, `EMBEDDING_VERIFIED`, `PLAYBACK_VERIFIED`, `LICENSE_VERIFIED`. HTTP 200 ≠ playable.
- Streaming rules: no scrapers, no region/age/embedding bypass, no re-hosting, only clearly-licensed sources.
- Hard constraints: no SQL/migrations execution (proposals only, separately), no changes to OAuth/Auth/RLS/Supabase security, no deploy/commit/push, no env var changes without approval, no removing existing features, no replacing AniList without approval. Work in stages with checkpoints.
- Audit found metadata service already solid (dedupe, 8h cache, error handling); Wajik/Sanka adapters exist but disabled.

## Open questions & assumptions

- Region/embedding/playback verification pending real tests from Indonesia; currently `not_tested`.
- YouTube Data API key availability — sync blocked until user configures it server-side.
- Whether Sanka API can ever be enabled as provider (pending full audit of service, CORS, licensing, distribution rights).
- Kitsu integration scope (lists/search only vs full fallback chain).
- If sync history needs Supabase storage: migration SQL to be proposed separately, awaiting approval.