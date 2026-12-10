// src/components/AudioListeningUploader.tsx
// EDUNEX - Dinləmə (Listening) Testi üçün Yığcam MP3 Audio Yükləmə və İdarəetmə Paneli
// Həm İnteraktiv, həm də OMR testlərində minimum yer tutan yığcam dizayn

import React, { useState, useRef, useEffect } from 'react';
import {
  Headphones,
  Upload,
  Play,
  Pause,
  Trash2,
  CheckCircle,
  AlertCircle,
  FileAudio,
  Volume2,
  VolumeX,
  Clock,
  RefreshCw,
  FileText,
  ChevronDown,
  ChevronUp,
  RotateCcw
} from 'lucide-react';
import { api } from '../lib/api';

export function parseQuestionRangeSet(rangeStr?: string, maxQ = 500): Set<number> {
  const result = new Set<number>();
  if (!rangeStr || !rangeStr.trim()) return result;
  const tokens = rangeStr.split(/[,;\s.]+/).filter(Boolean);
  for (const token of tokens) {
    if (token.includes('-')) {
      const [sStr, eStr] = token.split('-');
      const s = parseInt(sStr, 10);
      const e = parseInt(eStr, 10);
      if (!isNaN(s) && !isNaN(e) && s > 0 && e >= s) {
        for (let i = s; i <= Math.min(e, maxQ); i++) {
          result.add(i);
        }
      }
    } else {
      const num = parseInt(token, 10);
      if (!isNaN(num) && num > 0 && num <= maxQ) {
        result.add(num);
      }
    }
  }
  return result;
}

interface AudioListeningUploaderProps {
  isListening: boolean;
  onToggleListening: (active: boolean) => void;
  audioUrl?: string;
  audioTitle?: string;
  onAudioChange: (url: string, title: string) => void;
  onAudioRemove: () => void;
  playLimit: number; // 1, 2, və ya 0 (limitsiz)
  onPlayLimitChange: (limit: number) => void;
  passageText?: string;
  onPassageChange?: (text: string) => void;
  questionRange?: string; // Məsələn: '1-6'
  onQuestionRangeChange?: (range: string) => void;
  totalQuestions?: number;
  className?: string;
  compact?: boolean;
  flush?: boolean; // Yuxarı hissəyə tam yapışıq (border və boşluqsuz) yerləşmə üçün
}

