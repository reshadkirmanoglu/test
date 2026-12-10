// src/pages/ratings/CityRankingsPage.tsx
// EDUNEX Şəhərlər Üzrə Reytinq Səhifəsi (Tələb 2.4)
// Rayon reytinqi ilə şəhər reytinqi qətiyyən qarışdırılmır.

import React, { useState, useEffect } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { CityRankingRow } from '../../types/ratings';
import { Building2, School, Users, ChevronRight } from 'lucide-react';

interface CityRankingsPageProps {
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab: (tab: string, params?: Record<string, string>) => void;
}

export const CityRankingsPage: React.FC<CityRankingsPageProps> = ({
  onBack,
  onGoToHub,
  onNavigateTab
}) => {
  const [cities, setCities] = useState<CityRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getCitiesRanking();
        setCities(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredCities = cities.filter(c =>
    c.cityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.region.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <RatingPageLayout
      title="Şəhərlər Üzrə Reytinq Cədvəli"
      subtitle="Naxçıvan Muxtar Respublikasının şəhər mərkəzləri və şəhər tipli inzibati ərazilərinin göstəriciləri"
      categoryName="Şəhər Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Şəhər adı axtar..."
      showDistrictFilter={false}
      currentPage={1}
      totalPages={1}
      totalRecords={filteredCities.length}
      pageSize={filteredCities.length || 10}
      onPageChange={() => {}}
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3.5 px-3 w-16 text-center">Sıra</th>
            <th className="py-3.5 px-4">Şəhərin Adı</th>
            <th className="py-3.5 px-3">Aid Olduğu İnzibati Region</th>
            <th className="py-3.5 px-3 text-center">Məktəb Sayı</th>
            <th className="py-3.5 px-3 text-center">İştirakçı Sayı</th>
            <th className="py-3.5 px-3 text-center">Orta Bal</th>
            <th className="py-3.5 px-3 text-center">Müvəffəqiyyət %</th>
            <th className="py-3.5 px-3 text-center">Keyfiyyət %</th>
            <th className="py-3.5 px-4 text-right">Şəhər Məktəbləri</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={9} className="py-12 text-center text-slate-400">
                Məlumatlar yüklənir...
              </td>
            </tr>
          ) : filteredCities.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-12 text-center text-slate-400">
                Şəhər tapılmadı.
              </td>
            </tr>
          ) : (
            filteredCities.map((c) => (
              <tr
                key={c.cityId}
                onClick={() => onNavigateTab('rating_schools', { district: c.cityName })}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                title={`${c.cityName} məktəblərinin reytinqini açmaq üçün klikləyin`}
              >
                <td className="py-3.5 px-3 text-center">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-xl font-black text-xs ${
                      c.rank === 1
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 ring-2 ring-amber-400/30'
                        : c.rank === 2
                        ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                        : c.rank === 3
                        ? 'bg-amber-50 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {c.rank}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-200/50 dark:border-cyan-800/50 flex items-center justify-center shrink-0 text-cyan-600 dark:text-cyan-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors text-sm">
                        {c.cityName}
                      </div>
                      <div className="text-[10.5px] text-slate-400 font-medium">
                        Şəhər İnzibati Mərkəzi
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-3 font-medium text-slate-600 dark:text-slate-300">
                  {c.region}
                </td>
                <td className="py-3.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                  {c.schoolCount} məktəb
                </td>
                <td className="py-3.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                  {c.studentCount}
                </td>
                <td className="py-3.5 px-3 text-center font-black text-slate-900 dark:text-white">
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300">
                    {c.avgScore} bal
                  </span>
                </td>
                <td className="py-3.5 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                  {c.successRate}%
                </td>
                <td className="py-3.5 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                  {c.qualityRate}%
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950 hover:bg-cyan-100 text-cyan-700 dark:text-cyan-300 font-bold text-xs transition-all shadow-2xs group-hover:scale-105"
                  >
                    <span>Məktəbləri Gör</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};
