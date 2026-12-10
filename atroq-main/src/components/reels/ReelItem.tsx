import React, { useEffect, useRef, useState } from 'react';
import { Heart, Bookmark, Share2, Check, Link2, Trash2, Play, Pause, Volume2, VolumeX, Plus, Music2, Clock, ChevronRight } from 'lucide-react';
import { getDefaultAvatarForRole } from '../../lib/avatarUtils';
import type { MediaFeedItem } from '../../pages/ReelsPage';

/**
 * Bir reel — TikTok / Instagram Reels üslubunda:
 * yuxarıda hekayə zolaqları, slaydlar özü keçir (toxunuşla irəli/geri, basıb saxlayanda pauza),
 * iki dəfə toxunanda ürək animasiyası ilə bəyənmə, aktiv olanda video özü oynayır,
 * sağda əməliyyat zolağı, altda müəllim, başlıq, izah və heşteqlər.
 */

const SLIDE_MS = 5000;

const SUBJECT_TONES: Record<string, [string, string]> = {
  riyaziyyat: ['#1677FF', '#0B3A8C'],
  fizika: ['#7C3AED', '#2E1065'],
  kimya: ['#059669', '#064E3B'],
  biologiya: ['#16A34A', '#14532D'],
  tarix: ['#D97706', '#78350F'],
  coğrafiya: ['#0891B2', '#164E63'],
  informatika: ['#4F46E5', '#1E1B4B'],
  ingilis: ['#DB2777', '#500724'],
};
const toneFor = (subject: string): [string, string] => {
  const s = subject.toLocaleLowerCase('az');
  const key = Object.keys(SUBJECT_TONES).find((k) => s.includes(k));
  return key ? SUBJECT_TONES[key] : ['#1677FF', '#0D1526'];
};

