import { NextRequest, NextResponse } from "next/server";
import { normalizeYouTubeSearchItem } from "@/lib/engines/youtube";
import type { Track } from "@/types/music";

const CACHE_TTL_MS = 20 * 60 * 1000;
const searchCache = new Map<string, { data: Track[]; expiresAt: number }>();

function errorResponse(errorCode: "MISSING_API_KEY" | "QUOTA_EXCEEDED" | "API_ERROR", message: string, status: number) {
  return NextResponse.json({ data: [], errorCode, message }, { status });
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!query) return NextResponse.json({ data: [] });
  if (!apiKey) return errorResponse("MISSING_API_KEY", "Add YOUTUBE_API_KEY to .env.local and restart the server to search YouTube.", 503);

  const cacheKey = query.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return NextResponse.json({ data: cached.data, cached: true });
  if (cached) searchCache.delete(cacheKey);

  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("q", cacheKey);
  url.searchParams.set("type", "video");
  url.searchParams.set("videoCategoryId", "10");
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("maxResults", "12");
  url.searchParams.set("key", apiKey);

  try {
    const response = await fetch(url, { cache: "no-store" });
    const payload = (await response.json()) as {
      items?: Array<Parameters<typeof normalizeYouTubeSearchItem>[0]>;
      error?: { message?: string; errors?: Array<{ reason?: string }> };
    };
    const apiMessage = payload.error?.message;
    const quotaExceeded = payload.error?.errors?.some((item) => item.reason?.toLowerCase().includes("quota")) || /quota/i.test(apiMessage ?? "");
    if (quotaExceeded) return errorResponse("QUOTA_EXCEEDED", "YouTube search quota is exhausted for today. Curated Global Hits are still available.", 429);
    if (!response.ok) return errorResponse("API_ERROR", "YouTube search is temporarily unavailable. Please try again.", 502);

    const data = (payload.items ?? []).map(normalizeYouTubeSearchItem).filter((track): track is Track => Boolean(track));
    searchCache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return NextResponse.json({ data, cached: false });
  } catch {
    return errorResponse("API_ERROR", "YouTube search is temporarily unavailable. Please try again.", 502);
  }
}
