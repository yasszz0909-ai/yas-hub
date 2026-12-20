# AnimeHub API Audit

**Tanggal:** 20 Desember 2026  
**Cakupan:** Semua REST API endpoint terkait AnimeHub

---

## Endpoint yang Ada

| Endpoint | Method | Status | Keterangan |
|----------|--------|--------|------------|
| `/api/anime-hub/catalog` | GET | ✅ Baru | Katalog anime dengan pagination, filter, sort, season |
| `/api/anime-hub/metadata` | GET | ✅ Baru | Detail anime (`action=detail`) dan search (`action=search`) |
| `/api/anime-hub/streaming` | GET | ✅ Baru | Status streaming + source per anime |
| `/api/anime-hub/library` | GET | ✅ Ada | Watchlist, favorites, history (perlu Supabase) |
| `/api/anime-hub/library` | POST | ✅ Ada | Mutasi watchlist/favorites/history (perlu Supabase + auth) |
| `/api/anime-hub/sync` | GET | ✅ Ada | Status konfigurasi sync (admin only) |
| `/api/anime-hub/sync` | POST | ✅ Ada | Jalankan sinkronisasi katalog (admin only, perlu YouTube API key) |

---

## Detail Endpoint Baru

### GET `/api/anime-hub/catalog`

Parameter query:
- `kind` — `trending` \| `popular` \| `recent` \| `ongoing` \| `season` \| `search` (default: `trending`)
- `page` — halaman (default: `1`)
- `perPage` — jumlah per halaman, max `100` (default: `24`)
- `sort` — `TRENDING_DESC` \| `POPULARITY_DESC` \| `START_DATE_DESC` (default: `TRENDING_DESC`)
- `season` — `WINTER` \| `SPRING` \| `SUMMER` \| `FALL`
- `year` — tahun rilis
- `query` — pencarian judul
- `genre` — filter genre
- `status` — `ongoing` \| `completed`

Response:
```json
{
  "items": [...],
  "page": 1,
  "hasNextPage": true,
  "source": "anilist",
  "kind": "trending",
  "filters": {}
}
```

Setiap item memiliki field tambahan `playable: boolean` yang menandai apakah anime tersebut memiliki sumber streaming terverifikasi.

### GET `/api/anime-hub/metadata`

Parameter query:
- `action=detail` + `id` + `provider` (default `anilist`)
- `action=search` + `query` + `page` + `perPage` + opsi filter

Response detail:
```json
{ "detail": { "id": 123, "title": "...", ... } }
```

Response search:
```json
{ "items": [...], "page": 1, "hasNextPage": true, "source": "anilist", "filters": {} }
```

### GET `/api/anime-hub/streaming`

Parameter query:
- `id` + `provider` (default `anilist`)

Response:
```json
{
  "animeId": 123,
  "provider": "anilist",
  "streamingStatus": "available",
  "streamingLabel": "Streaming Tersedia",
  "playable": true,
  "source": {
    "playlistId": "PL...",
    "channelName": "Muse Indonesia",
    "language": "id",
    "region": ["ID"],
    "embeddingStatus": "allowed",
    "licenseVerification": "verified",
    "verifiedAt": "2026-12-19T00:00:00.000Z"
  }
}
```

---

## Metadata Provider

| Provider | Tipe | Status | Keterangan |
|----------|------|--------|------------|
| AniList | GraphQL | ✅ Primary | Publik, no API key, TTL cache 8 jam |
| Jikan | REST | ✅ Fallback | Digunakan jika AniList gagal |
| Kitsu | REST (JSON:API) | ✅ Fallback | Digunakan jika AniList + Jikan gagal |

Cache: localStorage, TTL 6-12 jam (default 8 jam), deduplikasi in-flight request.

---

## Streaming Provider

| Provider | Status | Verifikasi | Keterangan |
|----------|--------|------------|------------|
| YouTube Official (Muse Indonesia) | Tersedia | 11 playlist verified via oEmbed | Hanya wilayah Indonesia |
| YouTube Official (Ani-One Indonesia) | PENDING_REVIEW | Belum diverifikasi | Ada di source-directory |
| YouTube Official (It's Anime by REMOW) | PENDING_REVIEW | Beberapa REGION_RESTRICTED | Ada di source-directory |
| Wajik | DISABLED | — | Scraper tidak resmi, tidak legal |
| Sanka API | DISABLED | — | Scraper tidak resmi, lisensi tidak jelas |
| Internet Archive | Tersedia | Domain publik / CC | Legal, via archive.org embed |

---

## Error Handling

- Semua endpoint mengembalikan `500` dengan `error` string saat kegagalan internal.
- Endpoint library mengembalikan `401` jika belum login, `503` jika skema Supabase belum tersedia.
- Endpoint sync mengembalikan `401` jika bukan admin, `503` jika YouTube API key tidak dikonfigurasi.
- Tidak ada data dummy atau palsu yang dikembalikan.