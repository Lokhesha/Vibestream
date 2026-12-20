"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ListMusic, Pencil, Play, Plus, Shuffle, Trash2, X } from "lucide-react";
import { AddToPlaylistButton } from "@/components/library/AddToPlaylistButton";
import { LikeButton } from "@/components/library/LikeButton";
import { CloudStatusPill } from "@/components/auth/CloudStatusPill";
import { type AppTab } from "@/components/layout/Sidebar";
import { useLibraryStore, type Playlist } from "@/store/libraryStore";
import { usePlayerStore } from "@/store/playerStore";
import type { Track } from "@/types/music";

function PlaylistMosaic({ tracks, large = false }: { tracks: Track[]; large?: boolean }) {
  if (!tracks.length) return <div className={`${large ? "h-32 w-32" : "h-44 w-full"} flex items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_30%_20%,rgba(232,121,249,.8),transparent_34%),linear-gradient(135deg,#17133c,#0b273c)] text-fuchsia-200`}><ListMusic size={large ? 30 : 35} /></div>;
  return <div className={`${large ? "h-32 w-32" : "h-44 w-full"} grid grid-cols-2 overflow-hidden rounded-2xl bg-[#131630]`}>{tracks.slice(0, 4).map((track) => <div key={`${track.source}:${track.id}`} className="relative min-h-0"><Image src={track.artworkUrl} alt="" fill unoptimized sizes={large ? "64px" : "180px"} className="object-cover" /></div>)}{tracks.length < 4 && Array.from({ length: 4 - tracks.length }, (_, index) => <div key={`empty-${index}`} className="bg-[var(--neon-primary)]/10" />)}</div>;
}

interface PlaylistsViewProps {
  currentTrack: Track | null;
  onPlay: (track: Track) => void;
  onQueue: (track: Track) => void;
  onNavigate: (tab: AppTab) => void;
}

