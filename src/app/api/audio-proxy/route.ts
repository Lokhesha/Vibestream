import { NextRequest, NextResponse } from "next/server";

const allowedExactHosts = new Set([
  "api.audius.co",
  "discoveryprovider.audius.co",
]);

const allowedAudiusContentSuffixes = [
  ".audius.co",
  ".audiusindex.org",
  ".open-audio-validator.com",
  ".monophonic.digital",
  ".figment.io",
  ".altego.net",
  ".theblueprint.xyz",
];

function isAllowedAudiusHost(hostname: string) {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");
  return allowedExactHosts.has(normalized) || allowedAudiusContentSuffixes.some((suffix) => normalized.endsWith(suffix));
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Range, Content-Type",
    "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, Content-Type",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) return NextResponse.json({ error: "Missing audio URL." }, { status: 400, headers: corsHeaders() });

  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid audio URL." }, { status: 400, headers: corsHeaders() });
  }

  if (upstreamUrl.protocol !== "https:" || !isAllowedAudiusHost(upstreamUrl.hostname)) {
    return NextResponse.json({ error: "Only Audius stream hosts are allowed." }, { status: 403, headers: corsHeaders() });
  }

  const range = request.headers.get("range");
  const upstream = await fetch(upstreamUrl, {
    headers: range ? { Range: range } : undefined,
    redirect: "follow",
  });

  if (!upstream.ok && upstream.status !== 206) {
    return NextResponse.json({ error: `Audius stream failed (${upstream.status}).` }, { status: upstream.status, headers: corsHeaders() });
  }

  const headers = new Headers(corsHeaders());
  for (const header of ["accept-ranges", "content-length", "content-range", "content-type", "etag", "last-modified", "cache-control"]) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  headers.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });
}
