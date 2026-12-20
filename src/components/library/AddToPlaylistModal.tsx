"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ListMusic, ListPlus, Plus, X } from "lucide-react";
import { useLibraryStore } from "@/store/libraryStore";

export function AddToPlaylistModal() {
  const track = useLibraryStore((state) => state.playlistModalTrack);
  const playlists = useLibraryStore((state) => state.playlists);
  const closePlaylistModal = useLibraryStore((state) => state.closePlaylistModal);
  const addTrackToPlaylist = useLibraryStore((state) => state.addTrackToPlaylist);
  const removeTrackFromPlaylist = useLibraryStore((state) => state.removeTrackFromPlaylist);
  const createPlaylist = useLibraryStore((state) => state.createPlaylist);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  if (!track) return null;

  const createAndSave = () => {
    const id = createPlaylist(newPlaylistName, track);
    if (id) setNewPlaylistName("");
  };

  return <AnimatePresence>{track && <>
    <motion.button type="button" aria-label="Close playlist modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closePlaylistModal} className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm" />
    <motion.section role="dialog" aria-modal="true" aria-labelledby="playlist-modal-title" initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }} className="fixed left-1/2 top-1/2 z-[75] max-h-[min(36rem,calc(100vh-2rem))] w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[1.75rem] border border-white/15 bg-[#10132c]/95 p-5 shadow-2xl backdrop-blur-2xl sm:p-6">
      <div className="flex items-start justify-between gap-4"><div className="flex min-w-0 items-center gap-3"><div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10"><Image src={track.artworkUrl} alt="" fill unoptimized sizes="56px" className="object-cover" /></div><div className="min-w-0"><p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--neon-secondary)]">Save this signal</p><h2 id="playlist-modal-title" className="mt-1 truncate text-lg font-black text-white">{track.title}</h2><p className="truncate text-xs text-white/40">{track.artist}</p></div></div><button type="button" onClick={closePlaylistModal} aria-label="Close playlist modal" className="rounded-xl border border-white/10 p-2 text-white/50 transition hover:bg-white/10 hover:text-white"><X size={17} /></button></div>
      <div className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-white/35"><ListMusic size={14} /> Your playlists</div>
      <div className="mt-3 space-y-2">{playlists.length ? playlists.map((playlist) => {
        const isAdded = playlist.tracks.some((item) => item.id === track.id && item.source === track.source);
        return <button key={playlist.id} type="button" onClick={() => isAdded ? removeTrackFromPlaylist(playlist.id, track.id, track.source) : addTrackToPlaylist(playlist.id, track)} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${isAdded ? "border-[var(--neon-secondary)]/35 bg-[var(--neon-secondary)]/10" : "border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.08]"}`}><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${isAdded ? "bg-[var(--neon-secondary)]/15 text-[var(--neon-secondary)]" : "bg-white/[0.06] text-white/45"}`}>{isAdded ? <Check size={16} /> : <Plus size={16} />}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-white">{playlist.name}</span><span className="mt-0.5 block text-[11px] text-white/35">{playlist.tracks.length} {playlist.tracks.length === 1 ? "song" : "songs"}</span></span><span className="text-[10px] font-bold text-white/30">{isAdded ? "Added" : "Add"}</span></button>;
      }) : <div className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-center text-xs text-white/35">Create your first playlist below.</div>}</div>
      <div className="mt-5 border-t border-white/10 pt-5"><p className="text-xs font-bold text-white/65">Create New Playlist</p><div className="mt-2 flex gap-2"><input value={newPlaylistName} onChange={(event) => setNewPlaylistName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") createAndSave(); }} placeholder="e.g. Late Night" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/25 focus:border-[var(--neon-secondary)]/40" /><button type="button" onClick={createAndSave} disabled={!newPlaylistName.trim()} aria-label="Create playlist and save track" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-black text-[#101126] disabled:cursor-not-allowed disabled:opacity-35"><ListPlus size={15} /> Save</button></div></div>
    </motion.section>
  </>}</AnimatePresence>;
}
