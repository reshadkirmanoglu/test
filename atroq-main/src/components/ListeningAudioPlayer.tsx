// src/components/ListeningAudioPlayer.tsx
// EDUNEX - Xarici Dillər Üzrə Dinləmə (Listening) Audio Pleyeri
// Bölmə 10 tələblərinə uyğun: Şagird üçün limitli dinləmə, sürət seçimi, səs və audio dalğa vizuallaşdırması

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Headphones,
  AlertCircle,
  CheckCircle,
  FileText,
  Clock,
  Sparkles,
  Lock
} from 'lucide-react';
import { ListeningSpeechController } from '../lib/listeningTestEngine';

interface ListeningAudioPlayerProps {
  passageText: string;
  customAudioUrl?: string;
  language?: string;          // 'ingilis_dili' | 'rus_dili' | 'alman_dili' | 'fransiz_dili'
  level?: string;             // 'A1' | 'A2' | 'B1' | 'B2'
  speed?: number;             // 0.8 | 1.0 | 1.2
  maxPlays?: number;          // 1, 2, və ya 0 (limitsiz)
  voiceGender?: 'female' | 'male';
  isTeacherView?: boolean;    // Müəllim üçün limitsiz təkrar və transkriptə baxış imkanı
  onPlayLimitReached?: () => void;
  storageKey?: string;        // Şagird səhifəni yenilədikdə dinləmə sayğacını qorumaq üçün unikal açar
  questionRange?: string;     // Məs: '1-6'
  className?: string;
}

