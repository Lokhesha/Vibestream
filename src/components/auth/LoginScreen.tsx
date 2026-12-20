"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, LockKeyhole, Mail, Radio, Sparkles } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuthStore } from "@/store/authStore";

type AuthMode = "signin" | "signup";

function readableAuthError(error: unknown) {
  const message = error instanceof Error ? error.message : "Authentication did not complete. Please try again.";
  if (/database error saving new user/i.test(message)) return "Supabase could not save this account. Check your Supabase Auth logs for a database trigger or constraint error.";
  if (/user already registered/i.test(message)) return "That email already has an account. Switch to Sign In.";
  return message;
}

export function LoginScreen() {
  const isLoading = useAuthStore((state) => state.isLoading);
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") await signIn(email, password);
      else {
        const result = await signUp(email, password);
        if (result.confirmationRequired) setNotice("Account created! Please check your email to confirm before signing in");
      }
    } catch (authError) {
      setError(readableAuthError(authError));
    }
  };

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070918] px-4 py-8 text-white sm:px-6"><div className="pointer-events-none absolute inset-0 opacity-80"><div className="absolute -left-20 top-[-10rem] h-[32rem] w-[32rem] rounded-full bg-[var(--neon-primary)]/20 blur-[130px]" /><div className="absolute -right-24 bottom-[-12rem] h-[34rem] w-[34rem] rounded-full bg-[var(--neon-secondary)]/15 blur-[140px]" /><div className="absolute left-1/2 top-1/2 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-400/10 blur-[120px]" /><div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]" /></div><motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/15 bg-[#10132c]/80 p-6 shadow-[0_30px_100px_rgba(0,0,0,.45)] backdrop-blur-2xl sm:p-8"><div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-[var(--neon-secondary)]/10 blur-[90px]" /><div className="relative"><div className="flex flex-col items-center text-center"><div className="flex h-16 w-16 items-center justify-center rounded-[1.35rem] border border-white/15 bg-white/10 text-[var(--neon-secondary)] shadow-[0_0_34px_var(--neon-glow)]"><Radio size={30} /></div><p className="mt-5 text-sm font-black tracking-[0.3em] text-white">VIBESTREAM</p><p className="mt-2 text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">Hear your frequency</p><div className="mt-5 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--neon-secondary)]"><Sparkles size={13} /> Your cloud signal</div></div><div className="mt-8 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1"><button type="button" onClick={() => { setMode("signin"); setError(null); setNotice(null); }} className={`rounded-lg py-2.5 text-xs font-bold transition ${mode === "signin" ? "bg-white text-[#101126]" : "text-white/45 hover:text-white"}`}>Sign In</button><button type="button" onClick={() => { setMode("signup"); setError(null); setNotice(null); }} className={`rounded-lg py-2.5 text-xs font-bold transition ${mode === "signup" ? "bg-white text-[#101126]" : "text-white/45 hover:text-white"}`}>Create Account</button></div>{!isSupabaseConfigured() && <div className="mt-4 rounded-xl border border-amber-200/20 bg-amber-200/[0.07] px-3 py-3 text-xs leading-5 text-amber-100/80">Supabase is not configured. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>, then restart the app.</div>}<form onSubmit={submit} className="mt-5 space-y-3"><label className="block"><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.16em] text-white/35">Email</span><span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3"><Mail size={15} className="text-white/30" /><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-white/25" /></span></label><label className="block"><span className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.16em] text-white/35">Password</span><span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3"><LockKeyhole size={15} className="text-white/30" /><input required minLength={6} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-white/25" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} className="text-white/35 hover:text-white">{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></span></label>{error && <p className="rounded-xl border border-red-300/15 bg-red-300/[0.06] px-3 py-2.5 text-xs leading-5 text-red-100/80">{error}</p>}{notice && <p className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] px-3 py-2.5 text-xs leading-5 text-emerald-100/80">{notice}</p>}<button type="submit" disabled={isLoading || !isSupabaseConfigured()} className="mt-2 w-full rounded-xl bg-[var(--neon-secondary)] py-3.5 text-xs font-black text-[#101126] shadow-[0_0_28px_var(--neon-glow)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45">{isLoading ? "Connecting..." : mode === "signin" ? "Enter VibeStream" : "Create Account"}</button></form></div></motion.section></main>;
}
