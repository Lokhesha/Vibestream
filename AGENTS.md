# AGENTS.md — VibeStream Engineering Rules

## Project Overview
VibeStream is a Gen-Z, Liquid Neon & Adaptive Glass music streaming web app (PWA-ready) built with a Dual-Engine audio architecture:
- Sprint 1: Audius public API (320 kbps direct streams + live visualizer).
- Sprint 2: YouTube IFrame Player dual-engine mode plus Web Audio Vibe FX Studio.

## Tech Stack
- Framework: Next.js (App Router, TypeScript, `src/` directory)
- Styling: Tailwind CSS (dark mode default, custom CSS variables for adaptive neon colors)
- Animations & Icons: `framer-motion` and `lucide-react`
- State Management: `zustand` for global audio playback, queue, and dynamic theme state

## Architecture Rules
- Keep music providers isolated under `src/lib/engines/` (e.g., `audius.ts`).
- Keep the YouTube provider isolated in `src/lib/engines/youtube.ts`; YouTube tracks use the same `Track` interface with `source: 'youtube'`.
- Define a unified `Track` type in `src/types/music.ts` with `source: 'audius' | 'youtube'` so Sprint 2 plugs in cleanly.
- Keep UI components modular inside `src/components/` (`layout/`, `player/`, `cards/`, `visualizer/`).
- Mobile-first responsive design: works cleanly on both desktop widescreens and mobile viewports.
- Tailwind CSS v4 is compiled through `postcss.config.mjs` with `@tailwindcss/postcss`; keep `src/app/globals.css` imported once by `src/app/layout.tsx` and use `@import "tailwindcss"`.

## Critical Technical Guardrails
- Set `images: { unoptimized: true }` in `next.config.*` because Audius serves artwork from decentralized nodes with varying hostnames.
- All Audius API requests must include `app_name=VibeStream`. Resolve a healthy host from `https://api.audius.co` with a fallback to `https://discoveryprovider.audius.co`.
- Audio playback is priority #1. Always set `crossOrigin="anonymous"` on `<audio>`, and if Web Audio API `AnalyserNode` fails due to CORS on any node, gracefully fall back to a smooth simulated visualizer without muting or breaking playback.
- Extract dominant accent colors from track artwork using an offscreen canvas, with a deterministic vibrant neon fallback palette if image CORS blocks pixel reading.
- Never commit secrets or API keys.

## Sprint 2 Audio and YouTube Rules
- Audius stream URLs are routed through the strict `/api/audio-proxy` route, which only accepts HTTPS Audius discovery/content hosts, forwards `Range` headers, and returns CORS headers. Keep the direct stream URL as a fallback if the proxy fails.
- `src/lib/audio/fxEngine.ts` owns the single Web Audio graph attached to the persistent `<audio>` element: bass shelf, procedural stereo reverb, compressor, and analyser. Do not create a second `MediaElementSource` for the visualizer.
- Vibe FX presets control Audius playback. `playbackRate` also controls the YouTube IFrame player, while bass and reverb are disabled for YouTube tracks.
- `YouTubeMiniPlayer` is the only YouTube IFrame API surface. Starting a YouTube track pauses the Audius element; starting an Audius track pauses YouTube. Never run both engines at once.
- `YOUTUBE_API_KEY` is optional and server-only. Curated Global Hits and YouTube oEmbed link loading must work without a key. Never expose the key to client code.
- `playerStore` owns `recentlyPlayed`, hydrated client-side from localStorage key `vibestream_recently_played`; history is deduplicated by `source:id`, capped at 50 items, and must never block playback if storage is unavailable.
- `src/store/libraryStore.ts` owns the local-first liked tracks and custom playlists, hydrated client-side from `vibestream_liked_tracks` and `vibestream_playlists`; keep it separate from playback state for future Supabase synchronization and deduplicate every library collection by `source:id`.
- `LikedSongsView`, `PlaylistsView`, and the shell-level `AddToPlaylistModal` are the library UI surfaces. Library actions must remain available for both Audius and YouTube tracks and route playback through `playerStore`.
- `src/lib/supabase/client.ts` is an optional, browser-safe Supabase client. Missing `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` must leave guest local mode working without crashes.
- `src/store/authStore.ts` owns email/password auth and the shell subscribes to Supabase auth changes once. `AuthModal` and `AccountPill` are the only auth UI surfaces; never expose service-role credentials.
- `src/lib/supabase/librarySync.ts` performs optimistic cloud sync and first-login migration for `libraryStore`; `supabase/schema.sql` documents the RLS-protected `liked_tracks`, `playlists`, and `playlist_tracks` tables.
- Authentication is mandatory at the app boundary: `AuthGate` waits for `isAuthInitialized`, shows `LoginScreen` for unauthenticated visitors, and mounts the music shell only for an authenticated user. Keep the audio controller, YouTube mini-player, sidebar, dock, and library views out of the logged-out branch.
- Discover is the unified music workspace: its submit-only search bar queries Audius and YouTube together, so there is no separate Global Hits navigation tab. Keep the YouTube mini-player and dual-engine handoff unchanged.

## Sprint 4 PWA and Sharing Rules
- `src/app/manifest.ts`, `public/icons/`, `public/sw.js`, and `src/components/pwa/PwaRegistrar.tsx` provide the installable PWA shell. The service worker may cache only same-origin static scripts, styles, and fonts.
- Never cache or intercept `/api/*`, Supabase, YouTube, Audius artwork, or audio/video streams in `public/sw.js`; authentication, search, artwork, and playback must remain network-first.
- `src/components/pwa/InstallAppButton.tsx` owns native Android/Chromium install prompts and the iOS Safari Add to Home Screen guidance. It must stay hidden in standalone mode.
- `/api/image-proxy` is a strict artwork-only proxy. Validate HTTPS artwork hosts, reject private/localhost targets, refuse redirects, and return CORS headers for canvas exports.
- `src/components/player/ShareStoryModal.tsx` renders a 1080×1920 canvas story card from the active track, adaptive theme colors, cover artwork, and FX state. Use the artwork proxy and a deterministic fallback graphic so PNG download/share never blocks playback.

## Verification Before Finishing
- Run `npm run build` (or `npx tsc --noEmit`) after changes and fix all TypeScript, import, or build errors before concluding.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
