// src/pages/admin/StatisticalUploadPage.tsx
// EDUNEX Admin: Statistik Məlumatların Excel Vasitəsilə Yüklənməsi və İdarə Edilməsi

import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Database,
  History,
  Info,
  Calendar,
  School,
  Building2,
  ArrowRight,
  Trash2,
  Sparkles,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { statisticalService } from '../../lib/statisticalDataService';
import {
  ExcelValidationResult,
  ImportHistoryItem,
  InstitutionType
} from '../../types/statisticalData';

interface StatisticalUploadPageProps {
  onBack?: () => void;
  onNavigateTab?: (tab: string, params?: Record<string, string>) => void;
  adminName?: string;
}

export const StatisticalUploadPage: React.FC<StatisticalUploadPageProps> = ({
  onBack,
  onNavigateTab,
  adminName = 'Sistem Administratoru'
}) => {
  // Upload configurations
  const [institutionType, setInstitutionType] = useState<InstitutionType>('orta');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');

  // File state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validation & Preview state
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [validationResult, setValidationResult] = useState<ExcelValidationResult | null>(null);

  // Commit state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Import history
  const [historyLogs, setHistoryLogs] = useState<ImportHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);

  // Load history on mount
  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      const logs = await statisticalService.getImportHistory();
      setHistoryLogs(logs);
    } catch (err) {
      console.error('Tarixçə yüklənmədi:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Handle file select
  const handleFileChange = (file: File) => {
    if (!file) return;
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls') && !file.name.endsWith('.csv')) {
      setErrorMessage('Yalnız Excel (.xlsx, .xls) və ya CSV faylları dəstəklənir');
      return;
    }
    setErrorMessage(null);
    setSuccessMessage(null);
    setValidationResult(null);
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      // Extract pure base64
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setFileBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  // Run validation
  const handleValidate = async () => {
    if (!selectedFile || !fileBase64) {
      setErrorMessage('Zəhmət olmasa əvvəlcə Excel faylını seçin');
      return;
    }
    try {
      setIsValidating(true);
      setErrorMessage(null);
      const res = await statisticalService.uploadAndValidateExcel(
        fileBase64,
        selectedFile.name,
        institutionType,
        selectedYear
      );
      setValidationResult(res);
    } catch (err: any) {
      setErrorMessage(err.message || 'Fayl yoxlanarkən xəta baş verdi');
    } finally {
      setIsValidating(false);
    }
  };

  // Confirm and commit
  const handleConfirmImport = async () => {
    if (!validationResult || !validationResult.allValidRows || validationResult.allValidRows.length === 0) {
      setErrorMessage('Təsdiq üçün etibarlı məlumat sətiri yoxdur');
      return;
    }
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const res = await statisticalService.confirmImport(
        validationResult.allValidRows,
        selectedFile?.name || 'statistika.xlsx',
        institutionType,
        selectedYear,
        importMode,
        adminName
      );
      setSuccessMessage(res.message);
      // Reset upload state
      setSelectedFile(null);
      setFileBase64('');
      setValidationResult(null);
      // Reload history
      loadHistory();
    } catch (err: any) {
      setErrorMessage(err.message || 'Məlumatlar bazaya yazıla bilmədi');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-6 lg:p-8">
      {/* Səhifə Başlığı və Naviqasiya */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>Admin Paneli</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-blue-600 dark:text-blue-400">Statistik Məlumatların Yüklənməsi</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <Database className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              Statistik Məlumatların Excel İdxalı
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Orta məktəb və ali təhsil müəssisələri üzrə rəsmi illik statistik məlumatların sistemə daxil edilməsi, yoxlanılması və rayon reytinqlərinə ötürülməsi
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => statisticalService.downloadTemplate(institutionType)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Excel Şablonunu Yüklə (.xlsx)
            </button>
            {onBack && (
              <button
                onClick={onBack}
                className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Geri qayıt
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Bildirişlər */}
        {successMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center gap-3 text-xs font-medium animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="flex-1">{successMessage}</div>
            <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-300 text-xs font-bold">Bağla</button>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 flex items-center gap-3 text-xs font-medium animate-fadeIn">
            <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <div className="flex-1">{errorMessage}</div>
            <button onClick={() => setErrorMessage(null)} className="text-rose-600 hover:text-rose-800 dark:hover:text-rose-300 text-xs font-bold">Bağla</button>
          </div>
        )}

        {/* 1. YÜKLƏMƏ VƏ PARAMETR BÖLMƏSİ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sol: Tənzimləmə Parametrləri */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-sm font-bold text-slate-800 dark:text-slate-100">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              1. Statistik Kateqoriya və İl
            </div>

            {/* Təhsil növü seçimi */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                Təhsil Müəssisəsinin Növü:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInstitutionType('orta')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    institutionType === 'orta'
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-700 dark:text-blue-300 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <School className="w-4 h-4" />
                  Orta Məktəblər
                </button>
                <button
                  type="button"
                  onClick={() => setInstitutionType('ali')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                    institutionType === 'ali'
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-600 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  Ali Təhsil / Kollec
                </button>
              </div>
            </div>

            {/* Statistik il seçimi */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                Statistik Məlumatın İli:
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="2026">2026-cı il (Cari Tədris İli)</option>
                <option value="2025">2025-ci il (Müqayisə Baza İli)</option>
                <option value="2024">2024-cü il</option>
                <option value="2023">2023-cü il</option>
              </select>
            </div>

            {/* İdxal rejimi */}
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                Baza Yeniləmə Rejimi:
              </label>
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    value="replace"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="mt-0.5 text-blue-600"
                  />
                  <div className="text-[11px] leading-tight">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">Mövcud ili yenilə (Replace)</span>
                    <span className="text-slate-500 dark:text-slate-400">Seçilmiş il və kateqoriya üzrə köhnə qeydləri yeniləri ilə tam əvəz edir</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    value="append"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                    className="mt-0.5 text-blue-600"
                  />
                  <div className="text-[11px] leading-tight">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">Əlavə et (Append)</span>
                    <span className="text-slate-500 dark:text-slate-400">Mövcud məlumatları saxlayaraq yalnız yeni və ya dəyişən qeydləri əlavə edir</span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Sağ: Drag & Drop Fayl Sahəsi */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  2. Excel Faylını Seçin və Yükləyin
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Dəstəklənir: .xlsx, .xls</span>
              </div>

              {/* Drag and Drop Box */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileChange(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                    : selectedFile
                    ? 'border-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20'
                    : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/30'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => e.target.files && handleFileChange(e.target.files[0])}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center">
                  {selectedFile ? (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2 shadow-2xs">
                        <FileSpreadsheet className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedFile.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {(selectedFile.size / 1024).toFixed(1)} KB • Fayl hazırdır
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2 shadow-2xs">
                        <Upload className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        Kompüterinizdən Excel faylını seçin və ya bura sürükləyin
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Sütunlar avtomatik tanınacaq və sətir-sətir yoxlanacaq
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Əməliyyat düymələri */}
            <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
              {selectedFile ? (
                <button
                  type="button"
                  onClick={() => { setSelectedFile(null); setFileBase64(''); setValidationResult(null); }}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Faylı sil
                </button>
              ) : <div />}

              <button
                type="button"
                disabled={!selectedFile || isValidating}
                onClick={handleValidate}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition flex items-center gap-2 cursor-pointer"
              >
                {isValidating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Məlumatlar Yoxlanılır...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Faylı Yoxla və İlkin Baxış
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 2. YOXLAMA NƏTİCƏSİ VƏ İLKİN BAXIŞ MODULU */}
        {validationResult && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5 animate-fadeIn">
            {/* Yoxlama Xülasəsi Kartları */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Məlumatların Yoxlanış Hesabatı
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Fayl: <strong className="text-slate-700 dark:text-slate-300">{validationResult.fileName}</strong> • İl: {selectedYear} • Növ: {institutionType === 'orta' ? 'Orta Məktəblər' : 'Ali Təhsil'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSubmitting || validationResult.validRowsCount === 0}
                  onClick={handleConfirmImport}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Sistemə Yazılır...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Sistemə Təsdiqlə və Əlavə Et ({validationResult.validRowsCount} sətir)
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Metrika Kartları */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">Cəmi Sətir</span>
                <span className="text-lg font-black text-slate-900 dark:text-white">{validationResult.totalRows}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">Düzgün / Etibarlı</span>
                <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">{validationResult.validRowsCount}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 block">Xətalar (Bloklayıcı)</span>
                <span className="text-lg font-black text-rose-700 dark:text-rose-300">{validationResult.errorCount}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block">Xəbərdarlıqlar</span>
                <span className="text-lg font-black text-amber-700 dark:text-amber-300">{validationResult.warningCount}</span>
              </div>
            </div>

            {/* Aşkar edilmiş xətalar və xəbərdarlıqlar siyahısı */}
            {validationResult.issues && validationResult.issues.length > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Aşkar edilmiş xüsusi qeydlər və xətalar:
                </span>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-2 text-xs">
                  {validationResult.issues.map((iss, i) => (
                    <div
                      key={i}
                      className={`py-1 px-2.5 rounded-lg flex items-center justify-between text-[11px] ${
                        iss.level === 'error'
                          ? 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200'
                      }`}
                    >
                      <span>
                        <strong>Sətir #{iss.row}</strong> [{iss.column}]: {iss.message}
                      </span>
                      <span className="uppercase text-[9px] font-black px-1.5 py-0.5 rounded bg-white/70 dark:bg-black/30">
                        {iss.level}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* İlkin Baxış Cədvəli */}
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">
                Məlumatlara İlkin Baxış (İlk 50 sətir):
              </span>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2.5 px-3">Sətir</th>
                      <th className="py-2.5 px-3">Müəssisənin Adı</th>
                      <th className="py-2.5 px-3">Müəssisə ID</th>
                      <th className="py-2.5 px-3">Rayon / Şəhər</th>
                      <th className="py-2.5 px-3">İl</th>
                      <th className="py-2.5 px-3">Göstərici Növü</th>
                      <th className="py-2.5 px-3 text-center">Ümumi Say</th>
                      <th className="py-2.5 px-3 text-center">Qəbul / İştirakçı</th>
                      <th className="py-2.5 px-3 text-center font-black text-blue-700 dark:text-blue-300">Hesablanan Faiz %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {validationResult.previewRows.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">#{r.rowNum}</td>
                        <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">{r.institution_name}</td>
                        <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">{r.institution_id}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{r.district}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">{r.year}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">{r.metric_label}</td>
                        <td className="py-2 px-3 text-center font-semibold text-slate-800 dark:text-slate-200">{r.total_count}</td>
                        <td className="py-2 px-3 text-center text-slate-600 dark:text-slate-400">{r.sub_count_1}</td>
                        <td className="py-2 px-3 text-center font-black text-blue-600 dark:text-blue-400">
                          {r.calculated_rate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. YÜKLƏNMİŞ FAYLLARIN TARİXÇƏSİ (Tələb 1) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Yüklənmiş Statistik Faylların Tarixçəsi
            </h3>
            <button
              onClick={loadHistory}
              disabled={historyLoading}
              className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 flex items-center gap-1 font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
              Yenilə
            </button>
          </div>

          {historyLogs.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Hələ heç bir statistik fayl yüklənməyib
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2.5 px-3">Faylın Adı</th>
                    <th className="py-2.5 px-3">Təhsil Növü</th>
                    <th className="py-2.5 px-3 text-center">İl</th>
                    <th className="py-2.5 px-3 text-center">Cəmi Sətir</th>
                    <th className="py-2.5 px-3 text-center">Uğurlu Sətir</th>
                    <th className="py-2.5 px-3 text-center">İdxal Rejimi</th>
                    <th className="py-2.5 px-3">Yükləyən</th>
                    <th className="py-2.5 px-3 text-right">Tarix</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {historyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                        {log.file_name}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          log.institution_type === 'ali'
                            ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                            : 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                        }`}>
                          {log.institution_type === 'ali' ? 'Ali Təhsil' : 'Orta Təhsil'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                        {log.year}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400">
                        {log.total_rows}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                        {log.valid_rows}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                          {log.mode === 'replace' ? 'Yeniləmə (Replace)' : 'Əlavə (Append)'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {log.imported_by}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500 font-mono text-[11px]">
                        {new Date(log.created_at).toLocaleString('az-AZ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
