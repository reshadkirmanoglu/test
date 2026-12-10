// src/pages/ratings/DistrictRankingsPage.tsx
// EDUNEX Rayonlar Üzrə Reytinq Səhifəsi (Tələb 2.4)
// Yalnız və yalnız 7 İnzibati Rayon (Şəhər ayrılığını qoruyaraq)

import React, { useState, useEffect } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { DistrictRankingRow } from '../../types/ratings';
import { MapPin, School, Users, ChevronRight, Award } from 'lucide-react';

interface DistrictRankingsPageProps {
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab: (tab: string, params?: Record<string, string>) => void;
}

export const DistrictRankingsPage: React.FC<DistrictRankingsPageProps> = ({
  onBack,
  onGoToHub,
  onNavigateTab
}) => {
  const [districts, setDistricts] = useState<DistrictRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getDistrictsRanking();
        setDistricts(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredDistricts = districts.filter(d =>
    d.districtName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.center.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <RatingPageLayout
      title="Rayonlar Üzrə Reytinq Cədvəli"
      subtitle="Naxçıvan Muxtar Respublikasının 7 inzibati rayonunun müqayisəli akademik göstəriciləri"
      categoryName="Rayon Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Rayon adı və ya mərkəz axtar..."
      showDistrictFilter={false}
      currentPage={1}
      totalPages={1}
      totalRecords={filteredDistricts.length}
      pageSize={filteredDistricts.length || 10}
      onPageChange={() => {}}
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3.5 px-3 w-16 text-center">Sıra</th>
            <th className="py-3.5 px-4">Rayonun Adı</th>
            <th className="py-3.5 px-3">İnzibati Mərkəzi</th>
            <th className="py-3.5 px-3 text-center">Məktəb Sayı</th>
            <th className="py-3.5 px-3 text-center">İştirakçı Sayı</th>
            <th className="py-3.5 px-3 text-center">Orta Bal</th>
            <th className="py-3.5 px-3 text-center">Müvəffəqiyyət %</th>
            <th className="py-3.5 px-3 text-center">Keyfiyyət %</th>
            <th className="py-3.5 px-4 text-right">Məktəblərə Keçid</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={9} className="py-12 text-center text-slate-400">
                Məlumatlar yüklənir...
              </td>
            </tr>
          ) : filteredDistricts.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-12 text-center text-slate-400">
                Rayon tapılmadı.
              </td>
            </tr>
          ) : (
            filteredDistricts.map((d) => (
              <tr
                key={d.districtId}
                onClick={() => onNavigateTab('statistical_district', { district: d.districtName })}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                title={`${d.districtName} statistikası və diaqramını açmaq üçün klikləyin`}
              >
                <td className="py-3.5 px-3 text-center">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-xl font-black text-xs ${
                      d.rank === 1
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 ring-2 ring-amber-400/30'
                        : d.rank === 2
                        ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                        : d.rank === 3
                        ? 'bg-amber-50 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {d.rank}
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/70 border border-purple-200/50 dark:border-purple-800/50 flex items-center justify-center shrink-0 text-purple-600 dark:text-purple-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors text-sm">
                        {d.districtName}
                      </div>
                      <div className="text-[10.5px] text-slate-400 font-medium">
                        İnzibati Ərazi Vahidi
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-3 font-medium text-slate-600 dark:text-slate-300">
                  {d.center}
                </td>
                <td className="py-3.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                  {d.schoolCount} məktəb
                </td>
                <td className="py-3.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                  {d.studentCount}
                </td>
                <td className="py-3.5 px-3 text-center font-black text-slate-900 dark:text-white">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    {d.avgScore} bal
                  </span>
                </td>
                <td className="py-3.5 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                  {d.successRate}%
                </td>
                <td className="py-3.5 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                  {d.qualityRate}%
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-bold text-xs transition-all shadow-2xs group-hover:scale-105"
                  >
                    <span>Statistika & Diaqram</span>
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
