import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Check, ChevronLeft, ChevronRight, Clock, Heart, ListVideo, Play, Share2, Zap } from 'lucide-react';
import { getDefaultAvatarForRole } from '../../lib/avatarUtils';
import type { MediaFeedItem } from '../../pages/ReelsPage';

/**
 * Video bölməsi — YouTube üslubu:
 *  • MediaHome: yuxarıda Reels rəfi (şaquli kartlar), altda video şəbəkəsi
 *  • VideoGrid: 16:9 örtük, müddət nişanı, avatar, başlıq, müəllim
 *  • WatchView: böyük pleyer, başlıq, kanal sətri, bəyən / saxla / paylaş, təsvir və fəsillər, yanda növbəti videolar
 */

const TONES: Record<string, [string, string]> = {
  riyaziyyat: ['#1677FF', '#0B3A8C'],
  fizika: ['#7C3AED', '#2E1065'],
  kimya: ['#059669', '#064E3B'],
  biologiya: ['#16A34A', '#14532D'],
  tarix: ['#D97706', '#78350F'],
  coğrafiya: ['#0891B2', '#164E63'],
  informatika: ['#4F46E5', '#1E1B4B'],
  ingilis: ['#DB2777', '#500724'],
};
export const toneFor = (subject: string): [string, string] => {
  const s = subject.toLocaleLowerCase('az');
  const key = Object.keys(TONES).find((k) => s.includes(k));
  return key ? TONES[key] : ['#1677FF', '#0D1526'];
};
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',')}K` : String(n));
const ago = (iso?: string) => {
  if (!iso) return '';
  const d = (Date.now() - new Date(iso).getTime()) / 86400000;
  if (Number.isNaN(d)) return '';
  if (d < 1) return 'bu gün';
  if (d < 7) return `${Math.floor(d)} gün əvvəl`;
  if (d < 30) return `${Math.floor(d / 7)} həftə əvvəl`;
  return `${Math.floor(d / 30)} ay əvvəl`;
};
const ytThumb = (url?: string | null) => {
  const m = url?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
};

/** Örtük: YouTube şəkli varsa o, yoxdursa fənn rəngində başlıqlı örtük */
const Cover: React.FC<{ item: MediaFeedItem; vertical?: boolean }> = ({ item, vertical }) => {
  const [c1, c2] = toneFor(item.subject);
  const img = ytThumb(item.video_url);
  const first = item.slides?.[0];
  return (
    <div
      className="absolute inset-0 overflow-hidden text-white"
      style={{ background: `radial-gradient(120% 90% at 15% 10%, ${c1} 0%, transparent 60%), linear-gradient(160deg, ${c2} 0%, #070B14 100%)` }}
    >
      {img ? (
        <img src={img} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className={`absolute inset-0 flex flex-col justify-end ${vertical ? 'p-3 pb-10' : 'p-4'}`}>
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">{item.subject}</span>
          <span className={`font-extrabold leading-tight tracking-tight ${vertical ? 'text-[15px] line-clamp-4' : 'text-[clamp(15px,1.6vw,20px)] line-clamp-2'}`}>
            {first?.formula || item.title}
          </span>
        </div>
      )}
    </div>
  );
};

type CardProps = { item: MediaFeedItem; onOpen: (item: MediaFeedItem) => void };

export const VideoCard: React.FC<CardProps & { compact?: boolean; active?: boolean }> = ({ item, onOpen, compact, active }) => (
  <button
    type="button"
    onClick={() => onOpen(item)}
    className={`group text-left cursor-pointer ${compact ? 'flex gap-2.5' : 'flex flex-col gap-3'} ${active ? 'opacity-60' : ''}`}
  >
    <div className={`relative overflow-hidden rounded-xl bg-slate-900 aspect-video shrink-0 ${compact ? 'w-40' : 'w-full'}`}>
      <Cover item={item} />
      <span className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
        <span className="size-11 rounded-full bg-black/60 grid place-items-center"><Play className="size-5 text-white fill-white" /></span>
      </span>
      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-semibold tabular-nums">{item.duration_label}</span>
    </div>
    <div className="flex gap-3 min-w-0">
      {!compact && (
        <img src={getDefaultAvatarForRole('teacher')} alt="" className="size-9 rounded-full object-cover bg-slate-200 shrink-0" />
      )}
      <div className="min-w-0">
        <h3 className={`font-semibold text-slate-900 dark:text-white leading-snug ${compact ? 'text-[13px] line-clamp-2' : 'text-[15px] line-clamp-2'}`}>{item.title}</h3>
        <p className="mt-1 text-[12.5px] text-slate-500 dark:text-slate-400 truncate">{item.teacher_name}</p>
        <p className="text-[12.5px] text-slate-500 dark:text-slate-400 truncate">
          {fmt(item.likes_count)} bəyənmə · {item.grade}{item.created_at ? ` · ${ago(item.created_at)}` : ''}
        </p>
      </div>
    </div>
  </button>
);

