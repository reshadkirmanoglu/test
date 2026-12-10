// src/pages/TeacherDashboard.tsx
// ATROQ Education - Lingora-Inspired Teacher Home Page with Full Dashboard Functionality

import React, { useEffect, useState, useMemo } from 'react';
import { User, Test, TestSession } from '../types';
import { api } from '../lib/api';
import {
  FileQuestion,
  Users,
  Database,
  Award,
  PlusCircle,
  Share2,
  ArrowRight,
  ChevronRight,
  Calendar,
  School,
  Sparkles,
  Trophy,
  GraduationCap,
  BookOpen,
  Lock,
  Check,
  Play,
  Hand,
  BarChart2,
  Settings,
  CirclePlay,
  FilePenLine,
} from 'lucide-react';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { getUserAvatar, getDefaultAvatarForRole } from '../lib/avatarUtils';

interface TeacherDashboardProps {
  user: User;
  onNavigate: (tab: any) => void;
  onShareTest: (test: Test) => void;
  onOpenTest: (testId: string) => void;
}

const AZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
];

const AZ_WEEKDAYS = [
  'Bazar',
  'Bazar ertəsi',
  'Çərşənbə axşamı',
  'Çərşənbə',
  'Cümə axşamı',
  'Cümə',
  'Şənbə',
];

function formatTodayDate(lang: string): string {
  const now = new Date();
  if (lang === 'en' || lang === 'ru') {
    const locale = lang === 'en' ? 'en-US' : 'ru-RU';
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(now);
  }
  const day = now.getDate();
  const month = AZ_MONTHS[now.getMonth()];
  const year = now.getFullYear();
  const weekday = AZ_WEEKDAYS[now.getDay()];
  return `${day} ${month} ${year}, ${weekday}`;
}

