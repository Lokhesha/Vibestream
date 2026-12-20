import type { ThemeColors } from "@/types/music";

const fallbackPalettes: ThemeColors[] = [
  { primary: "#a855f7", secondary: "#22d3ee", glow: "rgba(168, 85, 247, .42)" },
  { primary: "#fb4dba", secondary: "#ffb000", glow: "rgba(251, 77, 186, .4)" },
  { primary: "#43f0c9", secondary: "#4d73ff", glow: "rgba(67, 240, 201, .4)" },
  { primary: "#ff5b45", secondary: "#bd64ff", glow: "rgba(255, 91, 69, .42)" },
];

export function getFallbackColors(seed: string): ThemeColors {
  const index = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0) % fallbackPalettes.length;
  return fallbackPalettes[index];
}

function rgbToHex(red: number, green: number, blue: number) {
  return `#${[red, green, blue].map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("")}`;
}

export async function extractArtworkColors(url: string, seed: string): Promise<ThemeColors> {
  const fallback = getFallbackColors(seed);
  if (typeof window === "undefined" || !url) return fallback;

  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return resolve(fallback);
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        let red = 0;
        let green = 0;
        let blue = 0;
        let count = 0;
        for (let index = 0; index < pixels.length; index += 16) {
          if (pixels[index + 3] < 80) continue;
          red += pixels[index];
          green += pixels[index + 1];
          blue += pixels[index + 2];
          count += 1;
        }
        if (!count) return resolve(fallback);
        const average = [red / count, green / count, blue / count];
        const max = Math.max(...average);
        const min = Math.min(...average);
        const boost = max - min < 35 ? 1.45 : 1.18;
        const vibrant = average.map((value) => Math.min(255, value * boost + 18));
        const primary = rgbToHex(vibrant[0], vibrant[1], vibrant[2]);
        const secondary = rgbToHex(vibrant[2], vibrant[0], vibrant[1]);
        resolve({ primary, secondary, glow: `${primary}66` });
      } catch {
        resolve(fallback);
      }
    };
    image.onerror = () => resolve(fallback);
    image.src = url;
  });
}
