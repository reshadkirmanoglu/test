// src/components/UnifiedVideoPlayer.tsx
// ATROQ Education - Modern Responsive Unified Video Player with Explicit Fullscreen & Exit Fullscreen
import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Download
} from 'lucide-react';

interface UnifiedVideoPlayerProps {
  src: string;
  title?: string;
  downloadName?: string;
  compact?: boolean;
}

function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const UnifiedVideoPlayer: React.FC<UnifiedVideoPlayerProps> = ({
  src,
  title,
  downloadName = 'atroq-video-ders.webm',
  compact = false
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    v.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    setVolume(val);
    if (val === 0 && !isMuted) {
      v.muted = true;
      setIsMuted(true);
    } else if (val > 0 && isMuted) {
      v.muted = false;
      setIsMuted(false);
    }
  };

  const handleSeek = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = val;
    setCurrentTime(val);
  };

  const enterFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if ((el as any).webkitRequestFullscreen) {
        (el as any).webkitRequestFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const exitFullscreen = async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className={`relative w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-xl flex flex-col justify-between select-none ${
        isFullscreen ? 'fixed inset-0 z-[9999] rounded-none border-none h-screen w-screen' : ''
      }`}
    >
      {/* Tam ekrandan çıxmaq üçün ayrıca görünən düymə (Tam ekran rejimində) */}
      {isFullscreen && (
        <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
          {title && (
            <span className="hidden sm:inline px-3 py-1.5 rounded-xl bg-slate-900/80 backdrop-blur-md text-xs font-bold text-white border border-white/15">
              {title}
            </span>
          )}
          <button
            type="button"
            onClick={exitFullscreen}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-lg flex items-center gap-1.5 cursor-pointer border border-white/20"
          >
            <Minimize2 className="w-4 h-4" />
            <span>Tam ekrandan çıx</span>
          </button>
        </div>
      )}

      {/* Video Görüntüsü (kəsilmədən ekrana uyğunlaşır) */}
      <div
        onClick={togglePlay}
        className={`relative w-full flex-1 flex items-center justify-center bg-black cursor-pointer overflow-hidden ${
          isFullscreen ? 'h-full' : compact ? 'max-h-[240px]' : 'min-h-[260px] sm:min-h-[380px] max-h-[65vh]'
        }`}
      >
        <video
          ref={videoRef}
          src={src}
          playsInline
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          className="w-full h-full max-h-full object-contain"
        />

        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-opacity">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-indigo-600/90 hover:bg-indigo-500 text-white flex items-center justify-center shadow-2xl border border-white/25">
              <Play className="w-6 h-6 sm:w-7 sm:h-7 ml-0.5 fill-white" />
            </div>
          </div>
        )}
      </div>

      {/* Alt İdarəetmə Paneli */}
      <div className="bg-slate-900/95 backdrop-blur-md px-3 sm:px-4 py-2.5 flex flex-col gap-2 border-t border-white/10">
        {/* Vaxt Çubuğu */}
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-mono font-bold text-slate-300 shrink-0">
            {formatVideoTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full h-1.5 accent-indigo-500 cursor-pointer rounded-lg"
            style={{
              background: `linear-gradient(to right, #6366f1 ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%)`
            }}
          />
          <span className="text-[11px] font-mono font-bold text-slate-400 shrink-0">
            {formatVideoTime(duration)}
          </span>
        </div>

        {/* Düymələr */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isPlaying ? 'Fasilə' : 'Oynat'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                title={isMuted ? 'Səsi aç' : 'Səsi bağla'}
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-16 sm:w-24 h-1 accent-emerald-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!compact && (
              <a
                href={src}
                download={downloadName}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"
                title="Videonu yüklə"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Yüklə</span>
              </a>
            )}

            {isFullscreen ? (
              <button
                type="button"
                onClick={exitFullscreen}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Tam ekrandan çıx</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={enterFullscreen}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Tam ekran"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tam ekran</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
