// src/components/PdfMaterialTestPanel.tsx
import React, { useState, useRef, useMemo } from 'react';
import {
  FileText,
  Upload,
  CheckSquare,
  Square,
  Sparkles,
  Eye,
  ScanText,
  BookOpen,
  AlertCircle,
  Loader2,
  Trash2,
  ArrowRight,
  SlidersHorizontal
} from 'lucide-react';
import {
  PdfExtractedPage,
  PdfExtractionProgress,
  extractPagesFromPdfFiles,
  extractKeyTopicsFromPages,
  runGeminiOcrForPage
} from '../lib/pdfMaterialExtractor';

interface PdfMaterialTestPanelProps {
  pages: PdfExtractedPage[];
  onChangePages: React.Dispatch<React.SetStateAction<PdfExtractedPage[]>>;
  detectedTopics: string[];
  onChangeDetectedTopics: React.Dispatch<React.SetStateAction<string[]>>;
  questionCount: number;
  onChangeQuestionCount: (n: number) => void;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  onChangeDifficulty: (d: 'easy' | 'medium' | 'hard' | 'mixed') => void;
  geminiApiKey: string;
  onOpenApiModal: () => void;
  onAnalyzeTopicsWithAi: () => Promise<void>;
  analyzingTopics: boolean;
  onGenerateFromPdf: () => Promise<void>;
  generating: boolean;
}

