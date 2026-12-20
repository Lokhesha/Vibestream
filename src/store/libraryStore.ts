import { create } from "zustand";
import { getSupabaseClient } from "@/lib/supabase/client";
import { getSyncErrorMessage, syncLibraryState } from "@/lib/supabase/librarySync";
import type { Track } from "@/types/music";

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  tracks: Track[];
}

type TrackSource = Track["source"];

const LIKED_TRACKS_STORAGE_KEY = "vibestream_liked_tracks";
const PLAYLISTS_STORAGE_KEY = "vibestream_playlists";

function trackKey(track: Pick<Track, "id" | "source">) {
  return `${track.source}:${track.id}`;
}

function saveLibrary(likedTracks: Track[], playlists: Playlist[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LIKED_TRACKS_STORAGE_KEY, JSON.stringify(likedTracks));
    window.localStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(playlists));
  } catch {
    // Storage failures must not interrupt playback or library interactions.
  }
}

function isTrack(value: unknown): value is Track {
  if (!value || typeof value !== "object") return false;
  const track = value as Partial<Track>;
  return typeof track.id === "string" && typeof track.title === "string" && typeof track.artist === "string" && (track.source === "audius" || track.source === "youtube");
}

function uniqueTracks(values: unknown): Track[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  return values.filter(isTrack).filter((track) => {
    const key = trackKey(track);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizePlaylists(values: unknown): Playlist[] {
  if (!Array.isArray(values)) return [];
  return values.filter((value): value is Playlist => Boolean(value && typeof value === "object" && typeof (value as Playlist).id === "string" && typeof (value as Playlist).name === "string" && typeof (value as Playlist).createdAt === "number"))
    .map((playlist) => ({ ...playlist, tracks: uniqueTracks(playlist.tracks) }));
}

function createPlaylistId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

let syncVersion = 0;

function syncAfterMutation(previousLikedTracks: Track[], previousPlaylists: Playlist[], nextLikedTracks: Track[], nextPlaylists: Playlist[], rollback: () => void) {
  const client = getSupabaseClient();
  if (!client) return;
  const version = ++syncVersion;
  void client.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    const userId = data.session?.user.id;
    if (!userId) return;
    return syncLibraryState(userId, nextLikedTracks, nextPlaylists);
  }).catch((error: unknown) => {
    console.warn(`[VibeStream] Optimistic library sync failed: ${getSyncErrorMessage(error)}`, error);
    if (version !== syncVersion) return;
    saveLibrary(previousLikedTracks, previousPlaylists);
    rollback();
  });
}

interface LibraryState {
  likedTracks: Track[];
  playlists: Playlist[];
  playlistModalTrack: Track | null;
  toastMessage: string | null;
  hydrateLibrary: () => void;
  toggleLike: (track: Track) => void;
  isLiked: (id: string, source: TrackSource) => boolean;
  createPlaylist: (name: string, initialTrack?: Track) => string | null;
  renamePlaylist: (playlistId: string, newName: string) => void;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => boolean;
  removeTrackFromPlaylist: (playlistId: string, trackId: string, source: TrackSource) => void;
  openPlaylistModal: (track: Track) => void;
  closePlaylistModal: () => void;
  dismissToast: () => void;
  replaceLibrary: (likedTracks: Track[], playlists: Playlist[], toastMessage?: string | null) => void;
  showToast: (message: string) => void;
  resetLibrary: () => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  likedTracks: [],
  playlists: [],
  playlistModalTrack: null,
  toastMessage: null,
  hydrateLibrary: () => {
    if (typeof window === "undefined") return;
    try {
      const liked = JSON.parse(window.localStorage.getItem(LIKED_TRACKS_STORAGE_KEY) ?? "[]") as unknown;
      const playlists = JSON.parse(window.localStorage.getItem(PLAYLISTS_STORAGE_KEY) ?? "[]") as unknown;
      set({ likedTracks: uniqueTracks(liked), playlists: normalizePlaylists(playlists) });
    } catch {
      set({ likedTracks: [], playlists: [] });
    }
  },
  toggleLike: (track) => {
    const previous = get();
    const liked = previous.likedTracks.some((item) => trackKey(item) === trackKey(track));
    const likedTracks = liked ? previous.likedTracks.filter((item) => trackKey(item) !== trackKey(track)) : [track, ...previous.likedTracks];
    const toastMessage = liked ? "Removed from Liked Songs" : "Added to Liked Songs";
    saveLibrary(likedTracks, previous.playlists);
    set({ likedTracks, toastMessage });
    syncAfterMutation(previous.likedTracks, previous.playlists, likedTracks, previous.playlists, () => set({ likedTracks: previous.likedTracks, playlists: previous.playlists, toastMessage: "Cloud sync failed. Your local library was restored." }));
  },
  isLiked: (id, source) => get().likedTracks.some((track) => track.id === id && track.source === source),
  createPlaylist: (name, initialTrack) => {
    const trimmedName = name.trim();
    if (!trimmedName) return null;
    const playlist: Playlist = { id: createPlaylistId(), name: trimmedName, createdAt: Date.now(), tracks: initialTrack ? [initialTrack] : [] };
    const previous = get();
    const playlists = [...previous.playlists, playlist];
    saveLibrary(previous.likedTracks, playlists);
    set({ playlists, toastMessage: initialTrack ? `Saved to ${trimmedName}` : `Created ${trimmedName}` });
    syncAfterMutation(previous.likedTracks, previous.playlists, previous.likedTracks, playlists, () => set({ likedTracks: previous.likedTracks, playlists: previous.playlists, toastMessage: "Cloud sync failed. Your local library was restored." }));
    return playlist.id;
  },
  renamePlaylist: (playlistId, newName) => {
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const previous = get();
    const playlists = previous.playlists.map((playlist) => playlist.id === playlistId ? { ...playlist, name: trimmedName } : playlist);
    saveLibrary(previous.likedTracks, playlists);
    set({ playlists, toastMessage: `Renamed to ${trimmedName}` });
    syncAfterMutation(previous.likedTracks, previous.playlists, previous.likedTracks, playlists, () => set({ likedTracks: previous.likedTracks, playlists: previous.playlists, toastMessage: "Cloud sync failed. Your local library was restored." }));
  },
  deletePlaylist: (playlistId) => {
    const previous = get();
    const deleted = previous.playlists.find((playlist) => playlist.id === playlistId);
    const playlists = previous.playlists.filter((playlist) => playlist.id !== playlistId);
    saveLibrary(previous.likedTracks, playlists);
    set({ playlists, toastMessage: deleted ? `Deleted ${deleted.name}` : previous.toastMessage });
    syncAfterMutation(previous.likedTracks, previous.playlists, previous.likedTracks, playlists, () => set({ likedTracks: previous.likedTracks, playlists: previous.playlists, toastMessage: "Cloud sync failed. Your local library was restored." }));
  },
  addTrackToPlaylist: (playlistId, track) => {
    const playlist = get().playlists.find((item) => item.id === playlistId);
    if (!playlist || playlist.tracks.some((item) => trackKey(item) === trackKey(track))) {
      if (playlist) set({ toastMessage: `${track.title} is already in ${playlist.name}` });
      return false;
    }
    const previous = get();
    const playlists = previous.playlists.map((item) => item.id === playlistId ? { ...item, tracks: [...item.tracks, track] } : item);
    saveLibrary(previous.likedTracks, playlists);
    set({ playlists, toastMessage: `Saved to ${playlist.name}` });
    syncAfterMutation(previous.likedTracks, previous.playlists, previous.likedTracks, playlists, () => set({ likedTracks: previous.likedTracks, playlists: previous.playlists, toastMessage: "Cloud sync failed. Your local library was restored." }));
    return true;
  },
  removeTrackFromPlaylist: (playlistId, trackId, source) => {
    const previous = get();
    const playlist = previous.playlists.find((item) => item.id === playlistId);
    const playlists = previous.playlists.map((item) => item.id === playlistId ? { ...item, tracks: item.tracks.filter((track) => !(track.id === trackId && track.source === source)) } : item);
    saveLibrary(previous.likedTracks, playlists);
    set({ playlists, toastMessage: playlist ? `Removed from ${playlist.name}` : previous.toastMessage });
    syncAfterMutation(previous.likedTracks, previous.playlists, previous.likedTracks, playlists, () => set({ likedTracks: previous.likedTracks, playlists: previous.playlists, toastMessage: "Cloud sync failed. Your local library was restored." }));
  },
  openPlaylistModal: (track) => set({ playlistModalTrack: track }),
  closePlaylistModal: () => set({ playlistModalTrack: null }),
  dismissToast: () => set({ toastMessage: null }),
  replaceLibrary: (likedTracks, playlists, toastMessage = null) => {
    saveLibrary(likedTracks, playlists);
    set({ likedTracks, playlists, toastMessage });
  },
  showToast: (message) => set({ toastMessage: message }),
  resetLibrary: () => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(LIKED_TRACKS_STORAGE_KEY);
        window.localStorage.removeItem(PLAYLISTS_STORAGE_KEY);
      } catch {
        // The in-memory reset still protects the next account from stale data.
      }
    }
    set({ likedTracks: [], playlists: [], playlistModalTrack: null, toastMessage: null });
  },
}));
