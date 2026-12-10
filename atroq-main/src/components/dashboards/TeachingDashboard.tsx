import React, { useEffect, useMemo, useState } from 'react';
import {
  GraduationCap,
  Users,
  BarChart3,
  TrendingUp,
  Award,
  ArrowRight,
  ChevronRight,
  PlusCircle,
  FileQuestion,
  Settings,
  Sparkles,
} from 'lucide-react';
import { User, Test, ClassItem, StudentItem, TestSession } from '../../types';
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

type LangKey = 'az' | 'en' | 'ru';

interface TeachingCopy {
  badge: string;
  heroTitle: string;
  heroSubtitle: string;
  classesPill: (n: number) => string;
  studentsPill: (n: number) => string;
  resultsPill: (n: number) => string;
  primaryCta: string;
  secondaryCta: string;
  modulesHeading: string;
  cards: {
    classes: {
      title: string;
      desc: string;
      metric: (clsCount: number, stdCount: number) => string;
      tags: string[];
      action: string;
    };
    results: {
      title: string;
      desc: string;
      metric: (resCount: number) => string;
      tags: string[];
      action: string;
    };
    statistics: {
      title: string;
      desc: string;
      metric: (avg: string) => string;
      tags: string[];
      action: string;
    };
  };
  myClassesTitle: string;
  myClassesSubtitle: string;
  viewAllClasses: string;
  gradeSuffix: (g: number) => string;
  studentCountLabel: (n: number) => string;
  emptyClassesTitle: string;
  emptyClassesDesc: string;
  emptyClassesBtn: string;
  quickLinksTitle: string;
  quickLinks: {
    createTest: string;
    myTests: string;
    settings: string;
  };
  ringTitle: string;
  ringSubtitle: string;
  avgLabel: string;
  distHigh: string;
  distMid: string;
  distLow: string;
  totalResultsLabel: (n: number) => string;
  leaderboardTitle: string;
  leaderboardSubtitle: string;
  allJournal: string;
  pointsUnit: string;
  emptyResultsTitle: string;
  emptyResultsDesc: string;
  discoverTitle: string;
  discoverDesc: string;
  discoverCta: string;
  untitledTest: string;
}