export function PlaylistsView({ currentTrack, onPlay, onQueue, onNavigate }: PlaylistsViewProps) {
  const playlists = useLibraryStore((state) => state.playlists);
  const createPlaylist = useLibraryStore((state) => state.createPlaylist);
  const renamePlaylist = useLibraryStore((state) => state.renamePlaylist);
  const deletePlaylist = useLibraryStore((state) => state.deletePlaylist);
  const removeTrackFromPlaylist = useLibraryStore((state) => state.removeTrackFromPlaylist);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const playlist = playlists.find((item) => item.id === selectedPlaylistId) ?? null;

  const openPlaylist = (item: Playlist) => {
    setSelectedPlaylistId(item.id);
    setRenameValue(item.name);
    setIsRenaming(false);
    setConfirmingDelete(false);
  };

  const createNewPlaylist = () => {
    const id = createPlaylist(newPlaylistName);
    if (id) {
      setNewPlaylistName("");
      setIsCreating(false);
      setSelectedPlaylistId(id);
      setRenameValue(newPlaylistName.trim());
    }
  };

  const playTracks = (tracks: Track[]) => {
    if (!tracks.length) return;
    setQueue(tracks);
    onPlay(tracks[0]);
  };

  const playAll = () => {
    if (playlist) playTracks(playlist.tracks);
  };

  const shuffle = () => {
    if (playlist) playTracks([...playlist.tracks].sort(() => Math.random() - 0.5));
  };

  const handleDelete = () => {
    if (!playlist) return;
    deletePlaylist(playlist.id);
    setSelectedPlaylistId(null);
    setConfirmingDelete(false);
  };

  if (playlist) return <section className="py-8">
    <button type="button" onClick={() => { setSelectedPlaylistId(null); setConfirmingDelete(false); }} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-2 text-xs font-bold text-white/60 transition hover:bg-white/10 hover:text-white"><ArrowLeft size={14} /> Back to Playlists</button>
    <div className="mt-6 flex flex-col gap-6 rounded-[2rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-end sm:p-8"><PlaylistMosaic tracks={playlist.tracks} large /><div className="min-w-0 flex-1"><p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--neon-secondary)]">Your custom signal</p>{isRenaming ? <div className="mt-3 flex max-w-md gap-2"><input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && renameValue.trim()) { renamePlaylist(playlist.id, renameValue); setIsRenaming(false); } }} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-2xl font-black text-white outline-none" /><button type="button" onClick={() => { if (renameValue.trim()) renamePlaylist(playlist.id, renameValue); setIsRenaming(false); }} className="rounded-xl bg-white px-3 text-xs font-black text-[#101126]">Save</button></div> : <div className="mt-3 flex items-center gap-2"><h1 className="truncate text-4xl font-black tracking-[-0.04em] text-white">{playlist.name}<span className="text-[var(--neon-secondary)]">.</span></h1><button type="button" onClick={() => setIsRenaming(true)} aria-label="Rename playlist" className="rounded-lg p-2 text-white/35 hover:bg-white/10 hover:text-white"><Pencil size={15} /></button></div>}<p className="mt-3 text-sm text-white/40">{playlist.tracks.length} {playlist.tracks.length === 1 ? "song" : "songs"}</p><div className="mt-5 flex flex-wrap gap-2"><button type="button" onClick={playAll} disabled={!playlist.tracks.length} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-xs font-black text-[#101126] disabled:cursor-not-allowed disabled:opacity-35"><Play size={14} fill="currentColor" /> Play All</button><button type="button" onClick={shuffle} disabled={!playlist.tracks.length} className="inline-flex items-center gap-2 rounded-full border border-[var(--neon-secondary)]/25 bg-[var(--neon-secondary)]/10 px-4 py-3 text-xs font-bold text-[var(--neon-secondary)] disabled:cursor-not-allowed disabled:opacity-35"><Shuffle size={14} /> Shuffle</button></div></div><div className="shrink-0">{confirmingDelete ? <div className="flex flex-wrap gap-2"><button type="button" onClick={handleDelete} className="rounded-full bg-red-300/15 px-3 py-2 text-xs font-bold text-red-200">Confirm delete</button><button type="button" onClick={() => setConfirmingDelete(false)} className="rounded-full border border-white/10 px-3 py-2 text-xs font-bold text-white/60">Cancel</button></div> : <button type="button" onClick={() => setConfirmingDelete(true)} className="inline-flex items-center gap-2 rounded-full border border-red-200/10 bg-red-200/[0.04] px-3 py-2 text-xs font-bold text-red-200/60 transition hover:bg-red-200/10 hover:text-red-200"><Trash2 size={14} /> Delete Playlist</button>}</div></div>
    <div className="mt-6 space-y-2">{playlist.tracks.length ? playlist.tracks.map((track) => <div key={`${track.source}:${track.id}`} className={`group flex items-center gap-3 rounded-2xl border p-2.5 transition ${currentTrack?.id === track.id && currentTrack.source === track.source ? "border-[var(--neon-secondary)]/30 bg-white/[0.08]" : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.07]"}`}><div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl"><Image src={track.artworkUrl} alt="" fill unoptimized sizes="56px" className="object-cover" /></div><button type="button" onClick={() => onPlay(track)} className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-bold text-white">{track.title}</p><p className="mt-1 truncate text-xs text-white/40">{track.artist} · {track.source === "youtube" ? "YouTube" : "Audius"}</p></button><LikeButton track={track} compact /><AddToPlaylistButton track={track} compact /><button type="button" onClick={() => onQueue(track)} aria-label={`Add ${track.title} to queue`} className="rounded-lg p-2 text-white/30 transition hover:bg-white/10 hover:text-white"><Plus size={15} /></button><button type="button" onClick={() => removeTrackFromPlaylist(playlist.id, track.id, track.source)} aria-label={`Remove ${track.title} from ${playlist.name}`} className="rounded-lg p-2 text-white/25 transition hover:bg-red-300/10 hover:text-red-200"><X size={15} /></button></div>) : <div className="rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center text-sm text-white/35">This playlist is empty. Add songs from any track card.</div>}</div>
  </section>;

  return <section className="py-8">
    <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl backdrop-blur-xl sm:p-9"><div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-[var(--neon-primary)]/10 blur-[100px]" /><div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-[var(--neon-secondary)]"><ListMusic size={14} /> Your collections</div><h1 className="mt-4 text-4xl font-black tracking-[-0.04em] text-white sm:text-6xl">Playlists<span className="text-[var(--neon-secondary)]">.</span></h1><p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Make little worlds for every mood, with Audius and Global Hits living together.</p><div className="mt-5"><CloudStatusPill /></div></div><button type="button" onClick={() => setIsCreating(!isCreating)} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-3 text-xs font-black text-[#101126] shadow-[0_0_26px_rgba(255,255,255,.15)]"><Plus size={15} /> New Playlist</button></div>{isCreating && <div className="relative mt-6 flex max-w-lg gap-2"><input autoFocus value={newPlaylistName} onChange={(event) => setNewPlaylistName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") createNewPlaylist(); }} placeholder="Name your new playlist" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-[var(--neon-secondary)]/40" /><button type="button" onClick={createNewPlaylist} disabled={!newPlaylistName.trim()} className="rounded-xl bg-[var(--neon-secondary)] px-4 text-xs font-black text-[#101126] disabled:opacity-35">Create</button></div>}</div>
    {!playlists.length ? <div className="mt-6 rounded-[2rem] border border-dashed border-white/10 px-6 py-16 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--neon-secondary)]/20 bg-[var(--neon-secondary)]/10 text-[var(--neon-secondary)]"><ListMusic size={25} /></div><h2 className="mt-5 text-xl font-black text-white">No playlists yet.</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/35">Create a collection, then use the playlist button on any song to grow it.</p></div> : <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{playlists.map((item) => <button key={item.id} type="button" onClick={() => openPlaylist(item)} className="group rounded-[1.35rem] border border-white/[0.09] bg-white/[0.045] p-2.5 text-left transition hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.075]"><PlaylistMosaic tracks={item.tracks} /><div className="px-1.5 pb-1 pt-3"><h2 className="truncate text-sm font-bold text-white">{item.name}</h2><p className="mt-1 text-xs text-white/40">{item.tracks.length} {item.tracks.length === 1 ? "song" : "songs"}</p></div></button>)}</div>}
    <button type="button" onClick={() => onNavigate("liked")} className="mt-6 text-xs font-bold text-[var(--neon-secondary)] hover:text-white">Browse Liked Songs →</button>
  </section>;
}
