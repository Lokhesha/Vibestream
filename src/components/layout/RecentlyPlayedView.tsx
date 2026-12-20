"use client";

import { useMemo, useState } from "react";
import { Clock3, History, Play, Trash2, X } from "lucide-react";
import { TrackCard } from "@/components/cards/TrackCard";
import { type AppTab } from "@/components/layout/Sidebar";
import { usePlayerStore, type RecentlyPlayedItem } from "@/store/playerStore";
import type { Track } from "@/types/music";

type HistoryFilter = "all" | "youtube" | "audius";

function relativePlayedTime(timestamp: number) {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (elapsedSeconds < 60) return "Just now";
  if (elapsedSeconds < 3600) return `${Math.floor(elapsedSeconds / 60)}m ago`;
  if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)}h ago`;
  if (elapsedSeconds < 604800) return `${Math.floor(elapsedSeconds / 86400)}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function playableTrack(item: RecentlyPlayedItem): Track {
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    artworkUrl: item.artworkUrl,
    duration: item.duration,
    genre: item.genre,
    playCount: item.playCount,
    streamUrl: item.streamUrl,
    source: item.source,
  };
}

interface RecentlyPlayedViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  queue: Track[];
  onNavigate: (tab: AppTab) => void;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
}

export function RecentlyPlayedView({ currentTrack, isPlaying, queue, onNavigate, onPlay, onQueue }: RecentlyPlayedViewProps) {
  const recentlyPlayed = usePlayerStore((state) => state.recentlyPlayed);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const removeFromRecentlyPlayed = usePlayerStore((state) => state.removeFromRecentlyPlayed);
  const clearRecentlyPlayed = usePlayerStore((state) => state.clearRecentlyPlayed);
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const visibleTracks = useMemo(() => {
    if (filter === "all") return recentlyPlayed;
    return recentlyPlayed.filter((track) => track.source === filter);
  }, [filter, recentlyPlayed]);

  const playAll = () => {
    if (!visibleTracks.length) return;
    const tracks = visibleTracks.map(playableTrack);
    setQueue(tracks);
    onPlay(tracks[0]);
  };

  const filterButtons: Array<{ id: HistoryFilter; label: string }> = [
    { id: "all", label: "All" },
    { id: "youtube", label: "Global Hits" },
    { id: "audius", label: "Audius" },
  ];

  return (
    <section className="py-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl backdrop-blur-xl sm:p-9">
        <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-[var(--neon-primary)]/10 blur-[100px]" />
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-[var(--neon-secondary)]"><History size={14} /> Your listening trail</div>
            <h1 className="mt-4 text-4xl font-black tracking-[-0.04em] text-white sm:text-6xl">Recently Played<span className="text-[var(--neon-secondary)]">.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Replay your last sounds instantly, across Audius and Global Hits, without searching again.</p>
            <div className="mt-5 flex flex-wrap items-center gap-2"><span className="rounded-full border border-[var(--neon-secondary)]/25 bg-[var(--neon-secondary)]/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--neon-secondary)]">Instant replay • 0 search quota</span><span className="text-xs font-semibold text-white/35">{recentlyPlayed.length} saved {recentlyPlayed.length === 1 ? "track" : "tracks"}</span></div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" onClick={playAll} disabled={!visibleTracks.length} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-xs font-black text-[#101126] shadow-[0_0_26px_rgba(255,255,255,.15)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"><Play size={14} fill="currentColor" /> Play All</button>
            <button type="button" onClick={clearRecentlyPlayed} disabled={!recentlyPlayed.length} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-bold text-white/60 transition hover:bg-red-300/10 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-35"><Trash2 size={14} /> Clear History</button>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{filterButtons.map((button) => <button key={button.id} type="button" onClick={() => setFilter(button.id)} className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-bold transition ${filter === button.id ? "border-[var(--neon-secondary)]/50 bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]" : "border-white/10 bg-white/[0.04] text-white/45 hover:text-white"}`}>{button.label}</button>)}</div>

      {!recentlyPlayed.length ? (
        <div className="mt-6 rounded-[2rem] border border-dashed border-white/10 bg-white/[0.025] px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--neon-secondary)]/20 bg-[var(--neon-secondary)]/10 text-[var(--neon-secondary)]"><Clock3 size={25} /></div>
          <h2 className="mt-5 text-xl font-black text-white">Your replay trail is empty.</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/35">Play anything from Discover or Global Hits and it will land here automatically.</p>
          <div className="mt-6 flex justify-center gap-2"><button type="button" onClick={() => onNavigate("discover")} className="rounded-full bg-white px-4 py-2.5 text-xs font-black text-[#101126]">Search all music</button></div>
        </div>
      ) : !visibleTracks.length ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/10 px-6 py-14 text-center text-sm text-white/35">No tracks in this history filter yet.</div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{visibleTracks.map((track) => {
          const playable = playableTrack(track);
          const active = currentTrack?.id === track.id && currentTrack.source === track.source;
          return <div key={`${track.source}:${track.id}`} className="group/recent relative">
            <TrackCard track={playable} isActive={active} isPlaying={isPlaying} inQueue={queue.some((item) => item.id === track.id && item.source === track.source)} onPlay={() => onPlay(playable)} onQueue={() => onQueue(playable)} />
            <span className="pointer-events-none absolute left-5 top-5 z-10 rounded-full border border-white/15 bg-black/45 px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-white/80 backdrop-blur-md">{track.source === "youtube" ? "YouTube" : "Audius"}</span>
            <span className="pointer-events-none mt-2 block px-2 text-[10px] font-semibold text-white/30">{relativePlayedTime(track.playedAt)}</span>
            <button type="button" onClick={() => removeFromRecentlyPlayed(track.id, track.source)} aria-label={`Remove ${track.title} from recently played`} className="absolute right-4 top-4 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/50 opacity-0 backdrop-blur-md transition hover:bg-red-300/15 hover:text-red-200 group-hover/recent:opacity-100 focus:opacity-100"><X size={14} /></button>
          </div>;
        })}</div>
      )}
    </section>
  );
}
