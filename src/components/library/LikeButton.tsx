"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useLibraryStore } from "@/store/libraryStore";
import type { Track } from "@/types/music";

interface LikeButtonProps {
  track: Track;
  compact?: boolean;
}

export function LikeButton({ track, compact = false }: LikeButtonProps) {
  const likedTracks = useLibraryStore((state) => state.likedTracks);
  const toggleLike = useLibraryStore((state) => state.toggleLike);
  const liked = likedTracks.some((item) => item.id === track.id && item.source === track.source);

  return <motion.button type="button" whileTap={{ scale: 0.78 }} whileHover={{ scale: 1.08 }} onClick={() => toggleLike(track)} aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`} aria-pressed={liked} className={`${compact ? "h-7 w-7 rounded-lg" : "h-9 w-9 rounded-xl"} flex shrink-0 items-center justify-center transition ${liked ? "bg-fuchsia-400/15 text-fuchsia-300 shadow-[0_0_16px_rgba(232,121,249,.3)]" : "text-white/35 hover:bg-fuchsia-400/10 hover:text-fuchsia-200"}`}><Heart size={compact ? 15 : 17} fill={liked ? "currentColor" : "none"} strokeWidth={liked ? 2.4 : 1.8} /></motion.button>;
}
