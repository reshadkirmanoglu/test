// src/pages/TeacherDashboard.tsx
// Bilora - Lingora-Inspired Teacher Home Page with Full Dashboard Functionality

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
  Clock,
  Hand,
  BarChart2,
  Settings,
  CirclePlay,
  FilePenLine,
  AlertCircle,
  FileWarning,
  UserX,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { getUserAvatar, getDefaultAvatarForRole } from '../lib/avatarUtils';
import { getPerformancePalette } from '../lib/semanticColors';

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

  // Son 7 günün real aktivliyi (tamamlanmış cəhdlər)
  const activity = useMemo(() => {
    const DAY = 86400000;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getTime() - (6 - i) * DAY);
      return { date: d, count: 0 };
    });
    let thisWeek = 0;
    let lastWeek = 0;
    results.forEach((r: any) => {
      const t = new Date(r.completed_at || r.started_at || 0).getTime();
      if (!t) return;
      const diff = Math.floor((start.getTime() + DAY - t) / DAY);
      if (diff >= 0 && diff < 7) {
        thisWeek += 1;
        const idx = 6 - diff;
        if (days[idx]) days[idx].count += 1;
      } else if (diff >= 7 && diff < 14) {
        lastWeek += 1;
      }
    });
    const max = Math.max(1, ...days.map((d) => d.count));
    return { days, thisWeek, lastWeek, max };
  }, [results]);

  // Diqqət tələb edən məqamlar (real məlumatdan)
  const attention = useMemo(() => {
    const items: { key: string; icon: any; tone: string; title: string; sub: string; action: () => void }[] = [];
    const drafts = tests.filter((t) => t.status !== 'published' && t.status !== 'ongoing');
    if (drafts.length > 0) {
      items.push({
        key: 'drafts',
        icon: FileWarning,
        tone: 'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300',
        title: `${drafts.length} qaralama dərc olunmayıb`,
        sub: drafts.slice(0, 2).map((t) => t.title).join(', '),
        action: () => onNavigate('my_tests'),
      });
    }
    const silent = activeTests.filter((t: any) => !(t.completed_attempts > 0));
    silent.slice(0, 2).forEach((t) => {
      items.push({
        key: `silent-${t.id}`,
        icon: UserX,
        tone: 'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/15 dark:text-[#60A9FF]',
        title: `«${t.title}» testində hələ iştirakçı yoxdur`,
        sub: 'Linki şagirdlərlə paylaş',
        action: () => onOpenTest(t.id),
      });
    });
    const byTest = new Map<string, { sum: number; n: number }>();
    results.forEach((r: any) => {
      if (!r.test_id) return;
      const cur = byTest.get(r.test_id) || { sum: 0, n: 0 };
      cur.sum += Number(r.percentage) || 0;
      cur.n += 1;
      byTest.set(r.test_id, cur);
    });
    const weak = tests
      .map((t) => ({ t, st: byTest.get(t.id) }))
      .filter((x) => x.st && x.st.n > 0 && x.st.sum / x.st.n < 40)
      .sort((a, b) => a.st!.sum / a.st!.n - b.st!.sum / b.st!.n);
    weak.slice(0, 2).forEach(({ t, st }) => {
      items.push({
        key: `weak-${t.id}`,
        icon: TrendingDown,
        tone: 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300',
        title: `«${t.title}» üzrə orta nəticə ${Math.round(st!.sum / st!.n)}%`,
        sub: `${st!.n} cəhd · mövzunu təkrar etmək olar`,
        action: () => onNavigate('results'),
      });
    });
    return items.slice(0, 4);
  }, [tests, activeTests, results, onNavigate, onOpenTest]);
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
      desc: language === 'en' ? 'Interactive, AI and OMR/PDF tests' : language === 'ru' ? 'Интерактивные, ИИ и OMR/PDF тесты' : 'İnteraktiv, AI və OMR/PDF testlər',
      icon: FilePenLine,
      surface: 'lingora-tile-blue',
      iconStyle: 'bg-[#3E7BFA] text-white shadow-sm shadow-blue-500/30',
      disabled: false,
    },
    {
      id: 'cat_exams',
      title: language === 'en' ? 'Mock Exams' : language === 'ru' ? 'Экзамены' : 'Sınaqlar',
      sub: language === 'en' ? '3 modules' : language === 'ru' ? '3 модуля' : '3 modul',
      desc: language === 'en' ? 'Mock exams, sharing and results' : language === 'ru' ? 'Пробные экзамены, обмен и итоги' : 'Sınaq imtahanları, paylaşım və nəticələr',
      icon: Trophy,
      surface: 'lingora-tile-coral',
      iconStyle: 'bg-[#F9645B] text-white shadow-sm shadow-rose-500/30',
      disabled: false,
    },
    {
      id: 'cat_teaching',
      title: language === 'en' ? 'Teaching & School' : language === 'ru' ? 'Обучение' : 'Tədris və Məktəb',
      sub: language === 'en' ? '3 modules' : language === 'ru' ? '3 модуля' : '3 modul',
      desc: language === 'en' ? 'Classes, students and journal' : language === 'ru' ? 'Классы, ученики и журнал' : 'Siniflər, şagirdlər və jurnal',
      icon: GraduationCap,
      surface: 'lingora-tile-mint',
      iconStyle: 'bg-[#22C55E] text-white shadow-sm shadow-emerald-500/30',
      disabled: false,
    },
    {
      id: 'teacher_lessons',
      title: language === 'en' ? 'Lesson' : language === 'ru' ? 'Уроки' : 'Dərslər',
      sub: language === 'en' ? 'Coming soon' : language === 'ru' ? 'Скоро' : 'Tezliklə',
      desc: language === 'en' ? 'Lesson plans and materials' : language === 'ru' ? 'Планы уроков и материалы' : 'Dərs planları və materiallar',
      icon: BookOpen,
      surface: 'lingora-tile-amber',
      iconStyle: 'bg-[#F59E0B] text-white shadow-sm shadow-amber-500/30',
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
      sub: `${tests.length} testdə`,
      icon: Database,
      iconStyle: 'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/15 dark:text-violet-300',
      subTone: 'text-emerald-600 dark:text-emerald-400 font-medium',
    },
    {
      target: 'results',
      label: language === 'en' ? 'Sessions' : language === 'ru' ? 'Сессии' : 'Sessiyalar',
      value: loading ? '...' : String(results.length),
      sub: `bu həftə ${activity.thisWeek}`,
      icon: Users,
      iconStyle: 'bg-[#EBFBF0] text-[#22B55A] dark:bg-emerald-500/15 dark:text-emerald-300',
      subTone: 'text-slate-500 dark:text-slate-400',
    },
    {
      target: 'statistics',
      label: language === 'en' ? 'Average' : language === 'ru' ? 'Средний балл' : 'Orta bal',
      value: loading ? '...' : `${avgClassScore}%`,
      sub: avgClassScoreNum >= 60 ? 'yaxşı səviyyə' : avgClassScoreNum >= 40 ? 'orta səviyyə' : results.length ? 'diqqət lazımdır' : 'hələ nəticə yoxdur',
      icon: Award,
      iconStyle: 'bg-[#FFF6E5] text-[#F59E0B] dark:bg-amber-500/15 dark:text-amber-300',
      subTone: 'text-[#1677FF] dark:text-[#60A9FF] font-medium',
    },
  ];

  // Bütün bloklar üçün vahid kart və başlıq stili (DESIGN.md)
  const CARD = 'glass-card rounded-[28px]';
  const LINK = 'inline-flex items-center gap-0.5 h-7 px-2.5 -mr-2 rounded-full text-xs font-semibold text-[#1677FF] dark:text-[#60A9FF] hover:bg-[#1677FF]/10 transition-[background-color] cursor-pointer whitespace-nowrap shrink-0';
  const SUBJECT_TONES = [
    'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/15 dark:text-[#60A9FF]',
    'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/15 dark:text-violet-300',
    'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300',
    'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300',
    'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300',
  ];
  const toneFor = (key: string) => {
    let h = 0;
    for (const ch of key || '-') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return SUBJECT_TONES[h % SUBJECT_TONES.length];
  };
  const fmtDate = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const AZ = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];
    return `${d.getDate()} ${AZ[d.getMonth()]}`;
  };

  const allTestsLabel = language === 'en' ? 'All tests' : language === 'ru' ? 'Все тесты' : 'Bütün testlər';

  return (
    <div className="max-w-7xl mx-auto w-full p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 select-none">
      {/* ================================================================== */}
      {/* SOL SÜTUN (8 sütun): Hero + Əsas Bölmələr + KPI + Son Testlər       */}
      {/* ================================================================== */}
      <div className="md:col-span-8 flex flex-col gap-5 min-w-0">
        {/* 1. HERO: salamlama + həftəlik aktivlik */}
        {(() => {
          const firstName = (user.full_name || '').trim().split(/\s+/)[0] || 'Müəllim';
          const vals = activity.days.map((d) => d.count);
          const max = Math.max(1, ...vals);
          const W = 280, H = 96, PX = 10, PY = 12;
          const pts = vals.map((v, i) => [PX + (i * (W - PX * 2)) / Math.max(1, vals.length - 1), H - PY - (v / max) * (H - PY * 2)] as [number, number]);
          // Yumşaq əyri (Catmull-Rom → Bézier)
          const path = pts.reduce((acc, p, i, arr) => {
            if (i === 0) return `M${p[0]},${p[1]}`;
            const p0 = arr[i - 2] || arr[i - 1], p1 = arr[i - 1], p3 = arr[i + 1] || p;
            const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6];
            const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
            return `${acc} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p[0]},${p[1]}`;
          }, '');
          const area = `${path} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;
          const delta = activity.thisWeek - activity.lastWeek;
          const peak = vals.indexOf(Math.max(...vals));
          const dayName = (d: Date) => ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'][(d.getDay() + 6) % 7];
          return (
            <section className="hero-surface p-6 sm:p-7">
              <div className="relative grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_250px] gap-6 items-center">
                <div className="min-w-0">
                  <p className="text-[13px] text-slate-500 dark:text-slate-400">
                    {todayStr}
                    {user.school && user.school.trim() !== '' ? ` · ${user.school}` : ''}
                  </p>
                  <h1 className="mt-2 text-[clamp(24px,2.4vw,32px)] leading-[1.15] tracking-tight text-slate-500 dark:text-slate-400 font-light">
                    {language === 'en' ? 'Hello, ' : language === 'ru' ? 'Здравствуйте, ' : 'Salam, '}
                    <b className="font-bold text-slate-900 dark:text-white">{firstName}!</b>
                    <br />
                    {language === 'en' ? (
                      <>What shall we <b className="font-bold text-slate-900 dark:text-white">prepare</b> today?</>
                    ) : language === 'ru' ? (
                      <>Что <b className="font-bold text-slate-900 dark:text-white">подготовим</b> сегодня?</>
                    ) : (
                      <>Bu gün nə <b className="font-bold text-slate-900 dark:text-white">hazırlayaq</b>?</>
                    )}
                  </h1>

                  <div className="mt-6 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('cat_test_engineering')}
                      className="inline-flex items-center gap-2 h-11 px-5 rounded-full brand-grad text-white text-sm font-semibold shadow-[0_12px_24px_-12px_rgba(62,123,250,0.9)] cursor-pointer active:scale-[.975] transition-transform duration-150"
                    >
                      {language === 'en' ? 'Create test' : language === 'ru' ? 'Создать тест' : 'Yeni test yarat'}
                      <ArrowRight className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('ai_test')}
                      className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/90 dark:bg-white/10 text-slate-800 dark:text-white text-sm font-semibold shadow-[0_8px_20px_-14px_rgba(15,23,42,0.35)] cursor-pointer hover:bg-white dark:hover:bg-white/15 active:scale-[.975] transition-[transform,background-color] duration-150"
                    >
                      <Sparkles className="size-4 text-[#3E7BFA] dark:text-[#8DB6FF]" />
                      {language === 'en' ? 'With AI' : language === 'ru' ? 'С ИИ' : 'AI ilə yarat'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('reels')}
                      className="inline-flex items-center gap-2 h-11 px-4 rounded-full text-slate-600 dark:text-slate-300 text-sm font-semibold cursor-pointer hover:bg-white/60 dark:hover:bg-white/5 transition-colors duration-150"
                    >
                      <CirclePlay className="size-4" /> Video
                    </button>
                  </div>
                </div>

                {/* Həftəlik aktivlik: yumşaq xətt qrafiki */}
                <div className="rounded-[22px] bg-white/85 dark:bg-white/5 backdrop-blur-xl border border-white dark:border-white/10 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Bu həftə</p>
                      <p className="mt-0.5 text-[28px] font-bold leading-none text-slate-900 dark:text-white tabular-nums">
                        {activity.thisWeek}
                        <span className="ml-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">cəhd</span>
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-xs font-semibold tabular-nums ${
                        delta > 0
                          ? 'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300'
                          : delta < 0
                            ? 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400'
                      }`}
                      title="Keçən həftə ilə müqayisə"
                    >
                      {delta > 0 ? <TrendingUp className="size-3.5" /> : delta < 0 ? <TrendingDown className="size-3.5" /> : null}
                      {delta > 0 ? '+' : ''}{delta}
                    </span>
                  </div>

                  <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full h-24 overflow-visible" role="img" aria-label={`Son 7 gündə ${activity.thisWeek} cəhd`}>
                    <defs>
                      <linearGradient id="actFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#5B8CFF" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#5B8CFF" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="actLine" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#EBA9C0" />
                        <stop offset="50%" stopColor="#5B8CFF" />
                        <stop offset="100%" stopColor="#3E7BFA" />
                      </linearGradient>
                    </defs>
                    <path d={area} fill="url(#actFill)" />
                    <path d={path} fill="none" stroke="url(#actLine)" strokeWidth="2.5" strokeLinecap="round" />
                    {pts.map((p, i) => (
                      <g key={i}>
                        <title>{`${dayName(activity.days[i].date)}: ${vals[i]} cəhd`}</title>
                        <circle cx={p[0]} cy={p[1]} r={i === peak && vals[i] > 0 ? 4.5 : 3} fill="#fff" stroke="#3E7BFA" strokeWidth="2" />
                      </g>
                    ))}
                  </svg>
                  <div className="mt-1 flex justify-between px-0.5">
                    {activity.days.map((d, i) => (
                      <span key={i} className={`text-[11px] ${i === 6 ? 'font-semibold text-slate-700 dark:text-slate-200' : 'text-slate-400'}`}>
                        {dayName(d.date)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {/* 2. ƏSAS BÖLMƏLƏR (YUXARIDA — RƏNGLİ PASTEL KARTLAR) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              {language === 'en' ? 'Core sections' : language === 'ru' ? 'Основные разделы' : 'Əsas bölmələr'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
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
                  className={`relative rounded-[20px] p-4 border text-left flex flex-col gap-3 min-h-[112px] transition-[transform,box-shadow] ${sec.surface} ${
                    sec.disabled
                      ? 'opacity-70 cursor-not-allowed'
                      : 'hover:-translate-y-0.5 active:scale-[.975] cursor-pointer group'
                  }`}
                >
                  <div className="flex flex-col gap-3 min-w-0">
                    <div
                      className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${sec.iconStyle}`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-slate-900 dark:text-white block leading-snug">
                        {sec.title}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-300 block mt-1 leading-snug line-clamp-2">{sec.desc}</span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1.5">
                        {sec.disabled && <Lock className="w-3 h-3 shrink-0" />}
                        <span className="truncate">{sec.sub}</span>
                      </span>
                    </div>
                  </div>

                  {!sec.disabled && (
                    <ArrowRight className="absolute top-4 right-4 w-4 h-4 text-slate-400 dark:text-slate-300 group-hover:translate-x-0.5 transition-transform" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. KPI KARTLARI */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {fullKpiCards.map((kpi) => {
            const KpiIcon = kpi.icon;
            return (
              <button
                key={kpi.target}
                type="button"
                onClick={() => onNavigate(kpi.target)}
                className={`${CARD} p-4 flex flex-col gap-3 text-left hover:border-[#1677FF]/40 active:scale-[.975] transition-[border-color,transform] cursor-pointer`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${kpi.iconStyle}`}>
                  <KpiIcon className="w-[18px] h-[18px]" />
                </div>
                <div>
                  <span className="text-2xl font-bold text-slate-900 dark:text-white block leading-none tabular-nums">{kpi.value}</span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mt-1.5">{kpi.label}</span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 block mt-0.5">{kpi.sub}</span>
                </div>
              </button>
            );
          })}
        </section>

        {/* DİQQƏT TƏLƏB EDİR */}
        {!loading && attention.length > 0 && (
          <section className={`${CARD} p-5 sm:p-6`}>
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-[#D97706] dark:text-amber-300" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Diqqət tələb edir</h2>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {attention.map((it) => {
                const Icon = it.icon;
                return (
                  <li key={it.key}>
                    <button
                      type="button"
                      onClick={it.action}
                      className="w-full h-full flex items-start gap-3 p-3 rounded-2xl text-left hover:bg-[#F3F7FD] dark:hover:bg-white/5 transition-[background-color] cursor-pointer"
                    >
                      <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${it.tone}`}>
                        <Icon className="w-[18px] h-[18px]" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">{it.title}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{it.sub}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* 4. SON TESTLƏRİM */}
        <section className={`${CARD} p-5 sm:p-6`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.recentTests}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tests.length > 0
                  ? `${tests.length} test · ${activeTests.length} aktiv`
                  : language === 'en' ? 'No tests yet' : 'Hələ test yoxdur'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => onNavigate('my_tests')} className={LINK}>
                <span>{allTestsLabel}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {tests.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#E6EFFA] dark:border-white/10 py-10 flex flex-col items-center text-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EAF3FF] dark:bg-[#1677FF]/15 text-[#1677FF] dark:text-[#60A9FF] grid place-items-center">
                <FileQuestion className="w-5 h-5" />
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.noTestsYet}</p>
              <button
                type="button"
                onClick={() => onNavigate('create_test')}
                className="h-9 px-4 rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-xs font-bold active:scale-[.975] transition-[background-color,transform] cursor-pointer"
              >
                {t.createInteractiveTitle}
              </button>
            </div>
          ) : (
            <ul className="mt-4 -mx-2">
              {tests.slice(0, 5).map((test) => {
                const attempts = test.completed_attempts || 0;
                const date = fmtDate((test as any).updated_at || (test as any).created_at);
                const published = test.status === 'published';
                return (
                  <li key={test.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      data-agent-item="test"
                      data-agent-title={test.title}
                      data-agent-meta={`${test.subject || ''}, ${test.total_questions} sual, ${test.duration_minutes} dəq, ${attempts} iştirakçı, ${published ? 'dərc olunub' : 'qaralama'}`}
                      onClick={() => onOpenTest(test.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onOpenTest(test.id);
                      }}
                      className="group flex items-center gap-3.5 px-2 py-3 rounded-2xl hover:bg-[#F3F7FD] dark:hover:bg-white/[0.04] transition-[background-color] cursor-pointer"
                    >
                      <div className={`w-11 h-11 rounded-2xl grid place-items-center shrink-0 text-sm font-bold ${toneFor(test.subject)}`}>
                        {(test.subject || test.title || '?').trim().charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] transition-[color]">
                            {test.title}
                          </h4>
                          {!published && (
                            <span className="shrink-0 px-1.5 h-5 grid place-items-center rounded-md bg-slate-100 dark:bg-white/10 text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                              Qaralama
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-x-3 gap-y-0.5 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                          <span className="truncate max-w-[160px]">{test.subject}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums"><FileQuestion className="w-3 h-3" />{test.total_questions} sual</span>
                          <span className="inline-flex items-center gap-1 tabular-nums"><Clock className="w-3 h-3" />{test.duration_minutes} dəq</span>
                          {date && <span className="hidden sm:inline tabular-nums">{date}</span>}
                        </div>
                      </div>

                      <div className="hidden sm:flex flex-col items-end shrink-0 w-[72px]">
                        <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{attempts}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">iştirakçı</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onShareTest(test);
                        }}
                        className="w-9 h-9 rounded-full grid place-items-center shrink-0 text-slate-500 dark:text-slate-400 hover:text-[#1677FF] dark:hover:text-[#60A9FF] hover:bg-white dark:hover:bg-white/10 active:scale-[.95] transition-[background-color,color,transform] cursor-pointer"
                        title={t.copyLink}
                        aria-label={`${test.title} — ${t.copyLink}`}
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 group-hover:translate-x-0.5 group-hover:text-[#1677FF] transition-[transform,color]" />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {tests.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('create_test')}
              className="mt-3 w-full h-10 rounded-full bg-[#F3F7FD] dark:bg-white/5 hover:bg-[#EAF3FF] dark:hover:bg-white/10 text-[#1677FF] dark:text-[#60A9FF] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[.985] transition-[background-color,transform] cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t.createInteractiveTitle}</span>
            </button>
          )}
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
          className={`${CARD} p-4 text-left flex items-center justify-between gap-3 hover:border-[#1677FF]/40 active:scale-[.985] transition-[border-color,transform] cursor-pointer group`}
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
        <section className={`${CARD} p-5 flex flex-col gap-3.5`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {language === 'en' ? 'Top students' : language === 'ru' ? 'Лучшие ученики' : '1-ci yerlər və liderlər'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className={LINK}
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
              // Real nəticə yoxdursa uydurma ad göstərmirik — "Hamısı" açanda boş jurnal çıxmasın
              if (sorted.length === 0) {
                return (
                  <div className="flex flex-col items-center text-center gap-1.5 py-6 px-3">
                    <Trophy className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {language === 'en' ? 'No results yet' : language === 'ru' ? 'Пока нет результатов' : 'Hələ nəticə yoxdur'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[30ch]">
                      {language === 'en'
                        ? 'Share a test with students; top scores will appear here.'
                        : language === 'ru'
                          ? 'Поделитесь тестом с учениками — лучшие результаты появятся здесь.'
                          : 'Testi şagirdlərlə paylaşın — ən yaxşı nəticələr burada görünəcək.'}
                    </p>
                  </div>
                );
              }
              const leaderboard = sorted.map((r, i) => ({
                id: r.id || `r-${i}`,
                name: [r.student_name, r.student_surname && r.student_surname !== '-' ? r.student_surname : ''].filter(Boolean).join(' ') || 'Şagird',
                subtitle: r.test_title || 'Sınaq testi',
                pct: Math.round(Number(r.percentage || 0)),
                scoreLabel: `${Math.round(Number(r.percentage || 0))}%`,
                pointsLabel: `${r.score || 0} bal`,
              }));

              return leaderboard.map((row, idx) => {
                const rowPal = getPerformancePalette(row.pct);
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
                    className={`px-2 py-2 rounded-2xl flex items-center justify-between gap-2.5 ${idx === 0 ? 'bg-amber-50/80 dark:bg-amber-500/10' : ''}`}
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
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${rowPal.badge}`}>
                        {row.scoreLabel}
                      </span>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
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
        {(() => {
          const avgPal = getPerformancePalette(Number(avgClassScore) || 0);
          return (
            <section className={`${CARD} p-5 flex flex-col gap-4`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t.kpiAverageScore}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('statistics')}
                  className={LINK}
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
                      className="text-slate-200/80 dark:text-white/10"
                    />
                    <circle
                      cx="44"
                      cy="44"
                      r={ringRadius}
                      fill="none"
                      stroke={avgPal.hex}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-base font-black tabular-nums ${avgPal.text}`}>
                      {avgClassScore}%
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {language === 'en' ? 'Avg' : language === 'ru' ? 'Средн.' : 'Orta'}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <span className={`inline-block mb-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${avgPal.badge}`}>
                    {avgPal.label}
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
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

            </section>
          );
        })()}

        {/* 2. SON İMTAHAN NƏTİCƏLƏRİ (Bal + düz/cəmi + Nəticələr və Jurnal düyməsi) */}
        <section className={`${CARD} p-5 flex flex-col gap-3.5`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BarChart2 className="w-4.5 h-4.5 text-[#22B55A] dark:text-emerald-400 shrink-0" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {t.recentSubmissions}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className={LINK}
            >
              <span>{language === 'en' ? 'All' : language === 'ru' ? 'Все' : 'Hamısı'}</span>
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
                const sessionPct = Number(
                  session.percentage ??
                    (session.total_questions
                      ? ((session.correct_count || 0) / session.total_questions) * 100
                      : session.score || 0)
                );
                const sPal = getPerformancePalette(sessionPct);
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
                    className="px-2 py-2 rounded-2xl hover:bg-[#F3F7FD] dark:hover:bg-white/[0.04] transition-[background-color] flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${sPal.iconBg}`}>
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
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-black border tabular-nums ${sPal.badge}`}>
                        {session.score || 0} Bal
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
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
            className="w-full h-10 rounded-full bg-[#F3F7FD] dark:bg-white/5 hover:bg-[#EAF3FF] dark:hover:bg-white/10 text-[#1677FF] dark:text-[#60A9FF] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[.985] transition-[background-color,transform] cursor-pointer"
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
