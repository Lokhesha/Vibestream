"use client";

import { ListPlus } from "lucide-react";
import { useLibraryStore } from "@/store/libraryStore";
import type { Track } from "@/types/music";

interface AddToPlaylistButtonProps {
  track: Track;
  compact?: boolean;
}

export function AddToPlaylistButton({ track, compact = false }: AddToPlaylistButtonProps) {
  const openPlaylistModal = useLibraryStore((state) => state.openPlaylistModal);
  return <button type="button" onClick={() => openPlaylistModal(track)} aria-label={`Add ${track.title} to playlist`} title="Add to Playlist" className={`${compact ? "h-7 w-7 rounded-lg" : "h-9 w-9 rounded-xl"} flex shrink-0 items-center justify-center text-white/35 transition hover:bg-[var(--neon-primary)]/10 hover:text-[var(--neon-primary)]`}><ListPlus size={compact ? 15 : 17} /></button>;
}
