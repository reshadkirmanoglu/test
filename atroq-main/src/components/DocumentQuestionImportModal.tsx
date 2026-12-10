import { aiAuthHeaders } from '../lib/aiAuthHeaders';
// src/components/DocumentQuestionImportModal.tsx
// EDUNEX Word və PDF sənədlərindən test suallarının avtomatik analizi, önizlənməsi və testə əlavə edilməsi
import React, { useState, useRef } from 'react';
import {
  ParsedQuestionItem,
  extractTextFromWord,
  extractTextFromPdf,
  parseQuestionsFromRawText,
  convertParsedToQuestions,
  extractAnswerKeyFromDocumentText,
  parseAnswerKeyString,
  formatAnswerKeyString,
} from '../lib/documentQuestionParser';
import { Question } from '../types';
import { ALL_SCHOOL_SUBJECTS } from '../lib/curriculumData';
import { MathRenderer } from './MathRenderer';
import { UiSelect } from './ui/Select';
import { callGeminiGenerateContent, getStoredAiConfig } from '../lib/geminiAiService';
import * as pdfjsLib from 'pdfjs-dist';
import {
  FileText,
  Upload,
  CheckCircle2,
  Trash2,
  Edit3,
  X,
  Sparkles,
  HelpCircle,
  AlertCircle,
  FileUp,
  Layers,
  Check,
  Search,
  BookOpen
} from 'lucide-react';

interface DocumentQuestionImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportQuestions: (questions: Question[]) => void;
  defaultSubject?: string;
  startIndex?: number;
}

/**
 * Normalizə olunmuş [ymin, xmin, ymax, xmax] (0..1000) koordinatlarına əsasən
 * yüksək keyfiyyətli PNG kəsimi yaradır (nisbət və şəffaflıq qorunur).
 */
function cropCanvasRegion(
  sourceCanvas: HTMLCanvasElement,
  bbox: [number, number, number, number]
): string {
  const [ymin, xmin, ymax, xmax] = bbox;
  const sx = Math.max(0, Math.floor((xmin / 1000) * sourceCanvas.width));
  const sy = Math.max(0, Math.floor((ymin / 1000) * sourceCanvas.height));
  const sw = Math.max(1, Math.min(sourceCanvas.width - sx, Math.ceil(((xmax - xmin) / 1000) * sourceCanvas.width)));
  const sh = Math.max(1, Math.min(sourceCanvas.height - sy, Math.ceil(((ymax - ymin) / 1000) * sourceCanvas.height)));
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return out.toDataURL('image/png');
}

