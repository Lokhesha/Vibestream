"use client";

import { Cloud } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

export function CloudStatusPill() {
  const user = useAuthStore((state) => state.user);
  if (!user) return null;
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-100"><Cloud size={12} /> Cloud Synced</span>;
}
