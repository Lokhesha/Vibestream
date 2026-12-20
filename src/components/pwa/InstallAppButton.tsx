"use client";

import { Download, Share, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface InstallAppButtonProps {
  compact?: boolean;
}

function detectStandalone() {
  if (typeof window === "undefined") return false;
  const safariNavigator = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || safariNavigator.standalone === true;
}

function detectIos() {
  return typeof window !== "undefined" && /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function InstallAppButton({ compact = false }: InstallAppButtonProps) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const detectionTimer = window.setTimeout(() => {
      setIsStandalone(detectStandalone());
      setIsIos(detectIos());
    }, 0);
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.clearTimeout(detectionTimer);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (isStandalone || (!installPrompt && !isIos)) return null;

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowIosHelp(true);
      return;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return <>
    <button type="button" onClick={() => void handleInstall()} className={`${compact ? "rounded-xl px-2.5 py-2 text-[10px]" : "w-full rounded-2xl px-3 py-3 text-xs"} inline-flex items-center justify-center gap-2 border border-fuchsia-300/25 bg-fuchsia-300/10 font-black text-fuchsia-100 shadow-[0_0_18px_rgba(217,70,239,.16)] transition hover:bg-fuchsia-300/15`}>
      {compact ? <Smartphone size={14} /> : <Download size={15} />}
      {compact ? "Install" : "Install App"}
    </button>
    {showIosHelp && <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#05050d]/75 p-4 backdrop-blur-md sm:items-center" role="dialog" aria-modal="true" aria-label="Install VibeStream">
      <div className="relative w-full max-w-sm rounded-[1.75rem] border border-white/15 bg-[#13162f]/95 p-6 shadow-2xl">
        <button type="button" onClick={() => setShowIosHelp(false)} aria-label="Close install instructions" className="absolute right-4 top-4 rounded-lg p-1.5 text-white/45 hover:bg-white/10 hover:text-white"><X size={17} /></button>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fuchsia-300/15 text-fuchsia-200"><Share size={20} /></div>
        <p className="mt-5 text-[10px] font-black uppercase tracking-[0.22em] text-fuchsia-200">Make it yours</p>
        <h2 className="mt-2 text-xl font-black text-white">Install VibeStream</h2>
        <p className="mt-3 text-sm leading-6 text-white/55">Tap the Share icon <span className="text-white">→</span> <span className="text-white">Add to Home Screen</span> to keep your frequency one tap away.</p>
        <button type="button" onClick={() => setShowIosHelp(false)} className="mt-5 w-full rounded-xl bg-white px-4 py-3 text-xs font-black text-[#101126]">Got it</button>
      </div>
    </div>}
  </>;
}
