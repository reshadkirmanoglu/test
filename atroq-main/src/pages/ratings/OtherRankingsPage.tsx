// src/pages/ratings/OtherRankingsPage.tsx
// EDUNEX Liseylərə Qəbul Reytinqi Səhifəsi
// Heydər Əliyev adına Hərbi Lisey və təmayüllü liseylərə qəbul

import React, { useState, useEffect } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { OtherRankingRow } from '../../types/ratings';
import { Trophy, Award, School, User, CheckCircle2 } from 'lucide-react';

interface OtherRankingsPageProps {
  category?: 'lyceum';
  onBack: () => void;
  onGoToHub: () => void;
}

export const OtherRankingsPage: React.FC<OtherRankingsPageProps> = ({
  category = 'lyceum',
  onBack,
  onGoToHub
}) => {
  const [rows, setRows] = useState<OtherRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getOtherRankings('lyceum');
        setRows(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filtered = rows.filter(r => {
    if (selectedDistrict !== 'all' && !r.district.toLowerCase().includes(selectedDistrict.toLowerCase())) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return r.fullName.toLowerCase().includes(q) || r.schoolName.toLowerCase().includes(q) || r.category.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <RatingPageLayout
      title="Heydər Əliyev adına Hərbi Lisey və Xüsusi Liseylərə Qəbul Reytinqi"
      subtitle="Heydər Əliyev adına Hərbi Lisey və təmayüllü liseylərə qəbul olan şagirdlərin sıralaması"
      categoryName="Liseylərə Qəbul"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Şagird adı, lisey və ya məktəb axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={setSelectedDistrict}
      showDistrictFilter={true}
      currentPage={1}
      totalPages={1}
      totalRecords={filtered.length}
      pageSize={filtered.length || 10}
      onPageChange={() => {}}
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3 px-3 w-16 text-center">Sıra</th>
            <th className="py-3 px-4">Şagirdin Tam Adı</th>
            <th className="py-3 px-3">Məktəb</th>
            <th className="py-3 px-3">Rayon / Şəhər</th>
            <th className="py-3 px-3">Lisey / İxtisas</th>
            <th className="py-3 px-3 text-center">Mükafat / Nəticə</th>
            <th className="py-3 px-3 text-center">Topladığı Bal</th>
            <th className="py-3 px-3 text-center">Faiz %</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr><td colSpan={8} className="py-12 text-center text-slate-400">Məlumatlar yüklənir...</td></tr>
          ) : filtered.length === 0 ? (
            <tr><td colSpan={8} className="py-12 text-center text-slate-400">Nəticə tapılmadı.</td></tr>
          ) : (
            filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                <td className="py-3 px-3 text-center font-black text-slate-500">
                  #{r.rank}
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {r.fullName}
                </td>
                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium">
                  {r.schoolName}
                </td>
                <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                  {r.district}
                </td>
                <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">{r.category}</span>
                </td>
                <td className="py-3 px-3 text-center">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                      r.award === 'Qızıl'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                        : r.award === 'Gümüş'
                        ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200 border border-slate-300'
                        : r.award === 'Bürünc'
                        ? 'bg-amber-50 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 border border-amber-800'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>{r.award}</span>
                  </span>
                </td>
                <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                  {r.score} bal
                </td>
                <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                  {r.percentage}%
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};
