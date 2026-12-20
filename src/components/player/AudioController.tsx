"use client";

import { useEffect, useRef } from "react";
import { getAudioFxEngine } from "@/lib/audio/fxEngine";
import { usePlayerStore } from "@/store/playerStore";

interface AudioControllerProps {
  onReady: (audio: HTMLAudioElement) => void;
}

export function AudioController({ onReady }: AudioControllerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const volume = usePlayerStore((state) => state.volume);
  const isMuted = usePlayerStore((state) => state.isMuted);
  const nextTrack = usePlayerStore((state) => state.nextTrack);
  const setCurrentTime = usePlayerStore((state) => state.setCurrentTime);
  const setDuration = usePlayerStore((state) => state.setDuration);
  const setPlaying = usePlayerStore((state) => state.setPlaying);
  const playbackRate = usePlayerStore((state) => state.playbackRate);
  const reverbMix = usePlayerStore((state) => state.reverbMix);
  const bassGain = usePlayerStore((state) => state.bassGain);

  const proxyUrl = (streamUrl: string) => `/api/audio-proxy?url=${encodeURIComponent(streamUrl)}`;

  useEffect(() => {
    if (audioRef.current) onReady(audioRef.current);
  }, [onReady]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentTrack) {
      audio.pause();
      audio.dataset.directSource = "";
      audio.removeAttribute("src");
      audio.load();
      return;
    }

    if (currentTrack.source === "youtube") {
      audio.pause();
      audio.dataset.directSource = "";
      audio.removeAttribute("src");
      audio.load();
      return;
    }

    const sourceChanged = audio.dataset.directSource !== currentTrack.streamUrl;
    if (sourceChanged && currentTrack.streamUrl) {
      audio.dataset.directSource = currentTrack.streamUrl;
      audio.dataset.usingDirectSource = "false";
      audio.src = proxyUrl(currentTrack.streamUrl);
      audio.load();
    }
    if (!currentTrack.streamUrl) {
      audio.pause();
      return;
    }
    if (!isPlaying) {
      audio.pause();
      return;
    }

    const playWhenReady = () => {
      void audio.play().catch(() => {
        // Autoplay can be blocked until the user presses play; keep the UI honest.
        setPlaying(false);
      });
    };
    if (audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) playWhenReady();
    else audio.addEventListener("canplay", playWhenReady, { once: true });

    return () => audio.removeEventListener("canplay", playWhenReady);
  }, [currentTrack, isPlaying, setPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [isMuted, volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const engine = getAudioFxEngine(audio);
    if (!engine) return;
    engine.setParameters({ bassGain, reverbMix });
    engine.setPlaybackRate(playbackRate);
  }, [bassGain, playbackRate, reverbMix]);

  const handleAudioError = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const directSource = audio.dataset.directSource;
    if (directSource && audio.dataset.usingDirectSource !== "true") {
      audio.dataset.usingDirectSource = "true";
      audio.src = directSource;
      audio.load();
      return;
    }
    setPlaying(false);
  };

  return (
    <audio
      ref={audioRef}
      crossOrigin="anonymous"
      className="hidden"
      onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
      onDurationChange={(event) => setDuration(event.currentTarget.duration || currentTrack?.duration || 0)}
      onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || currentTrack?.duration || 0)}
      onCanPlay={(event) => {
        if (isPlaying) {
          void event.currentTarget.play().catch(() => setPlaying(false));
        }
      }}
      onError={handleAudioError}
      onEnded={nextTrack}
      preload="metadata"
    />
  );
}
