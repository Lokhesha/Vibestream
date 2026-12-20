"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Globe2, LoaderCircle, Search, Sparkles } from "lucide-react";
import { TrackCard } from "@/components/cards/TrackCard";
import { extractYouTubeVideoId, getGlobalHits, getYouTubeOEmbed, searchYouTube, youtubeRegions, type YouTubeRegion, type YouTubeSearchErrorCode } from "@/lib/engines/youtube";
import type { Track } from "@/types/music";

interface GlobalSearchRequest {
  query: string;
  requestId: number;
}

interface GlobalHitsViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  queue: Track[];
  searchRequest?: GlobalSearchRequest | null;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
}

function SearchSkeleton() {
  return <div className="overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/[0.045] p-2.5"><div className="aspect-square animate-pulse rounded-[1rem] bg-white/10" /><div className="space-y-2 px-1.5 pb-2 pt-3"><div className="h-3 w-3/4 animate-pulse rounded bg-white/10" /><div className="h-2.5 w-1/2 animate-pulse rounded bg-white/[0.07]" /></div></div>;
}

export function GlobalHitsView({ currentTrack, isPlaying, queue, searchRequest, onPlay, onQueue }: GlobalHitsViewProps) {
  const [region, setRegion] = useState<YouTubeRegion>("Global");
  const [searchInput, setSearchInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageCode, setMessageCode] = useState<YouTubeSearchErrorCode | null>(null);
  const runIdRef = useRef(0);
  const handledExternalRequestRef = useRef<number | null>(null);

  const curatedTracks = useMemo(() => getGlobalHits(region), [region]);

  const runSearch = useCallback(async (value: string) => {
    const input = value.trim();
    const runId = ++runIdRef.current;
    setSearchInput(value);
    setMessage(null);
    setMessageCode(null);
    if (!input) {
      setSubmittedQuery("");
      setSearchResults([]);
      setIsLoading(false);
      return;
    }

    const videoId = extractYouTubeVideoId(input);
    setIsLoading(true);
    if (videoId) {
      setSubmittedQuery("");
      setSearchResults([]);
      try {
        const track = await getYouTubeOEmbed(videoId);
        if (runId === runIdRef.current) {
          onPlay(track);
          setSearchInput("");
        }
      } catch (error) {
        if (runId === runIdRef.current) setMessage(error instanceof Error ? error.message : "That YouTube video could not be loaded.");
      } finally {
        if (runId === runIdRef.current) setIsLoading(false);
      }
      return;
    }

    setSubmittedQuery(input);
    try {
      const results = await searchYouTube(input);
      if (runId === runIdRef.current) setSearchResults(results);
    } catch (error) {
      if (runId === runIdRef.current) {
        const searchError = error as Partial<{ code: YouTubeSearchErrorCode }>;
        setMessageCode(searchError.code ?? "API_ERROR");
        setMessage(error instanceof Error ? error.message : "YouTube search is temporarily unavailable. Please try again.");
        setSearchResults([]);
      }
    } finally {
      if (runId === runIdRef.current) setIsLoading(false);
    }
  }, [onPlay]);

  useEffect(() => {
    if (!searchRequest || handledExternalRequestRef.current === searchRequest.requestId) return;
    handledExternalRequestRef.current = searchRequest.requestId;
    void runSearch(searchRequest.query);
  }, [runSearch, searchRequest]);

  const clearSearch = () => {
    runIdRef.current += 1;
    setSearchInput("");
    setSubmittedQuery("");
    setSearchResults([]);
    setMessage(null);
    setMessageCode(null);
    setIsLoading(false);
  };

  const renderCards = (tracks: Track[]) => <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{tracks.map((track) => <TrackCard key={track.id} track={track} isActive={currentTrack?.id === track.id && currentTrack.source === "youtube"} isPlaying={isPlaying} inQueue={queue.some((item) => item.id === track.id)} onPlay={() => onPlay(track)} onQueue={() => onQueue(track)} />)}</div>;

  return (
    <section className="py-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl backdrop-blur-xl sm:p-9">
        <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-[var(--neon-secondary)]/10 blur-[90px]" />
        <div className="relative max-w-2xl">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-[var(--neon-secondary)]"><Globe2 size={14} /> YouTube dual-engine</div>
          <h1 className="mt-4 text-4xl font-black tracking-[-0.04em] text-white sm:text-6xl">Global Hits<span className="text-[var(--neon-secondary)]">.</span></h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Search any song or artist and play it through the official YouTube player, or explore the regional picks below.</p>
        </div>
        <div className="relative mt-8 flex flex-col gap-2 rounded-2xl border border-[var(--neon-secondary)]/20 bg-black/25 p-2 shadow-[0_0_28px_var(--neon-glow)] sm:flex-row">
          <div className="flex flex-1 items-center gap-2"><Search size={18} className="ml-2 shrink-0 text-[var(--neon-secondary)]" /><input aria-label="Search any song or artist" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void runSearch(searchInput); }} placeholder="Search any song or artist (e.g. Blinding Lights, Kesariya, Starboy)..." className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm text-white outline-none placeholder:text-white/30" /></div>
          <button type="button" onClick={() => void runSearch(searchInput)} disabled={isLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--neon-secondary)] px-5 py-3 text-xs font-black text-[#101126] shadow-[0_0_22px_var(--neon-glow)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{isLoading ? <LoaderCircle size={15} className="animate-spin" /> : <Search size={15} />} Search</button>
        </div>
        {message && <div className={`mt-3 rounded-xl border px-4 py-3 text-xs font-semibold ${messageCode === "MISSING_API_KEY" ? "border-amber-200/20 bg-amber-200/[0.08] text-amber-100/80" : "border-red-300/15 bg-red-300/[0.06] text-red-100/75"}`}>{message}</div>}
      </div>

      {(isLoading || submittedQuery) && <section className="mt-8"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[0.22em] text-[var(--neon-primary)]">YouTube results</p><h2 className="mt-2 text-2xl font-black tracking-tight">{submittedQuery ? `Results for “${submittedQuery}”` : "Searching the signal"}</h2></div>{submittedQuery && <button type="button" onClick={clearSearch} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] font-bold text-white/60 transition hover:bg-white/10 hover:text-white">Clear Search</button>}</div>{isLoading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <SearchSkeleton key={index} />)}</div> : searchResults.length ? renderCards(searchResults) : <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-white/35">No YouTube songs matched that search. Try another artist or title.</div>}</section>}

      <div className="mt-9 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[var(--neon-primary)]"><Sparkles size={13} /> Explore by region</div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{youtubeRegions.map((item) => <button key={item} type="button" onClick={() => setRegion(item)} className={`shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-bold transition ${region === item ? "border-[var(--neon-secondary)]/50 bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]" : "border-white/10 bg-white/[0.04] text-white/45 hover:text-white"}`}>{item}</button>)}</div>
      <div className="mt-6 flex items-center justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[0.22em] text-white/35">Curated catalog</p><h2 className="mt-2 text-2xl font-black tracking-tight">{region} picks</h2></div>{submittedQuery && <button type="button" onClick={clearSearch} className="text-xs font-bold text-[var(--neon-secondary)] hover:text-white">Clear Search</button>}</div>
      <div className="mt-5">{renderCards(curatedTracks)}</div>
      <div className="mt-6 flex items-center gap-2 text-xs text-white/30"><Check size={14} className="text-[var(--neon-secondary)]" /> Curated Global Hits work without an API key. Live song search uses <code className="rounded bg-white/10 px-1.5 py-0.5 text-white/55">YOUTUBE_API_KEY</code>.</div>
    </section>
  );
}