export const AudioListeningUploader: React.FC<AudioListeningUploaderProps> = ({
  isListening,
  onToggleListening,
  audioUrl = '',
  audioTitle = '',
  onAudioChange,
  onAudioRemove,
  playLimit = 2,
  onPlayLimitChange,
  passageText = '',
  onPassageChange,
  questionRange = '1-6',
  onQuestionRangeChange,
  totalQuestions = 25,
  className = '',
  flush = false,
}) => {
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [showTranscript, setShowTranscript] = useState<boolean>(!!passageText);

  const selectedAudioSet = React.useMemo(
    () => parseQuestionRangeSet(questionRange, totalQuestions || 500),
    [questionRange, totalQuestions]
  );

  const handleRangeChange = (start: number, end: number) => {
    if (onQuestionRangeChange) {
      onQuestionRangeChange(`${start}-${end}`);
    }
  };

  const renderRangeSelector = () => (
    <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2 h-7 shrink-0 text-[11px]">
      <span className="font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">Suallar:</span>
      <input
        type="text"
        value={questionRange}
        onChange={(e) => onQuestionRangeChange?.(e.target.value)}
        placeholder="1-6"
        className="w-12 h-5 !p-0 !border-0 !shadow-none !ring-0 font-semibold bg-transparent text-slate-900 dark:text-white text-[11px] focus:outline-none text-center"
        title="Audio sual nömrələri və ya aralığı (məs: 1-6)"
      />
      <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap">
        ({selectedAudioSet.size})
      </span>
    </div>
  );

  // Audio Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [audioUrl]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.error('Audio play error:', err);
        setErrorMsg('Audio səsləndirilərkən xəta baş verdi.');
      });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const formatSeconds = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // File Upload Handler
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/x-m4a', 'audio/ogg', 'audio/aac'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    const isAudio = file.type.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg', 'aac'].includes(ext || '');

    if (!isAudio) {
      setErrorMsg('Yalnız audio faylları (MP3, WAV, M4A, OGG) qəbul edilir.');
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setErrorMsg('Fayl ölçüsü 50 MB-dan çox ola bilməz.');
      return;
    }

    setErrorMsg('');
    setUploading(true);
    setUploadProgress(20);

    const progressTimer = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressTimer);
          return 90;
        }
        return prev + 25;
      });
    }, 200);

    try {
      const res = await api.uploadAudio(file);
      clearInterval(progressTimer);
      setUploadProgress(100);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3500);

      onAudioChange(res.url, file.name);
    } catch (err: any) {
      clearInterval(progressTimer);
      console.error('Audio upload error:', err);
      setErrorMsg('Audio yüklənərkən xəta baş verdi: ' + (err.message || ''));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`${flush ? 'bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden'} transition-colors text-xs ${className}`}>
      {/* Gizli Fayl Seçici */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Audio Element */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
          preload="metadata"
        />
      )}

      {/* Dinləmə Paneli - Kompakt, toqquşmasız və tam səliqəli */}
      {!isListening ? (
        /* Deaktiv Vəziyyət: h-9 hündürlük (Testin adı ilə eyni hizada) */
        <div className="h-9 px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isListening}
                onChange={(e) => onToggleListening(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-3 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-[#155EEF]"></div>
            </label>

            <Headphones className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
          </div>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
            Deaktiv
          </span>
        </div>
      ) : !audioUrl ? (
        /* Aktiv Amma Fayl Yüklənməyib: Sürüşdürməsiz, kəsilməsiz tək/bükülən sətir */
        <div className="min-h-9 px-2.5 py-1.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 shrink-0">
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isListening}
                onChange={(e) => onToggleListening(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-3 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-[#155EEF]"></div>
            </label>

            <Headphones className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            {renderRangeSelector()}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="h-7 px-2.5 bg-[#155EEF] hover:bg-[#1249C4] text-white rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {uploading ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>{uploadProgress}%</span>
                </>
              ) : (
                <>
                  <Upload className="w-3 h-3" />
                  <span>MP3 yüklə</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Audio Yüklənib: Ultra-Yığcam, Səliqəli və Toqquşmasız Tərtibat */
        <div className="px-3 py-1.5 flex flex-col gap-1.5 bg-indigo-50/20 dark:bg-slate-850/40">
          {/* Sətir 1: Başlıq, Sual Seçimi və Transkript */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 shrink-0">
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isListening}
                  onChange={(e) => onToggleListening(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-3 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>

              <div className="flex items-center gap-1 font-bold">
                <Headphones className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="text-[11.5px] font-black text-slate-800 dark:text-white">
                  Dinləmə Audio
                </span>
              </div>
            </div>

            {/* Sual Seçimi */}
            {renderRangeSelector()}
          </div>

          {/* Sətir 2: Audio Player (Sol) və Təkrar İdarəetməsi (Sağ) - Tam sərbəst, geniş məsafəli və toqquşmasız */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-800 flex-wrap">
            {/* Sol: Kompakt Audio Pleyer */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 min-w-0 shrink-0">
              <button
                type="button"
                onClick={togglePlay}
                className="w-5.5 h-5.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-xs cursor-pointer active:scale-95 transition-all shrink-0"
                title={isPlaying ? 'Pauza' : 'Dinlə'}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
              </button>

              <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300 font-bold shrink-0">
                {formatSeconds(currentTime)}/{formatSeconds(duration)}
              </span>

              {audioTitle && (
                <span className="text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[80px] sm:max-w-[120px] hidden sm:inline" title={audioTitle}>
                  {audioTitle}
                </span>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2 py-0.5 rounded text-[10px] font-bold bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 border border-slate-200 dark:border-slate-600 transition-colors shrink-0 cursor-pointer shadow-2xs mr-0.5"
                title="Faylı dəyiş"
              >
                Dəyiş
              </button>

              <button
                type="button"
                onClick={onAudioRemove}
                className="p-1 text-rose-500 hover:text-rose-700 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer"
                title="Audionu sil"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>

            {/* Sağ: Təkrar Dinləmə İmkanları (Geniş məsafəli, ikonlu və Dəyiş-dən aydın ayrılmış) */}
            <div className="flex items-center gap-1.5 shrink-0 ml-auto pl-2 border-l border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                <RotateCcw className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span>Təkrar:</span>
              </div>
              <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => onPlayLimitChange(1)}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    playLimit === 1
                      ? 'bg-indigo-600 text-white font-black shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                  title="Audionu 1 dəfə oxutmaq"
                >
                  1 dəfə
                </button>
                <button
                  type="button"
                  onClick={() => onPlayLimitChange(2)}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    playLimit === 2
                      ? 'bg-indigo-600 text-white font-black shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                  title="Audionu 2 dəfə oxutmaq (DİM standartı)"
                >
                  2 dəfə
                </button>
                <button
                  type="button"
                  onClick={() => onPlayLimitChange(0)}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    playLimit === 0
                      ? 'bg-indigo-600 text-white font-black shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                  title="Audionu limitsiz oxutmaq"
                >
                  Limitsiz
                </button>
              </div>

              {onPassageChange && (
                <button
                  type="button"
                  onClick={() => setShowTranscript(prev => !prev)}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ml-0.5 ${
                    showTranscript
                      ? 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400'
                  }`}
                  title="Dinləmə mətni transkripti"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dinləmə Transkripti (yalnız müəllim kliklədikdə açılır) */}
      {isListening && onPassageChange && showTranscript && (
        <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850">
          <textarea
            rows={2}
            value={passageText}
            onChange={(e) => onPassageChange(e.target.value)}
            placeholder="Audionun mətn transkripti..."
            className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 resize-y"
          />
        </div>
      )}
    </div>
  );
};
