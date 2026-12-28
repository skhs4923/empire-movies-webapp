# Empire Movies Web

Cinematic, 100% legitimate, **zero-API-key** public-domain & Creative Commons movie streaming web app (companion to `skhs4923/empire-movies` Android).

## Content & Metadata Sources
- **Internet Archive (`archive.org`):** Primary playable catalog via Advanced Search & Metadata APIs (H.264 `.mp4` preferred, `.webm`/`.ogv` fallback, SRT/VTT subtitles).
- **Wikimedia Commons:** Additional open-license films, shorts, and historical footage via MediaWiki API.
- **Wikipedia & Wikidata (no key):** Rich plot summaries, directors, cast, release dates, runtimes, genres, and free-license imagery.
- **TVmaze (no key, optional future mode):** Ready for series/episode discovery later.
- **OMDb (100% optional):** When `OMDB_API_KEY` is set server-side, enriches movie details with IMDb / Rotten Tomatoes ratings and poster fallbacks. Everything works cleanly with zero keys.

## Setup
```bash
npm install
npm run dev            # http://localhost:3000
npm run lint           # TypeScript type-check
npm run build          # Production Vite build -> dist/
```

## Vercel Deployment
`vercel.json` builds `dist/`, rewrites `/api/(.*)` -> `/api/index`, and serves `/index.html` for SPA routes. Optionally set `OMDB_API_KEY` under **Vercel Project Settings -> Environment Variables**.

## Firebase Sync
Configured for project **`empire-movies-4923`** (`(default)` Firestore). Strict default-deny rules live in `firestore.rules` (owner-only reads, `email_verified == true` writes, schema/size validation).