export const ListeningAudioPlayer: React.FC<ListeningAudioPlayerProps> = ({
  passageText,
  customAudioUrl,
  language = 'ingilis_dili',
  level = 'A2',
  speed = 1.0,
  maxPlays = 2,
  voiceGender = 'female',
  isTeacherView = false,
  onPlayLimitReached,
  storageKey,
  questionRange = '',
  className = '',
}) => {
  const resolvedStorageKey = storageKey || (customAudioUrl ? `listening_plays_${customAudioUrl}` : (passageText ? `listening_plays_${passageText.slice(0, 30)}` : ''));

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [playedCount, setPlayedCount] = useState<number>(() => {
    if (!isTeacherView && resolvedStorageKey) {
      try {
        const saved = sessionStorage.getItem(resolvedStorageKey);
        if (saved !== null) {
          const parsed = parseInt(saved, 10);
          if (!isNaN(parsed)) return parsed;
        }
      } catch (e) {
        // ignore sessionStorage errors
      }
    }
    return 0;
  });
  const [currentSpeed, setCurrentSpeed] = useState<number>(speed);
  const [showTranscript, setShowTranscript] = useState<boolean>(isTeacherView);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [progressSec, setProgressSec] = useState<number>(0);

  const controllerRef = useRef<ListeningSpeechController | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const timerIntervalRef = useRef<any>(null);

  const effectiveMax = maxPlays > 0 ? maxPlays : Infinity;
  const isLimitReached = !isTeacherView && playedCount >= effectiveMax;

  // Dinləmə sayğacını təhlükəsiz artırıb sessiyada qeyd edən funksiya
  const incrementPlayCount = () => {
    setPlayedCount((prev) => {
      const next = prev + 1;
      if (!isTeacherView && resolvedStorageKey) {
        try {
          sessionStorage.setItem(resolvedStorageKey, String(next));
        } catch (e) {}
      }
      if (!isTeacherView && next >= effectiveMax && onPlayLimitReached) {
        onPlayLimitReached();
      }
      return next;
    });
  };

  // Language display name
  const langNames: Record<string, string> = {
    ingilis_dili: 'İngilis dili (English)',
    rus_dili: 'Rus dili (Русский)',
    alman_dili: 'Alman dili (Deutsch)',
    fransiz_dili: 'Fransız dili (Français)',
  };

  useEffect(() => {
    controllerRef.current = new ListeningSpeechController();

    return () => {
      if (controllerRef.current) {
        controllerRef.current.stop();
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  const startProgressTimer = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setProgressSec((prev) => prev + 1);
    }, 1000);
  };

  const stopProgressTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Play / Resume
  const handlePlay = () => {
    if (isLimitReached) return;

    if (customAudioUrl) {
      // Custom audio file playback
      if (audioElementRef.current) {
        audioElementRef.current.playbackRate = currentSpeed;
        audioElementRef.current.play();
        setIsPlaying(true);
        setIsPaused(false);
        startProgressTimer();
      }
      return;
    }

    // Web Speech API Playback
    if (controllerRef.current) {
      if (isPaused) {
        controllerRef.current.resume();
        setIsPlaying(true);
        setIsPaused(false);
        startProgressTimer();
      } else {
        // Yeni dinləmə başlatdıqda sayğacı artırırıq
        incrementPlayCount();
        setProgressSec(0);

        controllerRef.current.speak(
          passageText,
          language,
          currentSpeed,
          voiceGender,
          () => {
            setIsPlaying(true);
            setIsPaused(false);
            startProgressTimer();
          },
          () => {
            setIsPlaying(false);
            setIsPaused(false);
            stopProgressTimer();
          },
          (err) => {
            console.error('Audio playback error:', err);
            setIsPlaying(false);
            setIsPaused(false);
            stopProgressTimer();
          }
        );
      }
    }
  };

  // Pause
  const handlePause = () => {
    if (customAudioUrl && audioElementRef.current) {
      audioElementRef.current.pause();
    } else if (controllerRef.current) {
      controllerRef.current.pause();
    }
    setIsPlaying(false);
    setIsPaused(true);
    stopProgressTimer();
  };

  // Stop
  const handleStop = () => {
    if (customAudioUrl && audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    } else if (controllerRef.current) {
      controllerRef.current.stop();
    }
    setIsPlaying(false);
    setIsPaused(false);
    stopProgressTimer();
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      className={`bg-slate-900 text-white rounded-xl px-2.5 py-1.5 border border-slate-700/80 shadow-sm flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 transition-all text-xs ${className}`}
    >
      {/* Sol Hissə: Play / Pause / Reset və Audio Taymeri */}
      <div className="flex items-center gap-1.5 min-w-0">
        {isPlaying ? (
          <button
            type="button"
            onClick={handlePause}
            className="w-7 h-7 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 flex items-center justify-center font-bold shadow-sm transition-all cursor-pointer shrink-0"
            title="Fasilə ver"
            aria-label="Fasilə"
          >
            <Pause className="w-3.5 h-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            disabled={isLimitReached}
            className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold transition-all shadow-sm cursor-pointer active:scale-95 shrink-0 ${
              isLimitReached
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20'
            }`}
            title={isLimitReached ? 'Dinləmə limiti bitdi' : isPaused ? 'Davam et' : 'Dinləməyə başla'}
            aria-label="Oynat"
          >
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </button>
        )}

        <button
          type="button"
          onClick={handleStop}
          disabled={!isPlaying && !isPaused}
          className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
          title="Başa qaytar"
          aria-label="Dayandır"
        >
          <RotateCcw className="w-3 h-3" />
        </button>

        {/* Qulaqlıq + Taymer */}
        <div className="flex items-center gap-1.5 min-w-0">
          <Headphones className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="font-bold text-slate-200 text-xs truncate max-w-[120px] sm:max-w-[160px]">
            {customAudioUrl ? 'Audio' : 'Dinləmə'}
          </span>
          {questionRange && (
            <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30 shrink-0">
              Suallar: {questionRange}
            </span>
          )}
          <span className="font-mono text-[11px] text-slate-400 font-semibold shrink-0">
            {formatTime(progressSec)}
          </span>
        </div>
      </div>

      {/* Orta Hissə: Yığcam mini audio dalğa animasiyası */}
      <div className="hidden md:flex items-center gap-1 px-2 h-4">
        {[25, 60, 90, 45, 80, 100, 70, 35].map((h, i) => (
          <div
            key={i}
            className={`w-1 rounded-full transition-all duration-200 ${
              isPlaying
                ? 'bg-gradient-to-t from-sky-400 to-indigo-300 animate-pulse'
                : 'bg-slate-700'
            }`}
            style={{
              height: isPlaying ? `${Math.max(6, (h * (0.5 + Math.random() * 0.5)))}%` : '20%',
              animationDelay: `${i * 80}ms`,
            }}
          />
        ))}
      </div>

      {/* Sağ Hissə: Sürət Seçimi + Dinləmə Sayğacı / Limit */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Sürət: 0.8x, 1.0x, 1.2x */}
        <div className="flex items-center bg-slate-800/90 rounded-lg p-0.5 border border-slate-700">
          {[0.8, 1.0, 1.2].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setCurrentSpeed(sp);
                if (customAudioUrl && audioElementRef.current) {
                  audioElementRef.current.playbackRate = sp;
                }
              }}
              className={`px-1.5 py-0.5 text-[10px] font-bold rounded transition-all cursor-pointer ${
                currentSpeed === sp
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>

        {/* Dinləmə Limiti */}
        <div
          className={`px-2 py-0.5 rounded-lg border font-mono text-[11px] font-bold flex items-center gap-1 transition-all ${
            isLimitReached
              ? 'bg-rose-950/80 border-rose-600 text-rose-300'
              : playedCount > 0
              ? 'bg-amber-950/80 border-amber-600 text-amber-300'
              : 'bg-indigo-950/80 border-indigo-700 text-indigo-200'
          }`}
        >
          {isLimitReached ? (
            <Lock className="w-3 h-3 text-rose-400" />
          ) : (
            <span className="text-[10px] text-slate-400">Limit:</span>
          )}
          <span>
            {playedCount}/{effectiveMax === Infinity ? '∞' : effectiveMax}
          </span>
        </div>

        {/* Müəllim Transkript Düyməsi */}
        {isTeacherView && passageText && (
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="text-[11px] font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer ml-0.5"
            title="Mətn transkripti"
          >
            <FileText className="w-3 h-3" />
            <span className="hidden sm:inline">{showTranscript ? 'Gizlət' : 'Mətn'}</span>
          </button>
        )}
      </div>

      {/* Müəllim Transkript Bölməsi Açıldıqda */}
      {isTeacherView && showTranscript && passageText && (
        <div className="w-full border-t border-slate-700/80 pt-1.5 mt-1 text-[11px] text-slate-300 max-h-32 overflow-y-auto scrollbar-thin">
          <p className="whitespace-pre-line">{passageText}</p>
        </div>
      )}

      {/* HTML5 Audio element for custom uploads */}
      {customAudioUrl && (
        <audio
          ref={audioElementRef}
          src={customAudioUrl}
          onEnded={() => {
            setIsPlaying(false);
            setIsPaused(false);
            stopProgressTimer();
            incrementPlayCount();
          }}
          className="hidden"
        />
      )}
    </div>
  );
};
