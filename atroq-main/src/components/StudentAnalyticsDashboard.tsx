import React, { useMemo, useState } from 'react';
import { TestSession } from '../types';
import {
  TrendingUp,
  TrendingDown,
  Award,
  CheckCircle2,
  BookOpen,
  Calendar,
  Clock,
  BarChart3,
  Target,
  Search,
  X,
  Eye,
} from 'lucide-react';
import { UiSelect } from './ui/Select';
import {
  ASSESSMENT_CATEGORY_TABS,
  AssessmentCategory,
  classifyAssessmentCategory,
  getAssessmentCategoryLabel,
} from '../lib/testMarketplaceUtils';
import { formatDuration } from '../lib/export-utils';
import { getPerformancePalette } from '../lib/semanticColors';

interface StudentAnalyticsDashboardProps {
  studentName: string;
  studentClass?: string;
  sessions: TestSession[];
  onClose?: () => void;
  onInspectSession?: (sessionId: string) => void;
}

export const StudentAnalyticsDashboard: React.FC<StudentAnalyticsDashboardProps> = ({
  studentName,
  studentClass,
  sessions,
  onClose,
  onInspectSession,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('Hamısı');
  const [selectedCategory, setSelectedCategory] = useState<'all' | AssessmentCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeChartIdx, setActiveChartIdx] = useState<number | null>(null);

  const availableSubjects = useMemo(() => {
    const subs = Array.from(
      new Set(
        sessions
          .map((s: any) => String(s.subject || '').trim())
          .filter(Boolean)
      )
    );
    return ['Hamısı', ...subs];
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions
      .filter((s: any) => {
        if (selectedSubject !== 'Hamısı' && String(s.subject || '').trim() !== selectedSubject) {
          return false;
        }
        if (selectedCategory !== 'all') {
          const cat = classifyAssessmentCategory({
            title: s.test_title,
            exam_model: s.exam_model,
            test_type: s.test_type,
          });
          if (cat !== selectedCategory) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const hit =
            String(s.test_title || '').toLowerCase().includes(q) ||
            String(s.subject || '').toLowerCase().includes(q) ||
            String(s.exam_model || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.completed_at || a.started_at || 0).getTime();
        const tb = new Date(b.completed_at || b.started_at || 0).getTime();
        return tb - ta;
      });
  }, [sessions, selectedSubject, selectedCategory, searchQuery]);

  // Chronological order for trend line chart
  const chronological = useMemo(() => [...filteredSessions].reverse(), [filteredSessions]);

  // KPI metrics
  const kpis = useMemo(() => {
    const total = filteredSessions.length;
    if (total === 0) {
      return { total: 0, avg: 0, best: 0, accuracy: 0, totalCorrect: 0, totalIncorrect: 0, trend: 0 };
    }
    const avg = Math.round(
      filteredSessions.reduce((acc, s) => acc + Number(s.percentage || 0), 0) / total
    );
    const best = Math.max(...filteredSessions.map((s) => Math.round(Number(s.percentage || 0))));
    const totalCorrect = filteredSessions.reduce((acc, s) => acc + Number(s.correct_count || 0), 0);
    const totalIncorrect = filteredSessions.reduce((acc, s) => acc + Number(s.incorrect_count || 0), 0);
    const answered = totalCorrect + totalIncorrect;
    const accuracy = answered > 0 ? Math.round((totalCorrect / answered) * 100) : 0;

    let trend = 0;
    if (chronological.length >= 2) {
      const mid = Math.floor(chronological.length / 2);
      const firstHalf = chronological.slice(0, mid);
      const secondHalf = chronological.slice(mid);
      const avgFirst =
        firstHalf.reduce((acc, s) => acc + Number(s.percentage || 0), 0) / firstHalf.length;
      const avgSecond =
        secondHalf.reduce((acc, s) => acc + Number(s.percentage || 0), 0) / secondHalf.length;
      trend = Math.round(avgSecond - avgFirst);
    }

    return { total, avg, best, accuracy, totalCorrect, totalIncorrect, trend };
  }, [filteredSessions, chronological]);

  // Subject breakdown
  const subjectStats = useMemo(() => {
    const map = new Map<
      string,
      { subject: string; count: number; sumPct: number; correct: number; incorrect: number; best: number }
    >();
    filteredSessions.forEach((s: any) => {
      const sub = String(s.subject || 'Ümumi fənn').trim() || 'Ümumi fənn';
      const cur = map.get(sub) || { subject: sub, count: 0, sumPct: 0, correct: 0, incorrect: 0, best: 0 };
      const pct = Number(s.percentage || 0);
      cur.count += 1;
      cur.sumPct += pct;
      cur.correct += Number(s.correct_count || 0);
      cur.incorrect += Number(s.incorrect_count || 0);
      cur.best = Math.max(cur.best, Math.round(pct));
      map.set(sub, cur);
    });
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        avg: Math.round(item.sumPct / item.count),
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [filteredSessions]);

  // Category breakdown (İmtahan / Sınaq / Test)
  const categoryStats = useMemo(() => {
    const groups: Record<AssessmentCategory, { count: number; sumPct: number }> = {
      imtahan: { count: 0, sumPct: 0 },
      sinaq: { count: 0, sumPct: 0 },
      test: { count: 0, sumPct: 0 },
    };
    filteredSessions.forEach((s: any) => {
      const cat = classifyAssessmentCategory({
        title: s.test_title,
        exam_model: s.exam_model,
        test_type: s.test_type,
      });
      groups[cat].count += 1;
      groups[cat].sumPct += Number(s.percentage || 0);
    });
    return (['imtahan', 'sinaq', 'test'] as AssessmentCategory[]).map((cat) => ({
      cat,
      label: getAssessmentCategoryLabel(cat),
      count: groups[cat].count,
      avg: groups[cat].count > 0 ? Math.round(groups[cat].sumPct / groups[cat].count) : 0,
    }));
  }, [filteredSessions]);

  // SVG line chart geometry
  const chartWidth = 560;
  const chartHeight = 190;
  const padX = 32;
  const padY = 20;
  const plotW = chartWidth - padX * 2;
  const plotH = chartHeight - padY * 2;

  const chartPoints = useMemo(() => {
    if (chronological.length === 0) return [];
    const maxPts = chronological.slice(-14); // last 14 attempts for clarity
    return maxPts.map((s: any, idx) => {
      const x =
        maxPts.length === 1
          ? padX + plotW / 2
          : padX + (idx / (maxPts.length - 1)) * plotW;
      const pct = Math.max(0, Math.min(100, Number(s.percentage || 0)));
      const y = padY + plotH - (pct / 100) * plotH;
      return { x, y, pct: Math.round(pct), session: s };
    });
  }, [chronological, plotW, plotH]);

  const linePath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [chartPoints]);

  const areaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    const baseY = padY + plotH;
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [chartPoints, linePath, plotH]);

  const hoveredPoint =
    activeChartIdx !== null && chartPoints[activeChartIdx]
      ? chartPoints[activeChartIdx]
      : chartPoints[chartPoints.length - 1] || null;

  const avgPalette = getPerformancePalette(kpis.avg);
  const bestPalette = getPerformancePalette(kpis.best);
  const accPalette = getPerformancePalette(kpis.accuracy);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {studentName} — Şəxsi Analitika Paneli
            </h2>
            {studentClass && (
              <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-[#155EEF] dark:text-sky-300 text-[11px] font-semibold">
                {studentClass}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Keçən imtahanlar, sınaqlar, fənlər üzrə inkişaf qrafikləri və tam nəticə analizi
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Bağla"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Minimal Modern Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2 rounded-2xl bg-slate-100/80 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1">
          {ASSESSMENT_CATEGORY_TABS.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`h-8 px-3 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-44">
            <UiSelect
              size="sm"
              value={selectedSubject}
              onChange={(val) => setSelectedSubject(val)}
              options={availableSubjects.map((sub) => ({
                value: sub,
                label: sub === 'Hamısı' ? 'Fənn: Hamısı' : sub,
              }))}
            />
          </div>

          <div className="relative w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İmtahan axtar..."
              className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#155EEF]"
            />
          </div>
        </div>
      </div>

      {/* Immersive Semantic KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-sky-50/90 via-white to-blue-50/60 dark:from-sky-950/45 dark:via-slate-900 dark:to-blue-950/30 border border-sky-200/80 dark:border-sky-800/60 rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span>İmtahan / Sınaq</span>
            <span className="w-7 h-7 rounded-lg bg-[#155EEF]/15 text-[#155EEF] dark:text-sky-300 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
            {kpis.total}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {subjectStats.length} fənn üzrə
          </div>
        </div>

        <div className={`border rounded-2xl p-3.5 ${kpis.total > 0 ? avgPalette.card : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'}`}>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span>Orta nəticə</span>
            <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${kpis.total > 0 ? avgPalette.iconBg : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
              {kpis.trend >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className={`text-xl font-extrabold tabular-nums ${kpis.total > 0 ? avgPalette.text : 'text-slate-900 dark:text-white'}`}>
              {kpis.avg}%
            </span>
            {kpis.total >= 2 && (
              <span
                className={`text-[11px] font-bold tabular-nums ${
                  kpis.trend >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {kpis.trend >= 0 ? `+${kpis.trend}%` : `${kpis.trend}%`}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {kpis.total > 0 ? `${avgPalette.label} səviyyə` : 'Son dövr dinamikası'}
          </div>
        </div>

        <div className={`border rounded-2xl p-3.5 ${kpis.total > 0 ? bestPalette.card : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'}`}>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span>Ən yüksək bal</span>
            <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${kpis.total > 0 ? bestPalette.iconBg : 'bg-amber-500/15 text-amber-600'}`}>
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className={`text-xl font-extrabold mt-1.5 tabular-nums ${kpis.total > 0 ? bestPalette.text : 'text-slate-900 dark:text-white'}`}>
            {kpis.best}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Rekord göstərici
          </div>
        </div>

        <div className={`border rounded-2xl p-3.5 ${kpis.total > 0 ? accPalette.card : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'}`}>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span>Dəqiqlik</span>
            <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${kpis.total > 0 ? accPalette.iconBg : 'bg-emerald-500/15 text-emerald-600'}`}>
              <Target className="w-4 h-4" />
            </span>
          </div>
          <div className={`text-xl font-extrabold mt-1.5 tabular-nums ${kpis.total > 0 ? accPalette.text : 'text-slate-900 dark:text-white'}`}>
            {kpis.accuracy}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{kpis.totalCorrect} düz</span> ·{' '}
            <span className="text-rose-600 dark:text-rose-400 font-semibold">{kpis.totalIncorrect} səhv</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Progress Trajectory SVG Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                İmtahan və Sınaq Dinamikası
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Son nəticələrin faiz üzrə inkişaf xətti
              </p>
            </div>
            {hoveredPoint && (
              <div className="text-right min-w-0 max-w-[200px]">
                <div className="text-xs font-bold text-[#155EEF] dark:text-sky-400 tabular-nums">
                  {hoveredPoint.pct}%
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  {hoveredPoint.session.test_title || hoveredPoint.session.subject || 'Sınaq'}
                </div>
              </div>
            )}
          </div>

          {chartPoints.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              Qrafik üçün hələ tamamlanmış nəticə yoxdur.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-44 min-w-[300px]"
                role="img"
                aria-label="Şagird nəticə dinamikası qrafiki"
              >
                <defs>
                  <linearGradient id="studentScoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={avgPalette.hex} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={avgPalette.hex} stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = padY + plotH - (tick / 100) * plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartWidth - padX}
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-slate-800"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padX - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-slate-400 dark:fill-slate-500 text-[9px]"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {chartPoints.length > 1 && (
                  <>
                    <path d={areaPath} fill="url(#studentScoreGrad)" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke={avgPalette.hex}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}

                {chartPoints.map((pt, idx) => {
                  const isActive =
                    activeChartIdx === idx ||
                    (activeChartIdx === null && idx === chartPoints.length - 1);
                  const ptColor = getPerformancePalette(pt.pct).hex;
                  return (
                    <g
                      key={pt.session.id || idx}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveChartIdx(idx)}
                      onClick={() => setActiveChartIdx(idx)}
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 6 : 4.5}
                        fill={ptColor}
                        className="stroke-white dark:stroke-slate-900"
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y={chartHeight - 4}
                        textAnchor="middle"
                        className="fill-slate-400 dark:fill-slate-500 text-[9px]"
                      >
                        #{idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {/* Category Comparison Mini Row */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {categoryStats.map((c) => (
              <div
                key={c.cat}
                className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-1"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                    {c.label}
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">{c.count} cəhd</div>
                </div>
                <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                  {c.avg}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Subject-by-Subject Analysis */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Fənlər üzrə Analiz
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hər fənn üzrə orta nəticə və dəqiqlik
              </p>
            </div>
            <BookOpen className="w-4 h-4 text-[#155EEF]" />
          </div>

          {subjectStats.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-8">
              Fənn statistikası hələ formalaşmayıb.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto pr-1">
              {subjectStats.map((st) => {
                const pal = getPerformancePalette(st.avg);
                return (
                  <div key={st.subject} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {st.subject}
                      </span>
                      <span className={`text-[11px] font-bold tabular-nums shrink-0 ${pal.text}`}>
                        {st.avg}% · <span className="font-normal text-slate-400">{st.count} test</span>
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${pal.bar}`}
                        style={{ width: `${Math.max(4, st.avg)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] text-slate-400 tabular-nums">
                      <span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">{st.correct} düz</span> /{' '}
                        <span className="text-rose-600 dark:text-rose-400 font-medium">{st.incorrect} səhv</span>
                      </span>
                      <span>Ən yüksək: {st.best}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Exam History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Keçən İmtahanlar və Sınaqlar ({filteredSessions.length})
          </h3>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Seçilmiş filtrlərə uyğun imtahan nəticəsi tapılmadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
                <tr>
                  <th className="py-2.5 px-4">İmtahan / Sınaq</th>
                  <th className="py-2.5 px-3">Fənn</th>
                  <th className="py-2.5 px-3">Növ</th>
                  <th className="py-2.5 px-3">Düz / Səhv</th>
                  <th className="py-2.5 px-3">Nəticə</th>
                  <th className="py-2.5 px-3">Tarix</th>
                  {onInspectSession && <th className="py-2.5 px-3 text-right">Baxış</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSessions.map((s: any) => {
                  const cat = classifyAssessmentCategory({
                    title: s.test_title,
                    exam_model: s.exam_model,
                    test_type: s.test_type,
                  });
                  const pct = Math.round(Number(s.percentage || 0));
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white max-w-[220px] truncate">
                        {s.test_title || 'Sınaq imtahanı'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {s.subject || '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-[#155EEF] dark:text-sky-300 text-[10.5px] font-semibold">
                          {getAssessmentCategoryLabel(cat)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {s.correct_count || 0}
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          {s.incorrect_count || 0}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border tabular-nums ${getPerformancePalette(pct).badge}`}
                        >
                          {pct}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {s.completed_at
                            ? new Date(s.completed_at).toLocaleDateString('az-AZ')
                            : '—'}
                        </span>
                        {s.duration_seconds ? (
                          <span className="inline-flex items-center gap-0.5 ml-2 text-[10.5px]">
                            <Clock className="w-3 h-3" />
                            {formatDuration(s.duration_seconds)}
                          </span>
                        ) : null}
                      </td>
                      {onInspectSession && (
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onInspectSession(s.id)}
                            className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#155EEF] hover:text-white text-slate-700 dark:text-slate-200 text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ətraflı</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
