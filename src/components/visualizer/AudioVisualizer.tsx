"use client";

import { useEffect, useRef } from "react";
import { getAudioFxEngine } from "@/lib/audio/fxEngine";

interface AudioVisualizerProps {
  audioElement: HTMLAudioElement | null;
  enabled?: boolean;
  compact?: boolean;
  artworkUrl?: string;
}

export function AudioVisualizer({ audioElement, enabled = true, compact = false, artworkUrl }: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const canvasNode = canvas;
    const drawingContext = context;
    let animationFrame = 0;
    const fxEngine = audioElement ? getAudioFxEngine(audioElement) : null;
    const analyser = fxEngine?.getAnalyser() ?? null;
    const artworkImage = artworkUrl ? new window.Image() : null;
    let artworkReady = false;
    let fallbackMotion = 0;
    let hasAnalyserData = false;
    let smoothedEnergy = 0;
    let beatPulse = 0;
    let previousBassEnergy = 0;

    if (artworkImage && artworkUrl) {
      artworkImage.crossOrigin = "anonymous";
      artworkImage.onload = () => {
        artworkReady = true;
      };
      artworkImage.onerror = () => {
        artworkReady = false;
      };
      artworkImage.src = artworkUrl;
    }

    const frequencyData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    if (audioElement) {
      const resumeAudio = () => fxEngine?.resume();
      audioElement.addEventListener("play", resumeAudio);
      audioElement.addEventListener("playing", resumeAudio);
      if (fxEngine) fxEngine.resume();

      const cleanupAudioListeners = () => {
        audioElement.removeEventListener("play", resumeAudio);
        audioElement.removeEventListener("playing", resumeAudio);
      };

      animationFrame = requestAnimationFrame(createDrawLoop());
      return () => {
        cancelAnimationFrame(animationFrame);
        window.removeEventListener("resize", resize);
        cleanupAudioListeners();
      };
    }

    animationFrame = requestAnimationFrame(createDrawLoop());
    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
    };

    function createDrawLoop() {
      const draw = () => {
        const width = canvasNode.clientWidth;
        const height = canvasNode.clientHeight;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * (compact ? 0.22 : 0.26);
        fallbackMotion += 0.018;
        drawingContext.clearRect(0, 0, width, height);

        const fallbackEnergy = (Math.sin(fallbackMotion * 2.6) + 1) * 0.12 + 0.12;
        let averageEnergy = 0;
        let bassEnergy = 0;
        if (analyser && frequencyData) {
          analyser.getByteFrequencyData(frequencyData);
          hasAnalyserData = frequencyData.some((value) => value > 4);
          if (hasAnalyserData) {
            const bassBinCount = Math.max(1, Math.floor(frequencyData.length * 0.08));
            const bassTotal = frequencyData.slice(0, bassBinCount).reduce((sum, value) => sum + value, 0);
            const total = frequencyData.reduce((sum, value) => sum + value, 0);
            bassEnergy = bassTotal / bassBinCount / 255;
            averageEnergy = total / frequencyData.length / 255;
          }
        }
        if (enabledRef.current && hasAnalyserData) {
          const targetEnergy = Math.min(1, bassEnergy * 1.45 + averageEnergy * 0.35);
          const smoothing = targetEnergy > smoothedEnergy ? 0.32 : 0.09;
          smoothedEnergy += (targetEnergy - smoothedEnergy) * smoothing;
          const bassRise = Math.max(0, bassEnergy - previousBassEnergy);
          if (bassRise > 0.018 && bassEnergy > 0.12) {
            beatPulse = Math.min(1, beatPulse + Math.min(0.8, bassRise * 4.5 + bassEnergy * 0.4));
          } else {
            beatPulse *= 0.82;
          }
          previousBassEnergy = bassEnergy;
        } else {
          smoothedEnergy += (fallbackEnergy - smoothedEnergy) * 0.08;
          beatPulse *= 0.92;
          previousBassEnergy = 0;
        }
        const energy = enabledRef.current && hasAnalyserData ? smoothedEnergy : fallbackEnergy;
        const activeBeatPulse = enabledRef.current && hasAnalyserData ? beatPulse : 0;
        const pulse = radius * (1 + energy * 0.2 + activeBeatPulse * 0.2);

        const gradient = drawingContext.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius * 3.4);
        gradient.addColorStop(0, `rgba(255,255,255,${0.18 + energy * 0.2 + activeBeatPulse * 0.16})`);
        gradient.addColorStop(0.35, `rgba(167,111,255,${0.14 + energy * 0.2 + activeBeatPulse * 0.14})`);
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        drawingContext.fillStyle = gradient;
        drawingContext.fillRect(0, 0, width, height);

        drawingContext.save();
        drawingContext.shadowBlur = 34 + energy * 44 + activeBeatPulse * 30;
        drawingContext.shadowColor = "#a86dff";
        drawingContext.beginPath();
        drawingContext.arc(centerX, centerY, pulse, 0, Math.PI * 2);
        const orb = drawingContext.createRadialGradient(centerX - pulse * 0.35, centerY - pulse * 0.45, 2, centerX, centerY, pulse * 1.3);
        orb.addColorStop(0, "#f2eaff");
        orb.addColorStop(0.22, "#b978ff");
        orb.addColorStop(0.65, "#5b36dd");
        orb.addColorStop(1, "#191034");
        drawingContext.fillStyle = orb;
        drawingContext.fill();
        drawingContext.restore();

        if (artworkImage && artworkReady) {
          drawingContext.save();
          drawingContext.beginPath();
          drawingContext.arc(centerX, centerY, pulse * 0.9, 0, Math.PI * 2);
          drawingContext.clip();
          try {
            drawingContext.drawImage(artworkImage, centerX - pulse * 0.9, centerY - pulse * 0.9, pulse * 1.8, pulse * 1.8);
          } catch {
            artworkReady = false;
          }
          drawingContext.restore();
          drawingContext.fillStyle = `rgba(10,7,28,${0.08 + energy * 0.14})`;
          drawingContext.beginPath();
          drawingContext.arc(centerX, centerY, pulse * 0.9, 0, Math.PI * 2);
          drawingContext.fill();
        }

        const ringCount = compact ? 2 : 3;
        for (let ring = 0; ring < ringCount; ring += 1) {
          drawingContext.save();
          drawingContext.translate(centerX, centerY);
          drawingContext.rotate(fallbackMotion * (ring % 2 === 0 ? 0.12 : -0.08));
          drawingContext.strokeStyle = ring === 0 ? `rgba(111,245,228,${0.78 + activeBeatPulse * 0.2})` : `rgba(167,111,255,${0.42 - ring * 0.08 + activeBeatPulse * 0.12})`;
          drawingContext.lineWidth = (compact ? 1.2 : 1.8) + energy * 1.5 + activeBeatPulse * 1.8;
          drawingContext.shadowBlur = 10 + energy * 18 + activeBeatPulse * 22;
          drawingContext.shadowColor = ring === 0 ? "#43f0c9" : "#a86dff";
          drawingContext.beginPath();
          for (let index = 0; index <= 128; index += 1) {
            const angle = (index / 128) * Math.PI * 2;
            const frequencyIndex = frequencyData ? Math.floor((index / 128) * frequencyData.length) % frequencyData.length : 0;
            const frequency = frequencyData && hasAnalyserData
              ? frequencyData[frequencyIndex] / 255
              : 0.14 + Math.sin(fallbackMotion * 2 + index * 0.21 + ring) * 0.06;
            const waveRadius = pulse + 14 + ring * 11 + frequency * (compact ? 18 : 34) + energy * (ring + 1) * 8 + activeBeatPulse * (ring + 1) * 12;
            const x = Math.cos(angle) * waveRadius;
            const y = Math.sin(angle) * waveRadius;
            if (index === 0) drawingContext.moveTo(x, y); else drawingContext.lineTo(x, y);
          }
          drawingContext.closePath();
          drawingContext.stroke();
          drawingContext.restore();
        }

        animationFrame = requestAnimationFrame(draw);
      };
      return draw;
    }
  }, [artworkUrl, audioElement, compact]);

  return <canvas ref={canvasRef} className="h-full w-full" aria-label="Reactive audio visualizer" role="img" />;
}