type Props = {
  item: MediaFeedItem;
  active: boolean;
  landscape: boolean;
  embedUrl: string | null;
  liked: boolean;
  saved: boolean;
  likes: number;
  copied: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
  onOpenTeacher: () => void;
  onStartTest?: () => void;
  onLinkQuestion?: () => void;
  onDelete?: () => void;
};

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',')}K` : String(n));

export const ReelItem: React.FC<Props> = ({
  item,
  active,
  landscape,
  embedUrl,
  liked,
  saved,
  likes,
  copied,
  muted,
  onToggleMute,
  onLike,
  onSave,
  onShare,
  onOpenTeacher,
  onStartTest,
  onLinkQuestion,
  onDelete,
}) => {
  const slides = item.slides?.length ? item.slides : [{ title: item.subject, formula: '', body: item.summary || item.title }];
  const isSlides = !embedUrl && !item.video_url;
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1, cari slayd
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [expanded, setExpanded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const tapTimer = useRef<number | null>(null);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [c1, c2] = toneFor(item.subject);

  // Görünməz olanda başa qayıt
  useEffect(() => {
    if (!active) {
      setSlide(0);
      setProgress(0);
      setPaused(false);
      setExpanded(false);
    }
  }, [active]);

  // Slayd taymeri (hekayə zolaqları): aktiv və pauzada deyilsə irəliləyir, sonda başa qayıdır (loop)
  useEffect(() => {
    if (!isSlides || !active || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setProgress((p) => {
        const next = p + dt / SLIDE_MS;
        if (next >= 1) {
          setSlide((s) => (s + 1) % slides.length);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isSlides, active, paused, slides.length]);

  // Video: aktiv olanda oynat, deyilsə dayandır
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active && !paused) v.play().catch(() => {});
    else v.pause();
  }, [active, paused]);

  const go = (dir: 1 | -1) => {
    setProgress(0);
    setSlide((s) => (s + dir + slides.length) % slides.length);
  };

  const burst = (e: React.PointerEvent | React.MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const id = Date.now();
    setHearts((h) => [...h, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 900);
    if (!liked) onLike();
  };

  // Toxunuş: tək — slayd keç / video pauza; iki dəfə — bəyən; basıb saxla — pauza
  const onPointerDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 260);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (held.current) {
      held.current = false;
      setPaused(false);
      return;
    }
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const w = e.currentTarget.clientWidth;
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = null;
      burst(e);
      return;
    }
    e.persist?.();
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = null;
      if (isSlides) go(x < w * 0.35 ? -1 : 1);
      else setPaused((p) => !p);
    }, 230);
  };

  const cur = slides[slide] || slides[0];
  const hasTest = Boolean(onStartTest);
  const tags = [item.subject, item.grade.replace(/\s+/g, ''), item.content_type === 'quiz_explanation' ? 'sualizahı' : 'dərsizahı'];

  const RailBtn: React.FC<{ label: string; onClick: () => void; children: React.ReactNode; count?: string; activeClass?: string; title: string }> = ({
    label,
    onClick,
    children,
    count,
    activeClass,
    title,
  }) => (
    <button type="button" onClick={onClick} title={title} aria-label={title} className="reel-rail-btn group flex flex-col items-center gap-1 cursor-pointer">
      <span className={`size-11 rounded-full grid place-items-center transition-[background-color,transform] duration-150 group-active:scale-90 ${activeClass || 'bg-black/35 md:bg-slate-900/[.06] md:dark:bg-white/10 text-white md:text-slate-800 md:dark:text-white group-hover:bg-black/50 md:group-hover:bg-slate-900/10'}`}>
        {children}
      </span>
      <span className="text-[11px] font-semibold tabular-nums text-white md:text-slate-600 md:dark:text-slate-300 drop-shadow md:drop-shadow-none">{count ?? label}</span>
    </button>
  );

  return (
    <div className="relative flex items-end gap-4 h-full">
      {/* ---------- Kart ---------- */}
      <div
        className={`reel-card relative overflow-hidden bg-black shadow-[0_24px_60px_-28px_rgba(13,21,38,.65)] ${
          landscape ? 'w-[min(100%,860px)] aspect-video rounded-3xl self-center' : 'h-full aspect-[9/16] max-w-[calc(100vw-24px)] rounded-[22px]'
        }`}
      >
        {/* Məzmun */}
        {embedUrl ? (
          <iframe
            src={active ? embedUrl : undefined}
            title={item.title}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : item.video_url ? (
          <video ref={videoRef} src={item.video_url} playsInline loop muted={muted} preload="metadata" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div
            className="absolute inset-0 text-white flex flex-col justify-center px-6 pt-16 pb-40"
            style={{ background: `radial-gradient(120% 80% at 20% 10%, ${c1} 0%, transparent 60%), linear-gradient(170deg, ${c2} 0%, #070B14 100%)` }}
          >
            <div key={`${item.id}-${slide}`} className="reel-slide-in flex flex-col gap-4">
              <span className="inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 text-[11px] font-semibold text-white/90 backdrop-blur-sm">
                {cur.title}
                <span className="text-white/50">{slide + 1}/{slides.length}</span>
              </span>
              {cur.formula && (
                <div className="text-[clamp(18px,4.6vh,30px)] leading-snug font-bold tracking-tight break-words [text-wrap:balance]">{cur.formula}</div>
              )}
              <p className="text-[15px] leading-relaxed text-white/85 [text-wrap:pretty]">{cur.body}</p>
            </div>
          </div>
        )}

        {/* Toxunuş qatı (videoda nəzarət düymələri üçün iframe üstündə deyil) */}
        {!embedUrl && (
          <div
            className="absolute inset-0 z-10"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerLeave={() => {
              if (holdTimer.current) window.clearTimeout(holdTimer.current);
              if (held.current) {
                held.current = false;
                setPaused(false);
              }
            }}
          >
            {hearts.map((h) => (
              <Heart
                key={h.id}
                className="reel-heart absolute size-24 text-rose-500 fill-rose-500 drop-shadow-[0_6px_18px_rgba(244,63,94,.55)] pointer-events-none"
                style={{ left: h.x - 48, top: h.y - 48 }}
              />
            ))}
            {paused && (
              <span className="absolute inset-0 grid place-items-center pointer-events-none">
                <span className="size-16 rounded-full bg-black/40 backdrop-blur-sm grid place-items-center text-white">
                  {isSlides ? <Pause className="size-7" /> : <Play className="size-7 fill-white" />}
                </span>
              </span>
            )}
          </div>
        )}

        {/* Hekayə zolaqları */}
        {isSlides && slides.length > 1 && (
          <div className="absolute top-3 left-3 right-3 z-20 flex gap-1 pointer-events-none">
            {slides.map((_, i) => (
              <span key={i} className="h-[3px] flex-1 rounded-full bg-white/30 overflow-hidden">
                <span
                  className="block h-full bg-white rounded-full"
                  style={{ width: `${i < slide ? 100 : i === slide ? (reduced ? 100 : progress * 100) : 0}%` }}
                />
              </span>
            ))}
          </div>
        )}

        {/* Səs */}
        {item.video_url && !embedUrl && (
          <button
            type="button"
            onClick={onToggleMute}
            className="absolute top-14 right-3 z-20 size-9 rounded-full bg-black/45 backdrop-blur-md text-white grid place-items-center cursor-pointer"
            aria-label={muted ? 'Səsi aç' : 'Səsi bağla'}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        )}

        {/* Alt mətn: müəllim, başlıq, izah, heşteqlər, "musiqi" zolağı */}
        <div className="absolute inset-x-0 bottom-0 z-20 pointer-events-none">
          <div className="h-56 bg-gradient-to-t from-black/85 via-black/45 to-transparent absolute inset-x-0 bottom-0" />
          <div className="relative px-4 pb-4 pr-16 md:pr-4 flex flex-col gap-1.5 text-white pointer-events-auto">
            <button type="button" onClick={onOpenTeacher} className="w-fit text-[15px] font-bold hover:underline cursor-pointer text-left">
              @{item.teacher_name.replace(/\s+/g, '').toLocaleLowerCase('az')}
              <span className="ml-2 text-[12px] font-medium text-white/70">{item.teacher_name}</span>
            </button>
            <h2 className="text-[14px] font-semibold leading-snug" style={{ color: '#fff' }}>{item.title}</h2>
            {item.summary && (
              <button type="button" onClick={() => setExpanded((v) => !v)} className={`text-left text-[13px] leading-snug text-white/80 cursor-pointer ${expanded ? '' : 'line-clamp-2'}`}>
                {item.summary}
                {!expanded && <span className="text-white font-semibold"> daha çox</span>}
              </button>
            )}
            <div className="flex flex-wrap gap-x-2 text-[13px] font-semibold text-white">
              {tags.map((t) => (
                <span key={t}>#{t.replace(/\s+/g, '').toLocaleLowerCase('az')}</span>
              ))}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[12px] text-white/85">
              <Music2 className="size-3.5 shrink-0" />
              <span className="reel-marquee overflow-hidden whitespace-nowrap flex-1">
                <span className="inline-block">Bilora · orijinal izah — {item.teacher_name} · {item.subject}</span>
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums text-white/70"><Clock className="size-3" />{item.duration_label}</span>
            </div>
            {hasTest && (
              <button
                type="button"
                onClick={onStartTest}
                className="mt-2 h-10 w-full rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white text-[13px] font-bold inline-flex items-center justify-between px-3.5 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2"><Play className="size-3.5 fill-white" /> Bu mövzu üzrə testi yaz</span>
                <ChevronRight className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mobil: əməliyyat zolağı kartın içində */}
        <div className="md:hidden absolute right-2 bottom-28 z-30 flex flex-col items-center gap-4">
          {rail()}
        </div>
      </div>

      {/* Desktop: əməliyyat zolağı kartın sağında (TikTok web kimi) */}
      <div className="hidden md:flex flex-col items-center gap-4 pb-6">{rail()}</div>
    </div>
  );

  function rail() {
    return (
      <>
        <button type="button" onClick={onOpenTeacher} className="relative mb-2 cursor-pointer" aria-label={`${item.teacher_name} — profil`}>
          <img src={getDefaultAvatarForRole('teacher')} alt="" className="size-12 rounded-full object-cover border-2 border-white bg-slate-200 shadow-md" />
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 size-5 rounded-full bg-[#1677FF] text-white grid place-items-center ring-2 ring-white">
            <Plus className="size-3" strokeWidth={3} />
          </span>
        </button>
        <RailBtn label="Bəyən" title={liked ? 'Bəyənməni geri al' : 'Bəyən'} onClick={onLike} count={fmt(likes)} activeClass={liked ? 'reel-liked bg-rose-500 text-white' : undefined}>
          <Heart className={`size-5 ${liked ? 'fill-white' : ''}`} />
        </RailBtn>
        <RailBtn label="Saxla" title={saved ? 'Saxlanılandan çıxar' : 'Yadda saxla'} onClick={onSave} activeClass={saved ? 'bg-[#1677FF] text-white' : undefined}>
          <Bookmark className={`size-5 ${saved ? 'fill-white' : ''}`} />
        </RailBtn>
        <RailBtn label={copied ? 'Kopyalandı' : 'Paylaş'} title="Paylaş" onClick={onShare}>
          {copied ? <Check className="size-5 text-emerald-400" /> : <Share2 className="size-5" />}
        </RailBtn>
        {onLinkQuestion && (
          <RailBtn label="Suala bağla" title="Sualın həll izahı kimi bağla" onClick={onLinkQuestion} activeClass="bg-emerald-600 text-white group-hover:bg-emerald-500">
            <Link2 className="size-5" />
          </RailBtn>
        )}
        {onDelete && (
          <RailBtn label="Sil" title="Sil" onClick={onDelete} activeClass="bg-black/35 md:bg-rose-500/10 text-rose-300 md:text-rose-600 group-hover:bg-rose-600 group-hover:text-white">
            <Trash2 className="size-5" />
          </RailBtn>
        )}
        {/* fırlanan "disk" — TikTok-dakı səs diski kimi */}
        <span
          className="reel-disc mt-1 size-10 rounded-full grid place-items-center border-[6px] border-slate-900"
          style={{ background: `conic-gradient(${c1}, ${c2}, ${c1})`, animationPlayState: active && !paused ? 'running' : 'paused' }}
          aria-hidden="true"
        >
          <span className="size-2 rounded-full bg-white" />
        </span>
      </>
    );
  }
};

