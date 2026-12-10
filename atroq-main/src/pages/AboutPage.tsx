import React from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';

interface AboutPageProps {
  onBack?: () => void;
  onGoHome?: () => void;
}

const FEATURES: [string, string][] = [
  ['Test hazırlamaq', 'İnteraktiv, OMR və AI ilə test yaradın, PDF və Word-dən sual köçürün.'],
  ['İmtahan keçirmək', 'Testi linklə paylaşın, şagirdlər onlayn və ya optik vərəqlə cavablandırsın.'],
  ['Nəticələri görmək', 'Bal, faiz və hər sualın cavabı elektron jurnalda toplanır.'],
  ['Sinifləri idarə etmək', 'Şagirdləri sinif üzrə əlavə edin və ya Excel-dən idxal edin.'],
];

const STEPS = [
  'Hesabınıza daxil olun.',
  'Sol menyudan bölmə seçin, məsələn "Test Mühəndisliyi".',
  'Testi yadda saxlayın və linki şagirdlərə göndərin.',
];

const CONTACTS = ['050 224 95 24', '060 224 95 24'];

export const AboutPage: React.FC<AboutPageProps> = ({ onGoHome }) => (
  <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 text-slate-800 dark:text-slate-200">
    {onGoHome && (
      <button
        onClick={onGoHome}
        className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#1677FF] dark:hover:text-[#60A9FF] transition-[color] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Əsas panel
      </button>
    )}

    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Bilora haqqında</h1>
    <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
      Bilora müəllimlər üçün test hazırlamaq, imtahan keçirmək və nəticələri izləmək üçün sadə bir platformadır.
    </p>

    <h2 className="mt-10 text-sm font-bold text-slate-900 dark:text-white">Nə etmək olar</h2>
    <dl className="mt-3 divide-y divide-[#E6EFFA] dark:divide-white/10 border-y border-[#E6EFFA] dark:border-white/10">
      {FEATURES.map(([title, text]) => (
        <div key={title} className="py-3.5 sm:grid sm:grid-cols-[180px_1fr] sm:gap-4">
          <dt className="text-sm font-semibold text-slate-900 dark:text-white">{title}</dt>
          <dd className="mt-0.5 sm:mt-0 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{text}</dd>
        </div>
      ))}
    </dl>

    <h2 className="mt-10 text-sm font-bold text-slate-900 dark:text-white">Necə başlamaq</h2>
    <ol className="mt-3 space-y-2">
      {STEPS.map((s, i) => (
        <li key={s} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
          <span className="w-5 shrink-0 font-semibold text-[#1677FF] dark:text-[#60A9FF]">{i + 1}.</span>
          {s}
        </li>
      ))}
    </ol>

    <h2 className="mt-10 text-sm font-bold text-slate-900 dark:text-white">Əlaqə</h2>
    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Müəllif: Rüstəmli Rəşad Kirman oğlu</p>
    <div className="mt-3 flex flex-wrap gap-2">
      {CONTACTS.map((n) => (
        <a
          key={n}
          href={`https://wa.me/994${n.replace(/\s/g, '').slice(1)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-[#E6EFFA] dark:border-white/10 bg-white dark:bg-[#111B2E] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#1677FF] hover:text-[#1677FF] active:scale-[.975] transition-[border-color,color,transform]"
        >
          <MessageCircle className="w-4 h-4" />
          {n}
        </a>
      ))}
    </div>
  </div>
);
