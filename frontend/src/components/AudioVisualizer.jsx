import React, { useEffect, useRef } from "react";
import CoverImage from "./CoverImage";

/**
 * Audio-reactive visual canvas mode ("Switch to video" / Canvas) with blurred cover backdrop.
 * Uses smooth harmonic motion synchronized to playback state without requiring CORS audio capture.
 */
const AudioVisualizer = ({ song, isPlaying, className = "w-full aspect-square rounded-xl" }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const w = (canvas.width = canvas.offsetWidth * (window.devicePixelRatio || 1));
      const h = (canvas.height = canvas.offsetHeight * (window.devicePixelRatio || 1));
      ctx.clearRect(0, 0, w, h);

      const bars = 36;
      const barWidth = (w * 0.78) / bars;
      const startX = w * 0.11;
      const baseY = h * 0.88;

      if (isPlaying) {
        phase += 0.085;
      }

      for (let i = 0; i < bars; i++) {
        const norm = i / bars;
        const energy = isPlaying
          ? 0.28 +
            0.38 * Math.abs(Math.sin(phase * 1.3 + i * 0.42)) +
            0.26 * Math.abs(Math.cos(phase * 0.85 - i * 0.27))
          : 0.12 + 0.06 * Math.sin(i * 0.5);

        const barH = Math.max(6, energy * (h * 0.42));
        const x = startX + i * barWidth;
        const y = baseY - barH;

        const grad = ctx.createLinearGradient(0, y, 0, baseY);
        grad.addColorStop(0, `hsla(${138 + norm * 35}, 82%, 58%, 0.95)`);
        grad.addColorStop(1, "rgba(30, 215, 96, 0.2)");
        ctx.fillStyle = grad;

        const r = Math.min(barWidth * 0.35, 6);
        ctx.beginPath();
        ctx.roundRect(x + barWidth * 0.16, y, barWidth * 0.68, barH, r);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, song?._id]);

  return (
    <div className={`relative overflow-hidden bg-[#0c1410] border border-white/10 ${className}`}>
      <CoverImage
        src={song?.thumbnail?.url}
        mirrors={song?.thumbnail?.mirrors}
        alt={song?.title || "Canvas"}
        className={`absolute inset-0 w-full h-full object-cover blur-2xl opacity-45 transition-transform duration-1000 ${
          isPlaying ? "scale-125" : "scale-105"
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/40" />

      <div className="relative z-10 h-full flex flex-col items-center justify-center p-5 text-center">
        <div
          className={`w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden shadow-2xl border-2 border-white/20 mb-4 transition-transform duration-700 ${
            isPlaying ? "animate-[spin_14s_linear_infinite]" : ""
          }`}
        >
          <CoverImage
            src={song?.thumbnail?.url}
            mirrors={song?.thumbnail?.mirrors}
            alt={song?.title || "Artwork"}
            className="w-full h-full object-cover"
          />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-green-400 bg-green-500/15 border border-green-500/30 px-2.5 py-0.5 rounded-full">
          {isPlaying ? "Live Canvas Visualizer" : "Visualizer Paused"}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-20"
      />
    </div>
  );
};

export default AudioVisualizer;