const COPY: Record<LangKey, TeachingCopy> = {
  az: {
    badge: 'Tədris və Məktəb',
    heroTitle: 'Siniflər, Şagirdlər və Akademik Jurnal',
    heroSubtitle:
      'Sinif siyahılarını idarə edin, şagird nəticələrini tək mərkəzdən izləyin və real vaxtda akademik dinamikanı ölçün.',
    classesPill: (n) => `${n} Sinif`,
    studentsPill: (n) => `${n} Şagird`,
    resultsPill: (n) => `${n} Nəticə`,
    primaryCta: 'Siniflər və Şagirdlər',
    secondaryCta: 'Nəticələr',
    modulesHeading: 'Əsas Tədris Modulları',
    cards: {
      classes: {
        title: 'Sinif və Şagirdlər',
        desc: 'Sinif bölmələri yaradın, şagird siyahılarını qruplaşdırın və hər sinfin tərkibini idarə edin.',
        metric: (c, s) => `${c} sinif • ${s} şagird`,
        tags: ['Siniflər', 'Şagird siyahısı', 'Qruplar'],
        action: 'Siniflərə keç',
      },
      results: {
        title: 'Nəticələr və Jurnal',
        desc: 'Qiymətləndirmə nəticələrinə, cavab kartlarına və detallı bal cədvəllərinə anında baxın.',
        metric: (r) => `${r} nəticə`,
        tags: ['Qiymət jurnalı', 'Cavab kartı', 'Excel / PDF'],
        action: 'Jurnalı aç',
      },
      statistics: {
        title: 'Akademik Statistika',
        desc: 'Siniflər və fənlər üzrə müvəffəqiyyət qrafiklərini, orta balları və inkişaf trendini izləyin.',
        metric: (avg) => `${avg}% orta`,
        tags: ['Analitika', 'Qrafiklər', 'Müqayisə'],
        action: 'Statistikaya bax',
      },
    },
    myClassesTitle: 'Siniflərim',
    myClassesSubtitle: 'Aktiv siniflər və şagird sıxlığı',
    viewAllClasses: 'Bütün siniflər',
    gradeSuffix: (g) => `${g}-ci sinif`,
    studentCountLabel: (n) => `${n} şagird`,
    emptyClassesTitle: 'Hələ sinif əlavə edilməyib',
    emptyClassesDesc: 'İlk sinfinizi yaradaraq şagirdləri əlavə edin və nəticələri qruplaşdırın.',
    emptyClassesBtn: 'Sinif yarat',
    quickLinksTitle: 'Asan Keçidlər',
    quickLinks: {
      createTest: 'Yeni Test Yarat',
      myTests: 'Mənim Testlərim',
      settings: 'Parametrlər',
    },
    ringTitle: 'Akademik Müvəffəqiyyət',
    ringSubtitle: 'Bütün nəticələr üzrə orta göstərici',
    avgLabel: 'Orta nəticə',
    distHigh: 'Yüksək (≥70%)',
    distMid: 'Orta (40–69%)',
    distLow: 'Zəif (<40%)',
    totalResultsLabel: (n) => `Cəmi ${n} qiymətləndirmə`,
    leaderboardTitle: 'Ən Yaxşı Nəticələr',
    leaderboardSubtitle: 'Şagirdlər üzrə son yüksək ballar',
    allJournal: 'Bütün Jurnal',
    pointsUnit: 'Bal',
    emptyResultsTitle: 'Hələ nəticə qeydə alınmayıb',
    emptyResultsDesc: 'Şagirdlər testləri tamamladıqca liderlik cədvəli burada görünəcək.',
    discoverTitle: 'Dərin Akademik Analitika',
    discoverDesc:
      'Suallar üzrə çətinlik dərəcəsini, mövzu boşluqlarını və sinif müqayisələrini vizual qrafiklərlə kəşf edin.',
    discoverCta: 'Statistikanı aç',
    untitledTest: 'Qiymətləndirmə testi',
  },
  en: {
    badge: 'Teaching & School',
    heroTitle: 'Classes, Students & Academic Gradebook',
    heroSubtitle:
      'Organize class rosters, monitor student submissions in one place, and track academic performance in real time.',
    classesPill: (n) => `${n} Classes`,
    studentsPill: (n) => `${n} Students`,
    resultsPill: (n) => `${n} Results`,
    primaryCta: 'Classes & Students',
    secondaryCta: 'Results',
    modulesHeading: 'Core Teaching Modules',
    cards: {
      classes: {
        title: 'Classes & Students',
        desc: 'Create class sections, organize student rosters, and manage group membership effortlessly.',
        metric: (c, s) => `${c} classes • ${s} students`,
        tags: ['Classes', 'Student roster', 'Groups'],
        action: 'Open classes',
      },
      results: {
        title: 'Results & Gradebook',
        desc: 'Inspect grading sheets, answer cards, and detailed student score reports anytime.',
        metric: (r) => `${r} results`,
        tags: ['Gradebook', 'Answer card', 'Excel / PDF'],
        action: 'Open gradebook',
      },
      statistics: {
        title: 'Academic Statistics',
        desc: 'Monitor pass rates, score averages, and class-by-class progress trends visually.',
        metric: (avg) => `${avg}% avg`,
        tags: ['Analytics', 'Charts', 'Comparison'],
        action: 'View analytics',
      },
    },
    myClassesTitle: 'My Classes',
    myClassesSubtitle: 'Active classes and student headcount',
    viewAllClasses: 'All classes',
    gradeSuffix: (g) => `Grade ${g}`,
    studentCountLabel: (n) => `${n} students`,
    emptyClassesTitle: 'No classes created yet',
    emptyClassesDesc: 'Create your first class to enroll students and organize test sessions.',
    emptyClassesBtn: 'Add a class',
    quickLinksTitle: 'Quick Links',
    quickLinks: {
      createTest: 'Create New Test',
      myTests: 'My Tests',
      settings: 'Settings',
    },
    ringTitle: 'Academic Achievement',
    ringSubtitle: 'Overall average across all results',
    avgLabel: 'Average score',
    distHigh: 'High (≥70%)',
    distMid: 'Mid (40–69%)',
    distLow: 'Needs focus (<40%)',
    totalResultsLabel: (n) => `${n} total submissions`,
    leaderboardTitle: 'Top Student Results',
    leaderboardSubtitle: 'Highest recorded student scores',
    allJournal: 'Full Gradebook',
    pointsUnit: 'Pts',
    emptyResultsTitle: 'No submissions yet',
    emptyResultsDesc: 'Student rankings will appear here once tests are completed.',
    discoverTitle: 'Deep Academic Analytics',
    discoverDesc:
      'Explore question-level accuracy, topic gaps, and class comparisons through interactive charts.',
    discoverCta: 'Open statistics',
    untitledTest: 'Assessment test',
  },
  ru: {
    badge: 'Обучение и школа',
    heroTitle: 'Классы, ученики и академический журнал',
    heroSubtitle:
      'Управляйте списками классов, отслеживайте результаты учеников в едином центре и оценивайте динамику успеваемости.',
    classesPill: (n) => `${n} Классов`,
    studentsPill: (n) => `${n} Учеников`,
    resultsPill: (n) => `${n} Результатов`,
    primaryCta: 'Классы и ученики',
    secondaryCta: 'Результаты',
    modulesHeading: 'Основные учебные модули',
    cards: {
      classes: {
        title: 'Классы и ученики',
        desc: 'Создавайте классы, формируйте списки учеников и управляйте составом учебных групп.',
        metric: (c, s) => `${c} кл. • ${s} уч.`,
        tags: ['Классы', 'Список учеников', 'Группы'],
        action: 'Открыть классы',
      },
      results: {
        title: 'Результаты и журнал',
        desc: 'Просматривайте ведомости оценок, бланки ответов и детальные баллы учеников.',
        metric: (r) => `${r} рез.`,
        tags: ['Журнал оценок', 'Бланк ответов', 'Excel / PDF'],
        action: 'Открыть журнал',
      },
      statistics: {
        title: 'Академическая статистика',
        desc: 'Анализируйте графики успеваемости, средние баллы и сравнительную динамику по классам.',
        metric: (avg) => `${avg}% средн.`,
        tags: ['Аналитика', 'Графики', 'Сравнение'],
        action: 'К статистике',
      },
    },
    myClassesTitle: 'Мои классы',
    myClassesSubtitle: 'Активные классы и количество учеников',
    viewAllClasses: 'Все классы',
    gradeSuffix: (g) => `${g}-й класс`,
    studentCountLabel: (n) => `${n} уч.`,
    emptyClassesTitle: 'Классы ещё не добавлены',
    emptyClassesDesc: 'Создайте первый класс, чтобы добавить учеников и группировать результаты.',
    emptyClassesBtn: 'Создать класс',
    quickLinksTitle: 'Быстрые переходы',
    quickLinks: {
      createTest: 'Создать тест',
      myTests: 'Мои тесты',
      settings: 'Настройки',
    },
    ringTitle: 'Успеваемость',
    ringSubtitle: 'Средний показатель по всем результатам',
    avgLabel: 'Средний балл',
    distHigh: 'Высокий (≥70%)',
    distMid: 'Средний (40–69%)',
    distLow: 'Низкий (<40%)',
    totalResultsLabel: (n) => `Всего ${n} работ`,
    leaderboardTitle: 'Лучшие результаты',
    leaderboardSubtitle: 'Наивысшие баллы учеников',
    allJournal: 'Весь журнал',
    pointsUnit: 'Баллов',
    emptyResultsTitle: 'Результатов пока нет',
    emptyResultsDesc: 'Рейтинг появится здесь после завершения тестов учениками.',
    discoverTitle: 'Глубокая аналитика',
    discoverDesc:
      'Изучайте сложность заданий, пробелы по темам и сравнение классов на наглядных графиках.',
    discoverCta: 'Открыть статистику',
    untitledTest: 'Оценочный тест',
  },
};

