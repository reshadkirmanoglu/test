// src/pages/ResultsPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { User, TestSession } from '../types';
import { api } from '../lib/api';
import { getDefaultAvatarForRole } from '../lib/avatarUtils';
import { exportResultsToExcel, formatDuration } from '../lib/export-utils';
import { MultiSubjectResultsTable } from '../components/MultiSubjectResultsTable';
import { calculateMultiSubjectStats } from '../lib/multiSubjectAnalytics';
import { MathRenderer } from '../components/MathRenderer';
import { StudentAnalyticsDashboard } from '../components/StudentAnalyticsDashboard';
import {
  FileSpreadsheet,
  Printer,
  Search,
  X,
  ArrowUpDown,
  BarChart3,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Award,
  Users,
  CheckCircle2,
  XCircle,
  ChevronDown,
  Clock
} from 'lucide-react';

interface ResultsPageProps {
  user: User;
  initialTestId?: string | null;
}

type SortField =
  | 'completed_at'
  | 'student_name'
  | 'student_surname'
  | 'correct_count'
  | 'incorrect_count'
  | 'score'
  | 'percentage'
  | 'duration_seconds';

export const ResultsPage: React.FC<ResultsPageProps> = ({ user, initialTestId }) => {
  const [viewMode, setViewMode] = useState<'journal' | 'analytics'>('journal');
  const [results, setResults] = useState<TestSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [selectedTestFilter, setSelectedTestFilter] = useState<string>('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');

  // Sorting & Pagination
  const [sortField, setSortField] = useState<SortField>('completed_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;

  // Student Detailed Inspection Modal
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionDetail, setSessionDetail] = useState<any | null>(null);

  // Per-Student Personal Dashboard Modal (Teacher side)
  const [selectedStudentProfile, setSelectedStudentProfile] = useState<{
    name: string;
    className?: string;
    utisCode?: string;
  } | null>(null);

  const selectedStudentSessions = useMemo(() => {
    if (!selectedStudentProfile) return [];
    const targetName = selectedStudentProfile.name.trim().toLowerCase();
    const targetUtis = (selectedStudentProfile.utisCode || '').trim().toLowerCase();
    return results.filter((r) => {
      if (targetUtis && String(r.utis_code || '').trim().toLowerCase() === targetUtis) {
        return true;
      }
      const full = `${r.student_name || ''} ${r.student_surname || ''}`.trim().toLowerCase();
      return full === targetName;
    });
  }, [selectedStudentProfile, results]);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // Exam-wide Analytics
  const [analyticsTestId, setAnalyticsTestId] = useState<string>('');
  const [examAnalytics, setExamAnalytics] = useState<any | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(false);

  useEffect(() => {
    async function loadResults() {
      try {
        setLoading(true);
        // Şagird üçün server öz nəticələrini qaytarır; müəllim üçün öz testlərinin nəticələri
        const data = await api.getResults({
          teacher_id: user.role === 'student' ? undefined : user.id,
          mine: user.role === 'student',
          test_id: initialTestId || undefined
        });
        setResults(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadResults();
  }, [user.id, initialTestId]);

  // Unique Filter Options from Real Data
  const availableTests = useMemo(() => {
    const map = new Map<string, string>();
    results.forEach((r) => {
      if (r.test_id && r.test_title) map.set(r.test_id, r.test_title);
    });
    return Array.from(map.entries())
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title, 'az'));
  }, [results]);

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    results.forEach((r) => {
      if (r.class_name) set.add(r.class_name);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'az'));
  }, [results]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    results.forEach((r: any) => {
      if (r.subject) set.add(r.subject);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'az'));
  }, [results]);

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    results.forEach((r: any) => {
      const label = r.exam_model || r.test_type;
      if (label) set.add(label);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'az'));
  }, [results]);

  // Auto-select exam for analytics
  useEffect(() => {
    if (selectedTestFilter !== 'all') {
      setAnalyticsTestId(selectedTestFilter);
    } else if (!analyticsTestId && availableTests.length > 0) {
      setAnalyticsTestId(availableTests[0].id);
    }
  }, [selectedTestFilter, availableTests, analyticsTestId]);

  useEffect(() => {
    if (viewMode !== 'analytics' || !analyticsTestId) return;
    async function loadAnalytics() {
      try {
        setLoadingAnalytics(true);
        const data = await api.getTestAnalytics(analyticsTestId);
        setExamAnalytics(data);
      } catch (err) {
        console.error(err);
        setExamAnalytics(null);
      } finally {
        setLoadingAnalytics(false);
      }
    }
    loadAnalytics();
  }, [viewMode, analyticsTestId]);

  // Filter + Sort
  const filteredAndSortedResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = results.filter((r: any) => {
      const fullName = `${r.student_name || ''} ${r.student_surname || ''}`.toLowerCase();
      const utis = (r.utis_code || '').toLowerCase();
      const matchesSearch = !q || fullName.includes(q) || utis.includes(q);
      const matchesClass = selectedClassFilter === 'all' || r.class_name === selectedClassFilter;
      const matchesSubject = selectedSubjectFilter === 'all' || r.subject === selectedSubjectFilter;
      const matchesTest = selectedTestFilter === 'all' || r.test_id === selectedTestFilter;
      const matchesType =
        selectedTypeFilter === 'all' || (r.exam_model || r.test_type) === selectedTypeFilter;
      const matchesDate =
        !selectedDateFilter ||
        (r.completed_at && String(r.completed_at).slice(0, 10) === selectedDateFilter);

      return (
        matchesSearch &&
        matchesClass &&
        matchesSubject &&
        matchesTest &&
        matchesType &&
        matchesDate
      );
    });

    return [...filtered].sort((a: any, b: any) => {
      const valA = a[sortField] ?? '';
      const valB = b[sortField] ?? '';
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB), 'az');
      }
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [
    results,
    searchQuery,
    selectedClassFilter,
    selectedSubjectFilter,
    selectedTestFilter,
    selectedTypeFilter,
    selectedDateFilter,
    sortField,
    sortOrder
  ]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedClassFilter,
    selectedSubjectFilter,
    selectedTestFilter,
    selectedTypeFilter,
    selectedDateFilter
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedResults.length / pageSize));
  const paginatedResults = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedResults.slice(start, start + pageSize);
  }, [filteredAndSortedResults, currentPage]);

  // Live Statistics from Filtered Results
  const overallMetrics = useMemo(() => {
    const participantCount = filteredAndSortedResults.length;
    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalScore = 0;
    let totalPercentage = 0;

    for (const r of filteredAndSortedResults) {
      totalCorrect += Number(r.correct_count) || 0;
      totalIncorrect += Number(r.incorrect_count) || 0;
      totalScore += Number(r.score) || 0;
      totalPercentage += Number(r.percentage) || 0;
    }

    const avgScore = participantCount > 0 ? Math.round((totalScore / participantCount) * 10) / 10 : 0;
    const avgPercentage =
      participantCount > 0 ? Math.round((totalPercentage / participantCount) * 10) / 10 : 0;

    return {
      participantCount,
      totalCorrect,
      totalIncorrect,
      avgScore,
      avgPercentage
    };
  }, [filteredAndSortedResults]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedClassFilter !== 'all' ||
    selectedSubjectFilter !== 'all' ||
    selectedTestFilter !== 'all' ||
    selectedTypeFilter !== 'all' ||
    selectedDateFilter !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedClassFilter('all');
    setSelectedSubjectFilter('all');
    setSelectedTestFilter('all');
    setSelectedTypeFilter('all');
    setSelectedDateFilter('');
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'student_name' || field === 'student_surname' ? 'asc' : 'desc');
    }
  };

  const handleOpenDetail = async (sessionId: string) => {
    try {
      setSelectedSessionId(sessionId);
      setLoadingDetail(true);
      const data = await api.getExamSessionDetails(sessionId);
      setSessionDetail(data);
    } catch {
      alert('Cavab təfərrüatları yüklənmədi');
      setSelectedSessionId(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleExportExcel = () => {
    if (filteredAndSortedResults.length === 0) {
      alert('İxrac etmək üçün heç bir nəticə yoxdur');
      return;
    }
    const selectedTitle =
      selectedTestFilter !== 'all'
        ? availableTests.find((t) => t.id === selectedTestFilter)?.title
        : 'BILORA_Elektron_Jurnal';
    exportResultsToExcel(filteredAndSortedResults, selectedTitle || 'Nəticələr');
  };

  const CARD = 'bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.14)]';
  const CTRL = 'h-10 rounded-full bg-[#F3F7FD] dark:bg-[#0D1526] border border-transparent focus:border-[#1677FF] focus:bg-white dark:focus:bg-[#0D1526] outline-none text-[13px] font-medium text-slate-700 dark:text-slate-200 transition-[border-color,background-color]';
  const tone = (pct: number) =>
    pct >= 80
      ? { badge: 'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300', bar: 'bg-[#22C55E]' }
      : pct >= 50
        ? { badge: 'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/15 dark:text-[#60A9FF]', bar: 'bg-[#1677FF] dark:bg-[#60A9FF]' }
        : pct >= 30
          ? { badge: 'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300', bar: 'bg-[#F59E0B]' }
          : { badge: 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300', bar: 'bg-[#F43F5E]' };
  const AV_TONES = [
    'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/20 dark:text-[#60A9FF]',
    'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/20 dark:text-violet-300',
    'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300',
    'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/20 dark:text-amber-300',
    'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/20 dark:text-rose-300',
  ];
  const avTone = (k: string) => {
    let h = 0;
    for (const ch of k || '-') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return AV_TONES[h % AV_TONES.length];
  };
  const SortBtn: React.FC<{ field: SortField; children: React.ReactNode; align?: string }> = ({ field, children, align = '' }) => (
    <button
      type="button"
      onClick={() => toggleSort(field)}
      className={`inline-flex items-center gap-1 hover:text-[#1677FF] cursor-pointer ${align} ${sortField === field ? 'text-[#1677FF] dark:text-[#60A9FF]' : ''}`}
    >
      {children}
      <ArrowUpDown className="w-3 h-3 opacity-60" />
    </button>
  );
  const avgPct = Number(overallMetrics.avgPercentage) || 0;

  const STATS = [
    { label: 'İştirakçı', value: overallMetrics.participantCount, icon: Users, chip: 'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/15 dark:text-[#60A9FF]' },
    { label: 'Düzgün', value: overallMetrics.totalCorrect, icon: CheckCircle2, chip: 'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300' },
    { label: 'Səhv', value: overallMetrics.totalIncorrect, icon: XCircle, chip: 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300' },
    { label: 'Orta bal', value: overallMetrics.avgScore, icon: Award, chip: 'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300' },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full flex flex-col gap-4">
      {/* Başlıq */}
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <h1 className="sr-only">Nəticələr və jurnal</h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className={`${CARD} flex items-center p-1 rounded-full`} role="tablist">
            {([
              { id: 'journal', label: 'Jurnal', icon: BookOpenCheck },
              { id: 'analytics', label: 'İmtahan təhlili', icon: BarChart3 },
            ] as const).map((t) => {
              const Icon = t.icon;
              const on = viewMode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setViewMode(t.id)}
                  className={`h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-[background-color,color] ${
                    on ? 'bg-[#1677FF] text-white dark:bg-[#60A9FF] dark:text-[#0D1526]' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className={`${CARD} h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#22C55E]/50 active:scale-[.975] transition-[border-color,transform] cursor-pointer`}
          >
            <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={`${CARD} h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#1677FF]/40 active:scale-[.975] transition-[border-color,transform] cursor-pointer`}
          >
            <Printer className="w-4 h-4 text-slate-500" />
            Çap et
          </button>
        </div>
      </div>

      {/* Göstəricilər (yalnız jurnal: bütün nəticələr üzrə) */}
      {viewMode === 'journal' && (
      <div className="no-print grid grid-cols-2 lg:grid-cols-5 gap-3">
        {STATS.map((st) => {
          const Icon = st.icon;
          return (
            <div key={st.label} className={`${CARD} rounded-[20px] p-4 flex items-center gap-3`}>
              <span className={`w-10 h-10 rounded-2xl grid place-items-center shrink-0 ${st.chip}`}>
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums leading-none">{st.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{st.label}</p>
              </div>
            </div>
          );
        })}
        <div className={`${CARD} col-span-2 lg:col-span-1 rounded-[20px] p-4`}>
          <div className="flex items-baseline justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Orta faiz</p>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums leading-none">{overallMetrics.avgPercentage}%</p>
          <div className="mt-3 h-1.5 rounded-full bg-[#E6EFFA] dark:bg-white/10 overflow-hidden">
            <div className={`h-full rounded-full ${tone(avgPct).bar}`} style={{ width: `${Math.min(100, Math.max(0, avgPct))}%` }} />
          </div>
        </div>
      </div>
      )}

      {/* ============================================================== */}
      {/* VIEW 1: ELECTRONIC JOURNAL                                     */}
      {/* ============================================================== */}
      {viewMode === 'journal' && (
        <>
          {/* Axtarış və filtrlər */}
          <div className={`no-print ${CARD} rounded-[20px] p-3 flex flex-wrap items-center gap-2`}>
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ad, soyad və ya UTİS kodu"
                aria-label="Şagird axtar"
                className={`${CTRL} w-full pl-10 pr-4 placeholder:text-slate-400`}
              />
            </div>

            {([
              { value: selectedClassFilter, set: setSelectedClassFilter, all: 'Bütün siniflər', opts: availableClasses.map((c) => ({ v: c, l: c })) },
              { value: selectedSubjectFilter, set: setSelectedSubjectFilter, all: 'Bütün fənlər', opts: availableSubjects.map((x) => ({ v: x, l: x })) },
              { value: selectedTestFilter, set: setSelectedTestFilter, all: 'Bütün imtahanlar', opts: availableTests.map((t) => ({ v: t.id, l: t.title })) },
              { value: selectedTypeFilter, set: setSelectedTypeFilter, all: 'Növ', opts: availableTypes.map((x) => ({ v: x, l: x })) },
            ]).map((f) => (
              <div key={f.all} className="relative">
                <select
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  aria-label={f.all}
                  className={`${CTRL} appearance-none pl-4 pr-9 max-w-[200px] truncate cursor-pointer ${f.value !== 'all' ? 'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/15 dark:text-[#60A9FF]' : ''}`}
                >
                  <option value="all">{f.all}</option>
                  {f.opts.map((o) => (
                    <option key={o.v} value={o.v}>{o.l}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              </div>
            ))}

            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className={`${CTRL} px-4`}
              aria-label="Tarix üzrə filtr"
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 px-3.5 rounded-full text-[13px] font-semibold text-[#E5484D] hover:bg-[#FFEDEE] dark:hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer transition-[background-color]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Sıfırla
              </button>
            )}
          </div>

          {/* Jurnal cədvəli */}
          <div className={`${selectedSessionId ? '' : 'print-clean-area'} ${CARD} rounded-[24px] overflow-hidden`}>
            <div className="print-only hidden print:block p-4 border-b border-slate-300 mb-2">
              <h2 className="text-base font-black text-slate-900">Bilora — İmtahan Nəticələri Jurnalı</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                İştirakçı sayı: {overallMetrics.participantCount} | Orta bal: {overallMetrics.avgScore} | Orta faiz: {overallMetrics.avgPercentage}% | Tarix: {new Date().toLocaleDateString('az-AZ')}
              </p>
            </div>

            <div className="no-print px-5 pt-4 pb-2 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Jurnal</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">{filteredAndSortedResults.length} nəticə</span>
            </div>

            <div className="overflow-x-auto">
              <table className="table-plain w-full text-left text-[13px] border-collapse">
                <thead className="text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)]">
                  <tr>
                    <th className="py-3 pl-5 pr-2 w-10">№</th>
                    <th className="py-3 px-3"><SortBtn field="student_name">Şagird</SortBtn></th>
                    <th className="py-3 px-3">İmtahan</th>
                    <th className="py-3 px-3 text-center"><SortBtn field="correct_count">D / S</SortBtn></th>
                    <th className="py-3 px-3 text-center"><SortBtn field="score">Bal</SortBtn></th>
                    <th className="py-3 px-3"><SortBtn field="percentage">Faiz</SortBtn></th>
                    <th className="py-3 px-3"><SortBtn field="duration_seconds">Müddət</SortBtn></th>
                    <th className="no-print py-3 pl-3 pr-5 text-right"><span className="sr-only">Əməliyyat</span></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">Yüklənir…</td>
                    </tr>
                  ) : paginatedResults.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center">
                        <Search className="w-6 h-6 mx-auto text-slate-300" />
                        <p className="mt-2 text-sm text-slate-500">Seçilmiş filtrlərə uyğun nəticə tapılmadı.</p>
                        {hasActiveFilters && (
                          <button type="button" onClick={resetFilters} className="mt-2 text-sm font-semibold text-[#1677FF] cursor-pointer">Filtrləri sıfırla</button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    paginatedResults.map((r, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      const pct = Number(r.percentage || 0);
                      const t = tone(pct);
                      const fullName = `${r.student_name || ''} ${r.student_surname || ''}`.trim() || 'Şagird';
                      const initials = `${(r.student_name || '?')[0] || ''}${(r.student_surname || '')[0] || ''}`.toUpperCase();
                      return (
                        <tr key={r.id} className="border-b last:border-b-0 border-[#EEF3FA] dark:border-[rgba(148,184,238,0.08)] hover:bg-[#F7FAFE] dark:hover:bg-white/[0.03] transition-[background-color]">
                          <td className="py-3 pl-5 pr-2 text-slate-400 tabular-nums">{rowNum}</td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedStudentProfile({
                                  name: fullName,
                                  className: r.class_name,
                                  utisCode: r.utis_code,
                                })
                              }
                              className="flex items-center gap-3 text-left group cursor-pointer"
                              title="Şagirdin şəxsi analitikası"
                            >
                              <span className={`w-9 h-9 rounded-full grid place-items-center text-xs font-extrabold shrink-0 ${avTone(fullName)}`}>{initials}</span>
                              <span className="min-w-0">
                                <span className="block font-semibold text-slate-900 dark:text-white group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF] truncate max-w-[180px]">{fullName}</span>
                                <span className="block text-xs text-slate-400 font-mono tabular-nums">{r.utis_code || '—'}</span>
                              </span>
                            </button>
                          </td>
                          <td className="py-3 px-3">
                            <span className="block font-medium text-slate-800 dark:text-slate-200 max-w-[220px] truncate" title={r.test_title}>{r.test_title || 'Sınaq'}</span>
                            <span className="block text-xs text-slate-400">{r.class_name || '—'}</span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-center gap-1.5 tabular-nums text-xs font-bold">
                              <span className="h-6 min-w-6 px-1.5 rounded-full bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300 grid place-items-center" title="Düzgün">{r.correct_count}</span>
                              <span className="h-6 min-w-6 px-1.5 rounded-full bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300 grid place-items-center" title="Səhv">{r.incorrect_count}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-slate-900 dark:text-white tabular-nums">{r.score}</td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5 min-w-[130px]">
                              <span className={`h-6 px-2 rounded-full text-xs font-bold tabular-nums inline-flex items-center ${t.badge}`}>{r.percentage}%</span>
                              <div className="flex-1 h-1.5 rounded-full bg-[#E6EFFA] dark:bg-white/10 overflow-hidden hidden md:block">
                                <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-300" />{formatDuration(r.duration_seconds)}</span>
                          </td>
                          <td className="no-print py-3 pl-3 pr-5 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(r.id)}
                              className="h-8 px-3.5 rounded-full bg-[#EAF3FF] dark:bg-[#1677FF]/15 text-[#1677FF] dark:text-[#60A9FF] hover:bg-[#1677FF] hover:text-white text-xs font-semibold active:scale-[.975] transition-[background-color,color,transform] cursor-pointer whitespace-nowrap"
                            >
                              Təhlil et
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {filteredAndSortedResults.length > pageSize && (
              <div className="no-print px-5 py-3 border-t border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredAndSortedResults.length)} / {filteredAndSortedResults.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Əvvəlki səhifə"
                    className="w-8 h-8 rounded-full grid place-items-center hover:bg-[#F3F7FD] dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-semibold text-slate-700 dark:text-slate-300 tabular-nums">{currentPage} / {totalPages}</span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Növbəti səhifə"
                    className="w-8 h-8 rounded-full grid place-items-center hover:bg-[#F3F7FD] dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ============================================================== */}
      {/* VIEW 2: EXAM-WIDE GENERAL ANALYSIS                             */}
      {/* ============================================================== */}
      {viewMode === 'analytics' && (
        <div className="flex flex-col gap-4">
          <div className={`no-print ${CARD} rounded-[20px] p-3 pl-5 flex flex-wrap items-center gap-3`}>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">İmtahan</span>
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <select
                value={analyticsTestId}
                onChange={(e) => setAnalyticsTestId(e.target.value)}
                aria-label="Təhlil ediləcək imtahan"
                className={`${CTRL} w-full appearance-none pl-4 pr-10 font-semibold cursor-pointer`}
              >
                {availableTests.length === 0 && <option value="">İmtahan yoxdur</option>}
                {availableTests.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            </div>
          </div>

          {loadingAnalytics ? (
            <div className={`${CARD} rounded-[24px] py-12 text-center text-sm text-slate-400`}>Təhlil hesablanır…</div>
          ) : !examAnalytics || examAnalytics.total_participants === 0 ? (
            <div className={`${CARD} rounded-[24px] p-12 text-center`}>
              <BarChart3 className="w-7 h-7 mx-auto text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">Bu imtahan üzrə tamamlanmış nəticə yoxdur.</p>
            </div>
          ) : (
            <div className="print-clean-area flex flex-col gap-4">
              {(() => {
                const qs = examAnalytics.question_accuracy || [];
                const hard = qs.filter((q: any) => (Number(q.accuracy_percentage) || 0) < 40).length;
                const ap = Number(examAnalytics.avg_percentage) || 0;
                const K = [
                  { label: 'İştirakçı', value: examAnalytics.total_participants, icon: Users, chip: 'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/15 dark:text-[#60A9FF]' },
                  { label: 'Ən yüksək bal', value: examAnalytics.max_score, icon: TrendingUp, chip: 'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300' },
                  { label: 'Ən aşağı bal', value: examAnalytics.min_score, icon: TrendingDown, chip: 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300' },
                  { label: 'Çətin sual', value: `${hard} / ${qs.length}`, icon: XCircle, chip: 'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300' },
                ];
                return (
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className={`${CARD} col-span-2 lg:col-span-1 rounded-[20px] p-4 brand-soft`}>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Orta nəticə</p>
                      <p className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">{examAnalytics.avg_score}</span>
                        <span className="text-xs font-semibold text-slate-500">bal · {examAnalytics.avg_percentage}%</span>
                      </p>
                      <div className="mt-3 h-1.5 rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                        <div className={`h-full rounded-full ${tone(ap).bar}`} style={{ width: `${Math.min(100, ap)}%` }} />
                      </div>
                    </div>
                    {K.map((k) => {
                      const Icon = k.icon;
                      return (
                        <div key={k.label} className={`${CARD} rounded-[20px] p-4 flex items-center gap-3`}>
                          <span className={`w-10 h-10 rounded-2xl grid place-items-center shrink-0 ${k.chip}`}><Icon className="w-5 h-5" /></span>
                          <div className="min-w-0">
                            <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums leading-none">{k.value}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{k.label}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {([
                  { q: examAnalytics.easiest_question, label: 'Ən asan sual', icon: TrendingUp, chip: 'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300' },
                  { q: examAnalytics.hardest_question, label: 'Ən çətin sual', icon: TrendingDown, chip: 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300' },
                ]).map((x) => {
                  const Icon = x.icon;
                  return (
                    <div key={x.label} className={`${CARD} rounded-[20px] p-5`}>
                      <div className="flex items-center gap-2">
                        <span className={`w-8 h-8 rounded-xl grid place-items-center ${x.chip}`}><Icon className="w-4 h-4" /></span>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{x.label}</p>
                      </div>
                      {x.q ? (
                        <>
                          <p className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                            Sual {x.q.order_index} <span className="text-sm font-semibold text-slate-500">· {x.q.accuracy_percentage}% düzgün</span>
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{x.q.text_preview}</p>
                        </>
                      ) : (
                        <p className="mt-3 text-sm text-slate-400">Məlumat yoxdur</p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={`${CARD} rounded-[24px] overflow-hidden`}>
                <div className="px-5 pt-4 pb-2 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Suallar üzrə nəticə</h3>
                  <span className="inline-flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22C55E]" />Düzgün</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#FDA4AF]" />Səhv</span>
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="table-plain w-full text-left text-[13px]">
                    <thead className="text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)]">
                      <tr>
                        <th className="py-3 pl-5 pr-3 w-16">Sual</th>
                        <th className="py-3 px-3">Mətn</th>
                        <th className="py-3 px-3 text-right w-24">Düzgün</th>
                        <th className="py-3 px-3 text-right w-24">Səhv</th>
                        <th className="py-3 pl-3 pr-5 w-56">Paylanma</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(examAnalytics.question_accuracy || []).map((q: any) => {
                        const acc = Number(q.accuracy_percentage) || 0;
                        const wrongPct = q.incorrect_percentage ?? Math.round((100 - acc) * 10) / 10;
                        return (
                          <tr key={q.question_id} className="border-b last:border-b-0 border-[#EEF3FA] dark:border-[rgba(148,184,238,0.08)] hover:bg-[#F7FAFE] dark:hover:bg-white/[0.03]">
                            <td className="py-3 pl-5 pr-3">
                              <span className="w-8 h-8 rounded-full bg-[#F3F7FD] dark:bg-white/5 grid place-items-center text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">{q.order_index}</span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">{q.text_preview}</td>
                            <td className="py-3 px-3 text-right font-bold text-[#16A34A] dark:text-emerald-300 tabular-nums">{acc}%</td>
                            <td className="py-3 px-3 text-right font-bold text-[#E5484D] dark:text-rose-300 tabular-nums">{wrongPct}%</td>
                            <td className="py-3 pl-3 pr-5">
                              <div className="w-full h-2 rounded-full bg-[#FFE4E8] dark:bg-rose-500/20 overflow-hidden" role="img" aria-label={`${acc}% düzgün`}>
                                <div className="h-full rounded-full bg-[#22C55E]" style={{ width: `${Math.min(100, acc)}%` }} />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`${CARD} rounded-[24px] overflow-hidden`}>
                <div className="px-5 pt-4 pb-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Şagirdlərin müqayisəsi</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="table-plain w-full text-left text-[13px]">
                    <thead className="text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)]">
                      <tr>
                        <th className="py-3 pl-5 pr-3 w-16">Yer</th>
                        <th className="py-3 px-3">Şagird</th>
                        <th className="py-3 px-3">Sinif</th>
                        <th className="py-3 px-3 text-right">Bal</th>
                        <th className="py-3 px-3">Faiz</th>
                        <th className="py-3 pl-3 pr-5 text-right">Ortadan fərq</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...(examAnalytics.participants || [])]
                        .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
                        .map((p: any, i: number) => {
                          const diff = Math.round(((p.score || 0) - (examAnalytics.avg_score || 0)) * 10) / 10;
                          const pct = Number(p.percentage) || 0;
                          const name = `${p.student_name || ''} ${p.student_surname || ''}`.trim() || 'Şagird';
                          return (
                            <tr key={p.id} className="border-b last:border-b-0 border-[#EEF3FA] dark:border-[rgba(148,184,238,0.08)] hover:bg-[#F7FAFE] dark:hover:bg-white/[0.03]">
                              <td className="py-3 pl-5 pr-3">
                                <span className={`w-8 h-8 rounded-full grid place-items-center text-xs font-bold tabular-nums ${i === 0 ? 'bg-[#FFF4E5] text-[#D97706]' : 'bg-[#F3F7FD] dark:bg-white/5 text-slate-600 dark:text-slate-300'}`}>{i + 1}</span>
                              </td>
                              <td className="py-3 px-3">
                                <span className="flex items-center gap-2.5">
                                  <span className={`w-8 h-8 rounded-full grid place-items-center text-[11px] font-extrabold ${avTone(name)}`}>{`${(p.student_name || '?')[0] || ''}${(p.student_surname || '')[0] || ''}`.toUpperCase()}</span>
                                  <span className="font-semibold text-slate-900 dark:text-white">{name}</span>
                                </span>
                              </td>
                              <td className="py-3 px-3 text-slate-500">{p.class_name || '—'}</td>
                              <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white tabular-nums">{p.score}</td>
                              <td className="py-3 px-3"><span className={`h-6 px-2 rounded-full text-xs font-bold tabular-nums inline-flex items-center ${tone(pct).badge}`}>{p.percentage}%</span></td>
                              <td className={`py-3 pl-3 pr-5 text-right font-bold tabular-nums ${diff >= 0 ? 'text-[#16A34A] dark:text-emerald-300' : 'text-[#E5484D] dark:text-rose-300'}`}>
                                {diff >= 0 ? `+${diff}` : diff}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* STUDENT DETAILED RESULT MODAL ("Təhlil et")                    */}
      {/* ============================================================== */}
      {selectedSessionId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="print-clean-area bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-3xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Şagird Cavab Kartı Təhlili</h3>
                {sessionDetail && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {sessionDetail.session.student_name} {sessionDetail.session.student_surname} • Düzgün: <strong>{sessionDetail.session.correct_count}</strong> • Səhv: <strong>{sessionDetail.session.incorrect_count}</strong> • Bal: <strong>{sessionDetail.session.score}</strong> ({sessionDetail.session.percentage}%)
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Çap Et</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedSessionId(null);
                    setSessionDetail(null);
                  }}
                  className="no-print p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {loadingDetail || !sessionDetail ? (
              <div className="py-12 text-center text-xs text-slate-400">Yüklənir...</div>
            ) : (() => {
              const questionsForStats = sessionDetail.answers.map((a: any) => ({
                id: a.question_id,
                subject: a.subject || sessionDetail.test?.subject || 'Ümumi',
                points: a.points || 1,
                correct_answer: a.correct_answer,
                question_text: a.question_text,
                question_type: 'single_choice' as any,
                options: a.options || []
              }));
              const answersForStats: Record<string, any> = {};
              sessionDetail.answers.forEach((a: any) => {
                answersForStats[a.question_id] = a.selected_answer;
              });
              const multiSubEval = calculateMultiSubjectStats(
                questionsForStats,
                answersForStats,
                sessionDetail.test?.grading_rule
              );

              return (
                <div className="flex flex-col gap-4 max-h-[600px] overflow-y-auto pr-2">
                  <MultiSubjectResultsTable
                    evaluation={multiSubEval}
                    studentName={`${sessionDetail.session.student_name} ${sessionDetail.session.student_surname}`}
                    testTitle={sessionDetail.session.test_title}
                  />

                  <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider mt-1">
                    Sual-Cavab Ətraflı Təhlili
                  </h4>

                  {sessionDetail.answers.map((ans: any, idx: number) => {
                    const isCorrect = ans?.is_correct === 1 || ans?.is_correct === true;
                    return (
                      <div
                        key={ans.question_id || idx}
                        className={`p-3.5 rounded-xl border text-xs flex flex-col gap-2 ${
                          isCorrect
                            ? 'bg-emerald-50/30 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800'
                            : 'bg-rose-50/30 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">Sual {idx + 1}</span>
                            {ans.subject && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                                {ans.subject}
                              </span>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            isCorrect
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                          }`}>
                            {isCorrect ? 'Düzgün Cavab' : 'Səhv Cavab'}
                          </span>
                        </div>

                        {ans.question_text && (
                          <div className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                            <MathRenderer content={ans.question_text} />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                          <span>
                            Şagirdin seçdiyi:{' '}
                            <strong className={isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}>
                              {ans.selected_answer || 'Boş'}
                            </strong>
                          </span>
                          <span>
                            Düzgün cavab: <strong className="text-emerald-700 dark:text-emerald-400">{ans.correct_answer || '—'}</strong>
                          </span>
                        </div>

                        {(ans.explanation || ans.video_url) && (
                          <div className="p-2 bg-white/80 dark:bg-slate-800/80 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] space-y-1.5">
                            {ans.explanation && (
                              <div>
                                <strong>İzah:</strong> <MathRenderer content={ans.explanation} />
                              </div>
                            )}
                            {ans.video_url && (
                              <div>
                                {ans.video_url.startsWith('data:video') ||
                                /\.(mp4|webm|mov)(\?|$)/i.test(ans.video_url) ||
                                ans.video_url.startsWith('/uploads/') ? (
                                  <video
                                    src={ans.video_url}
                                    controls
                                    className="w-full max-h-52 rounded-lg bg-black mt-1"
                                  />
                                ) : ans.video_url.startsWith('http') ? (
                                  <a
                                    href={ans.video_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-medium"
                                  >
                                    Video izaha bax
                                  </a>
                                ) : null}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}
      {/* Per-Student Personal Analytics Dashboard Modal */}
      {selectedStudentProfile && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setSelectedStudentProfile(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-slate-50 dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <StudentAnalyticsDashboard
              studentName={selectedStudentProfile.name}
              studentClass={selectedStudentProfile.className}
              sessions={selectedStudentSessions}
              onClose={() => setSelectedStudentProfile(null)}
              onInspectSession={(sessionId) => {
                handleOpenDetail(sessionId);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
