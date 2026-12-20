"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, LockKeyhole, Mail, Sparkles, X } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuthStore } from "@/store/authStore";

type AuthMode = "signin" | "signup";

function friendlyAuthError(error: unknown) {
  const message = error instanceof Error ? error.message : "That account action did not complete. Please try again.";
  if (/database error saving new user/i.test(message)) {
    return "Supabase could not save this account. Check Supabase Dashboard → Logs → Auth for a failing auth.users trigger or database constraint, then try again.";
  }
  if (/user already registered/i.test(message)) return "That email already has an account. Switch to Sign In instead.";
  if (/password should be at least/i.test(message)) return "Use a longer password and try again.";
  return message;
}

export function AuthModal() {
  const isOpen = useAuthStore((state) => state.isAuthModalOpen);
  const isLoading = useAuthStore((state) => state.isLoading);
  const closeAuthModal = useAuthStore((state) => state.closeAuthModal);
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        await signIn(email, password);
        closeAuthModal();
      } else {
        const result = await signUp(email, password);
        if (result.confirmationRequired) setNotice("Account created! Please check your email to confirm before signing in");
        else closeAuthModal();
      }
    } catch (authError) {
      setError(friendlyAuthError(authError));
    }
  };

  return <AnimatePresence>{isOpen && <>
    <motion.button type="button" aria-label="Close authentication modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeAuthModal} className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" />
    <motion.section role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }} className="fixed left-1/2 top-1/2 z-[95] w-[min(27rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#10132c]/95 p-6 shadow-2xl backdrop-blur-2xl sm:p-7">
      <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-[var(--neon-secondary)]/10 blur-[80px]" />
      <div className="relative"><div className="flex items-start justify-between"><div><div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[var(--neon-secondary)]"><Sparkles size={14} /> VibeStream Cloud</div><h2 id="auth-modal-title" className="mt-3 text-2xl font-black text-white">Keep your signal close.</h2><p className="mt-2 text-xs leading-5 text-white/40">Sign in to sync Liked Songs and Playlists across devices.</p></div><button type="button" onClick={closeAuthModal} aria-label="Close authentication modal" className="rounded-xl border border-white/10 p-2 text-white/50 hover:bg-white/10 hover:text-white"><X size={17} /></button></div>
      <div className="mt-6 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1"><button type="button" onClick={() => { setMode("signin"); setError(null); setNotice(null); }} className={`rounded-lg py-2 text-xs font-bold transition ${mode === "signin" ? "bg-white text-[#101126]" : "text-white/45 hover:text-white"}`}>Sign In</button><button type="button" onClick={() => { setMode("signup"); setError(null); setNotice(null); }} className={`rounded-lg py-2 text-xs font-bold transition ${mode === "signup" ? "bg-white text-[#101126]" : "text-white/45 hover:text-white"}`}>Create Account</button></div>
      {!isSupabaseConfigured() && <div className="mt-4 rounded-xl border border-amber-200/15 bg-amber-200/[0.06] px-3 py-2.5 text-xs leading-5 text-amber-100/75">Cloud sync is in local-only mode. Add the Supabase public environment variables and restart the app to enable accounts.</div>}
      <form onSubmit={submit} className="mt-5 space-y-3"><label className="block"><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.16em] text-white/35">Email</span><span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3"><Mail size={15} className="text-white/30" /><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-white/25" /></span></label><label className="block"><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.16em] text-white/35">Password</span><span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3"><LockKeyhole size={15} className="text-white/30" /><input required minLength={6} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-white/25" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} className="text-white/35 hover:text-white">{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></span></label>{error && <p className="rounded-xl border border-red-300/15 bg-red-300/[0.06] px-3 py-2.5 text-xs leading-5 text-red-100/75">{error}</p>}{notice && <p className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] px-3 py-2.5 text-xs leading-5 text-emerald-100/80">{notice}</p>}<button type="submit" disabled={isLoading || !isSupabaseConfigured()} className="mt-2 w-full rounded-xl bg-[var(--neon-secondary)] py-3 text-xs font-black text-[#101126] shadow-[0_0_24px_var(--neon-glow)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45">{isLoading ? "Connecting..." : mode === "signin" ? "Sign In & Sync" : "Create Account"}</button></form></div>
    </motion.section>
  </>}</AnimatePresence>;
}