function getInitials(name?: string): string {
  const clean = (name || 'Şagird').trim();
  if (!clean) return 'Ş';
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  user,
  onNavigate,
  onShareTest,
  onOpenTest,
}) => {
  const { t, language } = useThemeLanguage();

  const [tests, setTests] = useState<Test[]>([]);
  const [results, setResults] = useState<TestSession[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        setLoading(true);
        const [testsData, resultsData, questionsData] = await Promise.all([
          api.getTests(user.id),
          api.getResults({ teacher_id: user.id }),
          api.getQuestions({ teacher_id: user.id }),
        ]);
        if (cancelled) return;
        setTests(testsData || []);
        setResults(resultsData || []);
        setQuestionCount(questionsData ? questionsData.length : 0);
      } catch (err) {
        if (!cancelled) console.error('Dashboard load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const activeTests = useMemo(
    () => tests.filter((item) => item.status === 'published' || item.status === 'ongoing'),
    [tests]
  );

  const avgClassScoreNum = useMemo(
    () =>
      results.length > 0
        ? Math.min(100, Math.max(0, results.reduce((acc, r) => acc + r.percentage, 0) / results.length))
        : 0,
    [results]
  );
  const avgClassScore = useMemo(() => avgClassScoreNum.toFixed(1), [avgClassScoreNum]);

  const todayStr = useMemo(() => formatTodayDate(language), [language]);
  const featuredTest = tests[0];
  const otherRecentTests = tests.slice(1, 4);

  const currentDayIndex = useMemo(() => {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 6 : jsDay - 1;
  }, []);

  const weekDays =
    language === 'en'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : language === 'ru'
        ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
        : ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];

  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - avgClassScoreNum / 100);

  // Əvvəlki İdarəetmə Panelindəki bütün əsas idarəetmə modulları
  const managementShortcuts = [
    {
      id: 'classes',
      label: language === 'en' ? 'Classes & Students' : language === 'ru' ? 'Классы и ученики' : 'Siniflər və Şagirdlər',
      icon: Users,
      iconColor: 'text-[#1677FF] dark:text-[#60A9FF]',
    },
    {
      id: 'my_tests',
      label: language === 'en' ? 'Manage Tests' : language === 'ru' ? 'Мои тесты' : 'Testlərə Nəzarət',
      icon: FileQuestion,
      iconColor: 'text-[#7C5CFC] dark:text-violet-300',
    },
    {
      id: 'results',
      label: language === 'en' ? 'Results & Gradebook' : language === 'ru' ? 'Результаты и журнал' : 'Nəticələr və Jurnal',
      icon: Award,
      iconColor: 'text-[#22B55A] dark:text-emerald-300',
    },
    {
      id: 'statistics',
      label: language === 'en' ? 'Statistics' : language === 'ru' ? 'Статистика' : 'Statistika',
      icon: BarChart2,
      iconColor: 'text-[#0EA5E9] dark:text-sky-300',
    },
    {
      id: 'settings',
      label: language === 'en' ? 'System Settings' : language === 'ru' ? 'Настройки' : 'Sistem Parametrləri',
      icon: Settings,
      iconColor: 'text-slate-500 dark:text-slate-300',
    },
  ];

  const pastelSections = [
    {
      id: 'cat_test_engineering',
      title: language === 'en' ? 'Test Engineering' : language === 'ru' ? 'Конструктор' : 'Test Mühəndisliyi',
      sub: language === 'en' ? '3 modules' : language === 'ru' ? '3 модуля' : '3 modul',
      icon: FilePenLine,
      surface: 'bg-[#F2EEFF] dark:bg-violet-500/12 border-[#E3DBFF] dark:border-violet-400/20',
      iconStyle: 'bg-white/80 dark:bg-white/10 text-[#7C5CFC] dark:text-violet-300',
      disabled: false,
    },
    {
      id: 'cat_exams',
      title: language === 'en' ? 'Mock Exams' : language === 'ru' ? 'Экзамены' : 'Sınaqlar',
      sub: language === 'en' ? '3 modules' : language === 'ru' ? '3 модуля' : '3 modul',
      icon: Trophy,
      surface: 'bg-[#FFF0EC] dark:bg-rose-500/12 border-[#FFE0D7] dark:border-rose-400/20',
      iconStyle: 'bg-white/80 dark:bg-white/10 text-[#F15B4C] dark:text-rose-300',
      disabled: false,
    },
    {
      id: 'cat_teaching',
      title: language === 'en' ? 'Teaching & School' : language === 'ru' ? 'Обучение' : 'Tədris və Məktəb',
      sub: language === 'en' ? '3 modules' : language === 'ru' ? '3 модуля' : '3 modul',
      icon: GraduationCap,
      surface: 'bg-[#EBFBF0] dark:bg-emerald-500/12 border-[#D0F4DC] dark:border-emerald-400/20',
      iconStyle: 'bg-white/80 dark:bg-white/10 text-[#22B55A] dark:text-emerald-300',
      disabled: false,
    },
    {
      id: 'teacher_lessons',
      title: language === 'en' ? 'Lesson' : language === 'ru' ? 'Уроки' : 'Dərslər',
      sub: language === 'en' ? 'Coming soon' : language === 'ru' ? 'Скоро' : 'Tezliklə',
      icon: BookOpen,
      surface: 'bg-[#FFF6E5] dark:bg-amber-500/10 border-[#FCE6BD] dark:border-amber-400/20',
      iconStyle: 'bg-white/80 dark:bg-white/10 text-[#F59E0B] dark:text-amber-300',
      disabled: true,
    },
  ];

  // 4 yığcam KPI kartı
  const fullKpiCards = [
    {
      target: 'my_tests',
      label: language === 'en' ? 'Active tests' : language === 'ru' ? 'Активные тесты' : 'Aktiv testlər',
      value: loading ? '...' : String(activeTests.length),
      sub:
        language === 'en'
          ? `${tests.length} total`
          : language === 'ru'
            ? `Всего ${tests.length}`
            : `${tests.length} ümumi`,
      icon: FileQuestion,
      iconStyle: 'bg-[#E7F2FF] text-[#1677FF] dark:bg-[#1A84FF]/15 dark:text-[#60A9FF]',
      subTone: 'text-slate-500 dark:text-slate-400',
    },
    {
      target: 'question_bank',
      label: language === 'en' ? 'Question bank' : language === 'ru' ? 'Банк вопросов' : 'Sual bankı',
      value: loading ? '...' : String(questionCount),
      sub: 'KaTeX & suallar',
      icon: Database,
      iconStyle: 'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/15 dark:text-violet-300',
      subTone: 'text-emerald-600 dark:text-emerald-400 font-medium',
    },
    {
      target: 'results',
      label: language === 'en' ? 'Sessions' : language === 'ru' ? 'Сессии' : 'Sessiyalar',
      value: loading ? '...' : String(results.length),
      sub:
        language === 'en'
          ? 'Student attempts'
          : language === 'ru'
            ? 'Попытки учеников'
            : 'Şagird cəhdi',
      icon: Users,
      iconStyle: 'bg-[#EBFBF0] text-[#22B55A] dark:bg-emerald-500/15 dark:text-emerald-300',
      subTone: 'text-slate-500 dark:text-slate-400',
    },
    {
      target: 'statistics',
      label: language === 'en' ? 'Average' : language === 'ru' ? 'Средний балл' : 'Orta bal',
      value: loading ? '...' : `${avgClassScore}%`,
      sub:
        language === 'en'
          ? 'Class average'
          : language === 'ru'
            ? 'Средний показатель'
            : 'Orta göstərici',
      icon: Award,
      iconStyle: 'bg-[#FFF6E5] text-[#F59E0B] dark:bg-amber-500/15 dark:text-amber-300',
      subTone: 'text-[#1677FF] dark:text-[#60A9FF] font-medium',
    },
  ];

  const allTestsLabel = language === 'en' ? 'All tests' : language === 'ru' ? 'Все тесты' : 'Bütün testlər';
  const allResultsLabel = language === 'en' ? 'All results' : language === 'ru' ? 'Все результаты' : 'Bütün nəticələr';

  return (
    <div className="max-w-7xl mx-auto w-full p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 select-none">
      {/* ================================================================== */}
      {/* SOL SÜTUN (8 sütun): Hero + Əsas Bölmələr + KPI + Son Testlər       */}
      {/* ================================================================== */}
      <div className="md:col-span-8 flex flex-col gap-5 min-w-0">
        {/* 1. RƏNGLİ LİNGORA MÜƏLLİM HERO BANNER */}
        <section className="rounded-[24px] p-5 sm:p-6 bg-gradient-to-br from-[#CFE6FF] via-[#E4F2FF] to-[#F3F8FF] dark:from-[#152D54] dark:via-[#122444] dark:to-[#101C36] border border-[#BBD9FA] dark:border-sky-400/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              {/* 1. İlk öncə Müəllim adı və avatar */}
              <div className="flex items-center gap-3.5">
                <img
                  src={getUserAvatar(user)}
                  alt={user.full_name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-white dark:border-slate-700 bg-white shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                    {user.full_name}
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                    {language === 'en'
                      ? 'Teacher workspace · Tests, classes and student progress'
                      : language === 'ru'
                        ? 'Панель учителя · Тесты, классы и результаты'
                        : 'Müəllim paneli · Testlər, siniflər və şagird nəticələri'}
                  </p>
                </div>
              </div>

              {/* 2. Altında çox kiçik məlumat teqləri (Məktəb və Tarix) */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-medium leading-none">
                {user.school && user.school.trim() !== '' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/70 dark:bg-white/10 text-emerald-700 dark:text-emerald-300">
                    <School className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{user.school}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/70 dark:bg-white/10 text-slate-600 dark:text-slate-200">
                  <Calendar className="w-2.5 h-2.5 shrink-0 text-[#155EEF] dark:text-sky-300" />
                  <span>{todayStr}</span>
                </span>
              </div>

              {/* 3. Əsas əməliyyat düymələri */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('cat_test_engineering')}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>
                    {language === 'en'
                      ? 'Create test'
                      : language === 'ru'
                        ? 'Создать тест'
                        : 'Yeni test yarat'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('reels')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium border border-white dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <CirclePlay className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400" />
                  <span>Video</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('teacher_profile')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium border border-white dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Şəxsi profilim</span>
                </button>
              </div>
            </div>

            {/* Yığcam sağ xülasə kartları (yalnız geniş ekranlarda) */}
            <div className="hidden xl:flex flex-col gap-2 shrink-0">
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-[#192D52]/90 backdrop-blur-md border border-white/80 dark:border-white/10 flex items-center gap-3 min-w-[152px]">
                <div className="w-8 h-8 rounded-xl bg-[#E7F2FF] dark:bg-[#1A84FF]/20 text-[#1677FF] dark:text-[#60A9FF] flex items-center justify-center shrink-0">
                  <FileQuestion className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-base font-semibold text-slate-900 dark:text-white block leading-none tabular-nums">
                    {activeTests.length}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300 block mt-0.5">
                    {language === 'en' ? 'Active tests' : language === 'ru' ? 'Активных' : 'Aktiv test'}
                  </span>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-[#192D52]/90 backdrop-blur-md border border-white/80 dark:border-white/10 flex items-center gap-3 min-w-[152px]">
                <div className="w-8 h-8 rounded-xl bg-[#F2EEFF] dark:bg-violet-500/20 text-[#7C5CFC] dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-base font-semibold text-slate-900 dark:text-white block leading-none tabular-nums">
                    {questionCount}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300 block mt-0.5">
                    {language === 'en' ? 'Question bank' : language === 'ru' ? 'Вопросов' : 'Sual bankı'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ƏSAS BÖLMƏLƏR (YUXARIDA — RƏNGLİ PASTEL KARTLAR) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              {language === 'en' ? 'Core sections' : language === 'ru' ? 'Основные разделы' : 'Əsas bölmələr'}
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {pastelSections.map((sec) => {
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  type="button"
                  disabled={sec.disabled}
                  aria-disabled={sec.disabled || undefined}
                  onClick={() => {
                    if (!sec.disabled) onNavigate(sec.id);
                  }}
                  className={`rounded-2xl p-4 border text-left flex items-center justify-between gap-3 transition-all ${sec.surface} ${
                    sec.disabled
                      ? 'opacity-70 cursor-not-allowed'
                      : 'hover:-translate-y-0.5 cursor-pointer group'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${sec.iconStyle}`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white block truncate">
                        {sec.title}
                      </span>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                        {sec.disabled && <Lock className="w-3 h-3 shrink-0" />}
                        <span className="truncate">{sec.sub}</span>
                      </span>
                    </div>
                  </div>

                  {!sec.disabled && (
                    <ArrowRight className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. TAM 4 KPI KARTI */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {fullKpiCards.map((kpi) => {
            const KpiIcon = kpi.icon;
            return (
              <button
                key={kpi.target}
                type="button"
                onClick={() => onNavigate(kpi.target)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#155EEF]/40 rounded-2xl p-4 flex flex-col justify-between gap-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {kpi.label}
                  </span>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconStyle}`}>
                    <KpiIcon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <span className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white block leading-none tabular-nums">
                    {kpi.value}
                  </span>
                  <span className={`text-[11px] block mt-1.5 ${kpi.subTone}`}>
                    {kpi.sub}
                  </span>
                </div>
              </button>
            );
          })}
        </section>

        {/* 4. SON TESTLƏRİM (Səliqəli, təmiz və vahid sətir düzülüşü) */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <FileQuestion className="w-4 h-4 text-[#155EEF] dark:text-blue-400 shrink-0" />
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                {t.recentTests}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my_tests')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#155EEF] dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {allTestsLabel} ({tests.length})
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {tests.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.noTestsYet}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tests.slice(0, 5).map((test) => (
                <div
                  key={test.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200/70 dark:border-sky-800/60 text-[#155EEF] dark:text-blue-400 flex items-center justify-center shrink-0">
                      <FileQuestion className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4
                        onClick={() => onOpenTest(test.id)}
                        className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white group-hover:text-[#155EEF] dark:group-hover:text-blue-400 cursor-pointer truncate"
                      >
                        {test.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        <span className="font-medium text-slate-600 dark:text-slate-300 truncate max-w-[140px]">
                          {test.subject}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">{test.total_questions} sual</span>
                        <span>·</span>
                        <span className="tabular-nums">{test.duration_minutes} dəq</span>
                        <span>·</span>
                        <span className="tabular-nums">{test.completed_attempts || 0} iştirakçı</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onShareTest(test)}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                      title={t.copyLink}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTest(test.id)}
                      className="h-8 px-3 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-white" />
                      <span>{language === 'en' ? 'Open' : language === 'ru' ? 'Открыть' : 'Aç'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('create_test')}
            className="w-full h-9 border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#155EEF] hover:text-[#155EEF] dark:hover:text-blue-400 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t.createInteractiveTitle}</span>
          </button>
        </section>
      </div>

      {/* ================================================================== */}
      {/* SAĞ SÜTUN (4 sütun): AI Test + 1-ci Yerlər Liderlik + Dairəvi Nəticə */}
      {/* ================================================================== */}
      <div className="md:col-span-4 flex flex-col gap-5 min-w-0">
        {/* 1. AI İLƏ SÜRƏTLİ TEST KARTI (Yuxarıda — Light & Dark tam kontrastlı) */}
        <button
          type="button"
          onClick={() => onNavigate('ai_test')}
          className="rounded-2xl p-4 bg-[#EAF3FF] hover:bg-[#DFEEFF] dark:bg-slate-900 dark:hover:bg-slate-800 border border-[#C6E0FC] dark:border-slate-700 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#155EEF]/20 text-[#155EEF] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white block truncate">
                {language === 'en'
                  ? 'Generate with AI'
                  : language === 'ru'
                    ? 'Создать с ИИ'
                    : 'AI ilə sürətli test'}
              </span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5 truncate">
                {language === 'en'
                  ? 'Create questions in seconds'
                  : language === 'ru'
                    ? 'Вопросы за несколько секунд'
                    : 'Saniyələr içində hazır suallar'}
              </span>
            </div>
          </div>

          <span className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-[#155EEF] dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        {/* 2. ƏN YAXŞI ŞAGİRDLƏR / 1-Cİ YERLƏR LİDERLİK CƏDVƏLİ */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                {language === 'en' ? 'Top students' : language === 'ru' ? 'Лучшие ученики' : '1-ci yerlər və liderlər'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-[#155EEF] dark:text-blue-400 hover:underline cursor-pointer"
            >
              <span>Hamısı</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {(() => {
              const sorted = [...results]
                .sort((a, b) => (Number(b.percentage || 0) - Number(a.percentage || 0)) || (Number(b.score || 0) - Number(a.score || 0)))
                .slice(0, 5);
              const leaderboard = sorted.length > 0
                ? sorted.map((r, i) => ({
                    id: r.id || `r-${i}`,
                    name: r.student_name || 'Şagird',
                    subtitle: r.test_title || 'Sınaq testi',
                    scoreLabel: `${Math.round(Number(r.percentage || 0))}%`,
                    pointsLabel: `${r.score || 0} bal`,
                  }))
                : [
                    { id: 's1', name: 'Aylin Məmmədova', subtitle: '9A · Riyaziyyat sınaq', scoreLabel: '96%', pointsLabel: '96 bal' },
                    { id: 's2', name: 'Əli Həsənov', subtitle: '9A · Buraxılış sınaq', scoreLabel: '92%', pointsLabel: '92 bal' },
                    { id: 's3', name: 'Leyla Quliyeva', subtitle: '10B · Fizika sınaq', scoreLabel: '88%', pointsLabel: '88 bal' },
                    { id: 's4', name: 'Murad Əliyev', subtitle: '9B · Azərbaycan dili', scoreLabel: '84%', pointsLabel: '84 bal' },
                  ];

              return leaderboard.map((row, idx) => {
                const rankBg =
                  idx === 0
                    ? 'bg-amber-400 text-slate-950'
                    : idx === 1
                      ? 'bg-slate-300 text-slate-900'
                      : idx === 2
                        ? 'bg-orange-300 text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
                return (
                  <div
                    key={row.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                      idx === 0
                        ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${rankBg}`}
                      >
                        {idx + 1}
                      </span>
                      <img
                        src={getDefaultAvatarForRole('student')}
                        alt={row.name}
                        className="w-8 h-8 rounded-lg object-cover border border-white dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {row.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {row.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {row.scoreLabel}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.pointsLabel}
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </section>

        {/* 2. DAİRƏVİ NƏTİCƏ HALQASI */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {t.kpiAverageScore}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer"
            >
              <span>{language === 'en' ? 'Stats' : language === 'ru' ? 'Анализ' : 'Statistika'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                <circle
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-[#E7F2FF] dark:text-white/10"
                />
                <circle
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="none"
                  stroke="#1677FF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-black text-slate-900 dark:text-white tabular-nums">
                  {avgClassScore}%
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {language === 'en' ? 'Avg' : language === 'ru' ? 'Средн.' : 'Orta'}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                {results.length > 0
                  ? language === 'en'
                    ? `${results.length} student attempts`
                    : language === 'ru'
                      ? `${results.length} попыток`
                      : `${results.length} şagird cəhdi`
                  : language === 'en'
                    ? 'Ready to evaluate'
                    : language === 'ru'
                      ? 'Готово к работе'
                      : 'Qiymətləndirməyə hazır'}
              </p>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {language === 'en'
                  ? `${activeTests.length} active tests and ${questionCount} bank questions.`
                  : language === 'ru'
                    ? `${activeTests.length} активных тестов и ${questionCount} вопросов.`
                    : `${activeTests.length} aktiv test və ${questionCount} sual bankı aktivdir.`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 pt-2 border-t border-slate-200/70 dark:border-white/10">
            {weekDays.map((dayLabel, idx) => {
              const isReached = idx <= currentDayIndex;
              return (
                <div key={dayLabel} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                      isReached
                        ? 'bg-[#1677FF] text-white shadow-xs shadow-[#1677FF]/30'
                        : 'border border-slate-300/80 dark:border-white/15 text-transparent'
                    }`}
                  >
                    {isReached && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. SON İMTAHAN NƏTİCƏLƏRİ (Bal + düz/cəmi + Nəticələr və Jurnal düyməsi) */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <BarChart2 className="w-4.5 h-4.5 text-[#22B55A] dark:text-emerald-400 shrink-0" />
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {t.recentSubmissions}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {allResultsLabel} ({results.length})
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {results.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
              {t.noSubmissionsYet}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {results.slice(0, 5).map((session, idx) => {
                const rankBg =
                  idx === 0
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : idx === 1
                      ? 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                      : idx === 2
                        ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                        : 'bg-slate-500/10 text-slate-500 dark:text-slate-400';

                return (
                  <div
                    key={session.id}
                    className={`px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 ${
                      idx === 0
                        ? 'bg-[#EAF4FF] dark:bg-[#1A84FF]/15'
                        : 'hover:bg-slate-500/[0.05] dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 ${rankBg}`}
                      >
                        {idx + 1}
                      </span>
                      <div className="w-8 h-8 rounded-full bg-[#1677FF]/12 text-[#1677FF] dark:text-[#60A9FF] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        {getInitials(session.student_name)}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                          {session.student_name || 'Şagird'}
                        </span>
                        <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block truncate">
                          {session.test_title || 'Sınaq İmtahanı'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-black block tabular-nums ${
                          (session.score || 0) >= 60
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[#1677FF] dark:text-[#60A9FF]'
                        }`}
                      >
                        {session.score || 0} Bal
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {session.correct_count || 0} düz / {session.total_questions || 0}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('results')}
            className="w-full py-2.5 border border-dashed border-emerald-500/35 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <BarChart2 className="w-4 h-4" />
            <span>{t.resultsTitle}</span>
          </button>
        </section>
      </div>
    </div>
  );
};

export default TeacherDashboard;
