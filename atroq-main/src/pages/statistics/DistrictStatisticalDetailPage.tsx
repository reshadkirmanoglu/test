// src/pages/statistics/DistrictStatisticalDetailPage.tsx
// EDUNEX: Hər Rayon Üçün Xüsusi Reytinq, Statistika və Diaqram Səhifəsi (Tələb 4 & 5)

import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin,
  Building2,
  School,
  TrendingUp,
  BarChart3,
  Calendar,
  Search,
  Filter,
  ArrowUpDown,
  Trophy,
  Users,
  Award,
  ChevronRight,
  Info,
  ChevronLeft,
  Layers,
  Sparkles
} from 'lucide-react';
import { statisticalService } from '../../lib/statisticalDataService';
import {
  StatisticalRecord,
  DistrictSummary,
  ChartBarItem,
  DistrictComparisonItem,
  InstitutionType,
  MetricType
} from '../../types/statisticalData';
import { NAKHCHIVAN_DISTRICTS } from '../../lib/nakhchivanData';

interface DistrictStatisticalDetailPageProps {
  districtName: string;
  onSelectDistrict?: (distName: string) => void;
  onGoToDistrictComparison?: () => void;
  onBack?: () => void;
}

export const DistrictStatisticalDetailPage: React.FC<DistrictStatisticalDetailPageProps> = ({
  districtName,
  onSelectDistrict,
  onGoToDistrictComparison,
  onBack
}) => {
  const [selectedDistrict, setSelectedDistrict] = useState<string>(districtName || 'Naxçıvan şəhəri');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('orta');
  const [metricType, setMetricType] = useState<MetricType>('qebul_faizi');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [records, setRecords] = useState<StatisticalRecord[]>([]);
  const [summary, setSummary] = useState<DistrictSummary | null>(null);
  const [chartData, setChartData] = useState<ChartBarItem[]>([]);
  const [allDistricts, setAllDistricts] = useState<DistrictComparisonItem[]>([]);

  // Sorting
  const [sortField, setSortField] = useState<'rate' | 'count' | 'name'>('rate');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 20;

  // Sync if prop changes
  useEffect(() => {
    if (districtName) {
      setSelectedDistrict(districtName);
    }
  }, [districtName]);

  // Load district stats
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await statisticalService.getDistrictStats(
          selectedDistrict,
          selectedYear,
          institutionType,
          metricType,
          searchQuery
        );
        if (isMounted) {
          setRecords(res.records || []);
          setSummary(res.summary || null);
          setChartData(res.chartData || []);
          setAllDistricts(res.allDistrictsComparison || []);
          setCurrentPage(1);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [selectedDistrict, selectedYear, institutionType, metricType, searchQuery]);

  // Filtered & Sorted records
  const sortedRecords = useMemo(() => {
    const list = [...records];
    list.sort((a, b) => {
      let vA = sortField === 'rate' ? a.calculated_rate : sortField === 'count' ? a.total_count : a.institution_name;
      let vB = sortField === 'rate' ? b.calculated_rate : sortField === 'count' ? b.total_count : b.institution_name;
      if (typeof vA === 'string') {
        return sortAsc ? (vA as string).localeCompare(vB as string) : (vB as string).localeCompare(vA as string);
      }
      return sortAsc ? (vA as number) - (vB as number) : (vB as number) - (vA as number);
    });
    return list;
  }, [records, sortField, sortAsc]);

  const totalPages = Math.ceil(sortedRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* 1. BAŞLIQ VƏ RAYON TEZ KEÇİD ZOLAĞI */}
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>Reytinqlər və Statistika</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-blue-600 dark:text-blue-400">Rayon Statistikası</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{selectedDistrict}</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <MapPin className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              {selectedDistrict}: Statistik Göstəricilər və Reytinq Diaqramı
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Rayona aid bütün təhsil müəssisələrinin göstəriciləri, reytinq sıralaması və interaktiv vizual müqayisə diaqramı
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onGoToDistrictComparison && (
              <button
                onClick={onGoToDistrictComparison}
                className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Layers className="w-4 h-4" />
                Rayonlararası Müqayisə
              </button>
            )}
            {onBack && (
              <button
                onClick={onBack}
                className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Geri qayıt
              </button>
            )}
          </div>
        </div>

        {/* 8 Rayon / Şəhər Birbaşa Seçim Düymələri (Tələb 4) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            Rayon seçin:
          </span>
          {NAKHCHIVAN_DISTRICTS.map((d) => {
            const isActive = selectedDistrict.toLowerCase().includes(d.name.toLowerCase()) || d.name.toLowerCase().includes(selectedDistrict.toLowerCase());
            return (
              <button
                key={d.id}
                onClick={() => {
                  setSelectedDistrict(d.name);
                  if (onSelectDistrict) onSelectDistrict(d.name);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {d.shortName || d.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. FİLTR VƏ SEÇİM PANELİ (Tələb 8) */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* İl Seçimi */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Statistik İl:
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="2026">2026-cı il (Cari İl)</option>
              <option value="2025">2025-ci il (Baza İli)</option>
              <option value="2024">2024-cü il</option>
            </select>
          </div>

          {/* Təhsil Növü */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Təhsil Növü:
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setInstitutionType('orta')}
                className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                  institutionType === 'orta'
                    ? 'bg-blue-50 dark:bg-blue-950/70 border-blue-600 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <School className="w-3.5 h-3.5" />
                Orta Məktəb
              </button>
              <button
                type="button"
                onClick={() => setInstitutionType('ali')}
                className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                  institutionType === 'ali'
                    ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-600 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Ali / Kollec
              </button>
            </div>
          </div>

          {/* Göstərici Növü */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Statistik Göstərici:
            </label>
            <select
              value={metricType}
              onChange={(e) => setMetricType(e.target.value as MetricType)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="qebul_faizi">Qəbul Faizi %</option>
              <option value="mezun_sayi">Məzun Sayı</option>
              <option value="sagird_sayi">Şagird / Tələbə Sayı</option>
            </select>
          </div>

          {/* Axtarış */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Məktəb Axtarışı:
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Məktəb adı ilə axtar..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. RAYONUN ÜMUMİ STATİSTİK GÖSTƏRİCİLƏRİ (KPI KARTLARI) */}
      {summary && (
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Təhsil Müəssisəsi Sayı</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{summary.institutionsCount}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">müəssisə</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              {metricType === 'qebul_faizi' ? 'Cəmi Məzun Sayı' : 'Cəmi Say'}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{summary.totalCount}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">nəfər</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              {metricType === 'qebul_faizi' ? 'Qəbul Olan Məzunlar' : 'Uğurlu Göstərici'}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{summary.subCount1}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">nəfər</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs bg-gradient-to-br from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/20">
            <span className="text-[11px] font-bold text-blue-800 dark:text-blue-300 block mb-1">
              Rayonun Ümumi Qəbul Faizi
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-blue-700 dark:text-blue-300">{summary.weightedRate}%</span>
              <span className="text-[11px] font-bold text-slate-500">
                (MR-də #{summary.rankAcrossRepublic} yer)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 4. REYTİNQ DİAQRAMI (Tələb 5) */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              {selectedDistrict} Üzrə Məktəblərin Vizual Reytinq Diaqramı
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Hər sütunun yanında və ya üzərində dəqiq rəqəmlər göstərilir. Ən yüksək nəticə (Yaşıl), orta (Mavi), aşağı (Narıncı) vurğulanır.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              <span>Ən yüksək</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
              <span>Orta</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
              <span>Aşağı</span>
            </div>
          </div>
        </div>

        {/* Horizontal Bar Chart representation */}
        {chartData.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            Diaqram üçün göstərici tapılmadı
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-2 scrollbar-thin">
            {chartData.map((item) => {
              const percentage = Math.min(100, Math.max(5, item.calculatedRate));
              return (
                <div key={item.id} className="group flex items-center gap-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 p-1.5 rounded-xl transition">
                  {/* Sıra & Məktəb adı */}
                  <div className="w-44 sm:w-60 md:w-72 shrink-0 flex items-center gap-2">
                    <span className="w-6 text-center font-black text-slate-400 text-[11px]">
                      #{item.rank}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate text-[11px]" title={item.name}>
                      {item.shortName}
                    </span>
                  </div>

                  {/* Diaqram zolağı */}
                  <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-4 overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.isTop
                          ? 'bg-emerald-500 dark:bg-emerald-400'
                          : item.isBottom
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  {/* Dəqiq Rəqəmlər (Tələb 5: Yalnız qrafik deyil, yanında dəqiq rəqəmlər) */}
                  <div className="w-28 shrink-0 text-right font-black flex items-center justify-end gap-1.5">
                    <span className={`text-xs ${
                      item.isTop ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-900 dark:text-white'
                    }`}>
                      {item.calculatedRate}%
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ({item.subCount1}/{item.totalCount})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. MƏKTƏBLƏRİN MÜQAYİSƏLİ REYTİNQ CƏDVƏLİ (Tələb 4) */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <School className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              {selectedDistrict} Məktəblərinin Müqayisəli Cədvəli
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Cəmi {sortedRecords.length} təhsil müəssisəsi sıralanmışdır (başqa rayonun məktəbləri bura daxil deyil)
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Sırala:</span>
            <button
              onClick={() => {
                if (sortField === 'rate') setSortAsc(!sortAsc);
                else { setSortField('rate'); setSortAsc(false); }
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition flex items-center gap-1 ${
                sortField === 'rate'
                  ? 'bg-blue-50 dark:bg-blue-950 border-blue-500 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              Faizə görə
              <ArrowUpDown className="w-3 h-3" />
            </button>
            <button
              onClick={() => {
                if (sortField === 'count') setSortAsc(!sortAsc);
                else { setSortField('count'); setSortAsc(false); }
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition flex items-center gap-1 ${
                sortField === 'count'
                  ? 'bg-blue-50 dark:bg-blue-950 border-blue-500 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              Saya görə
              <ArrowUpDown className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-3 w-16 text-center">Sıra</th>
                <th className="py-3 px-4">Təhsil Müəssisəsinin Tam Adı</th>
                <th className="py-3 px-3">Müəssisə ID</th>
                <th className="py-3 px-3">Rayon</th>
                <th className="py-3 px-3 text-center">İl</th>
                <th className="py-3 px-3 text-center font-bold">
                  {metricType === 'qebul_faizi' ? 'Məzun Sayı' : 'Ümumi Say'}
                </th>
                <th className="py-3 px-3 text-center font-bold">
                  {metricType === 'qebul_faizi' ? 'Qəbul Olanlar' : 'Uğurlu Say'}
                </th>
                <th className="py-3 px-3 text-center font-black text-blue-700 dark:text-blue-300">
                  {metricType === 'qebul_faizi' ? 'Qəbul Faizi %' : 'Nəticə'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedRecords.map((r, i) => {
                const globalRank = (currentPage - 1) * pageSize + i + 1;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-2.5 px-3 text-center font-black text-slate-500">
                      #{globalRank}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                      {r.institution_name}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                      {r.institution_id}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      {r.district}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400">
                      {r.year}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                      {r.total_count} nəfər
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                      {r.sub_count_1} nəfər
                    </td>
                    <td className="py-2.5 px-3 text-center font-black">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs shadow-2xs">
                        {r.calculated_rate}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Səhifələmə */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Səhifə {currentPage} / {totalPages} (Cəmi {sortedRecords.length} məktəb)
            </div>
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => p - 1)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Əvvəlki
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Növbəti
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6. DİGƏR RAYONLARLA MÜQAYİSƏ CƏDVƏLİ (Tələb 4) */}
      {allDistricts.length > 0 && (
        <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Naxçıvan MR Rayonlarının Ümumi Sıralaması ({selectedYear}-ci il)
            </h3>
            {onGoToDistrictComparison && (
              <button
                onClick={onGoToDistrictComparison}
                className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                Ətraflı rayonlararası müqayisə
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {allDistricts.map((d, idx) => {
              const isCurrent = d.district === selectedDistrict;
              return (
                <div
                  key={d.district}
                  onClick={() => {
                    setSelectedDistrict(d.district);
                    if (onSelectDistrict) onSelectDistrict(d.district);
                  }}
                  className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-50 dark:bg-blue-950/70 border-blue-600 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span className="text-[10px] font-black text-slate-400 block">#{idx + 1}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate block" title={d.district}>
                    {d.district.replace(' rayonu', '').replace(' şəhəri', '')}
                  </span>
                  <span className="text-xs font-black text-blue-600 dark:text-blue-400 block mt-0.5">
                    {d.weightedRate}%
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {d.institutionsCount} məktəb
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
