"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Check, MoreHorizontal, Pause, Play, Plus } from "lucide-react";
import { AddToPlaylistButton } from "@/components/library/AddToPlaylistButton";
import { LikeButton } from "@/components/library/LikeButton";
import type { Track } from "@/types/music";

interface TrackCardProps {
  track: Track;
  isActive: boolean;
  isPlaying: boolean;
  inQueue: boolean;
  onPlay: () => void;
  onQueue: () => void;
}

function formatCount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;
  return `${value}`;
}

export function TrackCard({ track, isActive, isPlaying, inQueue, onPlay, onQueue }: TrackCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, rotateX: 2, rotateY: -2 }}
      transition={{ duration: 0.25 }}
      className={`group relative overflow-hidden rounded-[1.35rem] border bg-white/[0.045] p-2.5 backdrop-blur-xl transition-colors ${isActive ? "border-[var(--neon-secondary)]/45 shadow-[0_14px_40px_var(--neon-glow)]" : "border-white/[0.09] hover:border-white/20 hover:bg-white/[0.075]"}`}
      style={{ transformPerspective: 900 }}
    >
      <div className="relative aspect-square overflow-hidden rounded-[1rem] bg-[#131630]">
        <Image src={track.artworkUrl} alt={`${track.title} by ${track.artist}`} fill unoptimized sizes="(max-width: 768px) 45vw, (max-width: 1200px) 28vw, 230px" className="object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-70" />
        <button type="button" onClick={onPlay} aria-label={isPlaying && isActive ? `Pause ${track.title}` : `Play ${track.title}`} className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0a0b19] shadow-xl transition hover:scale-105">
          {isPlaying && isActive ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
        </button>
        <div className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/30 px-2 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-white/75 backdrop-blur-md">{track.genre}</div>
      </div>
      <div className="px-1.5 pb-1 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-white">{track.title}</h3>
            <p className="mt-1 truncate text-xs text-white/45">{track.artist}</p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5"><LikeButton track={track} compact /><AddToPlaylistButton track={track} compact /><button type="button" onClick={onQueue} aria-label={inQueue ? `Remove ${track.title} from queue` : `Add ${track.title} to queue`} className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${inQueue ? "bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]" : "text-white/35 hover:bg-white/10 hover:text-white"}`}>
            {inQueue ? <Check size={15} /> : <Plus size={15} />}
          </button></div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] font-semibold text-white/25"><span>{formatCount(track.playCount)} plays</span><MoreHorizontal size={14} /></div>
      </div>
    </motion.article>
  );
}