export const VideoGrid: React.FC<{ items: MediaFeedItem[]; onOpen: (item: MediaFeedItem) => void }> = ({ items, onOpen }) => (
  <div className="grid gap-x-4 gap-y-8 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
    {items.map((it) => (
      <VideoCard key={it.id} item={it} onOpen={onOpen} />
    ))}
  </div>
);

export const ShortsShelf: React.FC<{ items: MediaFeedItem[]; onOpen: (item: MediaFeedItem) => void }> = ({ items, onOpen }) =>
  items.length === 0 ? null : (
    <section className="glass-card p-5 sm:p-6 flex flex-col gap-4">
      <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        <span className="size-8 rounded-xl brand-grad text-white grid place-items-center"><Zap className="size-4 fill-white" /></span>
        Reels
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x reels-feed">
        {items.map((it) => (
          <button key={it.id} type="button" onClick={() => onOpen(it)} className="group snap-start shrink-0 w-[168px] text-left cursor-pointer">
            <div className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-slate-900 transition-transform duration-200 group-hover:scale-[1.02]">
              <Cover item={it} vertical />
              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 text-white text-[11px] font-semibold drop-shadow">
                <Heart className="size-3.5" /> {fmt(it.likes_count)}
              </span>
            </div>
            <h3 className="mt-2 text-[13px] font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">{it.title}</h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">{it.teacher_name}</p>
          </button>
        ))}
      </div>
    </section>
  );

/** Slayd əsaslı dərs üçün 16:9 pleyer (YouTube videosu olmayanda) */
const SlidePlayer: React.FC<{ item: MediaFeedItem; slide: number; setSlide: (n: number) => void }> = ({ item, slide, setSlide }) => {
  const slides = item.slides?.length ? item.slides : [{ title: item.subject, formula: '', body: item.summary || item.title }];
  const [c1, c2] = toneFor(item.subject);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setT((v) => {
        if (v >= 100) {
          setSlide((slide + 1) % slides.length);
          return 0;
        }
        return v + 1;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, slide, slides.length, setSlide]);
  useEffect(() => setT(0), [slide]);
  const cur = slides[slide] || slides[0];
  const total = ((slide + t / 100) / slides.length) * 100;
  return (
    <div className="absolute inset-0 text-white" style={{ background: `radial-gradient(120% 90% at 15% 10%, ${c1} 0%, transparent 60%), linear-gradient(160deg, ${c2} 0%, #070B14 100%)` }}>
      <div key={slide} className="reel-slide-in absolute inset-0 flex flex-col justify-center px-[8%] gap-4">
        <span className="w-fit px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold">{cur.title}</span>
        {cur.formula && <div className="text-[clamp(20px,3.4vw,40px)] font-extrabold tracking-tight leading-tight">{cur.formula}</div>}
        <p className="max-w-[60ch] text-[clamp(13px,1.3vw,17px)] text-white/85 leading-relaxed">{cur.body}</p>
      </div>
      {/* İdarəetmə zolağı */}
      <div className="absolute inset-x-0 bottom-0 px-4 pb-3 pt-10 bg-gradient-to-t from-black/70 to-transparent">
        <div className="h-1 rounded-full bg-white/25 overflow-hidden mb-2.5">
          <div className="h-full bg-[#1677FF]" style={{ width: `${total}%` }} />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <button type="button" onClick={() => setSlide((slide - 1 + slides.length) % slides.length)} className="size-8 grid place-items-center rounded-full hover:bg-white/15 cursor-pointer" aria-label="Əvvəlki">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => setPlaying((p) => !p)} className="size-8 grid place-items-center rounded-full hover:bg-white/15 cursor-pointer" aria-label={playing ? 'Pauza' : 'Oynat'}>
            {playing ? <span className="flex gap-1"><span className="w-1 h-3.5 bg-white rounded-sm" /><span className="w-1 h-3.5 bg-white rounded-sm" /></span> : <Play className="size-4 fill-white" />}
          </button>
          <button type="button" onClick={() => setSlide((slide + 1) % slides.length)} className="size-8 grid place-items-center rounded-full hover:bg-white/15 cursor-pointer" aria-label="Növbəti">
            <ChevronRight className="size-5" />
          </button>
          <span className="tabular-nums text-white/85 text-xs">{slide + 1} / {slides.length} · {item.duration_label}</span>
        </div>
      </div>
    </div>
  );
};

type WatchProps = {
  item: MediaFeedItem;
  related: MediaFeedItem[];
  embedUrl: string | null;
  liked: boolean;
  saved: boolean;
  likes: number;
  copied: boolean;
  onBack: () => void;
  onOpen: (item: MediaFeedItem) => void;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
  onOpenTeacher: () => void;
  onStartTest?: () => void;
};

