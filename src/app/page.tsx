"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AudioWaveform, ChevronRight, CircleHelp, LoaderCircle, RefreshCw, Search, Sparkles, TrendingUp, X } from "lucide-react";
import { AuthGate } from "@/components/auth/AuthGate";
import { AdaptiveBackdrop } from "@/components/layout/AdaptiveBackdrop";
import { LikedSongsView } from "@/components/layout/LikedSongsView";
import { PlaylistsView } from "@/components/layout/PlaylistsView";
import { RecentlyPlayedView } from "@/components/layout/RecentlyPlayedView";
import { type AppTab, Sidebar } from "@/components/layout/Sidebar";
import { TrackCard } from "@/components/cards/TrackCard";
import { AudioController } from "@/components/player/AudioController";
import { FxStudioPanel } from "@/components/player/FxStudioPanel";
import { PlayerDock } from "@/components/player/PlayerDock";
import { QueueDrawer } from "@/components/player/QueueDrawer";
import { YouTubeMiniPlayer } from "@/components/player/YouTubeMiniPlayer";
import { AudioVisualizer } from "@/components/visualizer/AudioVisualizer";
import { AddToPlaylistModal } from "@/components/library/AddToPlaylistModal";
import { LibraryFeedback } from "@/components/library/LibraryFeedback";
import { AccountPill } from "@/components/auth/AccountPill";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { demoTracks } from "@/lib/demoTracks";
import { getTrendingTracks, searchTracks } from "@/lib/engines/audius";
import { searchYouTube } from "@/lib/engines/youtube";
import { usePlayerStore } from "@/store/playerStore";
import { useLibraryStore } from "@/store/libraryStore";
import { useAuthStore } from "@/store/authStore";
import { getSyncErrorMessage, migrateLocalLibrary } from "@/lib/supabase/librarySync";
import type { Track } from "@/types/music";

const genres = ["All", "Electronic", "Hip-Hop/Rap", "Pop", "R&B/Soul", "Lo-Fi", "Trap", "Afrobeats"];

export default function Home() {
  return <AuthGate><MusicApp /></AuthGate>;
}

