import type { Track } from "@/types/music";

export type YouTubeRegion = "Global" | "Bollywood & Indian" | "K-Pop" | "J-Pop" | "Hip-Hop & Phonk" | "Latin";
export type YouTubeSearchErrorCode = "MISSING_API_KEY" | "QUOTA_EXCEEDED" | "API_ERROR";

export class YouTubeSearchError extends Error {
  constructor(public readonly code: YouTubeSearchErrorCode, message: string) {
    super(message);
    this.name = "YouTubeSearchError";
  }
}

const namedHtmlEntities: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  ldquo: "\"",
  lt: "<",
  nbsp: " ",
  quot: "\"",
  rdquo: "\"",
  rsquo: "'",
};

export function decodeHtmlEntities(value: string) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, token: string) => {
    if (token.startsWith("#")) {
      const codePoint = token[1]?.toLowerCase() === "x" ? Number.parseInt(token.slice(2), 16) : Number.parseInt(token.slice(1), 10);
      if (Number.isInteger(codePoint) && codePoint > 0 && codePoint <= 0x10ffff) return String.fromCodePoint(codePoint);
    }
    return namedHtmlEntities[token.toLowerCase()] ?? entity;
  });
}

export interface YouTubeApiSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface CatalogItem {
  id: string;
  title: string;
  artist: string;
  region: YouTubeRegion;
  genre: string;
}

// These are stable official/label music uploads and work without a YouTube API key.
const catalog: CatalogItem[] = [
  { id: "4NRXx6U8ABQ", title: "Blinding Lights", artist: "The Weeknd", region: "Global", genre: "Pop" },
  { id: "TUVcZfQe-Kw", title: "Levitating", artist: "Dua Lipa", region: "Global", genre: "Pop" },
  { id: "DyDfgMOUjCI", title: "bad guy", artist: "Billie Eilish", region: "Global", genre: "Alt Pop" },
  { id: "JGwWNGJdvx8", title: "Shape of You", artist: "Ed Sheeran", region: "Global", genre: "Pop" },
  { id: "BddP6PYo2gs", title: "Kesariya", artist: "Pritam · Arijit Singh", region: "Bollywood & Indian", genre: "Bollywood" },
  { id: "gdZLi9oWNZg", title: "Dynamite", artist: "BTS", region: "K-Pop", genre: "K-Pop" },
  { id: "IHNzOHi8sJs", title: "DDU-DU DDU-DU", artist: "BLACKPINK", region: "K-Pop", genre: "K-Pop" },
  { id: "9bZkp7q19f0", title: "Gangnam Style", artist: "PSY", region: "K-Pop", genre: "K-Pop" },
  { id: "ZRtdQ81jPUQ", title: "アイドル", artist: "YOASOBI", region: "J-Pop", genre: "J-Pop" },
  { id: "SX_ViT4Ra7k", title: "Lemon", artist: "Kenshi Yonezu", region: "J-Pop", genre: "J-Pop" },
  { id: "xFYQQPAOz7Y", title: "Lose Yourself", artist: "Eminem", region: "Hip-Hop & Phonk", genre: "Hip-Hop" },
  { id: "tvTRZJ-4EyI", title: "HUMBLE.", artist: "Kendrick Lamar", region: "Hip-Hop & Phonk", genre: "Hip-Hop" },
  { id: "kJQP7kiw5Fk", title: "Despacito", artist: "Luis Fonsi · Daddy Yankee", region: "Latin", genre: "Latin" },
  { id: "pRpeEdMmmQ0", title: "Waka Waka", artist: "Shakira", region: "Latin", genre: "Latin" },
  { id: "Cr8K88UcO0s", title: "Tití Me Preguntó", artist: "Bad Bunny", region: "Latin", genre: "Latin" },
];

export const youtubeRegions: YouTubeRegion[] = ["Global", "Bollywood & Indian", "K-Pop", "J-Pop", "Hip-Hop & Phonk", "Latin"];

export function toYouTubeTrack(item: { id: string; title: string; artist: string; genre?: string; artworkUrl?: string }): Track {
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    artworkUrl: item.artworkUrl ?? `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
    duration: 0,
    genre: item.genre ?? "Music",
    playCount: 0,
    streamUrl: `https://www.youtube.com/watch?v=${item.id}`,
    source: "youtube",
  };
}

export function normalizeYouTubeSearchItem(item: YouTubeApiSearchItem): Track | null {
  const id = item.id?.videoId;
  if (!id) return null;
  const title = decodeHtmlEntities(item.snippet?.title?.replace(/<[^>]+>/g, "").trim() || "YouTube track");
  const artist = decodeHtmlEntities(item.snippet?.channelTitle?.trim() || "YouTube");
  const artworkUrl = item.snippet?.thumbnails?.high?.url ?? item.snippet?.thumbnails?.medium?.url ?? item.snippet?.thumbnails?.default?.url;
  return toYouTubeTrack({ id, title, artist, artworkUrl, genre: "YouTube Music" });
}

export async function searchYouTube(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const response = await fetch(`/api/youtube/search?q=${encodeURIComponent(trimmed)}`);
  let payload: { data?: Track[]; errorCode?: YouTubeSearchErrorCode; message?: string };
  try {
    payload = (await response.json()) as { data?: Track[]; errorCode?: YouTubeSearchErrorCode; message?: string };
  } catch {
    throw new YouTubeSearchError("API_ERROR", "YouTube search returned an unreadable response. Please try again.");
  }
  if (!response.ok || payload.errorCode) {
    throw new YouTubeSearchError(payload.errorCode ?? "API_ERROR", payload.message ?? "YouTube search is temporarily unavailable.");
  }
  return payload.data ?? [];
}

export function getGlobalHits(region: YouTubeRegion = "Global") {
  return catalog.filter((item) => item.region === region).map(toYouTubeTrack);
}

export function searchCuratedYouTube(query: string, region: YouTubeRegion = "Global") {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return getGlobalHits(region);
  return catalog
    .filter((item) => item.region === region && `${item.title} ${item.artist} ${item.genre}`.toLowerCase().includes(normalized))
    .map(toYouTubeTrack);
}

export function extractYouTubeVideoId(value: string) {
  const trimmed = value.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    const hostname = url.hostname.toLowerCase();
    if (hostname === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
    if (hostname === "youtube.com" || hostname.endsWith(".youtube.com")) {
      const fromQuery = url.searchParams.get("v");
      const fromPath = url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/i)?.[1];
      const id = fromQuery || fromPath;
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
  } catch {
    return null;
  }
  return null;
}

export async function getYouTubeOEmbed(videoId: string) {
  const response = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`);
  if (!response.ok) throw new Error("YouTube could not find that video.");
  const data = (await response.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
  return toYouTubeTrack({
    id: videoId,
    title: data.title || "YouTube drop",
    artist: data.author_name || "YouTube",
    genre: "YouTube",
  });
}
