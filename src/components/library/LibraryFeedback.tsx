"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useLibraryStore } from "@/store/libraryStore";

export function LibraryFeedback() {
  const message = useLibraryStore((state) => state.toastMessage);
  const dismissToast = useLibraryStore((state) => state.dismissToast);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(dismissToast, 2200);
    return () => window.clearTimeout(timer);
  }, [dismissToast, message]);

  return <AnimatePresence>{message && <motion.div initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }} className="fixed bottom-44 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-fuchsia-300/25 bg-[#221536]/90 px-4 py-2.5 text-xs font-bold text-fuchsia-100 shadow-[0_0_28px_rgba(232,121,249,.25)] backdrop-blur-xl lg:bottom-24"><Sparkles size={14} className="text-fuchsia-300" />{message}</motion.div>}</AnimatePresence>;
}
