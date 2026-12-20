import { getSupabaseClient } from "@/lib/supabase/client";
import type { Playlist } from "@/store/libraryStore";
import type { Track } from "@/types/music";

export interface CloudLibrarySnapshot {
  likedTracks: Track[];
  playlists: Playlist[];
}

export function getTrackKey(track: Pick<Track, "source" | "id">) {
  return `${track.source}:${track.id}`;
}

export function getSyncErrorMessage(error: unknown) {
  if (error && typeof error === "object") {
    const details = error as { code?: string; message?: string; details?: string; hint?: string };
    const message = details.message?.trim();
    if (details.code === "42501" || message?.toLowerCase().includes("permission denied")) {
      return "Supabase permissions are missing for the authenticated role. Run supabase/schema.sql in the Supabase SQL Editor.";
    }
    if (details.code === "42P01" || message?.toLowerCase().includes("does not exist")) {
      return "Supabase library tables are missing. Run supabase/schema.sql in the Supabase SQL Editor.";
    }
    if (message) return message;
    if (details.details) return details.details;
    if (details.hint) return details.hint;
  }
  if (error instanceof Error && error.message) return error.message;
  return "Supabase is temporarily unavailable. Your local library is still safe.";
}

function logSyncError(operation: string, error: unknown) {
  // Keep the complete error available for debugging without turning an
  // expected cloud-sync outage into a Next.js development-overlay error.
  console.warn(`[VibeStream] Supabase ${operation} failed: ${getSyncErrorMessage(error)}`, error);
}

function isTrack(value: unknown): value is Track {
  if (!value || typeof value !== "object") return false;
  const track = value as Partial<Track>;
  return typeof track.id === "string" && typeof track.title === "string" && typeof track.artist === "string" && (track.source === "audius" || track.source === "youtube");
}

function serializeTrack(track: Track) {
  return JSON.parse(JSON.stringify(track)) as Track;
}

