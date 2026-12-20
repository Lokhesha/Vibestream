import { create } from "zustand";
import type { FxPreset, ThemeColors, Track } from "@/types/music";

export interface RecentlyPlayedItem extends Track {
  playedAt: number;
}

const RECENTLY_PLAYED_STORAGE_KEY = "vibestream_recently_played";

const defaultTheme: ThemeColors = {
  primary: "#9b5cff",
  secondary: "#19e6d4",
  glow: "rgba(155, 92, 255, 0.38)",
};

const fxPresets: Record<Exclude<FxPreset, "custom">, { playbackRate: number; reverbMix: number; bassGain: number }> = {
  normal: { playbackRate: 1, reverbMix: 0, bassGain: 0 },
  slowed_reverb: { playbackRate: 0.84, reverbMix: 0.45, bassGain: 3 },
  nightcore: { playbackRate: 1.22, reverbMix: 0.1, bassGain: 2 },
  bass_boost: { playbackRate: 1, reverbMix: 0.05, bassGain: 11 },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function saveRecentlyPlayed(items: RecentlyPlayedItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENTLY_PLAYED_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Private browsing and storage quotas should never interrupt playback.
  }
}

function historyKey(track: Pick<Track, "id" | "source">) {
  return `${track.source}:${track.id}`;
}

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isQueueOpen: boolean;
  isVisualizerEnabled: boolean;
  themeColors: ThemeColors;
  fxPreset: FxPreset;
  playbackRate: number;
  reverbMix: number;
  bassGain: number;
  fxPanelOpen: boolean;
  recentlyPlayed: RecentlyPlayedItem[];
  playTrack: (track: Track, autoplay?: boolean) => void;
  resetPlayback: () => void;
  setCurrentTrack: (track: Track | null) => void;
  hydrateRecentlyPlayed: () => void;
  removeFromRecentlyPlayed: (id: string, source: Track["source"]) => void;
  clearRecentlyPlayed: () => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (trackId: string) => void;
  setQueue: (tracks: Track[]) => void;
  setThemeColors: (colors: ThemeColors) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setPlaying: (isPlaying: boolean) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setQueueOpen: (isOpen: boolean) => void;
  setVisualizerEnabled: (enabled: boolean) => void;
  setFxPreset: (preset: FxPreset) => void;
  applyFxPreset: (preset: Exclude<FxPreset, "custom">) => void;
  setPlaybackRate: (rate: number) => void;
  setReverbMix: (mix: number) => void;
  setBassGain: (gain: number) => void;
  setFxPanelOpen: (isOpen: boolean) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.78,
  isMuted: false,
  isQueueOpen: false,
  isVisualizerEnabled: true,
  themeColors: defaultTheme,
  fxPreset: "normal",
  playbackRate: 1,
  reverbMix: 0,
  bassGain: 0,
  fxPanelOpen: false,
  recentlyPlayed: [],
  playTrack: (track, autoplay = true) => set((state) => {
    const nextHistory: RecentlyPlayedItem[] = [
      { ...track, playedAt: Date.now() },
      ...state.recentlyPlayed.filter((item) => historyKey(item) !== historyKey(track)),
    ].slice(0, 50);
    saveRecentlyPlayed(nextHistory);
    return { currentTrack: track, isPlaying: autoplay, currentTime: 0, duration: track.duration, recentlyPlayed: nextHistory };
  }),
  resetPlayback: () => set({ currentTrack: null, queue: [], isPlaying: false, currentTime: 0, duration: 0 }),
  setCurrentTrack: (track) => set({ currentTrack: track, isPlaying: false, currentTime: 0, duration: track?.duration ?? 0 }),
  hydrateRecentlyPlayed: () => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(RECENTLY_PLAYED_STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored) as RecentlyPlayedItem[];
      if (Array.isArray(parsed)) set({ recentlyPlayed: parsed.slice(0, 50) });
    } catch {
      set({ recentlyPlayed: [] });
    }
  },
  removeFromRecentlyPlayed: (id, source) => set((state) => {
    const nextHistory = state.recentlyPlayed.filter((item) => !(item.id === id && item.source === source));
    saveRecentlyPlayed(nextHistory);
    return { recentlyPlayed: nextHistory };
  }),
  clearRecentlyPlayed: () => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(RECENTLY_PLAYED_STORAGE_KEY);
      } catch {
        // Storage failures should not affect the in-memory history state.
      }
    }
    set({ recentlyPlayed: [] });
  },
  togglePlay: () => set((state) => ({ isPlaying: state.currentTrack ? !state.isPlaying : false })),
  nextTrack: () => {
    const { queue, currentTrack } = get();
    if (!queue.length) return;
    const currentIndex = currentTrack ? queue.findIndex((track) => track.id === currentTrack.id) : -1;
    const next = queue[(currentIndex + 1) % queue.length];
    if (next) get().playTrack(next);
  },
  prevTrack: () => {
    const { queue, currentTrack, currentTime } = get();
    if (currentTime > 3) {
      set({ currentTime: 0 });
      return;
    }
    if (!queue.length) return;
    const currentIndex = currentTrack ? queue.findIndex((track) => track.id === currentTrack.id) : 0;
    const previous = queue[(currentIndex - 1 + queue.length) % queue.length];
    if (previous) get().playTrack(previous);
  },
  addToQueue: (track) => set((state) => (state.queue.some((item) => item.id === track.id) ? state : { queue: [...state.queue, track] })),
  removeFromQueue: (trackId) => set((state) => ({ queue: state.queue.filter((track) => track.id !== trackId) })),
  setQueue: (tracks) => set({ queue: tracks }),
  setThemeColors: (colors) => set({ themeColors: colors }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setVolume: (volume) => set({ volume, isMuted: volume === 0 }),
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setQueueOpen: (isQueueOpen) => set({ isQueueOpen }),
  setVisualizerEnabled: (isVisualizerEnabled) => set({ isVisualizerEnabled }),
  setFxPreset: (fxPreset) => set({ fxPreset }),
  applyFxPreset: (fxPreset) => set({ fxPreset, ...fxPresets[fxPreset] }),
  setPlaybackRate: (playbackRate) => set({ playbackRate: clamp(playbackRate, 0.75, 1.35), fxPreset: "custom" }),
  setReverbMix: (reverbMix) => set({ reverbMix: clamp(reverbMix, 0, 0.75), fxPreset: "custom" }),
  setBassGain: (bassGain) => set({ bassGain: clamp(bassGain, 0, 14), fxPreset: "custom" }),
  setFxPanelOpen: (fxPanelOpen) => set({ fxPanelOpen }),
}));
