"use client";

import { AudioWaveform, Clock3, Compass, Flame, Globe2, Heart, ListMusic, Sparkles } from "lucide-react";
import { AccountPill } from "@/components/auth/AccountPill";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { useLibraryStore } from "@/store/libraryStore";

export type AppTab = "discover" | "trending" | "queue" | "recent" | "liked" | "playlists";

interface SidebarProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

const tabs: { id: AppTab; label: string; icon: typeof Compass }[] = [
  { id: "discover", label: "Discover", icon: Compass },
  { id: "trending", label: "Trending", icon: Flame },
  { id: "queue", label: "Queue", icon: ListMusic },
  { id: "recent", label: "Recent", icon: Clock3 },
  { id: "liked", label: "Liked", icon: Heart },
  { id: "playlists", label: "Playlists", icon: ListMusic },
];

export function Sidebar({ activeTab, onChange }: SidebarProps) {
  const likedCount = useLibraryStore((state) => state.likedTracks.length);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/[0.08] bg-[#090b1c]/60 px-5 py-7 backdrop-blur-2xl lg:flex">
        <div className="flex items-center gap-3 px-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[var(--neon-secondary)] shadow-[0_0_28px_var(--neon-glow)]">
            <AudioWaveform size={21} strokeWidth={2.4} />
          </div>
          <div>
            <p className="text-[15px] font-black tracking-[0.24em] text-white">VIBESTREAM</p>
            <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.24em] text-white/35">Hear your frequency</p>
          </div>
        </div>

        <div className="mt-14 px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-white/30">Your space</div>
        <nav className="mt-4 space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChange(tab.id)}
                className={`group flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-semibold transition ${selected ? "bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)]" : "text-white/45 hover:bg-white/[0.05] hover:text-white"}`}
              >
                <Icon size={18} className={selected ? "text-[var(--neon-secondary)]" : "text-white/45 group-hover:text-white/75"} />
                {tab.label}
                {tab.id === "liked" && likedCount > 0 && <span className="ml-auto rounded-full bg-fuchsia-300/15 px-1.5 py-0.5 text-[9px] font-black text-fuchsia-200">{likedCount}</span>}
                {selected && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--neon-secondary)] shadow-[0_0_10px_var(--neon-secondary)]" />}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto"><AccountPill /><div className="mt-3"><InstallAppButton /></div><div className="mt-3 rounded-3xl border border-[var(--neon-secondary)]/20 bg-white/[0.045] p-4 shadow-[0_0_36px_rgba(34,211,238,.08)]">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-white/35"><Sparkles size={13} className="text-[var(--neon-secondary)]" /> Live worldwide</div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white/85">All music, one signal</p>
              <p className="mt-1 text-[11px] text-white/35">Audius + YouTube search is unified.</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--neon-secondary)]/25 bg-[var(--neon-secondary)]/10 text-[var(--neon-secondary)]"><Globe2 size={14} /></div>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--neon-secondary)]/30 bg-[var(--neon-secondary)]/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.16em] text-[var(--neon-secondary)]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" /> Available now</span>
        </div></div>
      </aside>

      <nav className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-start gap-1 overflow-x-auto rounded-3xl border border-white/10 bg-[#11142b]/85 p-2 shadow-2xl backdrop-blur-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return <button key={tab.id} type="button" onClick={() => onChange(tab.id)} className={`relative flex min-w-[4.5rem] flex-none flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-bold transition ${selected ? "bg-white/10 text-white" : "text-white/40"}`}><Icon size={18} className={selected ? "text-[var(--neon-secondary)]" : ""} />{tab.label}{tab.id === "liked" && likedCount > 0 && <span className="absolute right-2 top-1 rounded-full bg-fuchsia-300/20 px-1 text-[8px] font-black text-fuchsia-200">{likedCount}</span>}</button>;
        })}
      </nav>
    </>
  );
}
