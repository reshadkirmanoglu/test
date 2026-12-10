// İmtahan zamanı Bilgin kamera ilə nəzarət edir.
// Kamera yalnız şagird icazə verəndə açılır; görüntü yazılmır və heç yerə göndərilmir,
// yalnız brauzerin içində yoxlanılır. Kamera işləyəndə kürənin rəngi firuzəyi olur,
// xəbərdarlıq olanda qısa müddət qırmızıya keçir.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ShieldCheck, AlertTriangle, ChevronDown } from 'lucide-react';
import { AssistantOrb, ASSISTANT_CSS, type OrbMood } from './AssistantOrb';

type Warn = { id: number; text: string; at: number };

const FACE_EVERY_MS = 2500;

export const ExamProctor: React.FC<{ onWarningsChange?: (count: number) => void }> = ({ onWarningsChange }) => {
  const [camOn, setCamOn] = useState(false);
  const [error, setError] = useState('');
  const [warns, setWarns] = useState<Warn[]>([]);
  const [alertUntil, setAlertUntil] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [now, setNow] = useState(Date.now());
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const missRef = useRef(0);
  const nextId = useRef(1);

  const warn = useCallback((text: string) => {
    setWarns((w) => {
      // Eyni xəbərdarlığı 8 saniyədə bir dəfədən çox yazmır
      const last = w[w.length - 1];
      if (last && last.text === text && Date.now() - last.at < 8000) return w;
      return [...w, { id: nextId.current++, text, at: Date.now() }];
    });
    setAlertUntil(Date.now() + 4000);
    setCollapsed(false);
  }, []);

  useEffect(() => {
    onWarningsChange?.(warns.length);
  }, [warns.length, onWarningsChange]);

  // Saat: qırmızı rəngin bitməsi üçün
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const stopCam = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOn(false);
  }, []);

  const startCam = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setCamOn(false);
        warn('Kamera söndü');
      });
      setCamOn(true);
    } catch {
      setError('Kameraya icazə verilmədi. Brauzerin ünvan sətrindən icazəni aça bilərsən.');
    }
  };

  useEffect(() => {
    if (camOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [camOn]);

  // Səhifədən çıxma
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) warn('İmtahan səhifəsindən çıxdın');
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [warn]);

  // Kadr yoxlaması: üz aşkarlayıcı varsa üz sayına, yoxdursa kadrın qaranlıq olub-olmamasına baxır
  useEffect(() => {
    if (!camOn) return;
    const FD = (window as any).FaceDetector;
    const detector = FD ? new FD({ fastMode: true, maxDetectedFaces: 3 }) : null;
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 24;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const t = window.setInterval(async () => {
      const v = videoRef.current;
      if (!v || v.readyState < 2) return;
      try {
        if (detector) {
          const faces = await detector.detect(v);
          if (faces.length === 0) {
            missRef.current += 1;
            if (missRef.current >= 2) warn('Üzün kadrda görünmür');
          } else {
            missRef.current = 0;
            if (faces.length > 1) warn('Kadrda bir neçə nəfər var');
          }
        } else if (ctx) {
          ctx.drawImage(v, 0, 0, 32, 24);
          const d = ctx.getImageData(0, 0, 32, 24).data;
          let sum = 0;
          for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (sum / (d.length / 4) < 18) warn('Kamera örtülüb və ya çox qaranlıqdır');
        }
      } catch {
        /* bir kadrı keçir */
      }
    }, FACE_EVERY_MS);
    return () => window.clearInterval(t);
  }, [camOn, warn]);

  useEffect(() => () => stopCam(), [stopCam]);

  const alerting = now < alertUntil;
  const mood: OrbMood = alerting ? 'alert' : camOn ? 'watch' : 'calm';
  const last = warns[warns.length - 1];

  return (
    <div className="fixed right-4 bottom-[84px] lg:bottom-5 lg:right-5 z-50 flex flex-col items-end gap-2.5 print:hidden" role="region" aria-label="Bilgin imtahan nəzarəti">
      <style>{ASSISTANT_CSS}</style>
      {!collapsed && (
        <div className="w-[248px] rounded-2xl p-3.5 bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] shadow-[0_18px_40px_-18px_rgba(22,119,255,0.45)] text-slate-800 dark:text-slate-100">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              {alerting ? (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              ) : (
                <ShieldCheck className={`w-3.5 h-3.5 ${camOn ? 'text-teal-600 dark:text-teal-300' : 'text-slate-400'}`} />
              )}
              {camOn ? 'Bilgin nəzarət edir' : 'Kamera nəzarəti'}
            </span>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Kiçilt"
              className="w-6 h-6 grid place-items-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#F3F7FD] dark:hover:bg-white/10 cursor-pointer transition-[background-color,color]"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {camOn ? (
            <div className="mt-2.5 flex items-center gap-3">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`w-16 h-16 rounded-full object-cover -scale-x-100 border-2 ${alerting ? 'border-rose-400' : 'border-teal-400'}`}
              />
              <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {alerting && last ? <span className="text-rose-600 dark:text-rose-300 font-semibold">{last.text}</span> : 'Hər şey qaydasındadır.'}
                <br />
                Görüntü yazılmır və heç yerə göndərilmir.
              </p>
            </div>
          ) : (
            <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              Kameranı açsan, imtahan boyu üzünün kadrda olduğunu yoxlayacağam. Görüntü yazılmır və heç yerə göndərilmir.
            </p>
          )}

          {error && <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-300">{error}</p>}

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              Xəbərdarlıq: <span className={warns.length ? 'text-rose-600 dark:text-rose-300' : ''}>{warns.length}</span>
            </span>
            <button
              type="button"
              onClick={camOn ? stopCam : startCam}
              className={`h-8 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 active:scale-[.975] transition-[background-color,transform] cursor-pointer ${
                camOn
                  ? 'bg-[#F3F7FD] dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-[#EAF3FF]'
                  : 'bg-[#1677FF] hover:bg-[#0F66E6] text-white'
              }`}
            >
              {camOn ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
              {camOn ? 'Bağla' : 'Kameranı aç'}
            </button>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Nəzarət panelini aç' : 'Nəzarət panelini kiçilt'}
        className="relative rounded-full cursor-pointer active:scale-[.95] transition-[transform]"
      >
        <AssistantOrb size={56} mood={mood} />
        {camOn && (
          <span className={`absolute top-0.5 right-0.5 w-3 h-3 rounded-full ring-2 ring-white dark:ring-[#111B2E] ${alerting ? 'bg-rose-500' : 'bg-teal-500'} motion-safe:animate-pulse`} />
        )}
      </button>
    </div>
  );
};

export default ExamProctor;
