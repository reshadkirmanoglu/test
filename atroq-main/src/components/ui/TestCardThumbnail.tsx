import React from 'react';

interface TestCardThumbnailProps {
  title: string;
  subject?: string;
  grade?: string;
  badge?: string;
  badgeTone?: 'free' | 'paid' | 'owned';
}

const SAMPLE_THUMBNAILS = [
  './thumbnails/fizika.jpg',
  './thumbnails/kimya.jpg',
  './thumbnails/edebiyyat.jpg',
  './thumbnails/cografiya.jpg',
] as const;

function pickThumbnailUrl(title: string, subject?: string): string {
  const s = (subject || '').toLowerCase();
  if (s.includes('fizika')) return './thumbnails/fizika.jpg';
  if (s.includes('kimya') || s.includes('biologiya')) return './thumbnails/kimya.jpg';
  if (s.includes('ədəbiyyat') || s.includes('edebiyyat') || s.includes('azərbaycan') || s.includes('tədris dili')) {
    return './thumbnails/edebiyyat.jpg';
  }
  if (s.includes('coğrafiya') || s.includes('cografiya') || s.includes('tarix')) {
    return './thumbnails/cografiya.jpg';
  }

  // Deterministic random selection from the 4 sample thumbnails based on title + subject
  const seed = `${title || ''}|${subject || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return SAMPLE_THUMBNAILS[hash % SAMPLE_THUMBNAILS.length];
}

export const TestCardThumbnail: React.FC<TestCardThumbnailProps> = ({
  title,
  subject,
  grade,
  badge,
  badgeTone = 'free',
}) => {
  const imgUrl = pickThumbnailUrl(title, subject);
  const badgeClass =
    badgeTone === 'paid'
      ? 'bg-amber-500 text-white'
      : badgeTone === 'owned'
      ? 'bg-emerald-600 text-white'
      : 'bg-slate-900/80 text-white border border-white/15';

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[16/9] w-full group">
      <img
        src={imgUrl}
        alt={title || subject || 'Sınaq imtahanı'}
        loading="lazy"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />

      {/* Oxunaqlılıq üçün aşağıdan yüngül tünd gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/15" />

      {/* Üst teqlər: Sinif + Status */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {subject && (
            <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10.5px] font-medium text-white truncate max-w-[140px]">
              {subject}
            </span>
          )}
          {grade && (
            <span className="px-2 py-0.5 rounded-md bg-white/90 text-[10px] font-semibold text-slate-900 shrink-0">
              {grade}
            </span>
          )}
        </div>

        {badge && (
          <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold shrink-0 backdrop-blur-xs ${badgeClass}`}>
            {badge}
          </span>
        )}
      </div>

      {/* Alt başlıq: Testin adı */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5">
        <h3
          className="text-xs sm:text-[13px] font-semibold leading-snug line-clamp-2 break-words drop-shadow"
          style={{ color: '#FFFFFF' }}
        >
          {title || 'Sınaq imtahanı'}
        </h3>
      </div>
    </div>
  );
};
