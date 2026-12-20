"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Pause, Play, Video } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";

interface YouTubePlayerInstance {
  destroy: () => void;
  cueVideoById: (videoId: string) => void;
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
}

interface YouTubeApi {
  Player: new (element: HTMLElement, options: { videoId: string; height: string; width: string; playerVars: Record<string, number>; events: { onReady: () => void; onStateChange: (event: { data: number }) => void } }) => YouTubePlayerInstance;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; CUED: number };
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi() {
  if (typeof window === "undefined") return Promise.reject(new Error("YouTube is browser-only."));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const scriptId = "youtube-iframe-api";
    const existing = document.getElementById(scriptId);
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error("YouTube Player API did not initialize."));
    };
    if (!existing) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("YouTube Player API could not load."));
      document.head.appendChild(script);
    }
  });
  return youtubeApiPromise;
}

interface YouTubeMiniPlayerProps {
  audioElement: HTMLAudioElement | null;
  onSeekReady: (seek: ((time: number) => void) | null) => void;
}

export function YouTubeMiniPlayer({ audioElement, onSeekReady }: YouTubeMiniPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const activeVideoRef = useRef<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const volume = usePlayerStore((state) => state.volume);
  const isMuted = usePlayerStore((state) => state.isMuted);
  const playbackRate = usePlayerStore((state) => state.playbackRate);
  const setPlaying = usePlayerStore((state) => state.setPlaying);
  const setCurrentTime = usePlayerStore((state) => state.setCurrentTime);
  const setDuration = usePlayerStore((state) => state.setDuration);
  const nextTrack = usePlayerStore((state) => state.nextTrack);

  const isYouTube = currentTrack?.source === "youtube";

  useEffect(() => {
    let disposed = false;
    if (!isYouTube || !currentTrack) {
      playerRef.current?.pauseVideo();
      onSeekReady(null);
      return;
    }
    audioElement?.pause();
    const trackId = currentTrack.id;

    void loadYouTubeApi().then((api) => {
      if (disposed || !containerRef.current) return;
      const handleStateChange = (event: { data: number }) => {
        const active = usePlayerStore.getState().currentTrack;
        if (active?.source !== "youtube" || active.id !== trackId) return;
        if (event.data === api.PlayerState.PLAYING) setPlaying(true);
        if (event.data === api.PlayerState.PAUSED) setPlaying(false);
        if (event.data === api.PlayerState.ENDED) nextTrack();
      };
      if (!playerRef.current) {
        playerRef.current = new api.Player(containerRef.current, {
          videoId: trackId,
          height: "100%",
          width: "100%",
          playerVars: { autoplay: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: () => {
              activeVideoRef.current = trackId;
              onSeekReady((time) => playerRef.current?.seekTo(time, true));
              if (usePlayerStore.getState().isPlaying) playerRef.current?.playVideo();
            },
            onStateChange: handleStateChange,
          },
        });
      } else if (activeVideoRef.current !== trackId) {
        activeVideoRef.current = trackId;
        playerRef.current.loadVideoById(trackId);
        onSeekReady((time) => playerRef.current?.seekTo(time, true));
      }
    }).catch(() => {
      if (!disposed) setPlaying(false);
    });

    return () => {
      disposed = true;
    };
  }, [audioElement, currentTrack, isYouTube, nextTrack, onSeekReady, setPlaying]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !isYouTube) return;
    if (isPlaying) player.playVideo();
    else player.pauseVideo();
  }, [isPlaying, isYouTube]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !isYouTube) return;
    player.setVolume(isMuted ? 0 : volume * 100);
    if (isMuted) player.mute(); else player.unMute();
  }, [isMuted, isYouTube, volume]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !isYouTube) return;
    try { player.setPlaybackRate(playbackRate); } catch { /* YouTube may reject custom rates. */ }
  }, [isYouTube, playbackRate]);

  useEffect(() => {
    if (!isYouTube) return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        if (typeof player.getPlayerState !== "function" || player.getPlayerState() < 0) return;
        const nextTime = player.getCurrentTime();
        const nextDuration = player.getDuration();
        if (Number.isFinite(nextTime)) setCurrentTime(nextTime);
        if (Number.isFinite(nextDuration) && nextDuration > 0) setDuration(nextDuration);
      } catch {
        // The IFrame API can expose its player object before all methods are ready.
      }
    }, 350);
    return () => window.clearInterval(timer);
  }, [isYouTube, setCurrentTime, setDuration]);

  const handleMiniToggle = () => {
    if (isPlaying) playerRef.current?.pauseVideo();
    else playerRef.current?.playVideo();
    setPlaying(!isPlaying);
  };

  return <div className={`fixed bottom-[10.5rem] right-3 z-40 overflow-hidden rounded-2xl border border-white/15 bg-[#10142c]/90 shadow-2xl backdrop-blur-xl transition-all sm:right-6 lg:bottom-24 ${isYouTube ? "opacity-100" : "pointer-events-none opacity-0"} ${isExpanded ? "w-[min(22.5rem,calc(100vw-1.5rem))]" : "w-[min(17.5rem,calc(100vw-1.5rem))]"}`}><div ref={containerRef} className="aspect-video w-full bg-black" /><div className="flex items-center gap-2 border-t border-white/10 px-3 py-2"><Video size={14} className="text-red-400" /><p className="min-w-0 flex-1 truncate text-[11px] font-bold text-white/75">{currentTrack?.title ?? "Global Hit"}</p><button type="button" onClick={handleMiniToggle} aria-label={isPlaying ? "Pause YouTube" : "Play YouTube"} className="rounded-lg p-1.5 text-white/70 hover:bg-white/10">{isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</button><button type="button" onClick={() => setIsExpanded(!isExpanded)} aria-label={isExpanded ? "Shrink YouTube player" : "Expand YouTube player"} className="rounded-lg p-1.5 text-white/45 hover:bg-white/10 hover:text-white">{isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button></div></div>;
}