function MusicApp() {
  const [activeTab, setActiveTab] = useState<AppTab>("discover");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [tracks, setTracks] = useState<Track[]>(demoTracks);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [submittedSearchQuery, setSubmittedSearchQuery] = useState("");
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [remoteSuggestions, setRemoteSuggestions] = useState<Track[]>([]);
  const [remoteSuggestionQuery, setRemoteSuggestionQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const youtubeSeekRef = useRef<((time: number) => void) | null>(null);
  const searchRequestIdRef = useRef(0);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const queue = usePlayerStore((state) => state.queue);
  const recentlyPlayed = usePlayerStore((state) => state.recentlyPlayed);
  const playTrack = usePlayerStore((state) => state.playTrack);
  const setCurrentTrack = usePlayerStore((state) => state.setCurrentTrack);
  const hydrateRecentlyPlayed = usePlayerStore((state) => state.hydrateRecentlyPlayed);
  const hydrateLibrary = useLibraryStore((state) => state.hydrateLibrary);
  const likedTracks = useLibraryStore((state) => state.likedTracks);
  const authUser = useAuthStore((state) => state.user);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);
  const setCurrentTime = usePlayerStore((state) => state.setCurrentTime);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const isVisualizerEnabled = usePlayerStore((state) => state.isVisualizerEnabled);

  const searchSuggestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query.length < 2) return [];
    const remoteMatches = remoteSuggestionQuery === searchQuery.trim() ? remoteSuggestions : [];
    const candidates = [...remoteMatches, ...tracks, ...searchResults, ...recentlyPlayed, ...likedTracks, ...demoTracks];
    const seen = new Set<string>();
    return candidates.filter((track) => {
      const key = `${track.source}:${track.id}`;
      const searchable = `${track.title} ${track.artist} ${track.genre}`.toLowerCase();
      if (seen.has(key) || !searchable.includes(query)) return false;
      seen.add(key);
      return true;
    }).sort((left, right) => {
      const leftText = `${left.title} ${left.artist}`.toLowerCase();
      const rightText = `${right.title} ${right.artist}`.toLowerCase();
      return Number(!leftText.startsWith(query)) - Number(!rightText.startsWith(query));
    }).slice(0, 7);
  }, [likedTracks, recentlyPlayed, remoteSuggestionQuery, remoteSuggestions, searchQuery, searchResults, tracks]);

  const handleAudioReady = useCallback((audio: HTMLAudioElement) => {
    audioRef.current = audio;
    setAudioElement(audio);
  }, []);

  const handleYouTubeSeekReady = useCallback((seek: ((time: number) => void) | null) => {
    youtubeSeekRef.current = seek;
  }, []);

  const loadTrending = useCallback(async (genre: string, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getTrendingTracks(genre);
      if (signal?.aborted) return;
      setTracks(response.length ? response : demoTracks);
    } catch {
      if (signal?.aborted) return;
      setTracks(demoTracks);
      setError("Audius is taking a beat. Showing a curated local signal for now.");
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateRecentlyPlayed();
  }, [hydrateRecentlyPlayed]);

  useEffect(() => {
    hydrateLibrary();
  }, [hydrateLibrary]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setRemoteSuggestionQuery(query);
      setRemoteSuggestions([]);
      setIsSuggesting(true);
      void searchTracks(query).then((result) => {
        if (!cancelled) setRemoteSuggestions(result.slice(0, 7));
      }).catch(() => {
        if (!cancelled) setRemoteSuggestions([]);
      }).finally(() => {
        if (!cancelled) setIsSuggesting(false);
      });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    if (!authUser?.id) return;
    let cancelled = false;
    const localLibrary = useLibraryStore.getState();
    void migrateLocalLibrary(authUser.id, { likedTracks: localLibrary.likedTracks, playlists: localLibrary.playlists }).then((merged) => {
      if (!cancelled) useLibraryStore.getState().replaceLibrary(merged.likedTracks, merged.playlists, "Cloud library synced!");
    }).catch((error: unknown) => {
      if (!cancelled) useLibraryStore.getState().showToast(`Cloud sync unavailable: ${getSyncErrorMessage(error)}`);
    });
    return () => {
      cancelled = true;
    };
  }, [authUser?.id]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadTrending(selectedGenre, controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadTrending, selectedGenre]);

  useEffect(() => {
    if (!currentTrack && tracks[0]) setCurrentTrack(tracks[0]);
  }, [currentTrack, setCurrentTrack, tracks]);

  const visibleTracks = submittedSearchQuery ? searchResults : tracks;
  const featuredTrack = currentTrack ?? tracks[0] ?? demoTracks[0];
  const isQueueTab = activeTab === "queue";

  const handlePlay = (track: Track) => {
    if (currentTrack?.id === track.id && currentTrack.source === track.source) {
      const audio = audioRef.current;
      if (track.source === "audius" && audio && track.streamUrl) {
        if (audio.paused) void audio.play().catch(() => undefined);
        else audio.pause();
      }
      togglePlay();
      return;
    }
    const audio = audioRef.current;
    if (track.source === "youtube") audio?.pause();
    playTrack(track);
    if (track.source === "audius") window.setTimeout(() => audioRef.current?.play().catch(() => undefined), 0);
  };

  const handleTogglePlay = () => {
    if (!currentTrack) return;
    const audio = audioRef.current;
    if (currentTrack.source === "audius" && audio && currentTrack.streamUrl) {
      if (audio.paused) void audio.play().catch(() => undefined);
      else audio.pause();
    }
    togglePlay();
  };

  const handleQueue = (track: Track) => {
    if (queue.some((item) => item.id === track.id && item.source === track.source)) removeFromQueue(track.id);
    else addToQueue(track);
  };

  const handleRetry = () => void loadTrending(selectedGenre);

  const handleSeek = (time: number) => {
    if (currentTrack?.source === "youtube") youtubeSeekRef.current?.(time);
    else if (audioRef.current) audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleSearchSubmit = async (queryOverride?: string) => {
    const query = (queryOverride ?? searchQuery).trim();
    const requestId = ++searchRequestIdRef.current;
    if (!query) {
      setSubmittedSearchQuery("");
      setSearchResults([]);
      setSearchMessage(null);
      return;
    }
    setSearchQuery(query);
    setIsSearchFocused(false);
    setActiveTab("discover");
    setSubmittedSearchQuery(query);
    setSearchMessage(null);
    setIsSearching(true);
    const [audiusResult, youtubeResult] = await Promise.allSettled([searchTracks(query), searchYouTube(query)]);
    if (requestId !== searchRequestIdRef.current) return;

    const audiusTracks = audiusResult.status === "fulfilled" ? audiusResult.value : [];
    const youtubeTracks = youtubeResult.status === "fulfilled" ? youtubeResult.value : [];
    const seen = new Set<string>();
    const combinedTracks = [...audiusTracks, ...youtubeTracks].filter((track) => {
      const key = `${track.source}:${track.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setSearchResults(combinedTracks);
    if (youtubeResult.status === "rejected" && audiusResult.status === "fulfilled") {
      const youtubeError = youtubeResult.reason as { code?: string };
      setSearchMessage(youtubeError.code === "MISSING_API_KEY" ? "Showing Audius results. Add YOUTUBE_API_KEY to enable YouTube results." : "Showing Audius results. YouTube search is temporarily unavailable.");
    } else if (audiusResult.status === "rejected" && youtubeResult.status === "rejected") {
      setSearchMessage("Both music search services are temporarily unavailable. Try again in a moment.");
    }
    setIsSearching(false);
  };

  const handleHeaderSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") void handleSearchSubmit();
  };

  return (
    <div className="min-h-screen overflow-x-hidden text-white">
      <AdaptiveBackdrop track={featuredTrack} />
      <AudioController onReady={handleAudioReady} />
      <Sidebar activeTab={activeTab} onChange={setActiveTab} />

      <main className="relative min-h-screen pb-44 lg:pl-72 lg:pb-36">
        <header className="sticky top-0 z-20 px-4 pb-4 pt-5 sm:px-8 lg:px-12 lg:pt-8">
          <div className="flex items-center gap-3 lg:hidden"><div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[var(--neon-secondary)]"><AudioWaveform size={18} /></div><span className="text-sm font-black tracking-[0.2em]">VIBESTREAM</span><div className="ml-auto flex items-center gap-2"><InstallAppButton compact /><AccountPill compact /></div></div>
          <div className="relative mt-4 lg:max-w-3xl"><div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#10132a]/75 p-2 shadow-xl backdrop-blur-2xl"><Search size={18} className="ml-2 text-white/35" /><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onFocus={() => setIsSearchFocused(true)} onBlur={() => window.setTimeout(() => setIsSearchFocused(false), 150)} onKeyDown={handleHeaderSearchKeyDown} placeholder="Search any song, artist, or vibe across Audius + YouTube..." className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-white outline-none placeholder:text-white/30" />{searchQuery && <button type="button" onClick={() => { setSearchQuery(""); setSubmittedSearchQuery(""); setSearchResults([]); setSearchMessage(null); }} aria-label="Clear search" className="rounded-lg p-1.5 text-white/35 hover:bg-white/10 hover:text-white"><X size={15} /></button>}{isSearching && <LoaderCircle size={16} className="mr-2 animate-spin text-[var(--neon-secondary)]" />}<button type="button" onClick={() => void handleSearchSubmit()} aria-label="Search all music" className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--neon-secondary)] px-3 py-2 text-[11px] font-black text-[#101126] shadow-[0_0_18px_var(--neon-glow)] transition hover:brightness-110 disabled:opacity-50"><Search size={14} /><span className="hidden sm:inline">Search</span></button></div>{isSearchFocused && searchQuery.trim().length >= 2 && <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#11142b]/95 p-2 shadow-2xl backdrop-blur-2xl">{isSuggesting && <div className="px-3 py-3 text-xs text-white/45"><LoaderCircle size={13} className="mr-2 inline animate-spin text-[var(--neon-secondary)]" />Finding matching tracks...</div>}{!isSuggesting && searchSuggestions.map((track) => <button key={`${track.source}:${track.id}`} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => void handleSearchSubmit(`${track.title} ${track.artist}`)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/10"><div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white/10"><Image src={track.artworkUrl} alt="" fill unoptimized sizes="40px" className="object-cover" /></div><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold text-white">{track.title}</span><span className="mt-0.5 block truncate text-[10px] text-white/45">{track.artist} · {track.source === "youtube" ? "YouTube" : "Audius"}</span></span><Search size={14} className="shrink-0 text-white/25" /></button>)}{!isSuggesting && !searchSuggestions.length && <div className="px-3 py-3 text-xs text-white/35">Press Enter to search all music for “{searchQuery.trim()}”.</div>}</div>}</div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{genres.map((genre) => <button key={genre} type="button" onClick={() => { setSelectedGenre(genre); setActiveTab("trending"); }} className={`shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-bold transition ${selectedGenre === genre ? "border-white/20 bg-white text-[#11132a]" : "border-white/10 bg-white/[0.04] text-white/45 hover:border-white/20 hover:text-white"}`}>{genre}</button>)}</div>
        </header>

        <div className="px-4 sm:px-8 lg:px-12">
          {error && <div className="mb-5 flex items-center gap-3 rounded-2xl border border-amber-200/15 bg-amber-200/[0.06] px-4 py-3 text-xs text-amber-100/70"><CircleHelp size={15} className="shrink-0 text-amber-200/70" /><span className="flex-1">{error}</span><button type="button" onClick={handleRetry} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-bold text-amber-100 transition hover:bg-white/10"><RefreshCw size={13} /> Retry</button></div>}
          {searchMessage && <div className="mb-5 rounded-2xl border border-[var(--neon-secondary)]/15 bg-[var(--neon-secondary)]/[0.06] px-4 py-3 text-xs text-white/65">{searchMessage}</div>}

          {activeTab === "recent" ? <RecentlyPlayedView currentTrack={currentTrack} isPlaying={isPlaying} queue={queue} onNavigate={setActiveTab} onPlay={handlePlay} onQueue={handleQueue} /> : activeTab === "liked" ? <LikedSongsView currentTrack={currentTrack} isPlaying={isPlaying} queue={queue} onNavigate={setActiveTab} onPlay={handlePlay} onQueue={handleQueue} /> : activeTab === "playlists" ? <PlaylistsView currentTrack={currentTrack} onNavigate={setActiveTab} onPlay={handlePlay} onQueue={handleQueue} /> : isQueueTab ? <section className="mx-auto max-w-4xl py-8"><div className="mb-8 flex items-end justify-between"><div><p className="text-[10px] font-black uppercase tracking-[0.25em] text-[var(--neon-secondary)]">Your personal signal</p><h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">The queue.</h1><p className="mt-3 max-w-md text-sm leading-6 text-white/40">Everything lined up for the next chapter of your listening session.</p></div><button type="button" onClick={() => usePlayerStore.getState().setQueueOpen(true)} className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-bold text-white/70 transition hover:bg-white/10 sm:flex"><TrendingUp size={15} /> Open drawer</button></div><div className="space-y-2">{queue.length ? queue.map((track, index) => <div key={track.id} className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 transition hover:bg-white/[0.075]"><span className="w-5 text-center text-xs font-black text-white/25">{String(index + 1).padStart(2, "0")}</span><div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl"><Image src={track.artworkUrl} alt="" fill unoptimized sizes="56px" className="object-cover" /></div><button type="button" onClick={() => handlePlay(track)} className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-bold text-white">{track.title}</p><p className="mt-1 truncate text-xs text-white/40">{track.artist} · {track.genre}</p></button><button type="button" onClick={() => handleQueue(track)} aria-label={`Remove ${track.title}`} className="rounded-xl p-2 text-white/30 transition hover:bg-red-400/10 hover:text-red-300"><X size={16} /></button></div>) : <div className="rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center text-sm text-white/35">Your queue is empty. Head back to Discover and add a few tracks.</div>}</div></section> : <>
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.045] shadow-2xl backdrop-blur-xl lg:min-h-[23rem]"><div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,var(--neon-glow),transparent_32%)] opacity-70" /><div className="relative grid items-center gap-4 px-6 py-7 sm:px-10 sm:py-9 lg:grid-cols-[1fr_23rem] lg:px-12"><div className="max-w-xl"><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-[var(--neon-secondary)]"><span className="flex h-2 w-2 animate-pulse rounded-full bg-[var(--neon-secondary)] shadow-[0_0_12px_var(--neon-secondary)]" /> Now playing <span className="text-white/25">/</span> featured drop</div><h1 className="mt-5 max-w-xl text-4xl font-black leading-[0.98] tracking-[-0.045em] text-white sm:text-6xl">Find the sound<br /><span className="bg-gradient-to-r from-white via-white to-[var(--neon-secondary)] bg-clip-text text-transparent">that finds you.</span></h1><p className="mt-5 max-w-md text-sm leading-6 text-white/42">A global pulse of independent sound, selected by the internet and tuned to your mood.</p><div className="mt-7 flex flex-wrap items-center gap-3"><button type="button" onClick={() => handlePlay(featuredTrack)} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-black text-[#101126] shadow-[0_0_26px_rgba(255,255,255,.15)] transition hover:scale-[1.02]">{isPlaying && currentTrack?.id === featuredTrack.id ? "Pause drop" : "Play drop"}<span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#101126] text-white"><ChevronRight size={12} fill="currentColor" /></span></button><span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-[10px] font-bold text-white/45">{featuredTrack.source === "youtube" ? "Powered by YouTube" : "Powered by Audius · 320kbps"}</span></div></div><div className="relative mx-auto h-72 w-full max-w-sm lg:h-[20rem]"><AudioVisualizer audioElement={audioElement} artworkUrl={featuredTrack.artworkUrl} enabled={isVisualizerEnabled} /><div className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="relative h-36 w-36 overflow-hidden rounded-full border border-white/25 bg-[#191034] shadow-[0_0_34px_var(--neon-glow)] sm:h-44 sm:w-44"><Image src={featuredTrack.artworkUrl} alt={`${featuredTrack.title} cover art`} fill unoptimized sizes="176px" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-[#0b0820]/35" /></div></div><div className="pointer-events-none absolute bottom-1 left-1/2 max-w-[16rem] -translate-x-1/2 text-center"><p className="truncate text-xs font-black text-white drop-shadow-lg">{featuredTrack.title}</p><p className="truncate text-[10px] font-semibold text-white/55">{featuredTrack.artist}</p></div></div></div></section>

            <section className="mt-10"><div className="flex items-end justify-between gap-4"><div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[var(--neon-primary)]"><Sparkles size={13} /> {submittedSearchQuery ? "All-engine search" : activeTab === "trending" ? "The pulse right now" : "Made for your frequency"}</div><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{submittedSearchQuery ? `Results for “${submittedSearchQuery}”` : activeTab === "trending" ? `${selectedGenre} is moving` : "Fresh drops to explore"}</h2></div><span className="hidden text-xs font-semibold text-white/25 sm:block">{visibleTracks.length} signals</span></div>{isLoading && !submittedSearchQuery && <div className="mt-6 flex items-center gap-2 text-xs text-white/35"><LoaderCircle size={14} className="animate-spin text-[var(--neon-secondary)]" /> Syncing with Audius discovery nodes...</div>}{!isLoading && !visibleTracks.length && submittedSearchQuery && <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/35">No tracks landed for that search yet. Try another frequency.</div>}<div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{visibleTracks.map((track) => <TrackCard key={`${track.source}:${track.id}`} track={track} isActive={currentTrack?.id === track.id && currentTrack.source === track.source} isPlaying={isPlaying} inQueue={queue.some((item) => item.id === track.id && item.source === track.source)} onPlay={() => handlePlay(track)} onQueue={() => handleQueue(track)} />)}</div></section>

            <section className="mt-12 grid gap-4 md:grid-cols-3"><div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--neon-primary)]/15 text-[var(--neon-primary)]"><TrendingUp size={18} /></div><p className="mt-5 text-sm font-bold text-white">Always moving</p><p className="mt-2 text-xs leading-5 text-white/35">A live feed that follows what the world is replaying.</p></div><div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]"><AudioWaveform size={18} /></div><p className="mt-5 text-sm font-bold text-white">Studio-grade signal</p><p className="mt-2 text-xs leading-5 text-white/35">Direct streams and a reactive visualizer keep you in the moment.</p></div><div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/65"><Sparkles size={18} /></div><p className="mt-5 text-sm font-bold text-white">Your vibe, adaptive</p><p className="mt-2 text-xs leading-5 text-white/35">Artwork colors flow into every layer of the listening space.</p></div></section>
          </>}
        </div>
      </main>
      <YouTubeMiniPlayer audioElement={audioElement} onSeekReady={handleYouTubeSeekReady} />
      <FxStudioPanel />
      <PlayerDock onSeek={handleSeek} onTogglePlay={handleTogglePlay} />
      <QueueDrawer />
      <AddToPlaylistModal />
      <LibraryFeedback />
    </div>
  );
}
