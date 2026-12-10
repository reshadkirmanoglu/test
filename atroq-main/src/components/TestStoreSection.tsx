import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  CheckCircle2,
  Lock,
  Play,
  Search,
  Sparkles,
  BookOpen,
  GraduationCap,
  Layers,
  Clock,
  FileText,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { pickThumbnailUrl } from './ui/TestCardThumbnail';
import { UiSelect } from './ui/Select';
import {
  ASSESSMENT_CATEGORY_TABS,
  DIFFICULTY_LEVELS,
  AssessmentCategory,
  DifficultyLevel,
  classifyAssessmentCategory,
  getAssessmentCategoryLabel,
  deriveTestDifficulty,
  deriveTestTopic,
} from '../lib/testMarketplaceUtils';

interface TestStoreSectionProps {
  userId: string;
  userName: string;
  onOpenTest?: (testId: string) => void;
}

export const TestStoreSection: React.FC<TestStoreSectionProps> = ({
  userId,
  userName,
  onOpenTest,
}) => {
  const [tests, setTests] = useState<any[]>([]);
  const [purchasedIds, setPurchasedIds] = useState<Set<string>>(new Set());
  const [selectedType, setSelectedType] = useState<'all' | AssessmentCategory>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('Hamısı');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'Hamısı' | DifficultyLevel>('Hamısı');
  const [selectedTopic, setSelectedTopic] = useState<string>('Hamısı');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [msg, setMsg] = useState<string>('');
  const [ownership, setOwnership] = useState<'all' | 'owned' | 'store'>('all');

  const loadStore = async () => {
    setLoading(true);
    try {
      const [tRes, pRes] = await Promise.all([
        fetch('/api/store/tests'),
        fetch(`/api/store/purchases?user_id=${encodeURIComponent(userId)}`),
      ]);
      if (tRes.ok) setTests(await tRes.json());
      if (pRes.ok) {
        const pur = await pRes.json();
        setPurchasedIds(new Set(pur.map((x: any) => x.test_id)));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStore();
  }, [userId]);

  const categoryCounts = useMemo(() => {
    const counts = { all: tests.length, imtahan: 0, sinaq: 0, test: 0 };
    tests.forEach((t) => {
      counts[classifyAssessmentCategory(t)] += 1;
    });
    return counts;
  }, [tests]);

  const availableSubjects = useMemo(() => {
    const subs = Array.from(new Set(tests.map((t) => t.subject).filter(Boolean)));
    return ['Hamısı', ...subs];
  }, [tests]);

  const availableTopics = useMemo(() => {
    const base = selectedSubject === 'Hamısı' ? tests : tests.filter((t) => t.subject === selectedSubject);
    const topics = Array.from(new Set(base.map((t) => deriveTestTopic(t)).filter(Boolean)));
    return ['Hamısı', ...topics];
  }, [tests, selectedSubject]);

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      if (selectedType !== 'all' && classifyAssessmentCategory(t) !== selectedType) return false;
      if (selectedSubject !== 'Hamısı' && t.subject !== selectedSubject) return false;
      if (selectedDifficulty !== 'Hamısı' && deriveTestDifficulty(t) !== selectedDifficulty) return false;
      if (selectedTopic !== 'Hamısı' && deriveTestTopic(t) !== selectedTopic) return false;
      const owned = !t.is_paid || purchasedIds.has(t.id);
      if (ownership === 'owned' && !owned) return false;
      if (ownership === 'store' && owned) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hit =
          String(t.title || '').toLowerCase().includes(q) ||
          String(t.subject || '').toLowerCase().includes(q) ||
          String(t.grade_group || '').toLowerCase().includes(q) ||
          deriveTestTopic(t).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tests, selectedType, selectedSubject, selectedDifficulty, selectedTopic, searchQuery, ownership, purchasedIds]);

  const hasActiveFilters =
    selectedType !== 'all' ||
    selectedSubject !== 'Hamısı' ||
    selectedDifficulty !== 'Hamısı' ||
    selectedTopic !== 'Hamısı' ||
    ownership !== 'all' ||
    Boolean(searchQuery.trim());

  const resetFilters = () => {
    setSelectedType('all');
    setSelectedSubject('Hamısı');
    setSelectedDifficulty('Hamısı');
    setSelectedTopic('Hamısı');
    setSearchQuery('');
    setOwnership('all');
  };

  const handlePurchase = async (t: any) => {
    const res = await fetch('/api/store/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        test_id: t.id,
        user_id: userId,
        user_name: userName,
        amount: Number(t.price_azn ?? t.price) || 5,
      }),
    });
    if (res.ok) {
      setMsg(`"${t.title}" uğurla satın alındı!`);
      loadStore();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || 'Satınalma zamanı xəta baş verdi.');
    }
  };

  const tabIcons: Record<'all' | AssessmentCategory, React.FC<{ className?: string }>> = {
    all: Sparkles,
    imtahan: GraduationCap,
    sinaq: Layers,
    test: FileText,
  };
  const TAB_LABELS: Record<'all' | AssessmentCategory, string> = { all: 'Hamısı', imtahan: 'İmtahanlar', sinaq: 'Sınaqlar', test: 'Testlər' };

  const stats = useMemo(() => {
    const free = tests.filter((t) => !t.is_paid).length;
    const owned = tests.filter((t) => t.is_paid && purchasedIds.has(t.id)).length;
    return { total: tests.length, free, owned, forSale: tests.length - free - owned };
  }, [tests, purchasedIds]);

  // Seçilmiş: filtr yoxdursa, alınmamış ilk ödənişli test (yoxdursa ilk test)
  const featured = useMemo(() => {
    if (hasActiveFilters || filteredTests.length < 4) return null;
    return filteredTests.find((t) => t.is_paid && !purchasedIds.has(t.id)) || filteredTests[0];
  }, [filteredTests, hasActiveFilters, purchasedIds]);
  const gridTests = featured ? filteredTests.filter((t) => t.id !== featured.id) : filteredTests;

  const CARD = 'bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.14)]';
  const diffDot = (d: string) => (d === 'Çətin' ? 'bg-[#F43F5E]' : d === 'Asan' ? 'bg-[#22C55E]' : 'bg-[#F59E0B]');

  const ActionButton: React.FC<{ t: any; wide?: boolean }> = ({ t, wide }) => {
    const isPaid = Boolean(t.is_paid);
    const owned = !isPaid || purchasedIds.has(t.id);
    const price = Number(t.price_azn ?? t.price) || 5;
    return owned ? (
      <button
        type="button"
        onClick={() => onOpenTest?.(t.id)}
        className={`${wide ? 'h-11 px-6 text-sm' : 'h-9 px-4 text-[13px]'} rounded-full bg-[#EAF3FF] dark:bg-[#1677FF]/15 text-[#1677FF] dark:text-[#60A9FF] hover:bg-[#1677FF] hover:text-white font-semibold inline-flex items-center gap-1.5 active:scale-[.975] transition-[background-color,color,transform] cursor-pointer`}
      >
        <Play className="w-4 h-4 fill-current" />
        Başla
      </button>
    ) : (
      <button
        type="button"
        onClick={() => handlePurchase(t)}
        className={`${wide ? 'h-11 px-6 text-sm' : 'h-9 px-4 text-[13px]'} rounded-full bg-[#1677FF] hover:bg-[#0F62D9] text-white font-semibold inline-flex items-center gap-1.5 active:scale-[.975] transition-[background-color,transform] cursor-pointer`}
      >
        <ShoppingBag className="w-4 h-4" />
        {price} AZN-ə al
      </button>
    );
  };

  const PriceTag: React.FC<{ t: any }> = ({ t }) => {
    const isPaid = Boolean(t.is_paid);
    const owned = isPaid && purchasedIds.has(t.id);
    const price = Number(t.price_azn ?? t.price) || 5;
    if (!isPaid) return <span className="text-sm font-bold text-[#16A34A] dark:text-emerald-300">Pulsuz</span>;
    if (owned)
      return (
        <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Alınıb
        </span>
      );
    return (
      <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
        {price} <span className="text-xs font-semibold text-slate-500">AZN</span>
      </span>
    );
  };

  return (
    <div className="p-3 sm:p-6 w-full max-w-7xl mx-auto flex flex-col gap-5">
      {/* Vitrin başlığı */}
      <section className={`${CARD} rounded-[28px] p-5 sm:p-7 flex flex-col gap-5`}>
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#60A9FF]">
              <ShoppingBag className="w-4 h-4" /> Test Store
            </p>
            <h1 className="mt-2 text-[28px] sm:text-[32px] leading-[1.1] font-extrabold tracking-tight text-slate-900 dark:text-white">
              Hazır imtahan və sınaqlar
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md">
              Buraxılış, blok və mövzu testlərini seç, dərhal başla. Alınan testlər həmişə səndə qalır.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 shrink-0 lg:w-[420px]">
            {[
              { k: 'all' as const, label: 'Bütün testlər', value: stats.total, icon: Layers },
              { k: 'owned' as const, label: 'Səndə olanlar', value: stats.free + stats.owned, icon: CheckCircle2 },
              { k: 'store' as const, label: 'Satışda', value: stats.forSale, icon: ShoppingBag },
            ].map((x) => {
              const Icon = x.icon;
              const on = ownership === x.k;
              return (
                <button
                  key={x.k}
                  type="button"
                  onClick={() => setOwnership(x.k)}
                  aria-pressed={on}
                  className={`rounded-2xl px-3.5 py-3 flex flex-col items-start gap-2 text-left cursor-pointer transition-[background-color,box-shadow] ${
                    on ? 'bg-[#EAF3FF] dark:bg-[#1677FF]/15 ring-1 ring-[#1677FF]/30' : 'bg-[#F3F7FD] dark:bg-white/5 hover:bg-[#EAF3FF] dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] ${on ? 'text-[#1677FF] dark:text-[#60A9FF]' : 'text-slate-400'}`} />
                  <span className="min-w-0 w-full">
                    <span className="block text-xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">{x.value}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{x.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Test, fənn, mövzu və ya sinif axtar"
            aria-label="Testlərdə axtar"
            className="w-full h-12 pl-12 pr-4 rounded-full bg-[#F3F7FD] dark:bg-[#0D1526] border border-transparent focus:border-[#1677FF] focus:bg-white dark:focus:bg-[#0D1526] outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-400 transition-[border-color,background-color]"
          />
        </div>
      </section>

      {msg && (
        <div role="status" className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#E8F8EE] dark:bg-emerald-500/10 text-sm font-semibold text-[#15803D] dark:text-emerald-300">
          <span className="inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{msg}</span>
          <button type="button" onClick={() => setMsg('')} aria-label="Bağla" className="w-7 h-7 rounded-full grid place-items-center hover:bg-black/5 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Kateqoriya və filtrlər */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={`${CARD} flex items-center p-1 rounded-full overflow-x-auto max-w-full`} role="tablist">
            {ASSESSMENT_CATEGORY_TABS.map((tab) => {
              const Icon = tabIcons[tab.id];
              const on = selectedType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  title={tab.shortDesc}
                  onClick={() => setSelectedType(tab.id)}
                  className={`h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,color] ${
                    on ? 'bg-[#1677FF] text-white dark:bg-[#60A9FF] dark:text-[#0D1526]' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {TAB_LABELS[tab.id]}
                  <span className={`text-[11px] tabular-nums ${on ? 'opacity-80' : 'text-slate-400'}`}>{categoryCounts[tab.id]}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="w-44">
              <UiSelect
                size="sm"
                value={selectedTopic}
                onChange={(val) => setSelectedTopic(val)}
                options={availableTopics.map((topic) => ({ value: topic, label: topic === 'Hamısı' ? 'Bütün mövzular' : topic }))}
              />
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-3.5 rounded-full text-[13px] font-semibold text-[#E5484D] hover:bg-[#FFEDEE] dark:hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer transition-[background-color]"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {availableSubjects.map((sub) => {
            const on = selectedSubject === sub;
            return (
              <button
                key={sub}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSelectedSubject(sub);
                  setSelectedTopic('Hamısı');
                }}
                className={`h-9 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap border cursor-pointer transition-[background-color,border-color,color] ${
                  on
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-[#0D1526] dark:border-white'
                    : 'bg-white dark:bg-[#111B2E] text-slate-600 dark:text-slate-300 border-[#E6EFFA] dark:border-[rgba(148,184,238,0.14)] hover:border-slate-300'
                }`}
              >
                {sub === 'Hamısı' ? 'Bütün fənlər' : sub}
              </button>
            );
          })}
          <span className="w-px h-6 bg-[#E6EFFA] dark:bg-white/10 mx-1 shrink-0" aria-hidden />
          {DIFFICULTY_LEVELS.filter((d) => d !== 'Hamısı').map((d) => {
            const on = selectedDifficulty === d;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => setSelectedDifficulty(on ? 'Hamısı' : (d as DifficultyLevel))}
                className={`h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap border inline-flex items-center gap-1.5 cursor-pointer transition-[background-color,border-color,color] ${
                  on
                    ? 'bg-[#EAF3FF] text-[#1677FF] border-[#1677FF]/40 dark:bg-[#1677FF]/15 dark:text-[#60A9FF]'
                    : 'bg-white dark:bg-[#111B2E] text-slate-600 dark:text-slate-300 border-[#E6EFFA] dark:border-[rgba(148,184,238,0.14)] hover:border-slate-300'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${diffDot(d)}`} />
                {d}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${CARD} rounded-[24px] p-3`}>
              <div className="aspect-[16/10] rounded-[18px] bg-[#EEF3FA] dark:bg-white/5 animate-pulse motion-reduce:animate-none" />
              <div className="mt-4 h-4 w-2/3 rounded-full bg-[#EEF3FA] dark:bg-white/5" />
              <div className="mt-2 h-3 w-1/3 rounded-full bg-[#EEF3FA] dark:bg-white/5" />
            </div>
          ))}
        </div>
      ) : filteredTests.length === 0 ? (
        <div className={`${CARD} rounded-[24px] p-12 text-center`}>
          <Search className="w-8 h-8 mx-auto text-slate-300" />
          <p className="mt-3 text-base font-bold text-slate-900 dark:text-white">Uyğun test tapılmadı</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Başqa fənn və ya açar söz yoxla.</p>
          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="mt-4 h-10 px-5 rounded-full bg-[#1677FF] text-white text-sm font-semibold cursor-pointer active:scale-[.975] transition-transform">
              Filtrləri sıfırla
            </button>
          )}
        </div>
      ) : (
        <>
          {featured && (
            <article className={`${CARD} rounded-[28px] p-3 grid md:grid-cols-[1.15fr_1fr] gap-3 md:gap-6 items-stretch`}>
              <div className="relative rounded-[22px] overflow-hidden aspect-[16/9] md:aspect-auto md:min-h-[240px] bg-slate-900">
                <img src={pickThumbnailUrl(featured.title, featured.id, 0)} alt="" className="absolute inset-0 w-full h-full object-cover" />
                <span className="absolute top-3 left-3 h-7 px-3 rounded-full bg-white/95 text-slate-900 text-xs font-bold inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" /> Seçilmiş
                </span>
              </div>
              <div className="flex flex-col justify-center py-2 md:py-4 pr-2 md:pr-4">
                <p className="text-xs font-semibold text-[#1677FF] dark:text-[#60A9FF]">
                  {featured.subject || 'Ümumi'} · {featured.grade_group || 'Bütün siniflər'}
                </p>
                <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white line-clamp-2">
                  {featured.title}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" />{featured.duration_minutes || 45} dəqiqə</span>
                  <span className="inline-flex items-center gap-1.5"><BookOpen className="w-4 h-4" />{getAssessmentCategoryLabel(classifyAssessmentCategory(featured))}</span>
                  <span className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${diffDot(deriveTestDifficulty(featured))}`} />{deriveTestDifficulty(featured)}</span>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <PriceTag t={featured} />
                  <ActionButton t={featured} wide />
                </div>
              </div>
            </article>
          )}

          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {ownership === 'owned' ? 'Səndə olan testlər' : ownership === 'store' ? 'Satışda olan testlər' : 'Bütün testlər'}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{filteredTests.length} nəticə</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {gridTests.map((t, idx) => {
              const isPaid = Boolean(t.is_paid);
              const owned = !isPaid || purchasedIds.has(t.id);
              const diff = deriveTestDifficulty(t);
              return (
                <article
                  key={t.id}
                  className={`${CARD} group rounded-[24px] p-3 flex flex-col hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(22,119,255,0.35)] transition-[transform,box-shadow] motion-reduce:hover:translate-y-0`}
                >
                  <div className="relative rounded-[18px] overflow-hidden aspect-[16/10] bg-slate-900">
                    <img
                      src={pickThumbnailUrl(t.title, t.id, idx + 1)}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 motion-reduce:group-hover:scale-100"
                    />
                    <span className="absolute top-2.5 left-2.5 h-6 px-2.5 rounded-full bg-white/95 text-slate-900 text-[11px] font-bold inline-flex items-center">
                      {t.grade_group || 'Bütün siniflər'}
                    </span>
                    {!isPaid && (
                      <span className="absolute top-2.5 right-2.5 h-6 px-2.5 rounded-full bg-[#16A34A] text-white text-[11px] font-bold inline-flex items-center">Pulsuz</span>
                    )}
                    {!owned && (
                      <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/55 text-white grid place-items-center" title="Satın alınmalıdır">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="px-1.5 pt-3.5 flex-1 flex flex-col">
                    <p className="text-xs font-semibold text-[#1677FF] dark:text-[#60A9FF] truncate">{t.subject || 'Ümumi'}</p>
                    <h3 className="mt-1 text-[15px] font-bold leading-snug text-slate-900 dark:text-white line-clamp-2 min-h-[2.6em]" title={t.title}>
                      {t.title}
                    </h3>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{t.duration_minutes || 45} dəq</span>
                      <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" />{getAssessmentCategoryLabel(classifyAssessmentCategory(t))}</span>
                      <span className="inline-flex items-center gap-1.5"><span className={`w-1.5 h-1.5 rounded-full ${diffDot(diff)}`} />{diff}</span>
                    </div>
                    <div className="mt-auto pt-3.5 flex items-center justify-between gap-2 border-t border-[#EEF3FA] dark:border-white/5">
                      <PriceTag t={t} />
                      <ActionButton t={t} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