function uniqueTracks(tracks: unknown[]) {
  const seen = new Set<string>();
  return tracks.filter(isTrack).filter((track) => {
    const key = getTrackKey(track);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function playlistNameKey(name: string) {
  return name.trim().toLowerCase();
}

async function requireActiveSession(expectedUserId: string) {
  const client = getSupabaseClient();
  if (!client) throw new Error("Supabase is not configured.");
  const { data, error } = await client.auth.getSession();
  if (error) {
    logSyncError("getSession", error);
    throw error;
  }
  const activeUserId = data.session?.user.id;
  if (!activeUserId || activeUserId !== expectedUserId) {
    const error = new Error("No active Supabase session is available for library sync.");
    logSyncError("session check", error);
    throw error;
  }
  return { client, userId: activeUserId };
}

export async function fetchCloudLibrary(userId: string): Promise<CloudLibrarySnapshot> {
  try {
    const { client, userId: activeUserId } = await requireActiveSession(userId);
    const [{ data: likedRows, error: likedError }, { data: playlistRows, error: playlistError }, { data: trackRows, error: trackError }] = await Promise.all([
      client.from("liked_tracks").select("track_key,track_data").eq("user_id", activeUserId),
      client.from("playlists").select("id,name,created_at").eq("user_id", activeUserId).order("created_at", { ascending: true }),
      client.from("playlist_tracks").select("playlist_id,track_data,position").eq("user_id", activeUserId).order("position", { ascending: true }),
    ]);
    if (likedError) throw likedError;
    if (playlistError) throw playlistError;
    if (trackError) throw trackError;

    const tracksByPlaylist = new Map<string, Track[]>();
    for (const row of trackRows ?? []) {
      const track = isTrack(row.track_data) ? row.track_data : null;
      if (!track || typeof row.playlist_id !== "string") continue;
      tracksByPlaylist.set(row.playlist_id, [...(tracksByPlaylist.get(row.playlist_id) ?? []), track]);
    }
    return {
      likedTracks: uniqueTracks((likedRows ?? []).map((row) => row.track_data)),
      playlists: (playlistRows ?? []).map((row) => ({ id: row.id, name: row.name, createdAt: new Date(row.created_at).getTime(), tracks: uniqueTracks(tracksByPlaylist.get(row.id) ?? []) })),
    };
  } catch (error) {
    logSyncError("fetchCloudLibrary", error);
    throw error;
  }
}

export async function syncLibraryState(userId: string, likedTracks: Track[], playlists: Playlist[]): Promise<CloudLibrarySnapshot> {
  try {
    const { client, userId: activeUserId } = await requireActiveSession(userId);
    const cleanLikedTracks = uniqueTracks(likedTracks).map(serializeTrack);
    const cleanPlaylists = playlists.map((playlist) => ({ ...playlist, tracks: uniqueTracks(playlist.tracks).map(serializeTrack) }));

    const { data: existingLikedRows, error: existingLikedError } = await client.from("liked_tracks").select("track_key").eq("user_id", activeUserId);
    if (existingLikedError) throw existingLikedError;
    const desiredLikedKeys = new Set(cleanLikedTracks.map(getTrackKey));
    for (const row of existingLikedRows ?? []) {
      if (!desiredLikedKeys.has(row.track_key)) {
        const { error } = await client.from("liked_tracks").delete().eq("user_id", activeUserId).eq("track_key", row.track_key);
        if (error) throw error;
      }
    }
    if (cleanLikedTracks.length) {
      const { error } = await client.from("liked_tracks").upsert(cleanLikedTracks.map((track) => ({ user_id: activeUserId, track_key: getTrackKey(track), source: track.source, track_id: track.id, track_data: track })), { onConflict: "user_id,track_key" });
      if (error) throw error;
    }

    const { data: existingPlaylists, error: existingPlaylistsError } = await client.from("playlists").select("id,name,created_at").eq("user_id", activeUserId);
    if (existingPlaylistsError) throw existingPlaylistsError;
    const desiredPlaylistNames = new Set(cleanPlaylists.map((playlist) => playlistNameKey(playlist.name)));
    for (const existing of existingPlaylists ?? []) {
      if (!desiredPlaylistNames.has(playlistNameKey(existing.name))) {
        const { error } = await client.from("playlists").delete().eq("user_id", activeUserId).eq("id", existing.id);
        if (error) throw error;
      }
    }

    const syncedPlaylists: Playlist[] = [];
    for (const playlist of cleanPlaylists) {
      const existing = (existingPlaylists ?? []).find((item) => playlistNameKey(item.name) === playlistNameKey(playlist.name));
      let playlistId: string;
      let createdAt = playlist.createdAt;
      if (existing) {
        const { data, error } = await client.from("playlists").update({ name: playlist.name }).eq("user_id", activeUserId).eq("id", existing.id).select("id,created_at").single();
        if (error) throw error;
        playlistId = data.id;
        createdAt = new Date(data.created_at).getTime();
      } else {
        const { data, error } = await client.from("playlists").insert({ user_id: activeUserId, name: playlist.name }).select("id,created_at").single();
        if (error) throw error;
        playlistId = data.id;
        createdAt = new Date(data.created_at).getTime();
      }

      const { error: clearTracksError } = await client.from("playlist_tracks").delete().eq("user_id", activeUserId).eq("playlist_id", playlistId);
      if (clearTracksError) throw clearTracksError;
      if (playlist.tracks.length) {
        const { error } = await client.from("playlist_tracks").upsert(playlist.tracks.map((track, position) => ({ playlist_id: playlistId, user_id: activeUserId, track_key: getTrackKey(track), track_data: serializeTrack(track), position })), { onConflict: "playlist_id,track_key" });
        if (error) throw error;
      }
      syncedPlaylists.push({ id: playlistId, name: playlist.name, createdAt, tracks: playlist.tracks });
    }
    return { likedTracks: cleanLikedTracks, playlists: syncedPlaylists };
  } catch (error) {
    logSyncError("syncLibraryState", error);
    throw error;
  }
}

export async function migrateLocalLibrary(userId: string, local: CloudLibrarySnapshot): Promise<CloudLibrarySnapshot> {
  const cloud = await fetchCloudLibrary(userId);
  const likedTracks = uniqueTracks([...local.likedTracks, ...cloud.likedTracks]);
  const playlists = cloud.playlists.map((playlist) => ({ ...playlist, tracks: uniqueTracks(playlist.tracks) }));
  for (const localPlaylist of local.playlists) {
    const matchingCloudPlaylist = playlists.find((playlist) => playlistNameKey(playlist.name) === playlistNameKey(localPlaylist.name));
    if (matchingCloudPlaylist) matchingCloudPlaylist.tracks = uniqueTracks([...localPlaylist.tracks, ...matchingCloudPlaylist.tracks]);
    else playlists.push({ ...localPlaylist, tracks: uniqueTracks(localPlaylist.tracks) });
  }
  return syncLibraryState(userId, likedTracks, playlists);
}
