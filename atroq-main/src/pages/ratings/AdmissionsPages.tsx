// src/pages/ratings/AdmissionsPages.tsx
// EDUNEX Abituriyent Qəbul Statistikası Səhifələri (Tələb 7)
// 1. 11 illik təhsil - Ali Məktəbə Qəbul Reytinqi
// 2. 11 illik təhsil - Kollecə Qəbul Reytinqi
// 3. 11 illik təhsil - Ali Məktəb və Kollec Birlikdə Ümumi Unikal Qəbul Reytinqi
// 4. 9 illik təhsil - Kollec Qəbul Reytinqi
// Real Nazirlik bazası (4,442 real şagird və 213 məktəb) əsasında hesablanır

import React, { useState, useEffect, useMemo } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { getAdmissions11Stats, getAdmissions9Stats } from '../../lib/admissionsAnalytics';
import { Admissions11Record, Admissions9Record } from '../../types/ratings';
import {
  GraduationCap,
  School,
  Building2,
  Users,
  Award,
  CheckCircle2,
  Calculator,
  ChevronRight,
  Info,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';

interface AdmissionsPageBaseProps {
  onBack: () => void;
  onGoToHub: () => void;
  onNavigateTab?: (tab: string, params?: Record<string, string>) => void;
}

// =========================================================================
// 1. 11 İLLİK TƏHSİL – ALİ MƏKTƏBƏ QƏBUL REYTİNQİ (Tələb 7.1.1)
// =========================================================================
export const Admissions11HePage: React.FC<AdmissionsPageBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [data, setData] = useState<Admissions11Record[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    const list = getAdmissions11Stats(selectedYear, selectedDistrict, searchQuery);
    // Sort specifically by Higher Education rate
    list.sort((a, b) => b.heAdmitRate - a.heAdmitRate || b.heAdmittedCount - a.heAdmittedCount);
    const ranked = list.map((r, i) => ({ ...r, rank: i + 1 }));
    setData(ranked);
  }, [selectedYear, selectedDistrict, searchQuery]);

  const totalRecords = data.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="11 İllik Təhsil: Ali Məktəblərə Qəbul Reytinqi"
      subtitle="11-ci sinif məzunlarının ali məktəbə (universitetlərə) qəbul faizi və statistik göstəriciləri"
      categoryName="Abituriyent Qəbul Statistikası"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Məktəb adı və ya rayon axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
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
            <th className="py-3 px-4">Məktəbin Adı</th>
            <th className="py-3 px-3">Rayon / Şəhər</th>
            <th className="py-3 px-3 text-center">11-ci Sinif Məzun Sayı</th>
            <th className="py-3 px-3 text-center">İmtahan İştirakçıları</th>
            <th className="py-3 px-3 text-center">Ali Məktəbə Qəbul Olanlar</th>
            <th className="py-3 px-3 text-center font-black">Qəbul Faizi %</th>
            <th className="py-3 px-3 text-center font-bold">2025 vs 2026 Dinamika</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {paginatedData.map((r) => (
            <tr key={r.schoolId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
              <td className="py-3 px-3 text-center font-black text-slate-500">
                #{r.rank}
              </td>
              <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                {r.schoolName}
              </td>
              <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                {r.district}
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                {r.graduatesCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                {r.examParticipantsCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-bold text-blue-700 dark:text-blue-300">
                {r.heAdmittedCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-black">
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs">
                  {r.heAdmitRate}%
                </span>
              </td>
              <td className="py-3 px-3 text-center">
                {selectedYear === '2026' ? (
                  r.diffRate !== undefined ? (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                      r.diffRate > 0 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : r.diffRate < 0 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' 
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {r.diffRate > 0 ? `+${r.diffRate}%` : r.diffRate < 0 ? `${r.diffRate}%` : '0.0%'}
                      {r.diffRate > 0 ? <TrendingUp className="w-3 h-3 text-emerald-600" /> : r.diffRate < 0 ? <TrendingDown className="w-3 h-3 text-rose-600" /> : <Minus className="w-3 h-3 text-slate-400" />}
                    </span>
                  ) : <span className="text-slate-400">-</span>
                ) : (
                  <span className="text-slate-400 text-[11px]">Baza ili (2025)</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};

// =========================================================================
// 2. 11 İLLİK TƏHSİL – KOLLECƏ QƏBUL REYTİNQİ (Tələb 7.1.2)
// =========================================================================
export const Admissions11CollegePage: React.FC<AdmissionsPageBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [data, setData] = useState<Admissions11Record[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    const list = getAdmissions11Stats(selectedYear, selectedDistrict, searchQuery);
    list.sort((a, b) => b.collegeAdmitRate - a.collegeAdmitRate || b.collegeAdmittedCount - a.collegeAdmittedCount);
    const ranked = list.map((r, i) => ({ ...r, rank: i + 1 }));
    setData(ranked);
  }, [selectedYear, selectedDistrict, searchQuery]);

  const totalRecords = data.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="11 İllik Təhsil: Kolleclərə Qəbul Reytinqi"
      subtitle="11-ci sinif bazasında orta ixtisas təhsili müəssisələrinə (kolleclərə) qəbul faizi və göstəriciləri"
      categoryName="Abituriyent Qəbul Statistikası"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Məktəb adı və ya rayon axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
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
            <th className="py-3 px-4">Məktəbin Adı</th>
            <th className="py-3 px-3">Rayon / Şəhər</th>
            <th className="py-3 px-3 text-center">11-ci Sinif Məzun Sayı</th>
            <th className="py-3 px-3 text-center">İmtahan İştirakçıları</th>
            <th className="py-3 px-3 text-center">Kollecə Qəbul Olanlar</th>
            <th className="py-3 px-3 text-center font-black">Qəbul Faizi %</th>
            <th className="py-3 px-3 text-center font-bold">2025 vs 2026 Dinamika</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {paginatedData.map((r) => (
            <tr key={r.schoolId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
              <td className="py-3 px-3 text-center font-black text-slate-500">
                #{r.rank}
              </td>
              <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                {r.schoolName}
              </td>
              <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                {r.district}
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                {r.graduatesCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                {r.examParticipantsCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-bold text-amber-700 dark:text-amber-300">
                {r.collegeAdmittedCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-black">
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-xs">
                  {r.collegeAdmitRate}%
                </span>
              </td>
              <td className="py-3 px-3 text-center">
                {selectedYear === '2026' ? (
                  r.diffRate !== undefined ? (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                      r.diffRate > 0 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : r.diffRate < 0 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' 
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {r.diffRate > 0 ? `+${r.diffRate}%` : r.diffRate < 0 ? `${r.diffRate}%` : '0.0%'}
                      {r.diffRate > 0 ? <TrendingUp className="w-3 h-3 text-emerald-600" /> : r.diffRate < 0 ? <TrendingDown className="w-3 h-3 text-rose-600" /> : <Minus className="w-3 h-3 text-slate-400" />}
                    </span>
                  ) : <span className="text-slate-400">-</span>
                ) : (
                  <span className="text-slate-400 text-[11px]">Baza ili (2025)</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};

// =========================================================================
// 3. 11 İLLİK TƏHSİL – ALİ MƏKTƏB VƏ KOLLEC ÜZRƏ ÜMUMİ UNİKAL QƏBUL REYTİNQİ (Tələb 7.1.3)
// =========================================================================
export const Admissions11TotalPage: React.FC<AdmissionsPageBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [data, setData] = useState<Admissions11Record[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    const list = getAdmissions11Stats(selectedYear, selectedDistrict, searchQuery);
    setData(list);
  }, [selectedYear, selectedDistrict, searchQuery]);

  const totalRecords = data.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="11 İllik Təhsil: Ali Məktəb və Kollec Üzrə Ümumi Unikal Qəbul"
      subtitle="Eyni şagird iki dəfə hesablanmadan unikal qəbul olan məzunların ümumi qəbul faizi və reytinqi"
      categoryName="Abituriyent Qəbul Statistikası"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Məktəb adı və ya rayon axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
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
            <th className="py-3 px-3 text-center">Məzun Sayı</th>
            <th className="py-3 px-3 text-center">Ali Məktəbə</th>
            <th className="py-3 px-3 text-center">Kollecə</th>
            <th className="py-3 px-3 text-center">Hər İkisinə (Ortaq)</th>
            <th className="py-3 px-3 text-center font-bold text-emerald-700 dark:text-emerald-300">Unikal Qəbul</th>
            <th className="py-3 px-3 text-center font-black text-emerald-700 dark:text-emerald-300">Ümumi Qəbul %</th>
            <th className="py-3 px-3 text-center font-bold">2025 vs 2026 Dinamika</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {paginatedData.map((r) => (
            <tr key={r.schoolId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
              <td className="py-3 px-3 text-center font-black text-slate-500">
                #{r.rank}
              </td>
              <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                {r.schoolName}
              </td>
              <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                {r.district}
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                {r.graduatesCount}
              </td>
              <td className="py-3 px-3 text-center text-blue-600 dark:text-blue-400 font-medium">
                {r.heAdmittedCount} ({r.heAdmitRate}%)
              </td>
              <td className="py-3 px-3 text-center text-amber-600 dark:text-amber-400 font-medium">
                {r.collegeAdmittedCount} ({r.collegeAdmitRate}%)
              </td>
              <td className="py-3 px-3 text-center text-slate-500 font-mono text-[11px]">
                {r.dualAdmittedCount}
              </td>
              <td className="py-3 px-3 text-center font-black text-emerald-700 dark:text-emerald-300">
                {r.uniqueTotalAdmittedCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-black">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 text-xs font-black shadow-2xs">
                  {r.totalAdmitRate}%
                </span>
              </td>
              <td className="py-3 px-3 text-center">
                {selectedYear === '2026' ? (
                  r.diffRate !== undefined ? (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                      r.diffRate > 0 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : r.diffRate < 0 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' 
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {r.diffRate > 0 ? `+${r.diffRate}%` : r.diffRate < 0 ? `${r.diffRate}%` : '0.0%'}
                      {r.diffRate > 0 ? <TrendingUp className="w-3 h-3 text-emerald-600" /> : r.diffRate < 0 ? <TrendingDown className="w-3 h-3 text-rose-600" /> : <Minus className="w-3 h-3 text-slate-400" />}
                    </span>
                  ) : <span className="text-slate-400">-</span>
                ) : (
                  <span className="text-slate-400 text-[11px]">Baza ili (2025)</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};

// =========================================================================
// 4. 9 İLLİK TƏHSİL – KOLLEC QƏBUL REYTİNQİ (Tələb 7.2)
// =========================================================================
export const Admissions9CollegePage: React.FC<AdmissionsPageBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [data, setData] = useState<Admissions9Record[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    const list = getAdmissions9Stats(selectedYear, selectedDistrict, searchQuery);
    setData(list);
  }, [selectedYear, selectedDistrict, searchQuery]);

  const totalRecords = data.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="9 İllik Təhsil: Kolleclərə Qəbul Reytinqi"
      subtitle="9-cu sinfi bitirən məzunların orta ixtisas təhsili müəssisələrinə (kolleclərə) qəbul göstəriciləri"
      categoryName="Abituriyent Qəbul Statistikası"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Məktəb adı və ya rayon axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <div className="p-3 bg-amber-50/70 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-800/80 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>
          <strong>Vacib Qeyd (Tələb 7.2):</strong> 9 illik təhsil üzrə kollec qəbul statistikası 11 illik qəbul statistikasından tamamilə ayrı hesablanır və heç vaxt birləşdirilmir.
        </span>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <th className="py-3 px-3 w-16 text-center">Sıra</th>
            <th className="py-3 px-4">Məktəbin Adı</th>
            <th className="py-3 px-3">Rayon / Şəhər</th>
            <th className="py-3 px-3 text-center">9-cu Sinif Məzun Sayı</th>
            <th className="py-3 px-3 text-center">İmtahan İştirakçıları</th>
            <th className="py-3 px-3 text-center">Kollecə Qəbul Olanlar</th>
            <th className="py-3 px-3 text-center font-black">Qəbul Faizi %</th>
            <th className="py-3 px-3 text-center font-bold">2025 vs 2026 Dinamika</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {paginatedData.map((r) => (
            <tr key={r.schoolId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
              <td className="py-3 px-3 text-center font-black text-slate-500">
                #{r.rank}
              </td>
              <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                {r.schoolName}
              </td>
              <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                {r.district}
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                {r.graduatesCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-semibold text-slate-600 dark:text-slate-400">
                {r.examParticipantsCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-bold text-indigo-700 dark:text-indigo-300">
                {r.collegeAdmittedCount} nəfər
              </td>
              <td className="py-3 px-3 text-center font-black">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs">
                  {r.collegeAdmitRate}%
                </span>
              </td>
              <td className="py-3 px-3 text-center">
                {selectedYear === '2026' ? (
                  r.diffRate !== undefined ? (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                      r.diffRate > 0 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                        : r.diffRate < 0 
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' 
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {r.diffRate > 0 ? `+${r.diffRate}%` : r.diffRate < 0 ? `${r.diffRate}%` : '0.0%'}
                      {r.diffRate > 0 ? <TrendingUp className="w-3 h-3 text-emerald-600" /> : r.diffRate < 0 ? <TrendingDown className="w-3 h-3 text-rose-600" /> : <Minus className="w-3 h-3 text-slate-400" />}
                    </span>
                  ) : <span className="text-slate-400">-</span>
                ) : (
                  <span className="text-slate-400 text-[11px]">Baza ili (2025)</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </RatingPageLayout>
  );
};
