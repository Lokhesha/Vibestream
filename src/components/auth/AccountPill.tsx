"use client";

import { LogIn, LogOut, Radio } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

interface AccountPillProps {
  compact?: boolean;
}

export function AccountPill({ compact = false }: AccountPillProps) {
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const signOut = useAuthStore((state) => state.signOut);

  if (!user) return <button type="button" onClick={openAuthModal} disabled={isLoading} className={`${compact ? "rounded-xl px-2.5 py-2 text-[10px]" : "w-full rounded-2xl px-3 py-3 text-xs"} inline-flex items-center justify-center gap-2 border border-[var(--neon-secondary)]/25 bg-[var(--neon-secondary)]/10 font-black text-[var(--neon-secondary)] shadow-[0_0_18px_var(--neon-glow)] transition hover:bg-[var(--neon-secondary)]/15 disabled:opacity-50`}><LogIn size={compact ? 14 : 15} />{compact ? "Sync" : "Sign In / Sync"}</button>;

  const email = user.email ?? "VibeStream user";
  return <div className={`${compact ? "gap-2" : "gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3"} flex min-w-0 items-center`}><div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-300 to-[var(--neon-secondary)] text-xs font-black text-[#101126]">{email.charAt(0).toUpperCase()}<span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#10132a] bg-emerald-300" /></div><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-bold text-white/80">{email}</p>{!compact && <p className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-200"><Radio size={10} /> Synced</p>}</div><button type="button" onClick={() => void signOut()} aria-label="Sign out" title="Sign out" className="rounded-lg p-1.5 text-white/35 transition hover:bg-red-300/10 hover:text-red-200"><LogOut size={14} /></button></div>;
}
