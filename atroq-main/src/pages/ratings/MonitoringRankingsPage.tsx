// src/pages/ratings/MonitoringRankingsPage.tsx
// EDUNEX Monitorinqlər Üzrə Reytinqlər Hub Səhifəsi (Tələb 2.6)

import React, { useState, useEffect } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { MonitoringRankingSummary } from '../../types/ratings';
import { LineChart, School, Users, ChevronRight, Award, Calendar, Layers, CheckCircle2 } from 'lucide-react';

interface MonitoringRankingsPageProps {
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab: (tab: string, params?: Record<string, string>) => void;
}

export const MonitoringRankingsPage: React.FC<MonitoringRankingsPageProps> = ({
  onBack,
  onGoToHub,
  onNavigateTab
}) => {
  const [monitorings, setMonitorings] = useState<MonitoringRankingSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getMonitoringsRankingSummary();
        setMonitorings(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredMonitorings = monitorings.filter(m =>
    m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.grade.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <RatingPageLayout
      title="Monitorinqlər Üzrə Reytinqlər"
      subtitle="Bütün dövlət qiymətləndirmə monitorinqləri. Hər monitorinqin öz ayrıca nəticə və reytinq səhifəsi mövcuddur."
      categoryName="Monitorinq Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Monitorinq adı və ya sinif axtar..."
      showDistrictFilter={false}
      currentPage={1}
      totalPages={1}
      totalRecords={filteredMonitorings.length}
      pageSize={filteredMonitorings.length || 10}
      onPageChange={() => {}}
    >
      <div className="p-4 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>
            <strong>Xüsusi Qayda:</strong> Hər monitorinqin reytinq cədvəli tam müstəqildir. Monitorinqin üzərinə klikləməklə həmin monitorinq üzrə şagird və məktəb reytinqlərini ayrıca vərəqdə aça bilərsiniz.
          </span>
        </div>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3 px-3 w-16 text-center">Sıra</th>
            <th className="py-3 px-4">Monitorinqin Tam Adı</th>
            <th className="py-3 px-3 text-center">Mərhələ</th>
            <th className="py-3 px-3">Tarix</th>
            <th className="py-3 px-3 text-center">Sinif</th>
            <th className="py-3 px-3 text-center">Fənn</th>
            <th className="py-3 px-3 text-center">İştirakçı</th>
            <th className="py-3 px-3 text-center">Məktəb</th>
            <th className="py-3 px-3 text-center">Orta Bal</th>
            <th className="py-3 px-3 text-center">Orta Faiz %</th>
            <th className="py-3 px-4 text-right">Ayrıca Reytinq</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={11} className="py-12 text-center text-slate-400">
                Monitorinqlər yüklənir...
              </td>
            </tr>
          ) : filteredMonitorings.length === 0 ? (
            <tr>
              <td colSpan={11} className="py-12 text-center text-slate-400">
                Monitorinq tapılmadı.
              </td>
            </tr>
          ) : (
            filteredMonitorings.map((m, idx) => (
              <tr
                key={m.monitoringId}
                onClick={() => onNavigateTab('rating_monitoring_detail', { id: m.monitoringId })}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                title={`${m.title} monitorinqinin fərdi reytinq səhifəsini aç`}
              >
                <td className="py-3 px-3 text-center font-bold text-slate-500">
                  {idx + 1}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/70 border border-violet-200/50 dark:border-violet-800/50 flex items-center justify-center shrink-0 text-violet-600 dark:text-violet-400">
                      <LineChart className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {m.title}
                      </div>
                      <div className="text-[10.5px] text-slate-400 font-mono">
                        ID: {m.monitoringId}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-center">
                  <span className="px-2 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-bold text-[11px]">
                    {m.stageIndex === 1 ? 'I Monitorinq' : m.stageIndex === 2 ? 'II Monitorinq' : 'III Monitorinq'}
                  </span>
                </td>
                <td className="py-3 px-3 text-slate-500 font-medium">
                  {m.date}
                </td>
                <td className="py-3 px-3 text-center">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-[11px] text-slate-700 dark:text-slate-300">
                    {m.grade}
                  </span>
                </td>
                <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300 font-medium">
                  {m.subject}
                </td>
                <td className="py-3 px-3 text-center font-bold text-slate-900 dark:text-white">
                  {m.participantCount} şagird
                </td>
                <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300 font-semibold">
                  {m.participatingSchoolsCount} məktəb
                </td>
                <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    {m.avgScore} bal
                  </span>
                </td>
                <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                  {m.avgPercentage}%
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs transition-all shadow-2xs group-hover:scale-105 cursor-pointer"
                  >
                    <span>Səhifəni Aç</span>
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
