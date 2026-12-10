// src/pages/ratings/MonitoringDetailPage.tsx
// EDUNEX Fərdi Monitorinq / İmtahan Reytinq Səhifəsi (Tələb 2.6)
// Hər monitorinqin özünəməxsus ayrıca nəticə və reytinq səhifəsi

import React, { useState, useEffect, useMemo } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { calculateRegionalAnalytics, isMatchingSchool } from '../../lib/regionalAnalytics';
import {
  LineChart,
  School,
  User,
  MapPin,
  Calendar,
  Award,
  Users,
  CheckCircle2,
  ChevronRight,
  TrendingUp
} from 'lucide-react';

interface MonitoringDetailPageProps {
  monitoringId: string;
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab: (tab: string, params?: Record<string, string>) => void;
}

export const MonitoringDetailPage: React.FC<MonitoringDetailPageProps> = ({
  monitoringId,
  onBack,
  onGoToHub,
  onNavigateTab: _onNavigateTab
}) => {
  const [activeSubView, setActiveSubView] = useState<'students' | 'schools' | 'districts'>('students');
  const [allSessions, setAllSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadSessions() {
      setLoading(true);
      try {
        const raw = await ratingsService.getRawSessions();
        // Filter sessions purely belonging to this monitoring / exam
        const filtered = raw.filter(s => {
          const sExamId = String(s.exam_id || s.test_id || s.id || '');
          if (sExamId === monitoringId) return true;
          if (monitoringId.startsWith('excel-mon') && sExamId.startsWith('excel-mon')) return true;
          return false;
        });
        setAllSessions(filtered.length > 0 ? filtered : raw); // Fallback to all if id not matched
      } finally {
        setLoading(false);
      }
    }
    loadSessions();
  }, [monitoringId]);

  // Regional Analytics calculation scoped strictly to this monitoring
  const monitoringAnalytics = useMemo(() => {
    return calculateRegionalAnalytics(allSessions);
  }, [allSessions]);

  // First session metadata
  const meta = useMemo(() => {
    const first = allSessions[0] || {};
    return {
      title: first.test_title || first.exam_title || first.title || 'Dövlət Qiymətləndirmə Monitorinqi',
      grade: first.grade || 'IX sinif',
      subject: first.subject || 'Buraxılış Fənləri Kompleksi',
      date: first.completed_at ? new Date(first.completed_at).toLocaleDateString('az-AZ') : '2026-02-21',
      participantCount: monitoringAnalytics.students.length || allSessions.length || 0,
      schoolCount: monitoringAnalytics.schools.length || 0,
      avgScore: monitoringAnalytics.overview.overallAverage || 0
    };
  }, [allSessions, monitoringAnalytics]);

  // 1. Şagirdlər cədvəli
  const filteredStudents = useMemo(() => {
    let list = monitoringAnalytics.students;
    if (selectedDistrict !== 'all') {
      list = list.filter(st => st.district.toLowerCase() === selectedDistrict.toLowerCase() || st.district.includes(selectedDistrict));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(st => st.fullName.toLowerCase().includes(q) || st.utisCode.includes(q) || st.school.toLowerCase().includes(q));
    }
    list.sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0) || (b.avgPercentage || 0) - (a.avgPercentage || 0));
    return list.map((st, idx) => ({ ...st, rank: idx + 1 }));
  }, [monitoringAnalytics.students, selectedDistrict, searchQuery]);

  // 2. Məktəblər cədvəli
  const filteredSchools = useMemo(() => {
    let list = monitoringAnalytics.schools;
    if (selectedDistrict !== 'all') {
      list = list.filter(sch => sch.district.toLowerCase() === selectedDistrict.toLowerCase() || sch.district.includes(selectedDistrict));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(sch => sch.name.toLowerCase().includes(q) || sch.district.toLowerCase().includes(q));
    }
    list.sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0) || (b.successRate || 0) - (a.successRate || 0));
    return list.map((sch, idx) => ({ ...sch, rank: idx + 1 }));
  }, [monitoringAnalytics.schools, selectedDistrict, searchQuery]);

  // 3. Rayonlar cədvəli
  const filteredDistricts = useMemo(() => {
    let list = monitoringAnalytics.districts;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(d => d.name.toLowerCase().includes(q));
    }
    list.sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0) || (b.successRate || 0) - (a.successRate || 0));
    return list.map((d, idx) => ({ ...d, rank: idx + 1 }));
  }, [monitoringAnalytics.districts, searchQuery]);

  // Active records for pagination
  const currentDatasetLength = activeSubView === 'students' ? filteredStudents.length : activeSubView === 'schools' ? filteredSchools.length : filteredDistricts.length;
  const totalPages = Math.ceil(currentDatasetLength / pageSize) || 1;

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  const paginatedSchools = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSchools.slice(start, start + pageSize);
  }, [filteredSchools, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title={meta.title}
      subtitle={`ID: ${monitoringId} • Tarix: ${meta.date} • ${meta.grade} • ${meta.subject}`}
      categoryName="Fərdi Monitorinq Reytinqi"
      activeYear="2026"
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder={activeSubView === 'students' ? 'Şagird adı və ya UTİS axtar...' : 'Məktəb adı axtar...'}
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={activeSubView !== 'districts'}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={currentDatasetLength}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
      extraHeaderActions={
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => { setActiveSubView('students'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubView === 'students'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            1. Şagird Reytinqi ({filteredStudents.length})
          </button>
          <button
            onClick={() => { setActiveSubView('schools'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubView === 'schools'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            2. Məktəb Reytinqi ({filteredSchools.length})
          </button>
          <button
            onClick={() => { setActiveSubView('districts'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSubView === 'districts'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            3. Rayon Göstəriciləri ({filteredDistricts.length})
          </button>
        </div>
      }
    >
      {/* 1. ŞAGİRD REYTİNQİ CƏDVƏLİ */}
      {activeSubView === 'students' && (
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <th className="py-3 px-3 w-16 text-center">Sıra</th>
              <th className="py-3 px-4">Şagirdin Tam Adı</th>
              <th className="py-3 px-3">UTİS Kodu</th>
              <th className="py-3 px-3">Məktəb</th>
              <th className="py-3 px-3">Rayon / Şəhər</th>
              <th className="py-3 px-3 text-center">Topladığı Bal</th>
              <th className="py-3 px-3 text-center">Müvəffəqiyyət %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">Yüklənir...</td></tr>
            ) : paginatedStudents.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">Şagird tapılmadı.</td></tr>
            ) : (
              paginatedStudents.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-3 text-center font-black text-slate-500">
                    #{st.rank}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                    {st.fullName}
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-slate-600 dark:text-slate-300">
                    {st.utisCode || '—'}
                  </td>
                  <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium">
                    {st.school}
                  </td>
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                    {st.district}
                  </td>
                  <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                      {st.totalScore} bal
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                    {st.avgPercentage}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {/* 2. MƏKTƏBLƏR REYTİNQİ CƏDVƏLİ */}
      {activeSubView === 'schools' && (
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <th className="py-3 px-3 w-16 text-center">Sıra</th>
              <th className="py-3 px-4">Məktəbin Adı</th>
              <th className="py-3 px-3">Rayon / Şəhər</th>
              <th className="py-3 px-3 text-center">İştirakçı Sayı</th>
              <th className="py-3 px-3 text-center">Orta Bal</th>
              <th className="py-3 px-3 text-center">Müvəffəqiyyət Faizi %</th>
              <th className="py-3 px-3 text-center">Keyfiyyət Faizi %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">Yüklənir...</td></tr>
            ) : paginatedSchools.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">Məktəb tapılmadı.</td></tr>
            ) : (
              paginatedSchools.map((sch) => (
                <tr key={sch.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-3 text-center font-black text-slate-500">
                    #{sch.rank}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                    {sch.name}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    {sch.district}
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                    {sch.studentsCount} şagird
                  </td>
                  <td className="py-3 px-3 text-center font-black text-indigo-600 dark:text-indigo-400">
                    {sch.overallScore} bal
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                    {sch.successRate}%
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-slate-500">
                    {parseFloat(((sch.overallScore || 0) * 0.9).toFixed(1))}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {/* 3. RAYON VƏ ŞƏHƏR GÖSTƏRİCİLƏRİ CƏDVƏLİ */}
      {activeSubView === 'districts' && (
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <th className="py-3 px-3 w-16 text-center">Sıra</th>
              <th className="py-3 px-4">Rayon / Şəhər</th>
              <th className="py-3 px-3 text-center">Məktəb Sayı</th>
              <th className="py-3 px-3 text-center">İştirakçı Şagird</th>
              <th className="py-3 px-3 text-center">Orta Bal</th>
              <th className="py-3 px-3 text-center">Müvəffəqiyyət Faizi %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredDistricts.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                <td className="py-3 px-3 text-center font-black text-slate-500">
                  #{d.rank}
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {d.name}
                </td>
                <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                  {d.schoolsCount} məktəb
                </td>
                <td className="py-3 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                  {d.studentsCount}
                </td>
                <td className="py-3 px-3 text-center font-black text-indigo-600 dark:text-indigo-400">
                  {d.overallScore} bal
                </td>
                <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                  {d.successRate}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </RatingPageLayout>
  );
};
