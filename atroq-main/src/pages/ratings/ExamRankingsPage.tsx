// src/pages/ratings/ExamRankingsPage.tsx
// EDUNEX İmtahanlar Üzrə Reytinq Səhifəsi (Tələb 2.5)

import React, { useState, useEffect } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { ExamRankingSummary } from '../../types/ratings';
import { FileCheck2, School, Users, ChevronRight, Award, Calendar } from 'lucide-react';

interface ExamRankingsPageProps {
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab: (tab: string, params?: Record<string, string>) => void;
}

export const ExamRankingsPage: React.FC<ExamRankingsPageProps> = ({
  onBack,
  onGoToHub,
  onNavigateTab
}) => {
  const [exams, setExams] = useState<ExamRankingSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getExamsRankingSummary();
        setExams(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredExams = exams.filter(e =>
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.grade.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <RatingPageLayout
      title="İmtahanlar Üzrə Reytinq Cədvəlləri"
      subtitle="Keçirilmiş bütün sınaq və buraxılış imtahanlarının iştirakçı göstəriciləri və sıralaması"
      categoryName="İmtahan Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="İmtahan adı və ya fənn axtar..."
      showDistrictFilter={false}
      currentPage={1}
      totalPages={1}
      totalRecords={filteredExams.length}
      pageSize={filteredExams.length || 10}
      onPageChange={() => {}}
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3 px-3 w-16 text-center">Sıra</th>
            <th className="py-3 px-4">İmtahanın Adı</th>
            <th className="py-3 px-3">Tarix</th>
            <th className="py-3 px-3 text-center">Sinif</th>
            <th className="py-3 px-3 text-center">Fənn</th>
            <th className="py-3 px-3 text-center">İştirakçı</th>
            <th className="py-3 px-3 text-center">İştirakçı Məktəb</th>
            <th className="py-3 px-3 text-center">Orta Bal</th>
            <th className="py-3 px-3 text-center">Ən Yüksək Bal</th>
            <th className="py-3 px-4 text-right">Reytinq Səhifəsi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={10} className="py-12 text-center text-slate-400">
                Məlumatlar yüklənir...
              </td>
            </tr>
          ) : filteredExams.length === 0 ? (
            <tr>
              <td colSpan={10} className="py-12 text-center text-slate-400">
                İmtahan tapılmadı.
              </td>
            </tr>
          ) : (
            filteredExams.map((ex, idx) => (
              <tr
                key={ex.examId}
                onClick={() => onNavigateTab('rating_monitoring_detail', { id: ex.examId })}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                title={`${ex.title} imtahanının ayrıca reytinq səhifəsini aç`}
              >
                <td className="py-3 px-3 text-center font-bold text-slate-500">
                  {idx + 1}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/70 border border-rose-200/50 dark:border-rose-800/50 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
                      <FileCheck2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {ex.title}
                      </div>
                      <div className="text-[10.5px] text-slate-400 font-mono">
                        ID: {ex.examId} • {ex.examType}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-slate-500 font-medium">
                  {ex.date}
                </td>
                <td className="py-3 px-3 text-center">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-[11px] text-slate-700 dark:text-slate-300">
                    {ex.grade}
                  </span>
                </td>
                <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300 font-medium">
                  {ex.subject}
                </td>
                <td className="py-3 px-3 text-center font-bold text-slate-900 dark:text-white">
                  {ex.participantCount} şagird
                </td>
                <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300 font-semibold">
                  {ex.participatingSchoolsCount} məktəb
                </td>
                <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                    {ex.avgScore} bal
                  </span>
                </td>
                <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                  {ex.topScore} / {ex.maxPossibleScore}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-bold text-xs transition-all shadow-2xs group-hover:scale-105"
                  >
                    <span>Reytinqə Bax</span>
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
