"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";
import { extractArtworkColors, getFallbackColors } from "@/lib/colors";
import { usePlayerStore } from "@/store/playerStore";
import type { Track } from "@/types/music";

interface AdaptiveBackdropProps {
  track: Track | null;
}

export function AdaptiveBackdrop({ track }: AdaptiveBackdropProps) {
  const setThemeColors = usePlayerStore((state) => state.setThemeColors);
  const themeColors = usePlayerStore((state) => state.themeColors);

  useEffect(() => {
    let active = true;
    const seed = track?.id ?? "vibestream";
    const fallback = getFallbackColors(seed);
    setThemeColors(fallback);

    if (track) {
      void extractArtworkColors(track.artworkUrl, seed).then((nextColors) => {
        if (!active) return;
        setThemeColors(nextColors);
      });
    }

    return () => {
      active = false;
    };
  }, [setThemeColors, track]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#070817] transition-colors duration-1000"
      style={{
        "--neon-primary": themeColors.primary,
        "--neon-secondary": themeColors.secondary,
        "--neon-glow": themeColors.glow,
      } as React.CSSProperties}
    >
      <div className="absolute inset-0 opacity-90 [background-image:radial-gradient(circle_at_15%_10%,var(--neon-glow),transparent_32%),radial-gradient(circle_at_90%_22%,color-mix(in_srgb,var(--neon-secondary)_26%,transparent),transparent_28%),radial-gradient(circle_at_52%_98%,color-mix(in_srgb,var(--neon-primary)_20%,transparent),transparent_35%)]" />
      <motion.div
        animate={{ x: ["-4%", "8%", "-4%"], y: ["-3%", "7%", "-3%"], rotate: [0, 8, 0] }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-32 top-24 h-[34rem] w-[34rem] rounded-full bg-[var(--neon-primary)] opacity-[0.14] blur-[120px]"
      />
      <motion.div
        animate={{ x: ["5%", "-8%", "5%"], y: ["4%", "-5%", "4%"], rotate: [0, -10, 0] }}
        transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-40 top-[28%] h-[32rem] w-[32rem] rounded-full bg-[var(--neon-secondary)] opacity-[0.12] blur-[120px]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(7,8,23,.35),#070817_92%)]" />
      <div className="absolute inset-0 opacity-[0.045] [background-image:linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px)] [background-size:56px_56px]" />
    </div>
  );
}
