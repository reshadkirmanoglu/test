// src/pages/statistics/HigherEducationComparisonPage.tsx
// EDUNEX: Ali Təhsil Müəssisələri və Kolleclər Üzrə Müqayisə və Reytinq Səhifəsi (Tələb 7)

import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Trophy,
  BarChart3,
  Calendar,
  Users,
  GraduationCap,
  ChevronRight,
  Search,
  ArrowUpDown,
  BookOpen,
  Award
} from 'lucide-react';
import { statisticalService } from '../../lib/statisticalDataService';
import { StatisticalRecord, MetricType } from '../../types/statisticalData';

interface HigherEducationComparisonPageProps {
  onBack?: () => void;
}

export const HigherEducationComparisonPage: React.FC<HigherEducationComparisonPageProps> = ({
  onBack
}) => {
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [metricType, setMetricType] = useState<MetricType>('qebul_faizi');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [records, setRecords] = useState<StatisticalRecord[]>([]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await statisticalService.getDatasets(
          selectedYear,
          'ali',
          metricType,
          'all',
          searchQuery
        );
        if (isMounted) {
          setRecords(res.records || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [selectedYear, metricType, searchQuery]);

  // Overall calculations
  const summary = useMemo(() => {
    let totalPlan = 0;
    let totalAdmitted = 0;
    records.forEach((r) => {
      totalPlan += r.total_count;
      totalAdmitted += r.sub_count_1;
    });
    const weightedRate = totalPlan > 0 ? parseFloat(((totalAdmitted / totalPlan) * 100).toFixed(1)) : 0;
    return {
      institutionCount: records.length,
      totalPlan,
      totalAdmitted,
      weightedRate
    };
  }, [records]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* 1. BAŞLIQ */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Reytinqlər və Statistika</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">Ali Təhsil və Kolleclər</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Ali Təhsil Müəssisələri və Kolleclər Üzrə Reytinq və Statistika
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Universitet və kolleclərin tələbə qəbulu planı, faktiki qəbul, dolma faizi və müqayisəli reytinq diaqramı (orta məktəblərdən tamamilə ayrılmış rejim)
          </p>
        </div>

        {onBack && (
          <button
            onClick={onBack}
            className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            Geri qayıt
          </button>
        )}
      </div>

      {/* 2. FİLTR ZOLAĞI */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Statistik İl:
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="2026">2026-cı il (Cari Qəbul İli)</option>
              <option value="2025">2025-ci il (Baza İli)</option>
              <option value="2024">2024-cü il</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Statistik Göstərici:
            </label>
            <select
              value={metricType}
              onChange={(e) => setMetricType(e.target.value as MetricType)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="qebul_faizi">Planın Dolma / Qəbul Faizi %</option>
              <option value="sagird_sayi">Ümumi Tələbə Sayı</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Müəssisə Axtarışı:
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Universitet və ya kollec axtar..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. ÜMUMİ KPİ KARTLARI */}
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Müəssisə Sayı</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{summary.institutionCount}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">müəssisə</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Cəmi Plan Yeri</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{summary.totalPlan}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">yer</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Qəbul Olan Tələbələr</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{summary.totalAdmitted}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">nəfər</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs bg-gradient-to-br from-indigo-50/50 to-blue-50/50 dark:from-indigo-950/20 dark:to-blue-950/20">
          <span className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300 block mb-1">
            Ümumi Qəbul / Dolma Faizi
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-700 dark:text-indigo-300">{summary.weightedRate}%</span>
          </div>
        </div>
      </div>

      {/* 4. VİZUAL REYTİNQ DİAQRAMI */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Ali Təhsil Müəssisələrinin Qəbul Faizi Diaqramı
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Hər müəssisə üzrə qəbul faizi və qəbul olan tələbə sayının vizual müqayisəsi
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {records.map((r, i) => (
            <div key={r.id} className="flex items-center gap-3 text-xs p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
              <div className="w-48 sm:w-72 shrink-0 flex items-center gap-2">
                <span className="w-6 text-center font-black text-slate-400 text-[11px]">#{i + 1}</span>
                <span className="font-bold text-slate-900 dark:text-white truncate text-[11px]" title={r.institution_name}>
                  {r.institution_name}
                </span>
              </div>

              <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-4 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(10, r.calculated_rate))}%` }}
                />
              </div>

              <div className="w-32 shrink-0 text-right font-black flex items-center justify-end gap-1.5">
                <span className="text-indigo-700 dark:text-indigo-300 text-xs">{r.calculated_rate}%</span>
                <span className="text-[10px] text-slate-400 font-mono">({r.sub_count_1}/{r.total_count})</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. MÜQAYİSƏLİ REYTİNQ CƏDVƏLİ */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            Müəssisələrin Sıralama və Qəbul Göstəriciləri Cədvəli
          </h3>
          <span className="text-xs text-slate-400">{records.length} ali təhsil müəssisəsi</span>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-3 w-16 text-center">Sıra</th>
                <th className="py-3 px-4">Təhsil Müəssisəsinin Adı</th>
                <th className="py-3 px-3">Müəssisə ID</th>
                <th className="py-3 px-3">Rayon / Şəhər</th>
                <th className="py-3 px-3 text-center">İl</th>
                <th className="py-3 px-3 text-center font-bold">Qəbul Planı</th>
                <th className="py-3 px-3 text-center font-bold">Faktiki Qəbul</th>
                <th className="py-3 px-3 text-center font-black text-indigo-700 dark:text-indigo-300">Qəbul Faizi %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.map((r, idx) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <td className="py-3 px-3 text-center font-black text-slate-500">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    {r.institution_name}
                  </td>
                  <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                    {r.institution_id}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    {r.district}
                  </td>
                  <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400">
                    {r.year}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                    {r.total_count} yer
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                    {r.sub_count_1} nəfər
                  </td>
                  <td className="py-3 px-3 text-center font-black">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs shadow-2xs">
                      {r.calculated_rate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
