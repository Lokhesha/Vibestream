"use client";

import { Download, Share2, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/store/playerStore";
import type { ThemeColors, Track } from "@/types/music";

type CardTheme = "liquid" | "midnight" | "cyber";

interface ShareStoryModalProps {
  track: Track;
  open: boolean;
  onClose: () => void;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1920;

function rgba(color: string, alpha: number) {
  const match = color.match(/^#([0-9a-f]{6})$/i);
  if (!match) return color;
  const value = match[1];
  return `rgba(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)}, ${alpha})`;
}

function roundedPath(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  let last = clipped[maxLines - 1];
  while (last.length && context.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
  clipped[maxLines - 1] = `${last.trimEnd()}…`;
  return clipped;
}

function getPalette(cardTheme: CardTheme, colors: ThemeColors) {
  if (cardTheme === "midnight") return { primary: "#6f7cff", secondary: "#c6d2ff", background: "#080a18", accent: "#18214c" };
  if (cardTheme === "cyber") return { primary: "#ff4fd8", secondary: "#52f6ff", background: "#10051c", accent: "#39104c" };
  return { primary: colors.primary, secondary: colors.secondary, background: "#070711", accent: colors.glow };
}

function getFxLabel(fxPreset: string) {
  if (fxPreset === "slowed_reverb") return "SLOWED + REVERB";
  if (fxPreset === "nightcore") return "NIGHTCORE";
  if (fxPreset === "bass_boost") return "BASS BOOST";
  if (fxPreset === "custom") return "CUSTOM FX";
  return null;
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 54) || "now-playing";
}

export function ShareStoryModal({ track, open, onClose }: ShareStoryModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const [cardTheme, setCardTheme] = useState<CardTheme>("liquid");
  const [feedback, setFeedback] = useState<string | null>(null);
  const themeColors = usePlayerStore((state) => state.themeColors);
  const fxPreset = usePlayerStore((state) => state.fxPreset);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let cancelled = false;
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;

    const drawCard = (artwork: HTMLImageElement | null) => {
      if (cancelled) return;
      const palette = getPalette(cardTheme, themeColors);
      const context2d = context;
      context2d.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

      const background = context2d.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
      background.addColorStop(0, palette.background);
      background.addColorStop(0.46, palette.accent);
      background.addColorStop(1, "#05050b");
      context2d.fillStyle = background;
      context2d.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

      const glow = (x: number, y: number, radius: number, color: string, alpha: number) => {
        const gradient = context2d.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, rgba(color, alpha));
        gradient.addColorStop(1, rgba(color, 0));
        context2d.fillStyle = gradient;
        context2d.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      };
      glow(180, 260, 520, palette.primary, 0.32);
      glow(920, 760, 580, palette.secondary, 0.22);
      glow(650, 1550, 600, palette.primary, 0.18);

      context2d.fillStyle = "rgba(255,255,255,.025)";
      for (let line = -CARD_HEIGHT; line < CARD_WIDTH + CARD_HEIGHT; line += 74) {
        context2d.fillRect(line, 0, 1, CARD_HEIGHT);
      }

      context2d.fillStyle = palette.secondary;
      context2d.font = "900 30px Arial, sans-serif";
      context2d.letterSpacing = "8px";
      context2d.fillText("NOW PLAYING", 108, 150);
      context2d.letterSpacing = "0px";
      context2d.fillStyle = "rgba(255,255,255,.42)";
      context2d.font = "700 24px Arial, sans-serif";
      context2d.fillText(track.source === "youtube" ? "GLOBAL HITS / YOUTUBE" : "AUDIUS / DIRECT STREAM", 108, 195);

      const coverX = 108;
      const coverY = 290;
      const coverSize = 864;
      context2d.save();
      roundedPath(context2d, coverX, coverY, coverSize, coverSize, 54);
      context2d.clip();
      if (artwork) {
        const scale = Math.max(coverSize / artwork.width, coverSize / artwork.height);
        const imageWidth = artwork.width * scale;
        const imageHeight = artwork.height * scale;
        context2d.drawImage(artwork, coverX + (coverSize - imageWidth) / 2, coverY + (coverSize - imageHeight) / 2, imageWidth, imageHeight);
      } else {
        const fallback = context2d.createLinearGradient(coverX, coverY, coverX + coverSize, coverY + coverSize);
        fallback.addColorStop(0, palette.primary);
        fallback.addColorStop(1, palette.secondary);
        context2d.fillStyle = fallback;
        context2d.fillRect(coverX, coverY, coverSize, coverSize);
        context2d.fillStyle = "rgba(5,5,15,.48)";
        context2d.beginPath();
        context2d.arc(coverX + coverSize / 2, coverY + coverSize / 2, 230, 0, Math.PI * 2);
        context2d.fill();
        context2d.strokeStyle = "rgba(255,255,255,.7)";
        context2d.lineWidth = 8;
        context2d.beginPath();
        context2d.arc(coverX + coverSize / 2, coverY + coverSize / 2, 170, 0, Math.PI * 2);
        context2d.stroke();
      }
      context2d.fillStyle = "rgba(5,5,15,.16)";
      context2d.fillRect(coverX, coverY, coverSize, coverSize);
      context2d.restore();
      context2d.strokeStyle = rgba(palette.secondary, 0.7);
      context2d.lineWidth = 4;
      roundedPath(context2d, coverX, coverY, coverSize, coverSize, 54);
      context2d.stroke();

      context2d.fillStyle = "#ffffff";
      context2d.font = "900 78px Arial, sans-serif";
      const titleLines = wrapText(context2d, track.title, 864, 2);
      titleLines.forEach((line, index) => context2d.fillText(line, 108, 1305 + index * 92));
      context2d.fillStyle = "rgba(255,255,255,.62)";
      context2d.font = "600 38px Arial, sans-serif";
      context2d.fillText(track.artist, 108, 1500 + (titleLines.length - 1) * 92);

      const badgeY = 1570 + (titleLines.length - 1) * 92;
      const sourceLabel = track.source === "youtube" ? "GLOBAL HITS" : "AUDIUS";
      context2d.font = "900 22px Arial, sans-serif";
      const sourceWidth = context2d.measureText(sourceLabel).width + 46;
      context2d.fillStyle = rgba(palette.secondary, 0.16);
      roundedPath(context2d, 108, badgeY, sourceWidth, 48, 24);
      context2d.fill();
      context2d.fillStyle = palette.secondary;
      context2d.fillText(sourceLabel, 131, badgeY + 32);
      const fxLabel = getFxLabel(fxPreset);
      if (fxLabel) {
        const fxX = 130 + sourceWidth;
        const fxWidth = context2d.measureText(fxLabel).width + 46;
        context2d.fillStyle = rgba(palette.primary, 0.2);
        roundedPath(context2d, fxX, badgeY, fxWidth, 48, 24);
        context2d.fill();
        context2d.fillStyle = palette.primary;
        context2d.fillText(fxLabel, fxX + 23, badgeY + 32);
      }

      const waveformY = 1740;
      const seed = [...track.id].reduce((sum, character) => sum + character.charCodeAt(0), 0);
      context2d.fillStyle = palette.secondary;
      for (let index = 0; index < 52; index += 1) {
        const height = 14 + ((Math.sin(seed * 0.07 + index * 1.73) + 1) / 2) * 78;
        roundedPath(context2d, 108 + index * 16, waveformY - height / 2, 8, height, 4);
        context2d.fill();
      }
      context2d.fillStyle = "rgba(255,255,255,.45)";
      context2d.font = "800 22px Arial, sans-serif";
      context2d.letterSpacing = "5px";
      context2d.fillText("VIBESTREAM • HEAR YOUR FREQUENCY", 108, 1840);
      context2d.letterSpacing = "0px";
    };

    drawCard(null);
    const artwork = new window.Image();
    artwork.crossOrigin = "anonymous";
    artwork.onload = () => drawCard(artwork);
    artwork.onerror = () => drawCard(null);
    artwork.src = `/api/image-proxy?url=${encodeURIComponent(track.artworkUrl)}`;
    return () => {
      cancelled = true;
      artwork.onload = null;
      artwork.onerror = null;
    };
  }, [cardTheme, fxPreset, open, themeColors, track]);

  useEffect(() => () => {
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
  }, []);

  const showFeedback = (message: string) => {
    setFeedback(message);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3000);
  };

  const createPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) throw new Error("Story card is not ready yet.");
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not export story card.")), "image/png", 1);
    });
    return { blob, filename: `vibestream-${slugify(track.title)}.png` };
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = async () => {
    try {
      const { blob, filename } = await createPng();
      downloadBlob(blob, filename);
      showFeedback("Story card downloaded as PNG");
    } catch (error) {
      showFeedback(error instanceof Error ? error.message : "Could not export story card.");
    }
  };

  const handleShare = async () => {
    try {
      const { blob, filename } = await createPng();
      const file = new File([blob], filename, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${track.title} • VibeStream` });
        showFeedback("Story card shared");
        return;
      }
      downloadBlob(blob, filename);
      showFeedback("PNG downloaded — ready to share");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      showFeedback(error instanceof Error ? error.message : "Could not share story card.");
    }
  };

  if (!open) return null;

  return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#05050d]/80 p-3 backdrop-blur-xl sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Share now playing story card">
    <div className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border border-white/15 bg-[#11142b]/95 p-4 shadow-2xl sm:p-6">
      <button type="button" onClick={onClose} aria-label="Close story card studio" className="absolute right-4 top-4 z-10 rounded-xl bg-black/20 p-2 text-white/55 transition hover:bg-white/10 hover:text-white"><X size={18} /></button>
      <div className="pr-12"><p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-[var(--neon-secondary)]"><Sparkles size={13} /> Story card studio</p><h2 className="mt-2 text-2xl font-black text-white">Share your frequency.</h2><p className="mt-1 text-xs text-white/40">A high-res 9:16 card for your next story.</p></div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{([ ["liquid", "Liquid Neon"], ["midnight", "Midnight Glass"], ["cyber", "Cyber Glow"] ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setCardTheme(value)} className={`shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-black transition ${cardTheme === value ? "border-[var(--neon-secondary)]/50 bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]" : "border-white/10 bg-white/[0.04] text-white/45 hover:text-white"}`}>{label}</button>)}</div>
      <div className="mt-4 flex min-h-0 flex-1 justify-center overflow-auto rounded-3xl border border-white/10 bg-black/20 p-3"><canvas ref={canvasRef} width={CARD_WIDTH} height={CARD_HEIGHT} className="h-auto max-h-[56vh] w-auto max-w-full rounded-2xl shadow-[0_0_45px_var(--neon-glow)]" /></div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2"><span className="mr-auto text-xs text-[var(--neon-secondary)]">{feedback ?? "1080 × 1920 PNG"}</span><button type="button" onClick={() => void handleDownload()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs font-black text-white/75 transition hover:bg-white/10 hover:text-white"><Download size={15} /> Download PNG</button><button type="button" onClick={() => void handleShare()} className="inline-flex items-center gap-2 rounded-xl bg-[var(--neon-secondary)] px-4 py-3 text-xs font-black text-[#101126] shadow-[0_0_20px_var(--neon-glow)] transition hover:brightness-110"><Share2 size={15} /> Share Card</button></div>
    </div>
  </div>;
}
