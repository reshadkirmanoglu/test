// src/pages/ratings/SchoolRankingsPage.tsx
// EDUNEX Məktəblər Üzrə Reytinq Səhifəsi (Tələb 2.1)

import React, { useState, useEffect, useMemo } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { SchoolRankingRow } from '../../types/ratings';
import { School, Award, Users, ChevronRight, TrendingUp } from 'lucide-react';

interface SchoolRankingsPageProps {
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab?: (tab: string, params?: Record<string, string>) => void;
  initialDistrict?: string;
  initialType?: string;
}

export const SchoolRankingsPage: React.FC<SchoolRankingsPageProps> = ({
  onBack,
  onGoToHub,
  onNavigateTab,
  initialDistrict = 'all',
  initialType = 'all'
}) => {
  const [schools, setSchools] = useState<SchoolRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>(initialDistrict);
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [sortBy, setSortBy] = useState<string>('avgScore');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getSchoolsRanking({
          district: selectedDistrict,
          searchQuery,
          year: selectedYear
        });
        setSchools(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedDistrict, searchQuery, selectedYear]);

  // Sorting
  const sortedSchools = useMemo(() => {
    let list = [...schools];
    if (initialType === 'lisey') {
      list = list.filter(s => s.type === 'lisey' || s.schoolName.toLowerCase().includes('lisey'));
    } else if (initialType === 'rayon') {
      list = list.filter(s => !s.district.includes('şəhəri'));
    }

    if (sortBy === 'avgScore') {
      list.sort((a, b) => b.avgScore - a.avgScore);
    } else if (sortBy === 'successRate') {
      list.sort((a, b) => b.successRate - a.successRate);
    } else if (sortBy === 'participantCount') {
      list.sort((a, b) => b.participantCount - a.participantCount);
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.schoolName.localeCompare(b.schoolName, 'az'));
    }
    return list.map((s, idx) => ({ ...s, rank: idx + 1 }));
  }, [schools, sortBy, initialType]);

  // Pagination
  const totalRecords = sortedSchools.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedSchools.slice(start, start + pageSize);
  }, [sortedSchools, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="Məktəblər Üzrə Akademik Reytinq"
      subtitle="Naxçıvan Muxtar Respublikasının ümumtəhsil məktəbləri və liseylərinin nəticələri"
      categoryName="Məktəb Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Məktəb adı, ID və ya rayon axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      sortBy={sortBy}
      onSortByChange={setSortBy}
      sortOptions={[
        { label: 'Orta Bal (Yüksəkdən aşağı)', value: 'avgScore' },
        { label: 'Müvəffəqiyyət Faizi (%)', value: 'successRate' },
        { label: 'İştirakçı Sayı', value: 'participantCount' },
        { label: 'Məktəb Adı (A-Z)', value: 'name' }
      ]}
      onResetFilters={() => {
        setSearchQuery('');
        setSelectedDistrict('all');
        setSortBy('avgScore');
        setCurrentPage(1);
      }}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3 px-3 w-16 text-center">Sıra</th>
            <th className="py-3 px-4">Məktəbin Tam Adı</th>
            <th className="py-3 px-3">Rayon / Şəhər</th>
            <th className="py-3 px-3 text-center">İştirakçı</th>
            <th className="py-3 px-3 text-center">Orta Bal</th>
            <th className="py-3 px-3 text-center">Müvəffəqiyyət %</th>
            <th className="py-3 px-3 text-center">Keyfiyyət %</th>
            <th className="py-3 px-3 text-right">Ətraflı</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={8} className="py-12 text-center text-slate-400">
                Məlumatlar yüklənir...
              </td>
            </tr>
          ) : paginatedData.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-12 text-center text-slate-400">
                Axtarışa uyğun məktəb tapılmadı.
              </td>
            </tr>
          ) : (
            paginatedData.map((sch) => {
              const isTop3 = sch.rank <= 3;
              return (
                <tr
                  key={sch.schoolId}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                  onClick={() => {
                    if (onNavigateTab) {
                      onNavigateTab('rating_students_general', { school: sch.schoolName });
                    }
                  }}
                >
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-xl font-black text-xs ${
                        sch.rank === 1
                          ? 'atroq-rank-1'
                          : sch.rank === 2
                          ? 'atroq-rank-2'
                          : sch.rank === 3
                          ? 'atroq-rank-3'
                          : 'text-slate-500 dark:text-slate-400 font-bold'
                      }`}
                    >
                      {sch.rank}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/50 dark:border-indigo-800/50 flex items-center justify-center shrink-0 text-indigo-600 dark:text-indigo-400">
                        <School className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {sch.schoolName}
                        </div>
                        <div className="text-[10.5px] text-slate-400 font-mono mt-0.5">
                          ID: {sch.schoolId} • {sch.type === 'lisey' ? 'Lisey/Gimnaziya' : 'Tam Orta Məktəb'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-medium">
                    {sch.district}
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                    {sch.participantCount}
                  </td>
                  <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                      {sch.avgScore} bal
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                    {sch.successRate}%
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                    {sch.qualityRate}%
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900 text-slate-600 dark:text-slate-300 hover:text-indigo-600 font-semibold text-[11px] transition-colors"
                    >
                      <span>Şagirdlər</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};