function getInitials(firstName?: string, lastName?: string): string {
  const f = (firstName || '').trim().charAt(0).toUpperCase();
  const l = (lastName || '').trim().charAt(0).toUpperCase();
  return f + l || 'Ş';
}

function getRankBadgeClass(rank: number): string {
  if (rank === 1) {
    return 'bg-[#FFF6E5] text-amber-700 border-amber-300/70 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30';
  }
  if (rank === 2) {
    return 'bg-slate-500/12 text-slate-700 border-slate-300/60 dark:bg-white/[0.08] dark:text-slate-200 dark:border-white/15';
  }
  if (rank === 3) {
    return 'bg-[#FFF0EC] text-rose-700 border-rose-300/60 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/30';
  }
  return 'bg-slate-500/[0.07] text-slate-600 border-slate-300/40 dark:bg-white/[0.04] dark:text-slate-400 dark:border-white/10';
}

export const TeachingDashboard: React.FC<CategoryDashboardProps> = ({
  user,
  onSelectTab,
  onViewResults,
}) => {
  const { language } = useThemeLanguage();
  const lang: LangKey = language === 'en' || language === 'ru' ? language : 'az';
  const copy = COPY[lang];

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [results, setResults] = useState<TestSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      api.getClasses(),
      api.getStudents(),
      api.getResults({ teacher_id: user.id }),
    ])
      .then(([clsData, stdData, resData]) => {
        if (cancelled) return;
        setClasses(Array.isArray(clsData) ? clsData : []);
        setStudents(Array.isArray(stdData) ? stdData : []);
        setResults(Array.isArray(resData) ? resData : []);
      })
      .catch(() => {
        if (cancelled) return;
        setClasses([]);
        setStudents([]);
        setResults([]);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const metrics = useMemo(() => {
    const classCount = classes.length;
    const studentCount = students.length;
    const resultsCount = results.length;

    const avgScoreNum =
      resultsCount > 0
        ? Math.min(
            100,
            Math.max(0, results.reduce((a, r) => a + r.percentage, 0) / resultsCount)
          )
        : 0;

    let highCount = 0;
    let midCount = 0;
    let lowCount = 0;

    for (const r of results) {
      if (r.percentage >= 70) {
        highCount += 1;
      } else if (r.percentage >= 40) {
        midCount += 1;
      } else {
        lowCount += 1;
      }
    }

    const classStudentCountMap = new Map<string, number>();
    for (const cls of classes) {
      const count =
        students.filter((s) => s.class_id === cls.id).length || cls.student_count || 0;
      classStudentCountMap.set(cls.id, count);
    }

    return {
      classCount,
      studentCount,
      resultsCount,
      avgScoreNum,
      highCount,
      midCount,
      lowCount,
      classStudentCountMap,
    };
  }, [classes, students, results]);

  const topResults = useMemo(() => {
    return [...results]
      .sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        return b.score - a.score;
      })
      .slice(0, 5);
  }, [results]);

  const previewClasses = useMemo(() => classes.slice(0, 4), [classes]);

  // SVG Ring calculation
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (metrics.avgScoreNum / 100) * ringCircumference;

  const totalForBars = Math.max(metrics.resultsCount, 1);
  const highPct = Math.round((metrics.highCount / totalForBars) * 100);
  const midPct = Math.round((metrics.midCount / totalForBars) * 100);
  const lowPct = Math.round((metrics.lowCount / totalForBars) * 100);

  const launchCards = [
    {
      id: 'classes',
      icon: GraduationCap,
      title: copy.cards.classes.title,
      desc: copy.cards.classes.desc,
      metric: copy.cards.classes.metric(metrics.classCount, metrics.studentCount),
      tags: copy.cards.classes.tags,
      action: copy.cards.classes.action,
      stripe: 'from-sky-500 to-cyan-400',
      iconWrap: 'bg-[#E9F3FF] text-[#1677FF] border-[#CFE3FC] dark:bg-[#172847] dark:text-[#60A9FF] dark:border-[#60A9FF]/25',
      metricBadge: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
      arrowHover: 'group-hover:bg-[#1677FF] group-hover:text-white',
      ctaText: 'text-[#1677FF] dark:text-[#60A9FF]',
    },
    {
      id: 'results',
      icon: BarChart3,
      title: copy.cards.results.title,
      desc: copy.cards.results.desc,
      metric: copy.cards.results.metric(metrics.resultsCount),
      tags: copy.cards.results.tags,
      action: copy.cards.results.action,
      stripe: 'from-emerald-500 to-teal-400',
      iconWrap: 'bg-[#EBFBF0] text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/12 dark:text-emerald-300 dark:border-emerald-400/25',
      metricBadge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
      arrowHover: 'group-hover:bg-emerald-600 group-hover:text-white',
      ctaText: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'statistics',
      icon: TrendingUp,
      title: copy.cards.statistics.title,
      desc: copy.cards.statistics.desc,
      metric: copy.cards.statistics.metric(metrics.avgScoreNum.toFixed(1)),
      tags: copy.cards.statistics.tags,
      action: copy.cards.statistics.action,
      stripe: 'from-violet-600 to-indigo-500',
      iconWrap: 'bg-[#F2EEFF] text-violet-600 border-violet-200/80 dark:bg-violet-500/12 dark:text-violet-300 dark:border-violet-400/25',
      metricBadge: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
      arrowHover: 'group-hover:bg-violet-600 group-hover:text-white',
      ctaText: 'text-violet-600 dark:text-violet-400',
    },
  ];

  const classTilePastels = [
    'bg-[#E9F3FF] border-[#CFE3FC] text-[#1677FF] dark:bg-[#172847] dark:border-[#60A9FF]/25 dark:text-[#60A9FF]',
    'bg-[#F2EEFF] border-violet-200/80 text-violet-600 dark:bg-violet-500/12 dark:border-violet-400/25 dark:text-violet-300',
    'bg-[#EBFBF0] border-emerald-200/80 text-emerald-600 dark:bg-emerald-500/12 dark:border-emerald-400/25 dark:text-emerald-300',
    'bg-[#FFF6E5] border-amber-200/80 text-amber-600 dark:bg-amber-500/10 dark:border-amber-400/25 dark:text-amber-300',
  ];

  return (
    <div className="max-w-7xl mx-auto w-full p-4 sm:p-6 grid grid-cols-1 2xl:grid-cols-12 gap-5 select-none">
      {/* LEFT COLUMN */}
      <div className="2xl:col-span-8 flex flex-col gap-5 min-w-0">
        {/* 1. Soft-Mint / Sky Hero Banner */}
        <section className="hero-surface p-6 sm:p-7">

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-white/80 dark:bg-white/[0.08] text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                <Sparkles className="w-3.5 h-3.5" />
                {copy.badge}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/80 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 border border-white/80 dark:border-white/10">
                  <GraduationCap className="w-3.5 h-3.5 text-[#1677FF] dark:text-[#60A9FF]" />
                  {copy.classesPill(metrics.classCount)}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/80 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 border border-white/80 dark:border-white/10">
                  <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {copy.studentsPill(metrics.studentCount)}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/80 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 border border-white/80 dark:border-white/10">
                  <BarChart3 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  {copy.resultsPill(metrics.resultsCount)}
                </span>
              </div>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {copy.heroTitle}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 max-w-2xl leading-relaxed">
                {copy.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectTab('classes')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-[#1677FF] hover:bg-[#0D65E8] text-white shadow-md shadow-[#1677FF]/25 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
              >
                <span>{copy.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('results')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-white/85 hover:bg-white dark:bg-white/[0.08] dark:hover:bg-white/[0.14] text-slate-800 dark:text-white border border-slate-300/50 dark:border-white/15 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{copy.secondaryCta}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 2. 3 Featured Sub-Category Launch Cards */}
        <section aria-label={copy.modulesHeading} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {launchCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectTab(card.id)}
                className="atroq-card atroq-card-hover group relative text-left rounded-[24px] overflow-hidden flex flex-col justify-between p-0 cursor-pointer"
              >

                <div className="p-5 flex flex-col justify-between flex-1 gap-4 w-full">
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${card.iconWrap}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${card.metricBadge}`}
                      >
                        {loading ? '...' : card.metric}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-[16px] font-extrabold text-slate-900 dark:text-white group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] transition-colors">
                        {card.title}
                      </h2>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300/85 leading-relaxed">
                        {card.desc}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {card.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-500/[0.06] dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-300/40 dark:border-white/[0.08]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between w-full">
                    <span className={`text-xs font-bold ${card.ctaText}`}>{card.action}</span>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center bg-slate-500/[0.08] dark:bg-white/[0.07] ${card.ctaText} ${card.arrowHover} transition-[transform,background-color,border-color,box-shadow,color]`}
                    >
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* 3. Siniflərim (Quick Class Overview) + Asan Keçidlər */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#E9F3FF] border border-[#CFE3FC] dark:bg-[#172847] dark:border-[#60A9FF]/25 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 text-[#1677FF] dark:text-[#60A9FF]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold text-slate-900 dark:text-white truncate">
                  {copy.myClassesTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {copy.myClassesSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('classes')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline shrink-0 cursor-pointer"
            >
              <span>{copy.viewAllClasses}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="h-18 rounded-2xl bg-slate-500/[0.06] dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : previewClasses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {previewClasses.map((cls, idx) => {
                const count = metrics.classStudentCountMap.get(cls.id) ?? 0;
                const tileTone = classTilePastels[idx % classTilePastels.length];
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => onSelectTab('classes')}
                    className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-500/[0.05] hover:bg-[#E9F3FF]/70 dark:bg-white/[0.04] dark:hover:bg-[#172847] border border-slate-200/70 dark:border-white/[0.08] hover:border-[#CFE3FC] dark:hover:border-[#60A9FF]/30 transition-[transform,background-color,border-color,box-shadow,color] text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center font-extrabold text-xs shrink-0 ${tileTone}`}
                      >
                        {cls.grade || '•'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] transition-colors">
                          {cls.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {copy.gradeSuffix(cls.grade)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10">
                        <Users className="w-3 h-3 text-[#1677FF] dark:text-[#60A9FF]" />
                        {copy.studentCountLabel(count)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] transition-colors" />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl p-5 bg-slate-500/[0.05] dark:bg-white/[0.04] border border-dashed border-slate-300/60 dark:border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  {copy.emptyClassesTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {copy.emptyClassesDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('classes')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#1677FF] hover:bg-[#0D65E8] text-white shrink-0 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{copy.emptyClassesBtn}</span>
              </button>
            </div>
          )}
        </section>

        {/* Asan Keçidlər Strip */}
        <section aria-label={copy.quickLinksTitle} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('cat_test_engineering')}
            className="group flex items-center justify-between gap-3 p-4 rounded-[22px] bg-[#F2EEFF] dark:bg-violet-500/12 border border-violet-200/70 dark:border-violet-400/20 hover:border-violet-400/60 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 flex items-center justify-center text-violet-600 dark:text-violet-300 shrink-0">
                <PlusCircle className="w-5 h-5" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate">
                {copy.quickLinks.createTest}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-violet-600 dark:text-violet-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('my_tests')}
            className="group flex items-center justify-between gap-3 p-4 rounded-[22px] bg-[#EBFBF0] dark:bg-emerald-500/12 border border-emerald-200/70 dark:border-emerald-400/20 hover:border-emerald-400/60 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0">
                <FileQuestion className="w-5 h-5" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate">
                {copy.quickLinks.myTests}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-600 dark:text-emerald-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className="group flex items-center justify-between gap-3 p-4 rounded-[22px] bg-[#FFF6E5] dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-400/20 hover:border-amber-400/60 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 flex items-center justify-center text-amber-600 dark:text-amber-300 shrink-0">
                <Settings className="w-5 h-5" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white truncate">
                {copy.quickLinks.settings}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-600 dark:text-amber-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </section>
      </div>

      {/* RIGHT COLUMN */}
      <div className="2xl:col-span-4 grid grid-cols-1 md:grid-cols-2 2xl:flex 2xl:flex-col gap-5 min-w-0 items-start">
        {/* 1. Akademik Müvəffəqiyyət Halqası Card */}
        {(() => {
          const ringPal = getPerformancePalette(metrics.avgScoreNum);
          return (
            <section className={`rounded-[26px] border p-5 flex flex-col gap-4 shadow-xs ${ringPal.card}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-extrabold text-slate-900 dark:text-white">
                    {copy.ringTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {copy.ringSubtitle}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${ringPal.badge}`}>
                  {copy.totalResultsLabel(metrics.resultsCount)}
                </span>
              </div>

              <div className="flex items-center gap-5 py-1">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                    <circle
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      fill="none"
                      strokeWidth="10"
                      className="stroke-slate-200/80 dark:stroke-white/10"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={ringRadius}
                      fill="none"
                      stroke={ringPal.hex}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[transform,background-color,border-color,box-shadow,color] duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className={`text-lg font-extrabold leading-none tabular-nums ${ringPal.text}`}>
                      {metrics.avgScoreNum.toFixed(1)}%
                    </span>
                    <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                      {ringPal.label}
                    </span>
                  </div>
                </div>

                <div className="flex-1 flex flex-col gap-3 min-w-0">
                  {/* High >= 70% */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {copy.distHigh}
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {metrics.highCount}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-emerald-500/10 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-[transform,background-color,border-color,box-shadow,color] duration-500"
                        style={{ width: `${metrics.resultsCount > 0 ? highPct : 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Mid 40-69% */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {copy.distMid}
                      </span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {metrics.midCount}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-amber-500/10 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-[transform,background-color,border-color,box-shadow,color] duration-500"
                        style={{ width: `${metrics.resultsCount > 0 ? midPct : 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Low < 40% */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {copy.distLow}
                      </span>
                      <span className="font-bold text-rose-600 dark:text-rose-400">
                        {metrics.lowCount}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-rose-500/10 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-red-500 transition-[transform,background-color,border-color,box-shadow,color] duration-500"
                        style={{ width: `${metrics.resultsCount > 0 ? lowPct : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {/* 2. Son / Ən Yaxşı Şagird Nəticələri (Leaderboard Card) */}
        <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#FFF6E5] border border-amber-200/80 dark:bg-amber-500/10 dark:border-amber-400/25 flex items-center justify-center shrink-0">
                <Award className="w-4.5 h-4.5 text-amber-600 dark:text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold text-slate-900 dark:text-white truncate">
                  {copy.leaderboardTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {copy.leaderboardSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('results')}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline shrink-0 cursor-pointer"
            >
              <span>{copy.allJournal}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col gap-2.5">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-13 rounded-2xl bg-slate-500/[0.06] dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : topResults.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {topResults.map((session, idx) => {
                const rank = idx + 1;
                const fullName = `${session.student_name} ${session.student_surname}`.trim();
                const initials = getInitials(session.student_name, session.student_surname);
                const subtitle =
                  session.test_title || session.subject || session.class_name || copy.untitledTest;

                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() =>
                      onViewResults && session.test_id
                        ? onViewResults(session.test_id)
                        : onSelectTab('results')
                    }
                    className="group flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-500/[0.05] hover:bg-[#E9F3FF]/70 dark:bg-white/[0.04] dark:hover:bg-[#172847] border border-transparent hover:border-[#CFE3FC] dark:hover:border-[#60A9FF]/25 transition-[transform,background-color,border-color,box-shadow,color] text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] font-extrabold shrink-0 ${getRankBadgeClass(
                          rank
                        )}`}
                      >
                        {rank}
                      </span>

                      <div className="w-8 h-8 rounded-full bg-[#E9F3FF] dark:bg-[#172847] text-[#1677FF] dark:text-[#60A9FF] border border-[#CFE3FC] dark:border-[#60A9FF]/25 flex items-center justify-center text-xs font-extrabold shrink-0">
                        {initials}
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] transition-colors">
                          {fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {session.score} {copy.pointsUnit}
                      </div>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10.5px] font-bold border tabular-nums ${getPerformancePalette(Number(session.percentage || 0)).badge}`}>
                        {Math.round(session.percentage)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl p-4 bg-slate-500/[0.05] dark:bg-white/[0.04] text-center">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {copy.emptyResultsTitle}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {copy.emptyResultsDesc}
              </p>
            </div>
          )}
        </section>

        {/* 3. Soft-Blue Analitika Kəşf Kartı */}
        <section className="rounded-[26px] p-5 bg-[#E9F3FF] dark:bg-[#172847] border border-[#CFE3FC] dark:border-[#60A9FF]/25 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="w-10 h-10 rounded-2xl bg-white/90 dark:bg-white/10 flex items-center justify-center text-[#1677FF] dark:text-[#60A9FF]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <Sparkles className="w-4.5 h-4.5 text-[#1677FF]/70 dark:text-[#60A9FF]/70" />
          </div>

          <div>
            <h2 className="text-[15px] font-extrabold text-slate-900 dark:text-white">
              {copy.discoverTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300/90 mt-1 leading-relaxed">
              {copy.discoverDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('statistics')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-[#1677FF] hover:bg-[#0D65E8] text-white shadow-sm shadow-[#1677FF]/20 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
          >
            <span>{copy.discoverCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>
    </div>
  );
};

export default TeachingDashboard;
