import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VibeStream",
    short_name: "VibeStream",
    description: "Hear Your Frequency — Liquid Neon Global Music Streaming",
    start_url: "/",
    display: "standalone",
    background_color: "#070711",
    theme_color: "#090916",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
