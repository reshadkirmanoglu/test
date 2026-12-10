// src/components/ratings/RatingPageLayout.tsx
// EDUNEX Bütün Reytinq Səhifələri üçün Vahid Standart Layout (Tələb 5 və 6)

import React from 'react';
import {
  ArrowLeft,
  LayoutGrid,
  Calendar,
  Clock,
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  RotateCcw
} from 'lucide-react';
import { NAKHCHIVAN_DISTRICTS } from '../../lib/nakhchivanData';

interface RatingPageLayoutProps {
  title: string;
  subtitle?: string;
  categoryName: string;
  activeYear?: string;
  onYearChange?: (year: string) => void;
  availableYears?: string[];
  lastUpdated?: string;

  // Navigation handlers (Tələb 5)
  onBack: () => void;
  onGoToHub: () => void;

  // Filters (Tələb 6)
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;

  selectedDistrict?: string;
  onDistrictChange?: (d: string) => void;
  showDistrictFilter?: boolean;

  selectedGrade?: string;
  onGradeChange?: (g: string) => void;
  showGradeFilter?: boolean;

  selectedSubject?: string;
  onSubjectChange?: (s: string) => void;
  showSubjectFilter?: boolean;

  sortBy?: string;
  onSortByChange?: (s: string) => void;
  sortOptions?: { label: string; value: string }[];

  onResetFilters?: () => void;
  onExportExcel?: () => void;

  // Pagination
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;

  // Table & Custom Children
  children: React.ReactNode;
  extraHeaderActions?: React.ReactNode;
}

export const RatingPageLayout: React.FC<RatingPageLayoutProps> = ({
  title,
  subtitle,
  categoryName,
  activeYear = '2026',
  onYearChange,
  availableYears = ['2026', '2025', '2024'],
  lastUpdated = '25.11.2026',
  onBack,
  onGoToHub,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Axtarış...',
  selectedDistrict = 'all',
  onDistrictChange,
  showDistrictFilter = true,
  selectedGrade = 'all',
  onGradeChange,
  showGradeFilter = false,
  selectedSubject = 'all',
  onSubjectChange,
  showSubjectFilter = false,
  sortBy,
  onSortByChange,
  sortOptions,
  onResetFilters,
  onExportExcel,
  currentPage,
  totalPages,
  totalRecords,
  pageSize,
  onPageChange,
  onPageSizeChange,
  children,
  extraHeaderActions
}) => {
  return (
    <div className="w-full min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-800 dark:text-slate-100 flex flex-col p-3 sm:p-5 lg:p-6 space-y-4">
      {/* 1. YUXARI NAVİQASİYA VƏ BAŞLIQ BLOKU (Tələb 5 & 6) */}
      <div className="atroq-card p-4 sm:p-5 shadow-xs transition-all">
        {/* Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* ← Əvvəlki səhifə düyməsi */}
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-2xs border border-slate-200/80 dark:border-slate-700 transition-all cursor-pointer hover:scale-[1.02]"
              title="Əvvəlki səhifəyə qayıt"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>← Əvvəlki səhifə</span>
            </button>

            {/* Bütün reytinqlərə qayıt keçidi */}
            <button
              onClick={onGoToHub}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-950/60 dark:hover:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300 font-semibold text-xs border border-cyan-200/70 dark:border-cyan-800/70 transition-all cursor-pointer"
              title="Bütün reytinqlər idarəetmə mərkəzinə keç"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Bütün reytinqlərə qayıt</span>
            </button>
          </div>

          {/* İllər və Son Yenilənmə Tarixi */}
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {onYearChange && (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <Calendar className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-semibold text-slate-600 dark:text-slate-300">İl:</span>
                <select
                  value={activeYear}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="bg-transparent border-none text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y} className="dark:bg-slate-800">{y}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-1 bg-slate-100/70 dark:bg-slate-800/70 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
              <Clock className="w-3.5 h-3.5 text-emerald-500" />
              <span>Yeniləndi: <strong className="text-slate-700 dark:text-slate-200">{lastUpdated}</strong></span>
            </div>
          </div>
        </div>

        {/* Title and Category info */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/70 text-cyan-600 dark:text-cyan-300 font-bold text-[11px] mb-1.5 border border-cyan-200/60 dark:border-cyan-800/60">
              <span>{categoryName}</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {extraHeaderActions}
            {onExportExcel && (
              <button
                onClick={onExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                title="Cədvəli Excel formatında yükləyin"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel İxrac</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. CƏDVƏLİN ÜSTÜ: AXTARIŞ VƏ FİLTRLƏR (Tələb 6) */}
      <div className="atroq-card p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {/* Axtarış */}
          {onSearchChange && (
            <div className="relative xl:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          {/* Rayon / Şəhər Filtri */}
          {showDistrictFilter && onDistrictChange && (
            <div>
              <select
                value={selectedDistrict}
                onChange={(e) => onDistrictChange(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <option value="all">Bütün Rayon və Şəhərlər</option>
                {NAKHCHIVAN_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sinif Filtri */}
          {showGradeFilter && onGradeChange && (
            <div>
              <select
                value={selectedGrade}
                onChange={(e) => onGradeChange(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <option value="all">Bütün Siniflər</option>
                <option value="IV sinif">IV sinif</option>
                <option value="VI sinif">VI sinif</option>
                <option value="IX sinif">IX sinif</option>
                <option value="XI sinif">XI sinif</option>
              </select>
            </div>
          )}

          {/* Fənn Filtri */}
          {showSubjectFilter && onSubjectChange && (
            <div>
              <select
                value={selectedSubject}
                onChange={(e) => onSubjectChange(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <option value="all">Bütün Fənlər</option>
                <option value="Azərbaycan dili">Azərbaycan dili</option>
                <option value="Riyaziyyat">Riyaziyyat</option>
                <option value="İngilis dili">İngilis dili</option>
                <option value="Fizika">Fizika</option>
                <option value="Kimya">Kimya</option>
                <option value="Biologiya">Biologiya</option>
                <option value="Tarix">Tarix</option>
                <option value="Coğrafiya">Coğrafiya</option>
              </select>
            </div>
          )}

          {/* Sıralama */}
          {sortOptions && onSortByChange && (
            <div>
              <select
                value={sortBy}
                onChange={(e) => onSortByChange(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sırala: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sıfırla düyməsi */}
          {onResetFilters && (
            <div className="flex items-center">
              <button
                onClick={onResetFilters}
                className="w-full py-2 px-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition-all cursor-pointer"
                title="Filtrləri sıfırla"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sıfırla</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. MƏLUMAT CƏDVƏLİ */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex-1 flex flex-col min-h-0">
        <div className="overflow-x-auto flex-1 min-h-[300px]">
          {children}
        </div>

        {/* 4. SƏHİFƏLƏMƏ VƏ ÜMUMİ NƏTİCƏ SAYI (Tələb 6) */}
        <div className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/70 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-medium">
            <span>Ümumi: <strong className="text-slate-800 dark:text-slate-200">{totalRecords}</strong> nəticə</span>
            <span>•</span>
            <span>Səhifə <strong className="text-slate-800 dark:text-slate-200">{currentPage}</strong> / <strong>{totalPages || 1}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            {onPageSizeChange && (
              <div className="flex items-center gap-1.5 mr-2">
                <span className="text-slate-400 text-[11px]">Sətir:</span>
                <select
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs py-1 px-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            )}

            <button
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors cursor-pointer"
              title="Əvvəlki səhifə"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-2 font-bold text-slate-700 dark:text-slate-200">
              {currentPage}
            </span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors cursor-pointer"
              title="Növbəti səhifə"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
