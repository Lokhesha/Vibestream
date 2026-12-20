"use client";

import Image from "next/image";
import { ListMusic, Pause, Play, Share2, SkipBack, SkipForward, SlidersHorizontal, Volume2, VolumeX, Waves } from "lucide-react";
import { AddToPlaylistButton } from "@/components/library/AddToPlaylistButton";
import { LikeButton } from "@/components/library/LikeButton";
import { ShareStoryModal } from "@/components/player/ShareStoryModal";
import { usePlayerStore } from "@/store/playerStore";
import { useState } from "react";

interface PlayerDockProps {
  onSeek: (time: number) => void;
  onTogglePlay?: () => void;
}

function formatTime(seconds: number) {
  if (!seconds || !Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function PlayerDock({ onSeek, onTogglePlay }: PlayerDockProps) {
  const [isShareOpen, setIsShareOpen] = useState(false);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const volume = usePlayerStore((state) => state.volume);
  const isMuted = usePlayerStore((state) => state.isMuted);
  const isVisualizerEnabled = usePlayerStore((state) => state.isVisualizerEnabled);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const nextTrack = usePlayerStore((state) => state.nextTrack);
  const prevTrack = usePlayerStore((state) => state.prevTrack);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const toggleMute = usePlayerStore((state) => state.toggleMute);
  const setVisualizerEnabled = usePlayerStore((state) => state.setVisualizerEnabled);
  const setQueueOpen = usePlayerStore((state) => state.setQueueOpen);
  const fxPanelOpen = usePlayerStore((state) => state.fxPanelOpen);
  const setFxPanelOpen = usePlayerStore((state) => state.setFxPanelOpen);
  const maxDuration = duration || currentTrack?.duration || 1;
  const handleTogglePlay = onTogglePlay ?? togglePlay;

  return <><div className="fixed bottom-24 left-3 right-3 z-30 lg:bottom-5 lg:left-[18.5rem] lg:right-5"><div className="relative overflow-hidden rounded-[1.35rem] border border-white/15 bg-[#12152d]/90 px-3 py-3 shadow-[0_18px_70px_rgba(0,0,0,.46)] backdrop-blur-2xl sm:px-5 sm:py-3.5"><div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--neon-secondary)]/60 to-transparent" />
    <div className="flex items-center gap-3 sm:gap-4"><div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5 sm:h-14 sm:w-14">{currentTrack && <Image src={currentTrack.artworkUrl} alt="" fill unoptimized sizes="56px" className="object-cover" />}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-white">{currentTrack?.title ?? "Pick a track to begin"}</p><p className="mt-0.5 truncate text-[11px] text-white/40">{currentTrack?.artist ?? "Your next favorite is waiting"}</p></div>{currentTrack && <div className="flex shrink-0 items-center gap-0.5"><LikeButton track={currentTrack} compact /><AddToPlaylistButton track={currentTrack} compact /></div>}<div className="hidden items-center gap-1 sm:flex"><button type="button" onClick={prevTrack} aria-label="Previous track" className="rounded-xl p-2.5 text-white/55 transition hover:bg-white/10 hover:text-white"><SkipBack size={17} fill="currentColor" /></button><button type="button" onClick={handleTogglePlay} aria-label={isPlaying ? "Pause" : "Play"} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#101126] transition hover:scale-105">{isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}</button><button type="button" onClick={nextTrack} aria-label="Next track" className="rounded-xl p-2.5 text-white/55 transition hover:bg-white/10 hover:text-white"><SkipForward size={17} fill="currentColor" /></button></div><div className="flex items-center gap-1"><button type="button" onClick={toggleMute} aria-label={isMuted ? "Unmute" : "Mute"} className="hidden rounded-xl p-2 text-white/50 transition hover:bg-white/10 hover:text-white sm:block">{isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={isMuted ? 0 : volume} onChange={(event) => setVolume(Number(event.target.value))} className="hidden w-20 accent-[var(--neon-secondary)] md:block" />{currentTrack && <button type="button" onClick={() => setIsShareOpen(true)} aria-label="Share now playing story card" className="rounded-xl p-2 text-fuchsia-200 transition hover:bg-fuchsia-300/10 hover:text-white"><Share2 size={17} /></button>}<button type="button" onClick={() => setVisualizerEnabled(!isVisualizerEnabled)} aria-label="Toggle visualizer" className={`rounded-xl p-2 transition ${isVisualizerEnabled ? "text-[var(--neon-secondary)]" : "text-white/35"}`}><Waves size={17} /></button><button type="button" onClick={() => setFxPanelOpen(!fxPanelOpen)} aria-label="Open Vibe FX Studio" className={`rounded-xl p-2 transition ${fxPanelOpen ? "bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]" : "text-white/55 hover:bg-white/10 hover:text-white"}`}><SlidersHorizontal size={17} /></button><button type="button" onClick={() => setQueueOpen(true)} aria-label="Open queue" className="rounded-xl p-2 text-white/55 transition hover:bg-white/10 hover:text-white"><ListMusic size={18} /></button></div></div>
    <div className="mt-2 flex items-center gap-2 sm:mt-3"><span className="w-8 text-right text-[9px] font-bold tabular-nums text-white/30">{formatTime(currentTime)}</span><input aria-label="Seek" type="range" min="0" max={maxDuration} step="0.1" value={Math.min(currentTime, maxDuration)} onChange={(event) => onSeek(Number(event.target.value))} className="h-1 flex-1 cursor-pointer accent-[var(--neon-primary)]" /><span className="w-8 text-[9px] font-bold tabular-nums text-white/30">{formatTime(maxDuration)}</span></div>
  </div></div>{currentTrack && <ShareStoryModal track={currentTrack} open={isShareOpen} onClose={() => setIsShareOpen(false)} />}</>;
}