export const PdfMaterialTestPanel: React.FC<PdfMaterialTestPanelProps> = ({
  pages,
  onChangePages,
  detectedTopics,
  onChangeDetectedTopics,
  questionCount,
  onChangeQuestionCount,
  difficulty,
  onChangeDifficulty,
  geminiApiKey,
  onOpenApiModal,
  onAnalyzeTopicsWithAi,
  analyzingTopics,
  onGenerateFromPdf,
  generating,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState<PdfExtractionProgress | null>(null);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [pageRangeInput, setPageRangeInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedPages = useMemo(() => pages.filter((p) => p.selected), [pages]);
  const scannedUnparsedCount = useMemo(
    () => selectedPages.filter((p) => p.isScanned && p.text.length < 35).length,
    [selectedPages]
  );
  const totalSelectedChars = useMemo(
    () => selectedPages.reduce((sum, p) => sum + p.text.length, 0),
    [selectedPages]
  );

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const pdfFiles = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (pdfFiles.length === 0) {
      setErrorMsg('Zəhmət olmasa yalnız PDF formatında fayl seçin.');
      return;
    }

    setErrorMsg('');
    setExtracting(true);
    try {
      const extracted = await extractPagesFromPdfFiles(pdfFiles, (p) => setExtractProgress(p));
      onChangePages((prev) => {
        const merged = [...prev, ...extracted];
        const autoTopics = extractKeyTopicsFromPages(merged);
        if (autoTopics.length > 0) {
          onChangeDetectedTopics((old) => Array.from(new Set([...old, ...autoTopics])));
        }
        return merged;
      });
    } catch (err: any) {
      setErrorMsg('PDF oxunarkən xəta baş verdi: ' + (err.message || 'Naməlum xəta'));
    } finally {
      setExtracting(false);
      setExtractProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleApplyPageRange = () => {
    const raw = pageRangeInput.trim();
    if (!raw) return;
    const wanted = new Set<number>();
    for (const part of raw.split(',')) {
      const p = part.trim();
      if (p.includes('-')) {
        const [a, b] = p.split('-').map((x) => parseInt(x.trim(), 10));
        if (!isNaN(a) && !isNaN(b)) {
          for (let i = Math.min(a, b); i <= Math.max(a, b); i++) wanted.add(i);
        }
      } else {
        const num = parseInt(p, 10);
        if (!isNaN(num)) wanted.add(num);
      }
    }
    if (wanted.size === 0) return;
    onChangePages((prev) => prev.map((pg) => ({ ...pg, selected: wanted.has(pg.pageNumber) })));
  };

  const handleRunOcr = async () => {
    const targets = pages.filter((p) => p.selected && p.isScanned && p.imageDataUrl);
    if (targets.length === 0) return;
    if (!geminiApiKey.trim()) {
      onOpenApiModal();
      return;
    }
    setOcrRunning(true);
    setErrorMsg('');
    try {
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        setOcrStatus(`OCR tanınır: ${t.fileName} — Səhifə ${t.pageNumber} (${i + 1}/${targets.length})`);
        const ocrText = await runGeminiOcrForPage(t.imageDataUrl!, geminiApiKey);
        onChangePages((prev) =>
          prev.map((pg) =>
            pg.id === t.id
              ? { ...pg, text: ocrText, charCount: ocrText.length, isScanned: ocrText.length < 20 }
              : pg
          )
        );
      }
    } catch (err: any) {
      setErrorMsg('OCR zamanı xəta: ' + (err.message || 'Xəta'));
    } finally {
      setOcrRunning(false);
      setOcrStatus('');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#eef6fc] dark:bg-[#070b14] p-3 sm:p-5 scrollbar-thin">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        {/* 1. Yükləmə Kartı */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                PDF Dərs Materialından Test Yarat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bir və ya bir neçə PDF yükləyin — AI yalnız seçilmiş səhifələrdəki materiala əsasən suallar hazırlayacaq.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {pages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangePages([]);
                    onChangeDetectedTopics([]);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Təmizlə</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={extracting}
                className="px-4 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>{pages.length > 0 ? 'Əlavə PDF Yüklə' : 'PDF Faylı Seç (.pdf)'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </div>
          </div>

          {extracting && extractProgress && (
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-sky-800 dark:text-sky-200 font-bold">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {extractProgress.fileName} oxunur: Səhifə {extractProgress.currentPage} / {extractProgress.totalPages}
                </span>
              </div>
              <span className="font-mono font-black text-sky-700 dark:text-sky-300">{extractProgress.percent}%</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* 2. Səhifə Seçimi, OCR və Önizləmə */}
        {pages.length > 0 && (
          <>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-black text-slate-800 dark:text-slate-100">
                    Səhifələr ({selectedPages.length}/{pages.length} seçilib)
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                    {totalSelectedChars} simvol mətn
                  </span>
                  {scannedUnparsedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleRunOcr}
                      disabled={ocrRunning}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {ocrRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
                      <span>{ocrRunning ? ocrStatus : `${scannedUnparsedCount} skan səhifəni OCR ilə oxu`}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <input
                    type="text"
                    value={pageRangeInput}
                    onChange={(e) => setPageRangeInput(e.target.value)}
                    placeholder="Məs: 1-3, 5"
                    className="w-24 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPageRange}
                    className="px-2.5 py-1 text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                  >
                    Tətbiq et
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePages((p) => p.map((x) => ({ ...x, selected: true })))}
                    className="px-2 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Hamısı
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePages((p) => p.map((x) => ({ ...x, selected: false })))}
                    className="px-2 py-1 text-xs font-bold text-slate-500 hover:underline cursor-pointer"
                  >
                    Heç biri
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className="px-2.5 py-1 text-xs font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showPreview ? 'Mətni gizlət' : 'Materiala bax'}</span>
                  </button>
                </div>
              </div>

              {/* Səhifə çipləri */}
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {pages.map((pg) => (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() =>
                      onChangePages((prev) => prev.map((x) => (x.id === pg.id ? { ...x, selected: !x.selected } : x)))
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                      pg.selected
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {pg.selected ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                    <span>Səh. {pg.pageNumber}</span>
                    {pg.isScanned && <span className="text-[9px] text-amber-600 font-black">(Skan)</span>}
                  </button>
                ))}
              </div>

              {/* Materialın Mətn Önizləməsi */}
              {showPreview && (
                <div className="mt-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-h-56 overflow-y-auto text-xs text-slate-700 dark:text-slate-300 space-y-2">
                  {selectedPages.length === 0 ? (
                    <span className="text-slate-400">Önizləmə üçün ən azı bir səhifə seçin.</span>
                  ) : (
                    selectedPages.map((pg) => (
                      <div key={pg.id} className="pb-2 border-b border-slate-200/70 dark:border-slate-800 last:border-0">
                        <div className="font-black text-[11px] text-indigo-700 dark:text-indigo-400 mb-0.5">
                          {pg.fileName} — Səhifə {pg.pageNumber}
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {pg.text || 'Skan edilmiş səhifə (mətn çıxarmaq üçün OCR düyməsini basın).'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* 3. Mövzu Təhlili, Sual Sayı və Çətinlik */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  Materialdan Müəyyən Edilən Mövzular
                </span>
                <button
                  type="button"
                  onClick={onAnalyzeTopicsWithAi}
                  disabled={analyzingTopics || selectedPages.length === 0}
                  className="px-3 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {analyzingTopics ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>AI ilə Mövzuları Təhlil Et</span>
                </button>
              </div>

              {detectedTopics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {detectedTopics.map((tp, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                    >
                      {tp}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-400">Səhifələrdəki əsas anlayışlar generasiya zamanı avtomatik təhlil olunacaq.</span>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Sual Sayı (1–50):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={questionCount}
                    onChange={(e) => onChangeQuestionCount(Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Çətinlik Səviyyəsi:
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => onChangeDifficulty(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="mixed">Qarışıq (Asan, Orta, Çətin)</option>
                    <option value="easy">Asan</option>
                    <option value="medium">Orta</option>
                    <option value="hard">Çətin</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end pb-4">
              <button
                type="button"
                onClick={onGenerateFromPdf}
                disabled={generating || selectedPages.length === 0}
                className="w-full sm:w-auto px-7 py-3.5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-700 hover:to-violet-800 text-white font-black text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4.5 h-4.5 fill-white" />
                <span>PDF Materialından Test Hazırla ({questionCount} Sual)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
