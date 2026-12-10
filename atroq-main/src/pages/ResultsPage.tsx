// src/pages/ResultsPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { User, TestSession } from '../types';
import { api } from '../lib/api';
import { getDefaultAvatarForRole } from '../lib/avatarUtils';
import { exportResultsToExcel, formatDuration } from '../lib/export-utils';
import { MultiSubjectResultsTable } from '../components/MultiSubjectResultsTable';
import { calculateMultiSubjectStats } from '../lib/multiSubjectAnalytics';
import { MathRenderer } from '../components/MathRenderer';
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
  XCircle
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
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // Exam-wide Analytics
  const [analyticsTestId, setAnalyticsTestId] = useState<string>('');
  const [examAnalytics, setExamAnalytics] = useState<any | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(false);

  useEffect(() => {
    async function loadResults() {
      try {
        setLoading(true);
        const data = await api.getResults({
          teacher_id: user.id,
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
        : 'ATROQ_Elektron_Jurnal';
    exportResultsToExcel(filteredAndSortedResults, selectedTitle || 'Nəticələr');
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full flex flex-col gap-4">
      {/* Header & Mode Switch */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Nəticələr və Elektron Jurnal
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Şagird nəticələri, ətraflı cavab təhlili və imtahan üzrə sinif statistikası
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Switcher */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('journal')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'journal'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-cyan-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>Jurnal Cədvəli</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('analytics')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'analytics'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-cyan-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>İmtahanın Ümumi Təhlili</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Çap (A4)</span>
          </button>
        </div>
      </div>

      {/* Compact 5 Stat Cards */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">İştirakçı</span>
            <strong className="text-lg font-black text-slate-900 dark:text-white">{overallMetrics.participantCount}</strong>
          </div>
          <Users className="w-4 h-4 text-slate-400" />
        </div>

        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">Ümumi Düzgün</span>
            <strong className="text-lg font-black text-emerald-600 dark:text-emerald-400">{overallMetrics.totalCorrect}</strong>
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>

        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase block">Ümumi Səhv</span>
            <strong className="text-lg font-black text-rose-600 dark:text-rose-400">{overallMetrics.totalIncorrect}</strong>
          </div>
          <XCircle className="w-4 h-4 text-rose-500" />
        </div>

        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-sky-700 dark:text-sky-400 uppercase block">Orta Bal</span>
            <strong className="text-lg font-black text-sky-700 dark:text-sky-300">{overallMetrics.avgScore}</strong>
          </div>
          <Award className="w-4 h-4 text-sky-500" />
        </div>

        <div className="col-span-2 sm:col-span-1 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase block">Orta Faiz</span>
            <strong className="text-lg font-black text-indigo-800 dark:text-indigo-200">{overallMetrics.avgPercentage}%</strong>
          </div>
          <TrendingUp className="w-4 h-4 text-indigo-500" />
        </div>
      </div>

      {/* ============================================================== */}
      {/* VIEW 1: ELECTRONIC JOURNAL                                     */}
      {/* ============================================================== */}
      {viewMode === 'journal' && (
        <>
          {/* Search & Multi-Filters Bar */}
          <div className="no-print bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl p-3 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ad, soyad və ya UTİS kodu ilə axtar..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
            >
              <option value="all">Bütün Siniflər</option>
              {availableClasses.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
            >
              <option value="all">Bütün Fənlər</option>
              {availableSubjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={selectedTestFilter}
              onChange={(e) => setSelectedTestFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 max-w-[200px]"
            >
              <option value="all">Bütün İmtahanlar</option>
              {availableTests.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>

            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
            >
              <option value="all">İmtahan Növü</option>
              {availableTypes.map((tp) => (
                <option key={tp} value={tp}>{tp}</option>
              ))}
            </select>

            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200"
              title="Tarix üzrə filtr"
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Sıfırla</span>
              </button>
            )}
          </div>

          {/* Printable Journal Table Area (A4 clean print when modal isn't open) */}
          <div className={`${selectedSessionId ? '' : 'print-clean-area'} bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xs overflow-hidden`}>
            {/* Print-only A4 Header */}
            <div className="print-only p-4 border-b border-slate-300 mb-2">
              <h2 className="text-base font-black text-slate-900">ATROQ Education — İmtahan Nəticələri Jurnalı</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                İştirakçı sayı: {overallMetrics.participantCount} | Orta bal: {overallMetrics.avgScore} | Orta faiz: {overallMetrics.avgPercentage}% | Tarix: {new Date().toLocaleDateString('az-AZ')}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">№</th>
                    <th className="py-2.5 px-3 cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('student_name')}>
                      <span className="inline-flex items-center gap-1">Ad <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="py-2.5 px-3 cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('student_surname')}>
                      <span className="inline-flex items-center gap-1">Soyad <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="py-2.5 px-3">UTİS kodu</th>
                    <th className="py-2.5 px-3">İmtahanın adı</th>
                    <th className="py-2.5 px-3">Sinif</th>
                    <th className="py-2.5 px-3 text-center cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('correct_count')}>
                      <span className="inline-flex items-center gap-1">Düzgün <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="py-2.5 px-3 text-center cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('incorrect_count')}>
                      <span className="inline-flex items-center gap-1">Səhv <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="py-2.5 px-3 text-center cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('score')}>
                      <span className="inline-flex items-center gap-1">Ümumi bal <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="py-2.5 px-3 text-center cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('percentage')}>
                      <span className="inline-flex items-center gap-1">Faiz <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="py-2.5 px-3 cursor-pointer hover:text-indigo-600" onClick={() => toggleSort('duration_seconds')}>
                      <span className="inline-flex items-center gap-1">Müddət <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="no-print py-2.5 px-3 text-right">Əməliyyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {loading ? (
                    <tr>
                      <td colSpan={12} className="py-10 text-center text-slate-400">Yüklənir...</td>
                    </tr>
                  ) : paginatedResults.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-10 text-center text-slate-400">Seçilmiş filtrlərə uyğun nəticə tapılmadı.</td>
                    </tr>
                  ) : (
                    paginatedResults.map((r, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-3 font-medium text-slate-400 tabular-nums">{rowNum}</td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <img
                                src={getDefaultAvatarForRole('student')}
                                alt={r.student_name || 'Şagird'}
                                className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <span className="font-semibold text-slate-900 dark:text-white">{r.student_name || '—'}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">{r.student_surname || '—'}</td>
                          <td className="py-3 px-3 font-mono text-[#155EEF] dark:text-blue-400 font-medium">{r.utis_code || '—'}</td>
                          <td className="py-3 px-3">
                            <span className="font-medium text-slate-800 dark:text-slate-200 block max-w-[200px] truncate">{r.test_title || 'Sınaq'}</span>
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{r.class_name || '—'}</td>
                          <td className="py-3 px-3 text-center font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">{r.correct_count}</td>
                          <td className="py-3 px-3 text-center font-semibold text-rose-600 dark:text-rose-400 tabular-nums">{r.incorrect_count}</td>
                          <td className="py-3 px-3 text-center font-semibold text-slate-900 dark:text-white tabular-nums">{r.score}</td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-center gap-2">
                              <span className={`inline-block px-2 py-0.5 rounded-md font-semibold text-[11px] tabular-nums border ${
                                r.percentage >= 80
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                                  : r.percentage >= 50
                                    ? 'bg-sky-50 text-[#155EEF] border-sky-200 dark:bg-sky-950/60 dark:text-blue-300 dark:border-sky-800'
                                    : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                              }`}>
                                {r.percentage}%
                              </span>
                              <div className="w-14 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden hidden md:block">
                                <div
                                  className={`h-full rounded-full ${
                                    r.percentage >= 80 ? 'bg-emerald-500' : r.percentage >= 50 ? 'bg-[#155EEF]' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${Math.min(100, Math.max(0, Number(r.percentage || 0)))}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            {formatDuration(r.duration_seconds)}
                          </td>
                          <td className="no-print py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(r.id)}
                              className="h-7 px-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-[#EEF5FF] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#155EEF] font-medium rounded-lg text-[11px] transition-colors cursor-pointer"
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

            {/* Pagination */}
            {filteredAndSortedResults.length > pageSize && (
              <div className="no-print px-4 py-2.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Göstərilir: <strong>{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredAndSortedResults.length)}</strong> / {filteredAndSortedResults.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 font-bold text-slate-700 dark:text-slate-300">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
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
          <div className="no-print bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Təhlil ediləcək imtahan:</span>
              <select
                value={analyticsTestId}
                onChange={(e) => setAnalyticsTestId(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
              >
                {availableTests.length === 0 && <option value="">İmtahan yoxdur</option>}
                {availableTests.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
          </div>

          {loadingAnalytics ? (
            <div className="py-12 text-center text-xs text-slate-400">İmtahan təhlili hesablanır...</div>
          ) : !examAnalytics || examAnalytics.total_participants === 0 ? (
            <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl p-10 text-center text-xs text-slate-500">
              Bu imtahan üzrə tamamlanmış şagird nəticəsi yoxdur.
            </div>
          ) : (
            <div className="print-clean-area flex flex-col gap-4">
              {/* Summary + Hardest/Easiest */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl p-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Sinfin Orta Nəticəsi</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-2xl font-black text-indigo-700 dark:text-cyan-400">{examAnalytics.avg_score} bal</strong>
                    <span className="text-xs font-bold text-slate-500">({examAnalytics.avg_percentage}%)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    İştirakçı: {examAnalytics.total_participants} | Min: {examAnalytics.min_score} | Maks: {examAnalytics.max_score}
                  </p>
                </div>

                <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4">
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Ən Asan Sual
                  </span>
                  {examAnalytics.easiest_question ? (
                    <>
                      <strong className="text-base font-black text-slate-900 dark:text-white mt-1 block">
                        Sual №{examAnalytics.easiest_question.order_index} ({examAnalytics.easiest_question.accuracy_percentage}% düzgün)
                      </strong>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                        {examAnalytics.easiest_question.text_preview}
                      </p>
                    </>
                  ) : (
                    <span className="text-xs text-slate-400 mt-1 block">Məlumat yoxdur</span>
                  )}
                </div>

                <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-2xl p-4">
                  <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Ən Çətin Sual
                  </span>
                  {examAnalytics.hardest_question ? (
                    <>
                      <strong className="text-base font-black text-slate-900 dark:text-white mt-1 block">
                        Sual №{examAnalytics.hardest_question.order_index} ({examAnalytics.hardest_question.accuracy_percentage}% düzgün)
                      </strong>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                        {examAnalytics.hardest_question.text_preview}
                      </p>
                    </>
                  ) : (
                    <span className="text-xs text-slate-400 mt-1 block">Məlumat yoxdur</span>
                  )}
                </div>
              </div>

              {/* Question-by-Question Correct/Incorrect Percentages */}
              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10">
                  <h3 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
                    Suallar üzrə Düzgün və Səhv Cavab Faizləri
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4">Sual</th>
                        <th className="py-2.5 px-4">Mətn (önizləmə)</th>
                        <th className="py-2.5 px-4 text-center">Düzgün %</th>
                        <th className="py-2.5 px-4 text-center">Səhv %</th>
                        <th className="py-2.5 px-4 w-44">Paylanma</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {(examAnalytics.question_accuracy || []).map((q: any) => {
                        const wrongPct = q.incorrect_percentage ?? Math.round((100 - (q.accuracy_percentage || 0)) * 10) / 10;
                        return (
                          <tr key={q.question_id}>
                            <td className="py-2 px-4 font-black text-slate-800 dark:text-white">№{q.order_index}</td>
                            <td className="py-2 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">{q.text_preview}</td>
                            <td className="py-2 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">{q.accuracy_percentage}%</td>
                            <td className="py-2 px-4 text-center font-bold text-rose-600 dark:text-rose-400">{wrongPct}%</td>
                            <td className="py-2 px-4">
                              <div className="w-full h-2 rounded-full bg-rose-200 dark:bg-rose-950 overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${q.accuracy_percentage}%` }} />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Student Comparison Table */}
              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10">
                  <h3 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
                    Şagirdlərin Nəticələrinin Müqayisəsi
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-white/10 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4">Yer</th>
                        <th className="py-2.5 px-4">Şagird</th>
                        <th className="py-2.5 px-4">Sinif</th>
                        <th className="py-2.5 px-4 text-center">Bal</th>
                        <th className="py-2.5 px-4 text-center">Faiz</th>
                        <th className="py-2.5 px-4 text-center">Orta baldan fərq</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {[...(examAnalytics.participants || [])]
                        .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
                        .map((p: any, i: number) => {
                          const diff = Math.round(((p.score || 0) - (examAnalytics.avg_score || 0)) * 10) / 10;
                          return (
                            <tr key={p.id}>
                              <td className="py-2 px-4 font-black text-slate-500">{i + 1}</td>
                              <td className="py-2 px-4 font-bold text-slate-900 dark:text-white">{p.student_name} {p.student_surname}</td>
                              <td className="py-2 px-4 text-slate-500">{p.class_name || '—'}</td>
                              <td className="py-2 px-4 text-center font-black">{p.score}</td>
                              <td className="py-2 px-4 text-center font-bold">{p.percentage}%</td>
                              <td className={`py-2 px-4 text-center font-bold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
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

                        {ans.explanation && (
                          <div className="p-2 bg-white/80 dark:bg-slate-800/80 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px]">
                            <strong>İzah:</strong> <MathRenderer content={ans.explanation} />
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
    </div>
  );
};
