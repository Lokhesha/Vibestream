import type { Track } from "@/types/music";

const DIRECTORY_URL = "https://api.audius.co";
const FALLBACK_HOST = "https://discoveryprovider.audius.co";
const APP_NAME = "VibeStream";

let cachedHost: string | null = null;
let hostPromise: Promise<string> | null = null;

async function fetchWithTimeout(input: string | URL, init: RequestInit = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function withAppName(path: string, params: Record<string, string> = {}) {
  const url = new URL(path, cachedHost ?? DIRECTORY_URL);
  url.searchParams.set("app_name", APP_NAME);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
}

async function isHealthy(host: string) {
  try {
    // Audius discovery nodes do not expose a stable health_check route. A tiny
    // trending request verifies both the node and the browser CORS path.
    const url = new URL("/v1/tracks/trending", host);
    url.searchParams.set("app_name", APP_NAME);
    url.searchParams.set("limit", "1");
    const response = await fetchWithTimeout(url, { cache: "no-store" });
    if (!response.ok) return false;
    const payload = (await response.json()) as { data?: unknown[] };
    return Array.isArray(payload.data);
  } catch {
    return false;
  }
}

/** Resolve once per browser session so every request uses a responsive discovery node. */
export async function resolveAudiusHost() {
  if (cachedHost) return cachedHost;
  if (hostPromise) return hostPromise;

  hostPromise = (async () => {
    if (await isHealthy(DIRECTORY_URL)) {
      cachedHost = DIRECTORY_URL;
      return DIRECTORY_URL;
    }

    if (await isHealthy(FALLBACK_HOST)) {
      cachedHost = FALLBACK_HOST;
      return FALLBACK_HOST;
    }

    throw new Error("Audius is not responding right now.");
  })();

  try {
    return await hostPromise;
  } finally {
    hostPromise = null;
  }
}

function firstString(...values: unknown[]) {
  return values.find((value): value is string => typeof value === "string" && value.length > 0) ?? "";
}

export function fallbackArtwork(seed: string, title = "VibeStream", artist = "Unknown artist") {
  const hue = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0) % 360;
  const safeTitle = title.replace(/[<&>"']/g, "").slice(0, 22);
  const safeArtist = artist.replace(/[<&>"']/g, "").slice(0, 26);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue},92%,58%)"/><stop offset="1" stop-color="hsl(${(hue + 100) % 360},86%,42%)"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="38"/></filter></defs><rect width="800" height="800" fill="#090b18"/><circle cx="620" cy="120" r="300" fill="url(#g)" opacity=".7" filter="url(#b)"/><circle cx="130" cy="670" r="260" fill="hsl(${(hue + 180) % 360},95%,60%)" opacity=".55" filter="url(#b)"/><rect x="68" y="68" width="664" height="664" rx="32" fill="#0b1022" fill-opacity=".42" stroke="#ffffff" stroke-opacity=".26"/><text x="82" y="590" fill="#fff" font-family="Arial,sans-serif" font-size="58" font-weight="700">${safeTitle}</text><text x="86" y="648" fill="#d7dcf5" font-family="Arial,sans-serif" font-size="25">${safeArtist}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function normalizeTrack(raw: Record<string, unknown>, host: string): Track | null {
  const id = firstString(raw.id, raw.track_id);
  if (!id) return null;

  const title = firstString(raw.title, raw.name) || "Untitled frequency";
  const user = raw.user as Record<string, unknown> | undefined;
  const artist = firstString(raw.artist, user?.name, user?.handle) || "Unknown artist";
  const artwork = raw.artwork as Record<string, unknown> | undefined;
  const artworkUrl = firstString(
    artwork?.["1000x1000"],
    artwork?.["480x480"],
    artwork?.["150x150"],
    raw.artwork_url,
  ) || fallbackArtwork(id, title, artist);
  const genre = firstString(raw.genre, raw.mood) || "Electronic";
  const duration = typeof raw.duration === "number" ? raw.duration : 0;
  const playCount = typeof raw.play_count === "number" ? raw.play_count : 0;

  return {
    id,
    title,
    artist,
    artworkUrl,
    duration,
    genre,
    playCount,
    streamUrl: `${host}/v1/tracks/${encodeURIComponent(id)}/stream?app_name=${APP_NAME}`,
    source: "audius",
  };
}

async function requestTracks(path: string, params: Record<string, string> = {}) {
  const host = await resolveAudiusHost();
  const url = withAppName(path, params);
  const response = await fetchWithTimeout(url, { next: { revalidate: 120 } }, 12000);
  if (!response.ok) throw new Error(`Audius request failed (${response.status}).`);
  const payload = (await response.json()) as { data?: Record<string, unknown>[] };
  return (payload.data ?? []).map((track) => normalizeTrack(track, host)).filter((track): track is Track => Boolean(track));
}

export async function getTrendingTracks(genre?: string) {
  return requestTracks("/v1/tracks/trending", {
    limit: "24",
    ...(genre && genre !== "All" ? { genre } : {}),
  });
}

export async function searchTracks(query: string) {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return [];
  return requestTracks("/v1/tracks/search", { query: trimmedQuery, limit: "24" });
}