export const DocumentQuestionImportModal: React.FC<DocumentQuestionImportModalProps> = ({
  isOpen,
  onClose,
  onImportQuestions,
  defaultSubject = 'Riyaziyyat',
  startIndex = 0
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestionItem[]>([]);
  const [globalSubject, setGlobalSubject] = useState<string>(defaultSubject);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [answerKeyInput, setAnswerKeyInput] = useState<string>('');
  const [answerKeyFeedback, setAnswerKeyFeedback] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setErrorMsg('');
    setFileName(file.name);
    setStatusMsg(`«${file.name}» faylı təhlil edilir...`);

    try {
      const arrayBuffer = await file.arrayBuffer();
      let extractedText = '';

      const isWord = file.name.endsWith('.docx') || file.name.endsWith('.doc');
      const isPdf = file.name.endsWith('.pdf');

      if (isWord) {
        setStatusMsg('Word sənədi mətni və strukturu oxunur...');
        extractedText = await extractTextFromWord(arrayBuffer);
      } else if (isPdf) {
        // PDF.js transfers/detaches the ArrayBuffer to its worker, so clone a copy BEFORE extractTextFromPdf
        const ocrPdfBytes = new Uint8Array(arrayBuffer.slice(0));
        setStatusMsg('PDF səhifələri və sualları skan edilir...');
        extractedText = await extractTextFromPdf(arrayBuffer);

        // Skan edilmiş PDF və ya 2D riyazi formullu PDF-dirsə (sin/cos/kəsr/kök/dərəcə),
        // düz mətn qatı kəsrləri və üstləri qarışdırır — ona görə vizual AI OCR istifadə et!
        const hasComplexMathInText = /\b(?:sin|cos|tan|cot|tg|ctg|log|ln|lim)\b|[√∫∑∏α-ωΑ-Ω²³]/i.test(extractedText);

        if (!extractedText.trim() || hasComplexMathInText) {
          const aiConfig = getStoredAiConfig();
          setStatusMsg(
            !extractedText.trim()
              ? 'Skan edilmiş PDF aşkarlandı — AI OCR ilə suallar oxunur...'
              : 'Riyazi formullar aşkarlandı — kəsr, kök və dərəcələr vizual olaraq dəqiq oxunur...'
          );
          const pdf = await pdfjsLib.getDocument({ data: ocrPdfBytes }).promise;
          const maxPages = Math.min(pdf.numPages, 10);
          const ocrParts: string[] = [];
          let ocrServerError = '';

          for (let p = 1; p <= maxPages; p++) {
            setStatusMsg(`AI OCR: Səhifə ${p} / ${maxPages} oxunur...`);
            const page = await pdf.getPage(p);
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const ctx = canvas.getContext('2d', { alpha: false });
            if (!ctx) continue;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            const base64 = canvas.toDataURL('image/png').split(',')[1];

            const resp = await fetch('/api/ai/ocr-image', {
              method: 'POST',
              headers: aiAuthHeaders(),
              body: JSON.stringify({
                imageBase64: base64,
                mimeType: 'image/png',
                clientApiKey: aiConfig.provider === 'gemini' ? aiConfig.apiKey : '',
              }),
            });
            const json = await resp.json().catch(() => ({}));
            if (resp.ok && json?.text) {
              ocrParts.push(String(json.text).trim());
            } else if (json?.error) {
              ocrServerError = json.error;
              break;
            }
          }
          if (ocrParts.length > 0) {
            extractedText = ocrParts.join('\n\n');
          } else if (!extractedText.trim() && ocrServerError) {
            throw new Error(ocrServerError);
          }
        }
      } else {
        // Plain text fallback
        extractedText = new TextDecoder('utf-8').decode(arrayBuffer);
      }

      setStatusMsg('Suallar, variantlar və düzgün cavablar təhlil olunur...');
      let questions = parseQuestionsFromRawText(extractedText, globalSubject);

      // Əgər mətn var amma parser sualları ayıra bilmədisə və Gemini açarı varsa, AI ilə strukturlaşdır
      if (questions.length === 0 && extractedText.trim().length > 20) {
        const aiConfig = getStoredAiConfig();
        if (aiConfig.provider === 'gemini' && aiConfig.apiKey) {
          setStatusMsg('Suallar AI vasitəsilə A-E formatına salınır...');
          try {
            const formattedRes = await callGeminiGenerateContent(
              aiConfig.apiKey,
              [
                {
                  parts: [
                    {
                      text: `Aşağıdakı test mətnini standart formata sal: hər sualı "1. Sual mətni", variantları isə "A) ... B) ... C) ... D) ... E) ..." şəklində yaz. Bütün riyazi ifadələri (köklər $\\sqrt{x}$, kəsrlər $\\frac{a}{b}$, qüvvətlər $\\sin^2\\alpha + \\cos^2\\alpha$, yunan hərfləri) $...$ LaTeX formatında yaz. Yalnız strukturlaşdırılmış sualları qaytar:\n\n${extractedText.slice(0, 24000)}`,
                    },
                  ],
                },
              ],
              { temperature: 0.2 }
            );
            if (formattedRes.text.trim()) {
              questions = parseQuestionsFromRawText(formattedRes.text, globalSubject);
            }
          } catch (aiErr) {
            console.warn('Gemini structuring fallback failed:', aiErr);
          }
        }
      }

      if (questions.length === 0) {
        if (!extractedText.trim()) {
          throw new Error('Bu PDF skan edilmiş (şəkil) fayldır və mətn qatı boşdur. Avtomatik oxumaq üçün AI bölməsindən Gemini API açarı daxil edin və ya "PDF/Word-dən Kəs" alətindən istifadə edin.');
        }
        throw new Error('Sənəddə nömrələnmiş suallar tapılmadı. Zəhmət olmasa sənədin "1. Sual... A) B) C) D)" formatında olduğunu yoxlayın.');
      }

      // Sənədin altından avtomatik oxunan cavab açarını pre-fill et
      const { answerKeyMap: docAnswerMap } = extractAnswerKeyFromDocumentText(extractedText);
      const detectedMap = new Map<number, string>(docAnswerMap);
      questions.forEach((q, i) => {
        const qNum = q.number || i + 1;
        if (q.correct_answer && !detectedMap.has(qNum)) {
          detectedMap.set(qNum, q.correct_answer);
        }
      });
      if (detectedMap.size > 0) {
        setAnswerKeyInput(formatAnswerKeyString(detectedMap));
        setAnswerKeyFeedback(`Sənəddən avtomatik ${detectedMap.size} cavab açarı oxundu və tətbiq edildi.`);
      } else {
        setAnswerKeyInput('');
        setAnswerKeyFeedback('');
      }

      setParsedQuestions(questions);
      setStatusMsg('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Fayl oxunarkən xəta baş verdi');
      setStatusMsg('');
    } finally {
      setLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyAnswerKey = () => {
    const parsedMap = parseAnswerKeyString(answerKeyInput);
    if (parsedMap.size === 0) {
      setAnswerKeyFeedback('Cavab açarı formatı tanınmadı (məs: 1-D 2-C 3-A).');
      return;
    }
    let appliedCount = 0;
    setParsedQuestions((prev) =>
      prev.map((q, idx) => {
        const qNum = q.number || idx + 1;
        const ans = parsedMap.get(qNum) || parsedMap.get(idx + 1);
        if (!ans) return q;
        appliedCount++;
        return {
          ...q,
          correct_answer: ans,
          options: q.options.map((opt) => ({
            ...opt,
            is_correct: opt.id.toUpperCase() === ans,
          })),
        };
      })
    );
    setAnswerKeyFeedback(`${appliedCount} sualın düzgün cavabı tətbiq edildi.`);
  };

  const handleApplyGlobalSubject = (newSubject: string) => {
    setGlobalSubject(newSubject);
    setParsedQuestions((prev) =>
      prev.map((q) => ({ ...q, subject: newSubject }))
    );
  };

  const handleToggleSelect = (id: string) => {
    setParsedQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, selected: !q.selected } : q))
    );
  };

  const handleSelectAll = (select: boolean) => {
    setParsedQuestions((prev) =>
      prev.map((q) => ({ ...q, selected: select }))
    );
  };

  const handleDeleteQuestion = (id: string) => {
    setParsedQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleUpdateQuestionText = (id: string, text: string) => {
    setParsedQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, question_text: text } : q))
    );
  };

  const handleUpdateOption = (qId: string, optId: string, text: string) => {
    setParsedQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q;
        const newOpts = q.options.map((opt) =>
          opt.id === optId ? { ...opt, text } : opt
        );
        return { ...q, options: newOpts };
      })
    );
  };

  const handleSetCorrectOption = (qId: string, optId: string) => {
    setParsedQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q;
        const newOpts = q.options.map((opt) => ({
          ...opt,
          is_correct: opt.id === optId
        }));
        return { ...q, options: newOpts, correct_answer: optId };
      })
    );
  };

  const handleUpdateSubject = (id: string, subject: string) => {
    setParsedQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, subject } : q))
    );
  };

  const selectedCount = parsedQuestions.filter((q) => q.selected).length;

  const handleConfirmImport = () => {
    const toImport = parsedQuestions.filter((q) => q.selected);
    if (toImport.length === 0) {
      alert('Zəhmət olmasa testə əlavə etmək üçün ən azı bir sual seçin.');
      return;
    }

    const converted = convertParsedToQuestions(toImport, startIndex);
    onImportQuestions(converted);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141F36] border border-[#E6EFFA] dark:border-white/10 rounded-[28px] shadow-2xl max-w-4xl w-full flex flex-col max-h-[92vh] overflow-hidden my-auto animate-in zoom-in-95 duration-150 relative"
      >
        {/* Top Header */}
        <div className="bg-white dark:bg-[#141F36] border-b border-[#E6EFFA] dark:border-white/10 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF5FF] dark:bg-[#1677FF]/15 border border-[#CFE3FF] dark:border-[#1677FF]/30 text-[#1677FF] dark:text-[#60A9FF] flex items-center justify-center shrink-0">
              <FileUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#1677FF] dark:text-[#60A9FF]">
                SƏNƏDDƏN İDXAL
              </span>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                Word və PDF-dən Sual Əlavə Et
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Sənədi yükləyin — sistem sualları, riyazi düsturları və variantları avtomatik təhlil edir
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F3F7FD] hover:bg-[#E6EFFA] dark:bg-white/10 dark:hover:bg-white/15 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Bağla"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 scrollbar-thin">
          {/* File Upload Drop Area */}
          <div className="border-2 border-dashed border-[#CFE3FF] dark:border-white/15 hover:border-[#1677FF] bg-[#F6FAFF] dark:bg-white/[0.03] hover:bg-[#EEF5FF]/60 dark:hover:bg-white/[0.05] rounded-2xl p-5 sm:p-6 text-center transition-all flex flex-col items-center justify-center gap-2.5">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".docx,.doc,.pdf,.txt"
              className="hidden"
              id="doc-question-upload"
            />
            <label
              htmlFor="doc-question-upload"
              className="px-5 py-2.5 bg-[#1677FF] hover:bg-[#0E63E6] text-white font-bold text-xs rounded-xl shadow-sm shadow-[#1677FF]/25 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Word (.docx, .doc) və ya PDF (.pdf) Seç</span>
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              və ya faylı buraya sürükləyib buraxın
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              <span className="px-2.5 py-0.5 bg-white dark:bg-white/5 rounded-full border border-[#DCE8F8] dark:border-white/10">1. Sual mətni</span>
              <span className="px-2.5 py-0.5 bg-white dark:bg-white/5 rounded-full border border-[#DCE8F8] dark:border-white/10">A) B) C) D) E) variantları</span>
              <span className="px-2.5 py-0.5 bg-white dark:bg-white/5 rounded-full border border-[#DCE8F8] dark:border-white/10">Cavab: B</span>
            </div>
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="p-6 bg-[#F6FAFF] dark:bg-white/[0.04] rounded-2xl border border-[#E6EFFA] dark:border-white/10 flex flex-col items-center justify-center gap-2.5">
              <div className="w-8 h-8 border-3 border-[#1677FF] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] animate-pulse font-mono">
                {statusMsg || 'Sənəd təhlil edilir...'}
              </p>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs rounded-2xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Questions List and Controls */}
          {parsedQuestions.length > 0 && (
            <div className="flex flex-col gap-3.5">
              {/* Batch Action Toolbar + Cavab Açarı */}
              <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-col gap-3 text-xs">
                {/* Sətir 1: Cavab açarı input + Cavabları Tətbiq Et + Say */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0">
                    <input
                      type="text"
                      value={answerKeyInput}
                      onChange={(e) => setAnswerKeyInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyAnswerKey();
                        }
                      }}
                      placeholder="Cavab açarı: 1-D 2-C 3-A..."
                      className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                    />
                    <button
                      type="button"
                      onClick={handleApplyAnswerKey}
                      className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Cavabları tətbiq et</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Aşkar edilmiş: <span className="text-[#155EEF] dark:text-blue-400">{parsedQuestions.length} sual</span> ({selectedCount} seçilib)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectAll(true)}
                      className="h-7 px-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[#155EEF] dark:text-blue-400 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-[11px] cursor-pointer transition-colors"
                    >
                      Hamısını seç
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAll(false)}
                      className="h-7 px-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-[11px] cursor-pointer transition-colors"
                    >
                      Seçimi təmizlə
                    </button>
                  </div>
                </div>

                {answerKeyFeedback && (
                  <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{answerKeyFeedback}</span>
                  </div>
                )}

                {/* Sətir 2: Bütün sualların fənni */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400 font-medium text-xs">Bütün sualların fənni:</span>
                  <UiSelect
                    size="sm"
                    className="w-44"
                    value={globalSubject}
                    onChange={handleApplyGlobalSubject}
                    options={ALL_SCHOOL_SUBJECTS.map((sub) => sub.name)}
                    title="Bütün sualların fənni"
                  />
                </div>
              </div>

              {/* Questions Cards */}
              <div className="flex flex-col gap-3">
                {parsedQuestions.map((q, idx) => {
                  const isEditing = editingQId === q.id;

                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                        q.selected
                          ? 'bg-white dark:bg-white/[0.03] border-[#E6EFFA] dark:border-white/10 shadow-2xs'
                          : 'bg-[#F8FBFF]/60 dark:bg-white/[0.01] border-[#E6EFFA]/70 dark:border-white/5 opacity-60'
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between pb-2.5 border-b border-[#E6EFFA] dark:border-white/10 text-xs">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={q.selected}
                            onChange={() => handleToggleSelect(q.id)}
                            className="w-4 h-4 rounded text-[#1677FF] focus:ring-[#1677FF] cursor-pointer"
                          />
                          <span className="font-bold text-[#1677FF] dark:text-[#60A9FF] bg-[#EEF5FF] dark:bg-[#1677FF]/15 px-2.5 py-0.5 rounded-lg">
                            #{idx + 1}
                          </span>
                          <UiSelect
                            size="sm"
                            className="w-36"
                            value={q.subject}
                            onChange={(val) => handleUpdateSubject(q.id, val)}
                            options={ALL_SCHOOL_SUBJECTS.map((sub) => sub.name)}
                            title="Sualın fənni"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingQId(isEditing ? null : q.id)}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                              isEditing
                                ? 'bg-[#EEF5FF] text-[#1677FF]'
                                : 'text-slate-500 dark:text-slate-400 hover:text-[#1677FF] hover:bg-[#F3F7FD] dark:hover:bg-white/10'
                            }`}
                            title="Redaktə et"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center justify-center transition-colors cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Question Text */}
                      {isEditing ? (
                        <textarea
                          rows={2}
                          value={q.question_text}
                          onChange={(e) => handleUpdateQuestionText(q.id, e.target.value)}
                          className="w-full p-2.5 bg-[#F8FBFF] dark:bg-white/[0.04] border border-[#DCE8F8] dark:border-white/10 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#141F36] focus:outline-none focus:border-[#1677FF]"
                        />
                      ) : (
                        <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                          <MathRenderer content={q.question_text} />
                        </div>
                      )}

                      {!q.correct_answer && q.options.length >= 2 && (
                        <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 self-start">
                          Düzgün cavab PDF-də göstərilməyib — aşağıdan A-E düyməsinə klikləyib seçin
                        </div>
                      )}

                      {/* Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                        {q.options.map((opt) => {
                          const isCorrect = opt.id === q.correct_answer;

                          return (
                            <div
                              key={opt.id}
                              className={`p-2.5 rounded-xl border text-xs flex items-center gap-2.5 transition-all ${
                                isCorrect
                                  ? 'bg-emerald-50/80 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-200 font-semibold'
                                  : 'bg-[#F8FBFF] dark:bg-white/[0.03] border-[#E6EFFA] dark:border-white/10 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSetCorrectOption(q.id, opt.id)}
                                className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0 cursor-pointer transition-colors ${
                                  isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white dark:bg-white/10 border border-[#DCE8F8] dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-500'
                                }`}
                                title="Düzgün cavab kimi təyin et"
                              >
                                {opt.id}
                              </button>

                              {isEditing ? (
                                <input
                                  type="text"
                                  value={opt.text}
                                  onChange={(e) => handleUpdateOption(q.id, opt.id, e.target.value)}
                                  className="flex-1 px-2 py-1 bg-white dark:bg-[#0D1526] border border-[#DCE8F8] dark:border-white/10 rounded-lg text-xs text-slate-900 dark:text-white"
                                />
                              ) : (
                                <div className="flex-1 text-[13px] overflow-x-auto">
                                  <MathRenderer content={opt.text} />
                                </div>
                              )}

                              {isCorrect && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full shrink-0">
                                  <Check className="w-2.5 h-2.5 shrink-0" />
                                  <span>Düzgün</span>
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 bg-white dark:bg-[#141F36] border-t border-[#E6EFFA] dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {parsedQuestions.length > 0
              ? `Seçilmiş: ${selectedCount} / ${parsedQuestions.length} sual`
              : 'Fayl seçildikdən sonra suallar burada göstəriləcək'}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 bg-white hover:bg-[#EEF5FF] dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 border border-[#DCE8F8] dark:border-white/10 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              İmtina
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={handleConfirmImport}
              className="h-9 px-5 bg-[#1677FF] hover:bg-[#0E63E6] text-white font-bold text-xs rounded-xl shadow-sm shadow-[#1677FF]/25 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>Testə Əlavə Et ({selectedCount} Sual)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
