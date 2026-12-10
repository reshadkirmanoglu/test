import React, { useEffect, useState } from 'react';
import {
  Trophy,
  Layers,
  FileQuestion,
  Archive,
  ArrowRight,
  ChevronRight,
  Share2,
  Printer,
  BarChart3,
  Edit3,
  PlusCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { User, Test, TestSession } from '../../types';
import { api } from '../../lib/api';
import { useThemeLanguage } from '../../context/ThemeLanguageContext';
import { getPerformancePalette } from '../../lib/semanticColors';

export interface CategoryDashboardProps {
  user: User;
  onSelectTab: (tab: string) => void;
  onOpenTest?: (testId: string) => void;
  onShareTest?: (test: Test) => void;
  onPrintTest?: (test: Test) => void;
  onViewResults?: (testId: string) => void;
}

interface CatalogData {
  free_tests: unknown[];
  paid_tests: unknown[];
  purchased_tests: unknown[];
}

const COPY = {
  az: {
    badge: 'Sınaqlar',
    heroTitle: 'Sınaq İmtahanları və Test İdarəetməsi',
    heroSubtitle:
      'Hazır Test Store bazalarından faydalanın, aktiv sınaqları paylaşın və ya arxivləşdirilmiş materialları bərpa edin.',
    activePill: 'Aktiv',
    archivePill: 'Arxiv',
    storePill: 'Test Store',
    primaryCta: 'Mənim Testlərim',
    secondaryCta: 'Test Store',
    cards: {
      storeTitle: 'Test Store',
      storeBadge: 'Store',
      storeUnit: 'sınaq',
      storeDesc: 'Fənn və sinif üzrə hazır sınaq paketlərini kəşf edin və dərhal tətbiq edin.',
      storeTags: ['Hazır bazalar', 'Fənn üzrə', 'Sürətli'],
      myTestsTitle: 'Mənim testlərim',
      myTestsUnit: 'test',
      myTestsDesc: 'Yaratdığınız bütün interaktiv, AI və çap testlərini bir mərkəzdən idarə edin.',
      myTestsTags: ['Paylaşım', 'Redaktə', 'Çap'],
      archiveTitle: 'İmtahan Arxivi',
      archiveUnit: 'arxiv',
      archiveDesc: 'Tamamlanmış və arxivə köçürülmüş sınaqları görüntüləyin və ya yenidən aktivləşdirin.',
      archiveTags: ['Tarixçə', 'Bərpa', 'Arxiv'],
    },
    recentTitle: 'Aktiv Paylaşılan Sınaqlar',
    allBtn: 'Hamısı',
    attemptsLabel: 'cəhd',
    noSubject: 'Ümumi fənn',
    actions: {
      open: 'Aç',
      share: 'Paylaş',
      print: 'Çap',
      results: 'Nəticələr',
    },
    emptyTitle: 'Hələ heç bir sınaq yaradılmayıb',
    emptyDesc: 'İlk interaktiv sınağınızı yaradın, paylaşım kodu alın və nəticələri avtomatik izləyin.',
    emptyCta: 'Yeni Sınaq Yarat',
    statusTitle: 'Yayımlanma Statusu',
    statusSub: 'Aktiv sınaqların ümumi bazaya nisbəti',
    publishedLabel: 'Yayımlanmış',
    submissionsLabel: 'Şagird təslimi',
    shortcutsTitle: 'Asan Keçidlər',
    shortcuts: {
      create: 'Yeni İnteraktiv Sınaq',
      createSub: 'Manual sual redaktoru',
      ai: 'AI Sınaq Yarat',
      aiSub: 'Süni intellektlə generasiya',
      omr: 'OMR / PDF Çap',
      omrSub: 'Optik cavab vərəqi və PDF',
      results: 'Nəticələr və Jurnal',
      resultsSub: 'Detallı statistika və cədvəl',
    },
    promoTitle: 'Hazır Sınaq Kataloqunu Kəşf Edin',
    promoDesc: 'DİM standartlarına uyğun pulsuz və premium sınaq paketləri ilə vaxtınıza qənaət edin.',
    promoBtn: 'Kataloqa Keç',
  },
  en: {
    badge: 'Mock Exams',
    heroTitle: 'Mock Exams & Test Management',
    heroSubtitle:
      'Explore ready-made Test Store collections, share active assessments with students, or restore archived exams.',
    activePill: 'Active',
    archivePill: 'Archived',
    storePill: 'Test Store',
    primaryCta: 'My Tests',
    secondaryCta: 'Test Store',
    cards: {
      storeTitle: 'Test Store',
      storeBadge: 'Store',
      storeUnit: 'exams',
      storeDesc: 'Browse curated exam packs by subject and grade level ready for instant use.',
      storeTags: ['Ready banks', 'By subject', 'Fast'],
      myTestsTitle: 'My Tests',
      myTestsUnit: 'tests',
      myTestsDesc: 'Manage all your interactive, AI-generated, and printable exams from one place.',
      myTestsTags: ['Share', 'Edit', 'Print'],
      archiveTitle: 'Exam Archive',
      archiveUnit: 'archived',
      archiveDesc: 'Review completed or archived assessments and restore them anytime.',
      archiveTags: ['History', 'Restore', 'Archive'],
    },
    recentTitle: 'Active Shared Exams',
    allBtn: 'View all',
    attemptsLabel: 'attempts',
    noSubject: 'General',
    actions: {
      open: 'Open',
      share: 'Share',
      print: 'Print',
      results: 'Results',
    },
    emptyTitle: 'No exams created yet',
    emptyDesc: 'Create your first interactive exam, generate a share code, and track results automatically.',
    emptyCta: 'Create New Exam',
    statusTitle: 'Publishing Status',
    statusSub: 'Share of published exams across your library',
    publishedLabel: 'Published',
    submissionsLabel: 'Student submissions',
    shortcutsTitle: 'Quick Shortcuts',
    shortcuts: {
      create: 'New Interactive Exam',
      createSub: 'Manual question builder',
      ai: 'Create AI Exam',
      aiSub: 'Generate with AI assistant',
      omr: 'OMR / PDF Print',
      omrSub: 'Bubble sheets & printable PDF',
      results: 'Results & Journal',
      resultsSub: 'Detailed scores & analytics',
    },
    promoTitle: 'Explore Ready-Made Exam Store',
    promoDesc: 'Save prep time with free and premium curriculum-aligned mock exam collections.',
    promoBtn: 'Browse Store',
  },
  ru: {
    badge: 'Пробные экзамены',
    heroTitle: 'Пробные экзамены и управление тестами',
    heroSubtitle:
      'Используйте готовые базы Test Store, делитесь активными тестами с учениками или восстанавливайте архивные материалы.',
    activePill: 'Активные',
    archivePill: 'Архив',
    storePill: 'Test Store',
    primaryCta: 'Мои тесты',
    secondaryCta: 'Test Store',
    cards: {
      storeTitle: 'Test Store',
      storeBadge: 'Store',
      storeUnit: 'экз.',
      storeDesc: 'Открывайте готовые пакеты пробных экзаменов по предметам и классам.',
      storeTags: ['Готовые базы', 'По предметам', 'Быстро'],
      myTestsTitle: 'Мои тесты',
      myTestsUnit: 'тестов',
      myTestsDesc: 'Управляйте всеми интерактивными, AI и печатными тестами из единого центра.',
      myTestsTags: ['Доступ', 'Правка', 'Печать'],
      archiveTitle: 'Архив экзаменов',
      archiveUnit: 'в архиве',
      archiveDesc: 'Просматривайте завершённые и архивные тесты или восстанавливайте их.',
      archiveTags: ['История', 'Возврат', 'Архив'],
    },
    recentTitle: 'Активные тесты',
    allBtn: 'Все',
    attemptsLabel: 'попыток',
    noSubject: 'Общий предмет',
    actions: {
      open: 'Открыть',
      share: 'Поделиться',
      print: 'Печать',
      results: 'Результаты',
    },
    emptyTitle: 'Экзамены ещё не созданы',
    emptyDesc: 'Создайте первый интерактивный тест, получите код доступа и отслеживайте результаты.',
    emptyCta: 'Создать тест',
    statusTitle: 'Статус публикации',
    statusSub: 'Доля опубликованных тестов в вашей базе',
    publishedLabel: 'Опубликовано',
    submissionsLabel: 'Ответов учеников',
    shortcutsTitle: 'Быстрые переходы',
    shortcuts: {
      create: 'Новый интерактивный тест',
      createSub: 'Ручной конструктор вопросов',
      ai: 'Создать AI тест',
      aiSub: 'Генерация с помощью ИИ',
      omr: 'OMR / PDF Печать',
      omrSub: 'Бланки ответов и PDF',
      results: 'Результаты и журнал',
      resultsSub: 'Подробная статистика',
    },
    promoTitle: 'Откройте каталог Test Store',
    promoDesc: 'Экономьте время с бесплатными и премиум-сборниками пробных экзаменов.',
    promoBtn: 'Перейти в каталог',
  },
} as const;

export const ExamsDashboard: React.FC<CategoryDashboardProps> = ({
  user,
  onSelectTab,
  onOpenTest,
  onShareTest,
  onPrintTest,
  onViewResults,
}) => {
  const { language } = useThemeLanguage();
  const copy = COPY[language] || COPY.az;

  const [tests, setTests] = useState<Test[]>([]);
  const [results, setResults] = useState<TestSession[]>([]);
  const [catalog, setCatalog] = useState<CatalogData>({
    free_tests: [],
    paid_tests: [],
    purchased_tests: [],
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      api.getTests(user.id).catch(() => [] as Test[]),
      api.getResults({ teacher_id: user.id }).catch(() => [] as TestSession[]),
      api
        .getStudentTestsCatalog()
        .catch(() => ({ free_tests: [], paid_tests: [], purchased_tests: [] })),
    ]).then(([testsRes, resultsRes, catalogRes]) => {
      if (cancelled) return;
      setTests(Array.isArray(testsRes) ? testsRes : []);
      setResults(Array.isArray(resultsRes) ? resultsRes : []);
      setCatalog({
        free_tests: catalogRes?.free_tests || [],
        paid_tests: catalogRes?.paid_tests || [],
        purchased_tests: catalogRes?.purchased_tests || [],
      });
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const publishedTests = tests.filter((t) => t.status === 'published' || t.status === 'ongoing');
  const archivedTests = tests.filter((t) => t.status === 'archived');
  const storeCount = (catalog.free_tests?.length || 0) + (catalog.paid_tests?.length || 0);
  const publishedRatio = tests.length > 0 ? Math.round((publishedTests.length / tests.length) * 100) : 0;

  const displayedTests = (publishedTests.length > 0 ? publishedTests : tests).slice(0, 4);

  // SVG progress ring geometry
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (publishedRatio / 100) * ringCircumference;

  const launchCards = [
    {
      id: 'exams_hub',
      title: copy.cards.storeTitle,
      badge: `${copy.cards.storeBadge} • ${storeCount} ${copy.cards.storeUnit}`,
      description: copy.cards.storeDesc,
      tags: copy.cards.storeTags,
      icon: Layers,
      stripeClass: 'bg-sky-500',
      iconBoxClass: 'bg-[#E9F3FF] text-[#1677FF] dark:bg-[#172847] dark:text-[#60A9FF]',
      badgeClass: 'bg-[#E9F3FF] text-[#1677FF] dark:bg-[#172847] dark:text-[#60A9FF]',
      tagClass: 'bg-slate-500/[0.06] text-slate-600 dark:bg-white/[0.06] dark:text-slate-300',
    },
    {
      id: 'my_tests',
      title: copy.cards.myTestsTitle,
      badge: `${tests.length} ${copy.cards.myTestsUnit}`,
      description: copy.cards.myTestsDesc,
      tags: copy.cards.myTestsTags,
      icon: FileQuestion,
      stripeClass: 'bg-[#1677FF]',
      iconBoxClass: 'bg-[#F2EEFF] text-indigo-600 dark:bg-violet-500/12 dark:text-indigo-300',
      badgeClass: 'bg-[#F2EEFF] text-indigo-700 dark:bg-violet-500/12 dark:text-indigo-300',
      tagClass: 'bg-slate-500/[0.06] text-slate-600 dark:bg-white/[0.06] dark:text-slate-300',
    },
    {
      id: 'archive',
      title: copy.cards.archiveTitle,
      badge: `${archivedTests.length} ${copy.cards.archiveUnit}`,
      description: copy.cards.archiveDesc,
      tags: copy.cards.archiveTags,
      icon: Archive,
      stripeClass: 'bg-amber-500',
      iconBoxClass: 'bg-[#FFF6E5] text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
      badgeClass: 'bg-[#FFF6E5] text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
      tagClass: 'bg-slate-500/[0.06] text-slate-600 dark:bg-white/[0.06] dark:text-slate-300',
    },
  ];

  const shortcuts = [
    {
      tab: 'create_test',
      title: copy.shortcuts.create,
      subtitle: copy.shortcuts.createSub,
      icon: PlusCircle,
      tileClass:
        'bg-[#E9F3FF]/80 hover:bg-[#E9F3FF] border-[#CFE3FC] dark:bg-[#172847] dark:hover:bg-[#1E355E] dark:border-sky-400/20',
      iconClass: 'text-[#1677FF] dark:text-[#60A9FF]',
    },
    {
      tab: 'ai_test',
      title: copy.shortcuts.ai,
      subtitle: copy.shortcuts.aiSub,
      icon: Sparkles,
      tileClass:
        'bg-[#F2EEFF]/80 hover:bg-[#F2EEFF] border-violet-200/80 dark:bg-violet-500/12 dark:hover:bg-violet-500/20 dark:border-violet-400/20',
      iconClass: 'text-violet-600 dark:text-violet-300',
    },
    {
      tab: 'omr_test',
      title: copy.shortcuts.omr,
      subtitle: copy.shortcuts.omrSub,
      icon: Printer,
      tileClass:
        'bg-[#FFF6E5]/85 hover:bg-[#FFF6E5] border-amber-200/80 dark:bg-amber-500/10 dark:hover:bg-amber-500/18 dark:border-amber-400/20',
      iconClass: 'text-amber-600 dark:text-amber-300',
    },
    {
      tab: 'results',
      title: copy.shortcuts.results,
      subtitle: copy.shortcuts.resultsSub,
      icon: BarChart3,
      tileClass:
        'bg-[#EBFBF0]/85 hover:bg-[#EBFBF0] border-emerald-200/80 dark:bg-emerald-500/12 dark:hover:bg-emerald-500/20 dark:border-emerald-400/20',
      iconClass: 'text-emerald-600 dark:text-emerald-300',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto w-full p-4 sm:p-6 grid grid-cols-1 2xl:grid-cols-12 gap-5 select-none">
      {/* Left Column (8/12) */}
      <div className="2xl:col-span-8 flex flex-col gap-5 min-w-0">
        {/* 1. Sky-cyan Hero Banner */}
        <section className="hero-surface p-6 sm:p-7">
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/85 text-[#1677FF] border border-[#CFE3FC] dark:bg-white/[0.08] dark:text-[#60A9FF] dark:border-sky-400/25">
                <Trophy className="w-3.5 h-3.5" />
                {copy.badge}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/80 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {publishedTests.length} {copy.activePill}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/80 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  {archivedTests.length} {copy.archivePill}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/80 text-[#1677FF] dark:bg-sky-500/15 dark:text-[#60A9FF]">
                  {storeCount} {copy.storePill}
                </span>
              </div>
            </div>

            <div>
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
                {copy.heroTitle}
              </h1>
              <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {copy.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectTab('my_tests')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#1677FF] hover:bg-[#0D65E8] text-white shadow-sm transition-colors cursor-pointer"
              >
                <span>{copy.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('exams_hub')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-white/90 hover:bg-white text-[#1677FF] border border-[#CFE3FC] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-[#60A9FF] dark:border-sky-400/25 transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>{copy.secondaryCta}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 2. 3 Featured Sub-Category Launch Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {launchCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectTab(card.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTab(card.id);
                  }
                }}
                className="atroq-card atroq-card-hover rounded-[24px] overflow-hidden flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div className="p-5 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBoxClass}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${card.badgeClass}`}>
                        {card.badge}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] transition-colors">
                        {card.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {card.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-4 pt-1 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {card.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${card.tagClass}`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#E9F3FF] text-[#1677FF] group-hover:bg-[#1677FF] group-hover:text-white dark:bg-[#172847] dark:text-[#60A9FF] dark:group-hover:bg-[#1677FF] dark:group-hover:text-white transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        {/* 3. Aktiv Paylaşılan Sınaqlar (Quick Action Rows) */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {copy.recentTitle}
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('my_tests')}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#1677FF] hover:text-[#0D65E8] dark:text-[#60A9FF] transition-colors cursor-pointer"
            >
              <span>
                {copy.allBtn} ({tests.length})
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col gap-2.5">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-16 rounded-2xl bg-slate-500/[0.06] dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : tests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CFE3FC] dark:border-sky-400/20 bg-[#E9F3FF]/45 dark:bg-[#172847]/60 p-6 text-center flex flex-col items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white dark:bg-white/[0.08] flex items-center justify-center text-[#1677FF] dark:text-[#60A9FF]">
                <FileQuestion className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{copy.emptyTitle}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {copy.emptyDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('create_test')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1677FF] hover:bg-[#0D65E8] text-white transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{copy.emptyCta}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {displayedTests.map((test) => (
                <div
                  key={test.id}
                  className="rounded-2xl p-3.5 border border-[#E6EFFA] dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.04] hover:border-[#CFE3FC] dark:hover:border-sky-400/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {test.title}
                      </span>
                      {test.share_code && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#E9F3FF] text-[#1677FF] border border-[#CFE3FC] dark:bg-[#172847] dark:text-[#60A9FF] dark:border-sky-400/20">
                          {test.share_code}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{test.subject || copy.noSubject}</span>
                      <span>•</span>
                      <span>
                        {test.completed_attempts || 0} {copy.attemptsLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => (onOpenTest ? onOpenTest(test.id) : onSelectTab('my_tests'))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#E9F3FF] hover:bg-[#CFE3FC]/70 text-[#1677FF] dark:bg-[#172847] dark:hover:bg-[#1E355E] dark:text-[#60A9FF] transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{copy.actions.open}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => (onShareTest ? onShareTest(test) : onSelectTab('my_tests'))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-500/[0.06] hover:bg-slate-500/[0.12] text-slate-700 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{copy.actions.share}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => (onPrintTest ? onPrintTest(test) : onSelectTab('my_tests'))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#FFF6E5] hover:bg-amber-200/60 text-amber-700 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 dark:text-amber-300 transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{copy.actions.print}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => (onViewResults ? onViewResults(test.id) : onSelectTab('results'))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#EBFBF0] hover:bg-emerald-200/60 text-emerald-700 dark:bg-emerald-500/12 dark:hover:bg-emerald-500/20 dark:text-emerald-300 transition-colors cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>{copy.actions.results}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right Column (4/12) */}
      <div className="2xl:col-span-4 grid grid-cols-1 md:grid-cols-2 2xl:flex 2xl:flex-col gap-5 min-w-0 items-start">
        {/* 1. Yayımlanma Statusu Halqası Card */}
        {(() => {
          const pubPal = getPerformancePalette(publishedRatio);
          return (
            <section className={`rounded-[26px] border p-5 flex flex-col gap-4 shadow-xs ${pubPal.card}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{copy.statusTitle}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{copy.statusSub}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${pubPal.badge}`}>
                  {pubPal.label}
                </span>
              </div>

              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      className="text-slate-200/80 dark:text-white/[0.08]"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke={pubPal.hex}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset,stroke] duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-base sm:text-lg font-extrabold tabular-nums ${pubPal.text}`}>
                      {publishedRatio}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 min-w-0 flex-1">
                  <div className="rounded-2xl px-3 py-2.5 bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200/60 dark:border-emerald-500/25 flex flex-col gap-0.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 min-w-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{copy.publishedLabel}</span>
                    </span>
                    <span className="text-base font-extrabold leading-tight text-emerald-900 dark:text-emerald-200 tabular-nums whitespace-nowrap">
                      {publishedTests.length} / {tests.length}
                    </span>
                  </div>

                  <div className="rounded-2xl px-3 py-2.5 bg-amber-50/90 dark:bg-amber-500/15 border border-amber-200/60 dark:border-amber-500/25 flex flex-col gap-0.5 min-w-0">
                    <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                      {copy.submissionsLabel}
                    </span>
                    <span className="text-base font-extrabold leading-tight text-amber-900 dark:text-amber-200 tabular-nums whitespace-nowrap">
                      {results.length}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {/* 2. Asan Keçidlər (Quick Shortcuts Card) */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-3.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{copy.shortcutsTitle}</h2>

          <div className="grid grid-cols-1 gap-2.5">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => onSelectTab(item.tab)}
                  className={`w-full rounded-2xl p-3 border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${item.tileClass}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                      <Icon className={`w-4 h-4 ${item.iconClass}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Soft-Blue Test Store Promo Card */}
        <section
          role="button"
          tabIndex={0}
          onClick={() => onSelectTab('exams_hub')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectTab('exams_hub');
            }
          }}
          className="rounded-[26px] p-5 bg-[#E9F3FF] border border-[#CFE3FC] dark:bg-[#172847] dark:border-sky-400/20 flex flex-col gap-3 cursor-pointer hover:border-[#1677FF]/45 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="w-10 h-10 rounded-2xl bg-white dark:bg-white/[0.08] text-[#1677FF] dark:text-[#60A9FF] flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 text-[#1677FF] dark:bg-white/[0.08] dark:text-[#60A9FF]">
              {storeCount} {copy.cards.storeUnit}
            </span>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{copy.promoTitle}</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.promoDesc}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] group-hover:translate-x-0.5 transition-transform">
            <span>{copy.promoBtn}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </section>
      </div>
    </div>
  );
};

export default ExamsDashboard;
