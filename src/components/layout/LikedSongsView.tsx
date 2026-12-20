"use client";

import { useMemo, useState } from "react";
import { Heart, ListMusic, Play, Shuffle } from "lucide-react";
import { TrackCard } from "@/components/cards/TrackCard";
import { CloudStatusPill } from "@/components/auth/CloudStatusPill";
import { type AppTab } from "@/components/layout/Sidebar";
import { useLibraryStore } from "@/store/libraryStore";
import { usePlayerStore } from "@/store/playerStore";
import type { Track } from "@/types/music";

type LikeFilter = "all" | "youtube" | "audius";

interface LikedSongsViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  queue: Track[];
  onNavigate: (tab: AppTab) => void;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
}

export function LikedSongsView({ currentTrack, isPlaying, queue, onNavigate, onPlay, onQueue }: LikedSongsViewProps) {
  const likedTracks = useLibraryStore((state) => state.likedTracks);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const [filter, setFilter] = useState<LikeFilter>("all");
  const visibleTracks = useMemo(() => filter === "all" ? likedTracks : likedTracks.filter((track) => track.source === filter), [filter, likedTracks]);

  const startPlayback = (tracks: Track[]) => {
    if (!tracks.length) return;
    setQueue(tracks);
    onPlay(tracks[0]);
  };

  const shuffle = () => startPlayback([...visibleTracks].sort(() => Math.random() - 0.5));
  const filterButtons: Array<{ id: LikeFilter; label: string }> = [{ id: "all", label: "All" }, { id: "youtube", label: "Global Hits" }, { id: "audius", label: "Audius" }];

  return <section className="py-8">
    <div className="relative overflow-hidden rounded-[2rem] border border-fuchsia-300/15 bg-white/[0.045] p-6 shadow-2xl backdrop-blur-xl sm:p-9">
      <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-fuchsia-400/10 blur-[100px]" />
      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between"><div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-fuchsia-200"><Heart size={14} fill="currentColor" /> Your favorite signal</div><h1 className="mt-4 text-4xl font-black tracking-[-0.04em] text-white sm:text-6xl">Liked Songs<span className="text-fuchsia-300">.</span></h1><p className="mt-4 max-w-xl text-sm leading-6 text-white/45">The tracks you chose to keep close, ready for instant replay across both engines.</p><div className="mt-5 flex flex-wrap items-center gap-2"><p className="text-xs font-semibold text-white/35">{likedTracks.length} saved {likedTracks.length === 1 ? "track" : "tracks"}</p><CloudStatusPill /></div></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => startPlayback(visibleTracks)} disabled={!visibleTracks.length} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-xs font-black text-[#101126] shadow-[0_0_26px_rgba(255,255,255,.15)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"><Play size={14} fill="currentColor" /> Play All</button><button type="button" onClick={shuffle} disabled={!visibleTracks.length} className="inline-flex items-center gap-2 rounded-full border border-fuchsia-300/20 bg-fuchsia-300/10 px-4 py-3 text-xs font-bold text-fuchsia-100 transition hover:bg-fuchsia-300/20 disabled:cursor-not-allowed disabled:opacity-40"><Shuffle size={14} /> Shuffle</button></div></div>
    </div>
    <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{filterButtons.map((button) => <button key={button.id} type="button" onClick={() => setFilter(button.id)} className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-bold transition ${filter === button.id ? "border-fuchsia-300/45 bg-fuchsia-300/15 text-fuchsia-100" : "border-white/10 bg-white/[0.04] text-white/45 hover:text-white"}`}>{button.label}</button>)}</div>
    {!likedTracks.length ? <div className="mt-6 rounded-[2rem] border border-dashed border-fuchsia-200/15 bg-white/[0.025] px-6 py-16 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-300/20 bg-fuchsia-300/10 text-fuchsia-200"><Heart size={25} fill="currentColor" /></div><h2 className="mt-5 text-xl font-black text-white">Your liked songs are waiting.</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/35">Tap the heart on any track to build your personal library.</p><div className="mt-6 flex justify-center gap-2"><button type="button" onClick={() => onNavigate("discover")} className="rounded-full bg-white px-4 py-2.5 text-xs font-black text-[#101126]">Search all music</button></div></div> : !visibleTracks.length ? <div className="mt-6 rounded-3xl border border-dashed border-white/10 px-6 py-14 text-center text-sm text-white/35">No liked tracks in this filter yet.</div> : <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{visibleTracks.map((track) => <div key={`${track.source}:${track.id}`} className="relative"><TrackCard track={track} isActive={currentTrack?.id === track.id && currentTrack.source === track.source} isPlaying={isPlaying} inQueue={queue.some((item) => item.id === track.id && item.source === track.source)} onPlay={() => onPlay(track)} onQueue={() => onQueue(track)} /><span className="pointer-events-none absolute left-5 top-5 rounded-full border border-white/15 bg-black/45 px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-white/80 backdrop-blur-md">{track.source === "youtube" ? "YouTube" : "Audius"}</span></div>)}</div>}
    <div className="mt-6 flex items-center gap-2 text-xs text-white/30"><ListMusic size={14} className="text-fuchsia-200" /> Use the playlist button on any card to organize these favorites.</div>
  </section>;
}
