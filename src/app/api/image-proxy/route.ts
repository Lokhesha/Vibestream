import { isIP } from "node:net";
import { NextRequest } from "next/server";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "0.0.0.0") return true;
  const version = isIP(host);
  if (version === 4) {
    const octets = host.split(".").map(Number);
    const [first, second] = octets;
    return first === 0 || first === 10 || first === 127 || (first === 169 && second === 254) || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
  }
  if (version === 6) {
    return host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:");
  }
  return false;
}

function isAllowedArtworkUrl(url: URL) {
  if (url.protocol !== "https:" || isPrivateHost(url.hostname)) return false;
  const hostname = url.hostname.toLowerCase();
  if (hostname === "i.ytimg.com" || hostname === "img.youtube.com") return true;
  if (hostname === "audius.co" || hostname.endsWith(".audius.co")) return true;
  if (hostname.endsWith(".audiusindex.org") && url.pathname.includes("/content/")) return true;
  if (hostname.startsWith("audius-content-") && hostname.endsWith(".figment.io") && url.pathname.includes("/content/")) return true;
  if (hostname.endsWith(".open-audio-validator.com") && url.pathname.includes("/content/")) return true;
  return false;
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) return Response.json({ error: "Missing image URL." }, { status: 400 });

  let artworkUrl: URL;
  try {
    artworkUrl = new URL(rawUrl);
  } catch {
    return Response.json({ error: "Invalid image URL." }, { status: 400 });
  }
  if (!isAllowedArtworkUrl(artworkUrl)) return Response.json({ error: "Artwork host is not allowed." }, { status: 403 });

  try {
    const upstream = await fetch(artworkUrl, {
      headers: { Accept: "image/avif,image/webp,image/jpeg,image/png,image/*" },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!upstream.ok) return Response.json({ error: "Artwork could not be loaded." }, { status: upstream.status });
    const contentType = upstream.headers.get("content-type")?.split(";")[0].trim() ?? "";
    const contentLength = Number(upstream.headers.get("content-length") ?? 0);
    if (!contentType.startsWith("image/") || contentLength > MAX_IMAGE_BYTES) return Response.json({ error: "Only small image artwork is supported." }, { status: 415 });
    const body = await upstream.arrayBuffer();
    if (body.byteLength > MAX_IMAGE_BYTES) return Response.json({ error: "Artwork file is too large." }, { status: 413 });

    return new Response(body, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
        "Content-Length": String(body.byteLength),
        "Content-Type": contentType,
      },
    });
  } catch {
    return Response.json({ error: "Artwork proxy request failed." }, { status: 502 });
  }
}
