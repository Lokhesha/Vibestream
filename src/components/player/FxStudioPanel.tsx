"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AudioWaveform, RotateCcw, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";
import type { FxPreset } from "@/types/music";

const presets: { id: Exclude<FxPreset, "custom">; label: string; detail: string }[] = [
  { id: "normal", label: "Normal", detail: "Clean" },
  { id: "slowed_reverb", label: "Slowed + Reverb", detail: "0.84x" },
  { id: "nightcore", label: "Nightcore", detail: "1.22x" },
  { id: "bass_boost", label: "Bass Boost", detail: "+11 dB" },
];

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function FxStudioPanel() {
  const isOpen = usePlayerStore((state) => state.fxPanelOpen);
  const preset = usePlayerStore((state) => state.fxPreset);
  const playbackRate = usePlayerStore((state) => state.playbackRate);
  const reverbMix = usePlayerStore((state) => state.reverbMix);
  const bassGain = usePlayerStore((state) => state.bassGain);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const setOpen = usePlayerStore((state) => state.setFxPanelOpen);
  const applyPreset = usePlayerStore((state) => state.applyFxPreset);
  const setPlaybackRate = usePlayerStore((state) => state.setPlaybackRate);
  const setReverbMix = usePlayerStore((state) => state.setReverbMix);
  const setBassGain = usePlayerStore((state) => state.setBassGain);

  const isYouTube = currentTrack?.source === "youtube";

  return <AnimatePresence>{isOpen && <motion.aside initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.98 }} transition={{ duration: 0.2 }} className="fixed bottom-[10.5rem] left-3 right-3 z-50 max-h-[calc(100vh-13rem)] overflow-y-auto rounded-[1.65rem] border border-white/15 bg-[#10142c]/95 p-5 shadow-[0_20px_80px_rgba(0,0,0,.5)] backdrop-blur-2xl sm:left-auto sm:right-6 sm:w-[23rem] lg:bottom-24 lg:right-7">
    <div className="flex items-start justify-between"><div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--neon-secondary)]"><Sparkles size={14} /> Vibe FX Studio</div><h2 className="mt-2 text-xl font-black text-white">Shape the signal.</h2></div><button type="button" onClick={() => setOpen(false)} aria-label="Close FX Studio" className="rounded-xl p-2 text-white/40 hover:bg-white/10 hover:text-white"><X size={17} /></button></div>
    {isYouTube && <div className="mt-4 rounded-2xl border border-[var(--neon-secondary)]/20 bg-[var(--neon-secondary)]/8 p-3 text-xs leading-5 text-white/55"><div className="flex items-center gap-2 font-bold text-[var(--neon-secondary)]"><AudioWaveform size={14} /> YouTube engine active</div><p className="mt-1">Speed controls the YouTube player. Bass Boost and Reverb are Audius-exclusive.</p></div>}
    <div className="mt-5 grid grid-cols-2 gap-2">{presets.map((item) => <button key={item.id} type="button" onClick={() => applyPreset(item.id)} className={`rounded-xl border px-3 py-2.5 text-left transition ${preset === item.id ? "border-[var(--neon-primary)]/50 bg-[var(--neon-primary)]/15" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"}`}><span className="block text-xs font-bold text-white">{item.label}</span><span className="mt-1 block text-[10px] font-semibold text-white/35">{item.detail}</span></button>)}</div>
    <div className="mt-6 space-y-5">
      <label className="block"><div className="mb-2 flex items-center justify-between text-xs font-bold text-white/70"><span className="flex items-center gap-2"><SlidersHorizontal size={14} className="text-[var(--neon-primary)]" /> Speed</span><span className="tabular-nums text-[var(--neon-secondary)]">{playbackRate.toFixed(2)}x</span></div><input aria-label="FX Speed" type="range" min="0.75" max="1.35" step="0.01" value={playbackRate} onChange={(event) => setPlaybackRate(Number(event.target.value))} className="w-full accent-[var(--neon-secondary)]" /><div className="mt-1 flex justify-between text-[9px] text-white/25"><span>0.75x</span><span>1x</span><span>1.35x</span></div></label>
      <label className={`block ${isYouTube ? "opacity-40" : ""}`}><div className="mb-2 flex items-center justify-between text-xs font-bold text-white/70"><span>Reverb</span><span className="tabular-nums text-[var(--neon-secondary)]">{percent(reverbMix)}</span></div><input aria-label="FX Reverb" disabled={isYouTube} type="range" min="0" max="0.75" step="0.01" value={reverbMix} onChange={(event) => setReverbMix(Number(event.target.value))} className="w-full accent-[var(--neon-secondary)]" /></label>
      <label className={`block ${isYouTube ? "opacity-40" : ""}`}><div className="mb-2 flex items-center justify-between text-xs font-bold text-white/70"><span>Bass Boost</span><span className="tabular-nums text-[var(--neon-secondary)]">+{bassGain} dB</span></div><input aria-label="FX Bass Boost" disabled={isYouTube} type="range" min="0" max="14" step="1" value={bassGain} onChange={(event) => setBassGain(Number(event.target.value))} className="w-full accent-[var(--neon-secondary)]" /></label>
    </div>
    <button type="button" onClick={() => applyPreset("normal")} className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-white/40 transition hover:text-white"><RotateCcw size={14} /> Reset to Normal</button>
  </motion.aside>}</AnimatePresence>;
}
