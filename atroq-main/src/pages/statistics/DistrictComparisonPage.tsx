// src/pages/statistics/DistrictComparisonPage.tsx
// EDUNEX: Rayonlararası Statistik Müqayisə Səhifəsi (Tələb 6)

import React, { useState, useEffect, useMemo } from 'react';
import {
  Layers,
  MapPin,
  BarChart3,
  Building2,
  Calendar,
  CheckSquare,
  Square,
  Trophy,
  ArrowUpDown,
  ChevronRight,
  School,
  TrendingUp,
  Info,
  CheckCircle2
} from 'lucide-react';
import { statisticalService } from '../../lib/statisticalDataService';
import {
  DistrictComparisonItem,
  StatisticalRecord,
  InstitutionType,
  MetricType
} from '../../types/statisticalData';
import { NAKHCHIVAN_DISTRICTS } from '../../lib/nakhchivanData';

interface DistrictComparisonPageProps {
  onBack?: () => void;
  onSelectDistrict?: (distName: string) => void;
}

export const DistrictComparisonPage: React.FC<DistrictComparisonPageProps> = ({
  onBack,
  onSelectDistrict
}) => {
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('orta');
  const [metricType, setMetricType] = useState<MetricType>('qebul_faizi');

  // Selected districts for multi-comparison (default all 8)
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>([
    'Naxçıvan şəhəri',
    'Babək rayonu',
    'Şərur rayonu',
    'Ordubad rayonu',
    'Culfa rayonu',
    'Kəngərli rayonu',
    'Şahbuz rayonu',
    'Sədərək rayonu'
  ]);

  const [loading, setLoading] = useState<boolean>(true);
  const [districtsData, setDistrictsData] = useState<DistrictComparisonItem[]>([]);
  const [schoolsBreakdown, setSchoolsBreakdown] = useState<StatisticalRecord[]>([]);

  // Toggle district selection
  const handleToggleDistrict = (distName: string) => {
    setSelectedDistricts((prev) => {
      if (prev.includes(distName)) {
        if (prev.length <= 1) return prev; // Keep at least one
        return prev.filter((d) => d !== distName);
      } else {
        return [...prev, distName];
      }
    });
  };

  // Select all or reset
  const handleSelectAll = () => {
    setSelectedDistricts(NAKHCHIVAN_DISTRICTS.map((d) => d.name));
  };

  // Load comparison data
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await statisticalService.getDistrictComparison(
          selectedDistricts,
          selectedYear,
          institutionType,
          metricType
        );
        if (isMounted) {
          setDistrictsData(res.districts || []);
          setSchoolsBreakdown(res.schoolsBreakdown || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [selectedDistricts, selectedYear, institutionType, metricType]);

  // Overall combined weighted metrics for selected districts
  const combinedSummary = useMemo(() => {
    let totalInst = 0;
    let totalCount = 0;
    let totalSub1 = 0;
    districtsData.forEach((d) => {
      totalInst += d.institutionsCount;
      totalCount += d.totalCount;
      totalSub1 += d.subCount1;
    });
    const weightedRate = totalCount > 0 ? parseFloat(((totalSub1 / totalCount) * 100).toFixed(1)) : 0;
    return {
      totalInst,
      totalCount,
      totalSub1,
      weightedRate
    };
  }, [districtsData]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* 1. BAŞLIQ */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Reytinqlər və Statistika</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-blue-600 dark:text-blue-400">Rayonlararası Müqayisə</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            Rayonlararası Statistik Müqayisə Sistemi
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            İki və ya daha çox rayonun ümumi göstəricilərinin, məktəblərinin və qəbul faizlərinin real çəkili riyazi müqayisəsi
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

      {/* 2. MÜQAYİSƏ PARAMETRLƏRİ VƏ ÇOXLU RAYON SEÇİMİ (Tələb 6 & 8) */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4 border-b border-slate-100 dark:border-slate-800 text-xs">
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
              <option value="2026">2026-cı il (Cari Tədris İli)</option>
              <option value="2025">2025-ci il (Baza İli)</option>
              <option value="2024">2024-cü il</option>
            </select>
          </div>

          {/* Təhsil növü */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Təhsil Növü:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setInstitutionType('orta')}
                className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  institutionType === 'orta'
                    ? 'bg-blue-50 dark:bg-blue-950 border-blue-600 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <School className="w-3.5 h-3.5" />
                Orta Məktəblər
              </button>
              <button
                type="button"
                onClick={() => setInstitutionType('ali')}
                className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  institutionType === 'ali'
                    ? 'bg-indigo-50 dark:bg-indigo-950 border-indigo-600 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Ali / Kollec
              </button>
            </div>
          </div>

          {/* Göstərici növü */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Müqayisə Edilən Göstərici:
            </label>
            <select
              value={metricType}
              onChange={(e) => setMetricType(e.target.value as MetricType)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="qebul_faizi">Qəbul Faizi % (DİM və Kollec)</option>
              <option value="mezun_sayi">Məzun Sayı</option>
              <option value="sagird_sayi">Şagird / Tələbə Sayı</option>
            </select>
          </div>
        </div>

        {/* Çoxlu Rayon Seçim Qutuları (Multi-select) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              Müqayisə üçün rayonları seçin ({selectedDistricts.length} rayon seçilib):
            </span>
            <button
              onClick={handleSelectAll}
              className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
            >
              Bütün rayonları seç
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {NAKHCHIVAN_DISTRICTS.map((d) => {
              const isSelected = selectedDistricts.includes(d.name);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleToggleDistrict(d.name)}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer text-center ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                      : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {isSelected ? <CheckSquare className="w-3.5 h-3.5 shrink-0" /> : <Square className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
                  <span className="truncate">{d.shortName || d.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. SEÇİLMİŞ RAYONLARIN BİRGƏ STATİSTİKASI (KPI KARTLARI) */}
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Müqayisə Edilən Rayonlar</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{districtsData.length}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">rayon/şəhər</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Cəmi Məktəb Sayı</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{combinedSummary.totalInst}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">məktəb</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Cəmi Kontingent / Məzun</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{combinedSummary.totalCount}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">nəfər</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs bg-gradient-to-br from-emerald-50/50 to-blue-50/50 dark:from-emerald-950/20 dark:to-blue-950/20">
          <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block mb-1">
            Çəkili Ümumi Qəbul Faizi
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">{combinedSummary.weightedRate}%</span>
            <span className="text-[10px] text-slate-400">
              ({combinedSummary.totalSub1} / {combinedSummary.totalCount})
            </span>
          </div>
        </div>
      </div>

      {/* 4. MÜQAYİSƏLİ REYTİNQ DİAQRAMI (Tələb 6) */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Seçilmiş Rayonların Müqayisəli Reytinq Diaqramı
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Rayonlar üzrə göstəricilər real məktəb kontingentinin cəmi və çəkili nisbəti əsasında hesablanmışdır (sadə ortalama deyil)
            </p>
          </div>
        </div>

        {/* Side-by-side or stacked comparative bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {districtsData.map((d, index) => {
            const isFirst = index === 0;
            return (
              <div
                key={d.district}
                className={`p-4 rounded-2xl border transition ${
                  isFirst
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/80 shadow-xs'
                    : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    isFirst ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}>
                    #{d.rank} Yer
                  </span>
                  <span className="text-xs text-slate-400">{d.institutionsCount} məktəb</span>
                </div>

                <h4 className="text-sm font-black text-slate-900 dark:text-white truncate" title={d.district}>
                  {d.district}
                </h4>

                {/* Progress bar */}
                <div className="my-3 bg-slate-200 dark:bg-slate-700 rounded-full h-3.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isFirst ? 'bg-emerald-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(10, d.weightedRate))}%` }}
                  />
                </div>

                {/* Rəqəmlər */}
                <div className="flex items-baseline justify-between text-xs pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[11px] text-slate-500">Qəbul Faizi:</span>
                  <span className="text-base font-black text-blue-700 dark:text-blue-300">
                    {d.weightedRate}%
                  </span>
                </div>
                <div className="flex items-baseline justify-between text-[11px] text-slate-500 mt-0.5">
                  <span>Qəbul / Məzun:</span>
                  <span className="font-mono font-bold">{d.subCount1} / {d.totalCount}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. RAYONLARIN MÜQAYİSƏLİ REYTİNQ CƏDVƏLİ (Tələb 6) */}
      <div className="max-w-7xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            Rayonların Sıralama və Göstərici Cədvəli
          </h3>
          <span className="text-xs text-slate-400">{districtsData.length} rayon müqayisə edilir</span>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-3 w-16 text-center">Sıra</th>
                <th className="py-3 px-4">Rayon / Şəhər</th>
                <th className="py-3 px-3 text-center">Məktəb Sayı</th>
                <th className="py-3 px-3 text-center">Cəmi Məzun Sayı</th>
                <th className="py-3 px-3 text-center">Qəbul Olanlar</th>
                <th className="py-3 px-3 text-center font-black text-blue-700 dark:text-blue-300">Çəkili Qəbul Faizi %</th>
                <th className="py-3 px-3 text-center">Əməliyyat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {districtsData.map((d) => (
                <tr key={d.district} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <td className="py-3 px-3 text-center font-black text-slate-500">
                    #{d.rank}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    {d.district}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                    {d.institutionsCount}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                    {d.totalCount} nəfər
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                    {d.subCount1} nəfər
                  </td>
                  <td className="py-3 px-3 text-center font-black">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs shadow-2xs">
                      {d.weightedRate}%
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {onSelectDistrict && (
                      <button
                        onClick={() => onSelectDistrict(d.district)}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                      >
                        Məktəblərə bax →
                      </button>
                    )}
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
