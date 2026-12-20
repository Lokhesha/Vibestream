"use client";

import { useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Radio, Sparkles } from "lucide-react";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { useAuthStore } from "@/store/authStore";

function AuthSplash() {
  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070918] text-white"><div className="absolute h-64 w-64 animate-pulse rounded-full bg-[var(--neon-primary)]/20 blur-[110px]" /><motion.div animate={{ scale: [0.96, 1.04, 0.96], opacity: [0.7, 1, 0.7] }} transition={{ duration: 2.4, repeat: Infinity }} className="relative flex flex-col items-center"><div className="flex h-16 w-16 items-center justify-center rounded-[1.35rem] border border-white/15 bg-white/10 text-[var(--neon-secondary)] shadow-[0_0_36px_var(--neon-glow)]"><Radio size={30} /></div><p className="mt-5 text-sm font-black tracking-[0.3em]">VIBESTREAM</p><p className="mt-2 text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">Hear your frequency</p><div className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--neon-secondary)]"><Sparkles size={13} /> Tuning your session</div></motion.div></main>;
}

interface AuthGateProps {
  children: ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const user = useAuthStore((state) => state.user);
  const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => initializeAuth(), [initializeAuth]);

  if (!isAuthInitialized) return <AuthSplash />;
  if (!user) return <LoginScreen />;
  return <>{children}</>;
}
