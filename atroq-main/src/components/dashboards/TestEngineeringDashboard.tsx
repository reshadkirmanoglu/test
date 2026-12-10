// src/components/dashboards/TestEngineeringDashboard.tsx
// ATROQ EDUNEX - Lingora-Inspired Test Engineering Category Dashboard

import React, { useEffect, useMemo, useState } from 'react';
import { User, Test, Question } from '../../types';
import { api } from '../../lib/api';
import { useThemeLanguage } from '../../context/ThemeLanguageContext';
import {
  PlusCircle,
  Edit3,
  Sparkles,
  Printer,
  Database,
  Calculator,
  FileQuestion,
  ArrowRight,
  ChevronRight,
  Share2,
  Layers,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

export interface CategoryDashboardProps {
  user: User;
  onSelectTab: (tab: string) => void;
  onOpenTest?: (testId: string) => void;
  onShareTest?: (test: Test) => void;
  onPrintTest?: (test: Test) => void;
  onViewResults?: (testId: string) => void;
}

type SupportedLang = 'az' | 'en' | 'ru';

interface LocalizedCopy {
  badge: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCta: string;
  secondaryCta: string;
  testsPillLabel: string;
  bankPillLabel: string;
  modulesHeading: string;
  quickLinksHeading: string;
  summaryHeading: string;
  summaryTotalLabel: string;
  summaryBankLabel: string;
  interactiveLabel: string;
  aiLabel: string;
  omrLabel: string;
  recentHeading: string;
  seeAll: string;
  noTests: string;
  questionWord: string;
  testWord: string;
  editLatestTitle: string;
  editLatestEmpty: string;
  quickBankTitle: string;
  quickMathTitle: string;
  quickMathSub: string;
  quickTestsTitle: string;
  promoBadge: string;
  promoTitle: string;
  promoDesc: string;
  promoCta: string;
  shareLabel: string;
  launchCards: {
    create_test: {
      title: string;
      description: string;
      tags: string[];
      cta: string;
    };
    ai_test: {
      title: string;
      description: string;
      tags: string[];
      cta: string;
    };
    omr_test: {
      title: string;
      description: string;
      tags: string[];
      cta: string;
    };
  };
}

const COPY: Record<SupportedLang, LocalizedCopy> = {
  az: {
    badge: 'Test Mühəndisliyi',
    heroTitle: 'Peşəkar Test və İmtahan Studiyası',
    heroSubtitle:
      'İnteraktiv onlayn testlər, AI sual generasiyası və A4 OMR/PDF kitabçalarını vahid iş mühitində hazırlayın.',
    primaryCta: 'İnteraktiv Test Yarat',
    secondaryCta: 'AI ilə Yarat',
    testsPillLabel: 'Test',
    bankPillLabel: 'Sual Bankda',
    modulesHeading: 'Test Yaratma Modulları',
    quickLinksHeading: 'Asan Keçidlər',
    summaryHeading: 'Test Hazırlama Xülasəsi',
    summaryTotalLabel: 'Cəmi Test',
    summaryBankLabel: 'Sual Bankı',
    interactiveLabel: 'İnteraktiv',
    aiLabel: 'AI Test',
    omrLabel: 'OMR / PDF',
    recentHeading: 'Son Yaradılan Testlər',
    seeAll: 'Hamısı',
    noTests: 'Hələ yaradılmış test yoxdur. İlk testinizi indi yaradın.',
    questionWord: 'sual',
    testWord: 'test',
    editLatestTitle: 'Son Testi Redaktə Et',
    editLatestEmpty: 'Hələ test yoxdur',
    quickBankTitle: 'Sual Bankı',
    quickMathTitle: 'Word Equation',
    quickMathSub: 'KaTeX / Düstur',
    quickTestsTitle: 'Mənim Testlərim',
    promoBadge: 'AI Mühərriki',
    promoTitle: 'Saniyələr içində AI ilə test hazırla',
    promoDesc:
      'Mövzu, sinif və DİM çətinlik səviyyəsini seçin — sistem avtomatik suallar və izahlar yaratsın.',
    promoCta: 'AI generatoru aç',
    shareLabel: 'Testi paylaş',
    launchCards: {
      create_test: {
        title: 'İnteraktiv Test Yarat',
        description:
          'DİM modelləri, riyazi düstur redaktoru və qrafiklərlə peşəkar onlayn testlər qurun.',
        tags: ['KaTeX', 'Qrafik', 'DİM'],
        cta: 'Test yaratmağa başla',
      },
      ai_test: {
        title: 'AI ilə Test Yarat',
        description:
          'Mövzu, sinif və çətinliyə görə saniyələr içində süni intellektlə suallar yaradın.',
        tags: ['Süni İntellekt', 'Avto-həll', 'Sürətli'],
        cta: 'AI generatoru aç',
      },
      omr_test: {
        title: 'OMR / PDF Test Çapı',
        description:
          'A4 formatında çap hazır imtahan kitabçası və OMR cavab vərəqi tərtib edin.',
        tags: ['A4 Kitabça', 'OMR Vərəq', 'PDF'],
        cta: 'Çap redaktorunu aç',
      },
    },
  },
  en: {
    badge: 'Test Engineering',
    heroTitle: 'Professional Test & Exam Studio',
    heroSubtitle:
      'Build interactive online assessments, AI-generated question sets, and printable A4 OMR/PDF booklets in one workspace.',
    primaryCta: 'Create Interactive Test',
    secondaryCta: 'Create with AI',
    testsPillLabel: 'Tests',
    bankPillLabel: 'Bank Questions',
    modulesHeading: 'Authoring Modules',
    quickLinksHeading: 'Quick Links',
    summaryHeading: 'Authoring Summary',
    summaryTotalLabel: 'Total Tests',
    summaryBankLabel: 'Question Bank',
    interactiveLabel: 'Interactive',
    aiLabel: 'AI Test',
    omrLabel: 'OMR / PDF',
    recentHeading: 'Recently Created Tests',
    seeAll: 'See All',
    noTests: 'No tests created yet. Launch a module to build your first test.',
    questionWord: 'questions',
    testWord: 'tests',
    editLatestTitle: 'Edit Latest Test',
    editLatestEmpty: 'No tests yet',
    quickBankTitle: 'Question Bank',
    quickMathTitle: 'Word Equation',
    quickMathSub: 'KaTeX / Formula',
    quickTestsTitle: 'My Tests',
    promoBadge: 'AI Engine',
    promoTitle: 'Generate complete tests in seconds',
    promoDesc:
      'Pick a topic, grade, and difficulty tier — get structured questions and step-by-step solutions.',
    promoCta: 'Open AI generator',
    shareLabel: 'Share test',
    launchCards: {
      create_test: {
        title: 'Create Interactive Test',
        description:
          'Build online exams with structured models, math formula editor, and interactive graphs.',
        tags: ['KaTeX', 'Graphs', 'Exam Models'],
        cta: 'Start creating',
      },
      ai_test: {
        title: 'Create AI Test',
        description:
          'Generate curriculum-aligned questions in seconds by topic, grade, and difficulty.',
        tags: ['AI Engine', 'Auto-solve', 'Fast'],
        cta: 'Open AI generator',
      },
      omr_test: {
        title: 'OMR / PDF Print Test',
        description:
          'Design print-ready A4 exam booklets and scannable OMR answer sheets.',
        tags: ['A4 Booklet', 'OMR Sheet', 'PDF'],
        cta: 'Open print editor',
      },
    },
  },
  ru: {
    badge: 'Конструктор тестов',
    heroTitle: 'Профессиональная студия тестов и экзаменов',
    heroSubtitle:
      'Создавайте интерактивные онлайн-тесты, задания с ИИ и печатные буклеты A4 OMR/PDF в едином пространстве.',
    primaryCta: 'Создать интерактивный тест',
    secondaryCta: 'Создать с ИИ',
    testsPillLabel: 'Тестов',
    bankPillLabel: 'В банке',
    modulesHeading: 'Модули создания тестов',
    quickLinksHeading: 'Быстрые переходы',
    summaryHeading: 'Сводка по тестам',
    summaryTotalLabel: 'Всего тестов',
    summaryBankLabel: 'Банк вопросов',
    interactiveLabel: 'Интерактив',
    aiLabel: 'ИИ Тест',
    omrLabel: 'OMR / PDF',
    recentHeading: 'Недавние тесты',
    seeAll: 'Все',
    noTests: 'Тесты ещё не созданы. Выберите модуль, чтобы начать.',
    questionWord: 'вопр.',
    testWord: 'тест.',
    editLatestTitle: 'Редактировать последний',
    editLatestEmpty: 'Пока нет тестов',
    quickBankTitle: 'Банк вопросов',
    quickMathTitle: 'Word Equation',
    quickMathSub: 'KaTeX / Формулы',
    quickTestsTitle: 'Мои тесты',
    promoBadge: 'ИИ-модуль',
    promoTitle: 'Создавайте тесты с ИИ за секунды',
    promoDesc:
      'Выберите тему, класс и сложность — система автоматически подготовит вопросы и решения.',
    promoCta: 'Открыть ИИ-генератор',
    shareLabel: 'Поделиться тестом',
    launchCards: {
      create_test: {
        title: 'Создать интерактивный тест',
        description:
          'Собирайте онлайн-тесты с экзаменационными моделями, формулами KaTeX и графиками.',
        tags: ['KaTeX', 'Графики', 'Модели'],
        cta: 'Начать создание',
      },
      ai_test: {
        title: 'Создать тест с ИИ',
        description:
          'Генерируйте вопросы за секунды по теме, классу и уровню сложности.',
        tags: ['ИИ-модуль', 'Авто-разбор', 'Быстро'],
        cta: 'Открыть ИИ-генератор',
      },
      omr_test: {
        title: 'Печать OMR / PDF тестов',
        description:
          'Оформляйте готовые к печати буклеты A4 и сканируемые бланки ответов OMR.',
        tags: ['Буклет A4', 'Бланк OMR', 'PDF'],
        cta: 'Открыть редактор печати',
      },
    },
  },
};

export const TestEngineeringDashboard: React.FC<CategoryDashboardProps> = ({
  user,
  onSelectTab,
  onOpenTest,
  onShareTest,
}) => {
  const { language } = useThemeLanguage();
  const lang: SupportedLang = language === 'en' || language === 'ru' ? language : 'az';
  const copy = COPY[lang];

  const [tests, setTests] = useState<Test[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;

    async function loadEngineeringData() {
      try {
        setLoading(true);
        const [testsData, questionsData] = await Promise.all([
          api.getTests(user.id),
          api.getQuestions({ teacher_id: user.id }),
        ]);
        if (cancelled) return;
        setTests(testsData || []);
        setQuestions(questionsData || []);
      } catch (err) {
        if (!cancelled) {
          console.error('TestEngineeringDashboard load error:', err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEngineeringData();
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const stats = useMemo(() => {
    const totalTests = tests.length;
    const standardCount = tests.filter(
      (t) => t.test_type !== 'ai' && t.test_type !== 'omr'
    ).length;
    const aiCount = tests.filter(
      (t) => t.test_type === 'ai' || (t.title || '').includes('AI')
    ).length;
    const omrCount = tests.filter((t) => t.test_type === 'omr').length;
    const questionCount = questions.length;
    const latestTest = tests[0];

    return {
      totalTests,
      standardCount,
      aiCount,
      omrCount,
      questionCount,
      latestTest,
    };
  }, [tests, questions]);

  const recentTests = useMemo(() => tests.slice(0, 4), [tests]);

  // SVG Donut Breakdown Metrics
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const segmentSum = Math.max(
    stats.standardCount + stats.aiCount + stats.omrCount,
    1
  );
  const hasAnyTests = stats.totalTests > 0;
  const standardLen = hasAnyTests
    ? (stats.standardCount / segmentSum) * ringCircumference
    : 0;
  const aiLen = hasAnyTests
    ? (stats.aiCount / segmentSum) * ringCircumference
    : 0;
  const omrLen = hasAnyTests
    ? (stats.omrCount / segmentSum) * ringCircumference
    : 0;

  const launchModules = [
    {
      id: 'create_test' as const,
      icon: Edit3,
      badge: undefined as string | undefined,
      stripe: 'bg-[#1677FF]',
      iconBox:
        'bg-[#E9F3FF] text-[#1677FF] dark:bg-[#1A84FF]/15 dark:text-[#60A9FF] border border-[#CFE3FC] dark:border-sky-400/25',
      tagClass:
        'bg-[#E9F3FF] text-[#1155B8] dark:bg-white/[0.06] dark:text-sky-200',
      ctaText: 'text-[#1677FF] dark:text-[#60A9FF]',
      arrowBtn:
        'bg-[#E9F3FF] text-[#1677FF] dark:bg-[#1A84FF]/20 dark:text-[#60A9FF] group-hover:bg-[#1677FF] group-hover:text-white',
    },
    {
      id: 'ai_test' as const,
      icon: Sparkles,
      badge: 'AI',
      stripe: 'bg-[#7C5CFC]',
      iconBox:
        'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/15 dark:text-violet-300 border border-[#E3DBFF] dark:border-violet-400/25',
      tagClass:
        'bg-[#F2EEFF] text-[#5B3FD9] dark:bg-violet-500/12 dark:text-violet-200',
      ctaText: 'text-[#7C5CFC] dark:text-violet-300',
      arrowBtn:
        'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/20 dark:text-violet-300 group-hover:bg-[#7C5CFC] group-hover:text-white',
    },
    {
      id: 'omr_test' as const,
      icon: Printer,
      badge: 'PDF',
      stripe: 'bg-[#22B55A]',
      iconBox:
        'bg-[#EBFBF0] text-[#22B55A] dark:bg-emerald-500/15 dark:text-emerald-300 border border-[#D0F4DC] dark:border-emerald-400/25',
      tagClass:
        'bg-[#EBFBF0] text-[#15803D] dark:bg-emerald-500/12 dark:text-emerald-200',
      ctaText: 'text-[#22B55A] dark:text-emerald-300',
      arrowBtn:
        'bg-[#EBFBF0] text-[#22B55A] dark:bg-emerald-500/20 dark:text-emerald-300 group-hover:bg-[#22B55A] group-hover:text-white',
    },
  ];

  const getTestTypeBadge = (test: Test) => {
    if (test.test_type === 'omr') {
      return {
        label: 'OMR',
        cls: 'bg-[#EBFBF0] text-[#15803D] dark:bg-emerald-500/15 dark:text-emerald-300 border-[#D0F4DC] dark:border-emerald-400/25',
      };
    }
    if (test.test_type === 'ai' || (test.title || '').includes('AI')) {
      return {
        label: 'AI',
        cls: 'bg-[#F2EEFF] text-[#5B3FD9] dark:bg-violet-500/15 dark:text-violet-300 border-[#E3DBFF] dark:border-violet-400/25',
      };
    }
    return {
      label: copy.interactiveLabel,
      cls: 'bg-[#E9F3FF] text-[#1677FF] dark:bg-[#172847] dark:text-[#60A9FF] border-[#CFE3FC] dark:border-sky-400/25',
    };
  };

  const breakdownRows = [
    {
      label: copy.interactiveLabel,
      count: stats.standardCount,
      barColor: 'bg-[#1677FF]',
      dotColor: 'bg-[#1677FF]',
    },
    {
      label: copy.aiLabel,
      count: stats.aiCount,
      barColor: 'bg-[#7C5CFC]',
      dotColor: 'bg-[#7C5CFC]',
    },
    {
      label: copy.omrLabel,
      count: stats.omrCount,
      barColor: 'bg-[#22B55A]',
      dotColor: 'bg-[#22B55A]',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto w-full p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 select-none">
      {/* ================================================================== */}
      {/* LEFT COLUMN (8 cols): Hero + 3 Launch Cards + Quick Links Strip    */}
      {/* ================================================================== */}
      <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
        {/* 1. Lingora Sky-Blue Hero Banner */}
        <section className="rounded-[28px] p-6 sm:p-7 relative overflow-hidden bg-gradient-to-br from-[#CBE5FF] via-[#E1F0FF] to-[#F0F7FF] dark:from-[#152D54] dark:via-[#122444] dark:to-[#101C36] border border-[#BBD9FA]/80 dark:border-sky-400/20 shadow-[0_14px_34px_-14px_rgba(22,119,255,0.22)]">
          <div className="pointer-events-none absolute -right-10 -bottom-10 w-56 h-56 rounded-full bg-white/35 dark:bg-sky-400/10 blur-2xl" />
          <div className="pointer-events-none absolute right-24 -top-10 w-36 h-36 rounded-full bg-[#1677FF]/10 blur-2xl" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-white/10 text-[#1155B8] dark:text-sky-200 text-[11px] font-bold backdrop-blur-xs mb-3">
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.badge}</span>
              </div>

              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                {copy.heroTitle}
              </h1>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-2xl leading-relaxed">
                {copy.heroSubtitle}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectTab('create_test')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#1677FF]/30 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <span>{copy.primaryCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectTab('ai_test')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 text-[#1677FF] dark:text-[#60A9FF] text-xs sm:text-sm font-bold border border-[#BBD9FA] dark:border-white/15 shadow-xs transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{copy.secondaryCta}</span>
                </button>
              </div>
            </div>

            {/* Right Floating Summary Pills */}
            <div className="hidden sm:flex flex-col gap-2.5 shrink-0">
              <div className="px-4 py-3 rounded-2xl bg-white/85 dark:bg-[#192D52]/90 backdrop-blur-md border border-white/80 dark:border-white/10 shadow-sm flex items-center gap-3 min-w-[172px]">
                <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shrink-0">
                  <FileQuestion className="w-4.5 h-4.5" />
                </div>
                <div>
                  <span className="text-base font-black text-slate-900 dark:text-white block leading-none tabular-nums">
                    {loading ? '...' : stats.totalTests}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 block mt-1">
                    {copy.testsPillLabel}
                  </span>
                </div>
              </div>

              <div className="px-4 py-3 rounded-2xl bg-white/85 dark:bg-[#192D52]/90 backdrop-blur-md border border-white/80 dark:border-white/10 shadow-sm flex items-center gap-3 min-w-[172px]">
                <div className="w-9 h-9 rounded-xl bg-[#7C5CFC] text-white flex items-center justify-center shrink-0">
                  <Database className="w-4.5 h-4.5" />
                </div>
                <div>
                  <span className="text-base font-black text-slate-900 dark:text-white block leading-none tabular-nums">
                    {loading ? '...' : stats.questionCount}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 block mt-1">
                    {copy.bankPillLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 3 Featured Sub-Category Launch Cards */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {copy.modulesHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {launchModules.map((mod) => {
              const Icon = mod.icon;
              const meta = copy.launchCards[mod.id];
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectTab(mod.id)}
                  className="group atroq-card atroq-card-hover rounded-[24px] overflow-hidden text-left flex flex-col justify-between cursor-pointer p-0"
                >
                  {/* Top 1-line Accent Stripe */}
                  <div className={`h-1 w-full ${mod.stripe}`} />

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4 w-full">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3.5">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${mod.iconBox}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>

                        {mod.badge && (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider ${mod.tagClass}`}
                          >
                            {mod.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {meta.title}
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                        {meta.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mt-3.5">
                        {meta.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold ${mod.tagClass}`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-500/10 dark:border-white/10 flex items-center justify-between gap-2">
                      <span className={`text-xs font-extrabold ${mod.ctaText}`}>
                        {meta.cta}
                      </span>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${mod.arrowBtn}`}
                      >
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Asan Keçidlər (Quick Links Strip — 4 pastel pills) */}
        <section className="flex flex-col gap-3">
          <div className="px-1">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {copy.quickLinksHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {/* Soft Lavender: Sual Bankı */}
            <button
              type="button"
              onClick={() => onSelectTab('question_bank')}
              className="rounded-[20px] p-3.5 bg-[#F2EEFF] dark:bg-violet-500/12 border border-[#E3DBFF] dark:border-violet-400/20 flex items-center gap-3 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#7C5CFC] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#7C5CFC]/30">
                <Database className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                  {copy.quickBankTitle}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5 tabular-nums">
                  {loading ? '...' : `${stats.questionCount} ${copy.questionWord}`}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#7C5CFC] dark:text-violet-300 shrink-0" />
            </button>

            {/* Soft Mint: Word Equation */}
            <button
              type="button"
              onClick={() => onSelectTab('visual_math')}
              className="rounded-[20px] p-3.5 bg-[#EBFBF0] dark:bg-emerald-500/12 border border-[#D0F4DC] dark:border-emerald-400/20 flex items-center gap-3 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#22B55A] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#22B55A]/30">
                <Calculator className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                  {copy.quickMathTitle}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5">
                  {copy.quickMathSub}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#22B55A] dark:text-emerald-300 shrink-0" />
            </button>

            {/* Soft Coral: Mənim Testlərim */}
            <button
              type="button"
              onClick={() => onSelectTab('my_tests')}
              className="rounded-[20px] p-3.5 bg-[#FFF0EC] dark:bg-rose-500/12 border border-[#FFE0D7] dark:border-rose-400/20 flex items-center gap-3 text-left hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F15B4C] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#F15B4C]/30">
                <Layers className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                  {copy.quickTestsTitle}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5 tabular-nums">
                  {loading ? '...' : `${stats.totalTests} ${copy.testWord}`}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#F15B4C] dark:text-rose-300 shrink-0" />
            </button>

            {/* Soft Amber: Son Testi Redaktə Et */}
            <button
              type="button"
              disabled={!stats.latestTest}
              onClick={() => {
                if (stats.latestTest) {
                  onOpenTest?.(stats.latestTest.id);
                }
              }}
              className={`rounded-[20px] p-3.5 bg-[#FFF6E5] dark:bg-amber-500/10 border border-[#FCE6BD] dark:border-amber-400/20 flex items-center gap-3 text-left transition-all ${
                stats.latestTest
                  ? 'hover:-translate-y-0.5 cursor-pointer'
                  : 'opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#F59E0B]/30">
                <Edit3 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                  {copy.editLatestTitle}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5 truncate">
                  {stats.latestTest ? stats.latestTest.title : copy.editLatestEmpty}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#F59E0B] dark:text-amber-300 shrink-0" />
            </button>
          </div>
        </section>
      </div>

      {/* ================================================================== */}
      {/* RIGHT COLUMN (4 cols): Summary + Recent Tests + AI Promo Card      */}
      {/* ================================================================== */}
      <div className="lg:col-span-4 flex flex-col gap-5 min-w-0">
        {/* 1. Test Hazırlama Xülasəsi Card */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {copy.summaryHeading}
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E9F3FF] dark:bg-[#172847] text-[#1677FF] dark:text-[#60A9FF] text-[11px] font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {loading ? '...' : stats.totalTests}
              </span>
            </span>
          </div>

          {/* SVG Circular Ring + Bank Total */}
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-500/[0.05] dark:bg-white/[0.04]">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  className="text-slate-500/15 dark:text-white/10"
                />
                {hasAnyTests && standardLen > 0 && (
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#1677FF"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${standardLen} ${ringCircumference}`}
                    strokeDashoffset={0}
                  />
                )}
                {hasAnyTests && aiLen > 0 && (
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#7C5CFC"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${aiLen} ${ringCircumference}`}
                    strokeDashoffset={-standardLen}
                  />
                )}
                {hasAnyTests && omrLen > 0 && (
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#22B55A"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${omrLen} ${ringCircumference}`}
                    strokeDashoffset={-(standardLen + aiLen)}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-black text-slate-900 dark:text-white leading-none tabular-nums">
                  {loading ? '...' : stats.totalTests}
                </span>
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1">
                  {copy.summaryTotalLabel}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 flex flex-col gap-2">
              <div className="p-2.5 rounded-xl bg-white/80 dark:bg-[#172847] border border-[#CFE3FC]/70 dark:border-sky-400/15">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 block">
                  {copy.summaryBankLabel}
                </span>
                <span className="text-base font-black text-[#1677FF] dark:text-[#60A9FF] tabular-nums">
                  {loading ? '...' : `${stats.questionCount} ${copy.questionWord}`}
                </span>
              </div>
            </div>
          </div>

          {/* Distribution Bars */}
          <div className="flex flex-col gap-3">
            {breakdownRows.map((row) => {
              const pct =
                stats.totalTests > 0
                  ? Math.round((row.count / segmentSum) * 100)
                  : 0;
              return (
                <div key={row.label} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                      <span className={`w-2.5 h-2.5 rounded-full ${row.dotColor}`} />
                      <span>{row.label}</span>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {loading ? '...' : row.count}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-500/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.barColor} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Son Yaradılan Testlər */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {copy.recentHeading}
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('my_tests')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer shrink-0"
            >
              <span>{copy.seeAll}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="py-6 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
              ...
            </div>
          ) : recentTests.length === 0 ? (
            <div className="p-4 rounded-2xl bg-slate-500/[0.05] dark:bg-white/[0.04] text-center text-xs text-slate-500 dark:text-slate-400">
              {copy.noTests}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {recentTests.map((test) => {
                const badge = getTestTypeBadge(test);
                return (
                  <div
                    key={test.id}
                    className="p-3 rounded-2xl bg-slate-500/[0.05] dark:bg-white/[0.04] hover:bg-[#E9F3FF]/70 dark:hover:bg-[#172847] border border-transparent hover:border-[#CFE3FC] dark:hover:border-sky-400/20 transition-all flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                          {test.total_questions} {copy.questionWord}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenTest?.(test.id)}
                        className="text-left text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white hover:text-[#1677FF] dark:hover:text-[#60A9FF] transition-colors truncate block w-full cursor-pointer"
                      >
                        {test.title}
                      </button>
                    </div>

                    {onShareTest && (
                      <button
                        type="button"
                        onClick={() => onShareTest(test)}
                        aria-label={copy.shareLabel}
                        title={copy.shareLabel}
                        className="w-8 h-8 rounded-xl bg-white/90 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#1677FF] dark:hover:text-[#60A9FF] border border-slate-500/15 dark:border-white/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Soft-Blue AI Generator Promo Card */}
        <section className="rounded-[26px] p-5 relative overflow-hidden bg-gradient-to-br from-[#DCEEFF] via-[#E8F4FF] to-[#F3F8FF] dark:from-[#162B4E] dark:to-[#13203B] border border-[#BBD9FA]/80 dark:border-sky-400/20">
          <div className="pointer-events-none absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-[#1677FF]/12 blur-2xl" />

          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 dark:bg-white/10 text-[#1677FF] dark:text-[#60A9FF] text-[10.5px] font-extrabold uppercase tracking-wider">
                <Cpu className="w-3.5 h-3.5" />
                <span>{copy.promoBadge}</span>
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shadow-md shadow-[#1677FF]/25">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                {copy.promoTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {copy.promoDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('ai_test')}
              className="mt-1 inline-flex items-center justify-between w-full px-4 py-2.5 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-xs font-bold shadow-md shadow-[#1677FF]/25 transition-all cursor-pointer"
            >
              <span>{copy.promoCta}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TestEngineeringDashboard;
