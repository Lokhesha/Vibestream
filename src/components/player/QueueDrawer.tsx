"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ListMusic, Play, Trash2, X } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";

function formatDuration(seconds: number) {
  if (!seconds || !Number.isFinite(seconds)) return "--:--";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function QueueDrawer() {
  const isOpen = usePlayerStore((state) => state.isQueueOpen);
  const queue = usePlayerStore((state) => state.queue);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const setOpen = usePlayerStore((state) => state.setQueueOpen);
  const playTrack = usePlayerStore((state) => state.playTrack);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);

  return <AnimatePresence>{isOpen && <>
    <motion.button type="button" aria-label="Close queue" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
    <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 260 }} className="fixed right-0 top-0 z-[60] flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0d1025]/95 p-5 shadow-2xl backdrop-blur-2xl sm:p-7">
      <div className="flex items-start justify-between"><div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--neon-secondary)]"><ListMusic size={14} /> Up next</div><h2 className="mt-2 text-2xl font-black text-white">Your queue</h2><p className="mt-1 text-xs text-white/35">{queue.length} {queue.length === 1 ? "track" : "tracks"} in the signal</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Close queue" className="rounded-xl border border-white/10 p-2 text-white/55 transition hover:bg-white/10 hover:text-white"><X size={18} /></button></div>
      <div className="mt-8 flex-1 space-y-2 overflow-y-auto pr-1">
        {queue.length ? queue.map((track) => <div key={track.id} className={`group flex items-center gap-3 rounded-2xl border p-2.5 transition ${currentTrack?.id === track.id ? "border-[var(--neon-secondary)]/30 bg-white/[0.08]" : "border-transparent hover:border-white/10 hover:bg-white/[0.05]"}`}><div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl"><Image src={track.artworkUrl} alt="" fill unoptimized sizes="48px" className="object-cover" />{currentTrack?.id === track.id && <div className="absolute inset-0 flex items-center justify-center bg-black/35"><div className="flex items-end gap-0.5"><span className="h-3 w-0.5 animate-pulse bg-white" /><span className="h-5 w-0.5 animate-pulse bg-[var(--neon-secondary)]" /><span className="h-2 w-0.5 animate-pulse bg-white" /></div></div>}</div><button type="button" onClick={() => playTrack(track)} className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-bold text-white">{track.title}</p><p className="mt-1 truncate text-xs text-white/40">{track.artist} · {formatDuration(track.duration)}</p></button><button type="button" onClick={() => removeFromQueue(track.id)} aria-label={`Remove ${track.title}`} className="rounded-lg p-2 text-white/20 opacity-0 transition hover:bg-red-400/10 hover:text-red-300 group-hover:opacity-100"><Trash2 size={15} /></button><button type="button" onClick={() => playTrack(track)} aria-label={`Play ${track.title}`} className="rounded-lg p-2 text-white/30 transition hover:bg-white/10 hover:text-white"><Play size={14} fill="currentColor" /></button></div>) : <div className="flex h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 text-center"><ListMusic size={28} className="text-white/20" /><p className="mt-3 text-sm font-bold text-white/55">Your queue is quiet</p><p className="mt-1 max-w-48 text-xs leading-5 text-white/30">Tap the plus on any track to build your next run.</p></div>}
      </div>
      <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.04] p-4 text-xs leading-5 text-white/35">Queue changes stay with you while you browse. Your audio engine remains mounted in the shell.</div>
    </motion.aside>
  </>}</AnimatePresence>;
}