export const WatchView: React.FC<WatchProps> = ({ item, related, embedUrl, liked, saved, likes, copied, onBack, onOpen, onLike, onSave, onShare, onOpenTeacher, onStartTest }) => {
  const [slide, setSlide] = useState(0);
  const [more, setMore] = useState(false);
  useEffect(() => {
    setSlide(0);
    setMore(false);
  }, [item.id]);
  const slides = item.slides || [];
  const pill =
    'inline-flex items-center gap-2 h-9 px-4 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-[13px] font-semibold text-slate-800 dark:text-white transition-colors cursor-pointer';

  return (
    <div className="flex flex-col xl:flex-row gap-6">
      <div className="flex-1 min-w-0">
        <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer">
          <ArrowLeft className="size-4" /> Bütün videolar
        </button>
        <div className="relative aspect-video rounded-2xl overflow-hidden bg-black">
          {embedUrl ? (
            <iframe src={embedUrl} title={item.title} className="absolute inset-0 w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          ) : item.video_url ? (
            <video src={item.video_url} controls autoPlay playsInline className="absolute inset-0 w-full h-full object-contain bg-black" />
          ) : (
            <SlidePlayer item={item} slide={slide} setSlide={setSlide} />
          )}
        </div>

        <h1 className="mt-3 text-[20px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-snug">{item.title}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img src={getDefaultAvatarForRole('teacher')} alt="" className="size-10 rounded-full object-cover bg-slate-200" />
            <div className="min-w-0">
              <button type="button" onClick={onOpenTeacher} className="block text-[15px] font-bold text-slate-900 dark:text-white hover:underline cursor-pointer truncate">{item.teacher_name}</button>
              <span className="text-[12px] text-slate-500 dark:text-slate-400">{item.subject} müəllimi</span>
            </div>
            <button type="button" onClick={onOpenTeacher} className="ml-2 h-9 px-4 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-[13px] font-bold cursor-pointer transition-colors">
              Profilə bax
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onLike} className={`${pill} ${liked ? '!bg-rose-500 !text-white' : ''}`}>
              <Heart className={`size-4 ${liked ? 'fill-white' : ''}`} /> {fmt(likes)}
            </button>
            <button type="button" onClick={onShare} className={pill}>
              {copied ? <Check className="size-4 text-emerald-500" /> : <Share2 className="size-4" />} {copied ? 'Kopyalandı' : 'Paylaş'}
            </button>
            <button type="button" onClick={onSave} className={`${pill} ${saved ? '!bg-[#1677FF] !text-white' : ''}`}>
              <Bookmark className={`size-4 ${saved ? 'fill-white' : ''}`} /> {saved ? 'Saxlanılıb' : 'Saxla'}
            </button>
            {onStartTest && (
              <button type="button" onClick={onStartTest} className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-[13px] font-bold cursor-pointer transition-colors">
                <Play className="size-3.5 fill-white" /> Testi yaz
              </button>
            )}
          </div>
        </div>

        {/* Təsvir */}
        <div className="mt-4 rounded-2xl bg-slate-100 dark:bg-white/[.06] p-4 text-[13.5px] text-slate-800 dark:text-slate-200">
          <div className="flex flex-wrap gap-x-3 font-semibold">
            <span>{fmt(likes)} bəyənmə</span>
            {item.created_at && <span>{ago(item.created_at)}</span>}
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{item.duration_label}</span>
            <span className="text-[#1677FF] dark:text-[#60A9FF]">#{item.subject.replace(/\s+/g, '').toLocaleLowerCase('az')} #{item.grade.replace(/\s+/g, '')}</span>
          </div>
          <p className={`mt-2 leading-relaxed whitespace-pre-wrap ${more ? '' : 'line-clamp-2'}`}>{item.summary || 'Təsvir əlavə edilməyib.'}</p>
          {slides.length > 0 && more && (
            <div className="mt-4">
              <b className="flex items-center gap-2 text-[14px]"><ListVideo className="size-4" /> Fəsillər</b>
              <ol className="mt-2 flex flex-col gap-1">
                {slides.map((s, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => setSlide(i)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left cursor-pointer transition-colors ${i === slide ? 'bg-white dark:bg-white/10' : 'hover:bg-white/70 dark:hover:bg-white/5'}`}
                    >
                      <span className="text-[12px] font-bold text-[#1677FF] tabular-nums w-6">{i + 1}</span>
                      <span className="min-w-0">
                        <b className="block text-[13px]">{s.title}</b>
                        {s.formula && <span className="block text-[12px] text-slate-500 dark:text-slate-400 truncate">{s.formula}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <button type="button" onClick={() => setMore((v) => !v)} className="mt-2 font-bold cursor-pointer">{more ? 'Daha az' : 'Daha çox'}</button>
        </div>
      </div>

      {/* Növbəti videolar */}
      <div className="video-related xl:w-[380px] shrink-0 flex flex-col gap-3">
        <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">Növbəti</h2>
        {related.length === 0 ? (
          <p className="text-[13px] text-slate-500">Başqa video yoxdur.</p>
        ) : (
          related.map((r) => <VideoCard key={r.id} item={r} onOpen={onOpen} compact />)
        )}
      </div>
    </div>
  );
};