export const REEL_STYLES = `
@keyframes reelHeart { 0% { transform: scale(.2) rotate(-12deg); opacity: 0; } 15% { transform: scale(1.15) rotate(-8deg); opacity: 1; } 30% { transform: scale(.95) rotate(-4deg); } 70% { transform: scale(1) translateY(-10px); opacity: 1; } 100% { transform: scale(1.3) translateY(-80px); opacity: 0; } }
@keyframes reelSlideIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes reelSpin { to { transform: rotate(360deg); } }
@keyframes reelMarquee { 0% { transform: translateX(0); } 100% { transform: translateX(-60%); } }
@keyframes reelPop { 0% { transform: scale(1); } 40% { transform: scale(1.25); } 100% { transform: scale(1); } }
.reel-heart { animation: reelHeart 900ms cubic-bezier(.23,1,.32,1) forwards; }
.reel-slide-in { animation: reelSlideIn 420ms cubic-bezier(.23,1,.32,1) both; }
.reel-disc { animation: reelSpin 5s linear infinite; }
.reel-marquee > span { animation: reelMarquee 9s linear infinite; padding-right: 40px; }
.reel-liked { animation: reelPop 360ms cubic-bezier(.23,1,.32,1); }
.reels-feed { scrollbar-width: none; }
.reels-feed::-webkit-scrollbar { display: none; }
@media (prefers-reduced-motion: reduce) {
  .reel-heart, .reel-slide-in, .reel-disc, .reel-marquee > span, .reel-liked { animation: none; }
}
`;
