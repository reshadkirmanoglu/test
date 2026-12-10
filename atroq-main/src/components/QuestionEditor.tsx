// src/components/QuestionEditor.tsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Question, QuestionOption, QuestionType, GraphData } from '../types';
import { GraphLaboratory } from './GraphLaboratory';
import { DocSnippetModal } from './DocSnippetModal';
import { QUESTION_TYPES } from '../lib/constants';
import { ALL_SCHOOL_SUBJECTS } from '../lib/curriculumData';
import { isImageContent } from '../lib/mathClipboardSanitizer';
import { WordEquationEditor, formatCleanEquation, convertSlashToFraction } from './WordEquationEditor';
import { MathRenderer } from './MathRenderer';
import { UnifiedOptionEditor, parseOptionBlocks, serializeOptionBlocks } from './UnifiedOptionEditor';
import { MatchingQuestionEditor } from './MatchingQuestionEditor';
import { createDefaultMatchingData, serializeMatchingData, parseMatchingData } from '../lib/matchingUtils';
import { api } from '../lib/api';
import { generateAiQuestionDiagram } from '../lib/aiGatewayClient';
import { rasterizeSvgToPngDataUrl } from '../lib/aiDiagramRenderer';
import { parseQuestionRangeSet } from './AudioListeningUploader';
import { UiSelect } from './ui/Select';
import {
  Compass,
  Image as ImageIcon,
  HelpCircle,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  CheckCircle,
  Eye,
  FileText,
  Upload,
  Layers,
  Sparkles,
  Scissors,
  Calculator,
  Headphones,
  Video,
  ZoomIn,
  ZoomOut,
  Save,
  Edit3,
  Link2,
  PlayCircle,
  X
} from 'lucide-react';

export function stripLatex(raw: string): string {
  if (!raw) return '';
  let str = raw;
  str = str.replace(/\\(?:Box|square)/g, '');
  str = str.replace(/\\sqrt\[3\]\{([^}]*)\}/g, '∛$1');
  str = str.replace(/\\sqrt\[4\]\{([^}]*)\}/g, '∜$1');
  str = str.replace(/\\sqrt\[n\]\{([^}]*)\}/g, 'ⁿ√$1');
  str = str.replace(/\\sqrt\[([^\]]+)\]\{([^}]*)\}/g, '$1√$2');
  str = str.replace(/\\sqrt\{([^}]*)\}/g, '√$1');
  str = str.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2');
  str = str.replace(/\\(sin|cos|tan|cot|arcsin|arccos|arctan)/g, '$1');
  str = str.replace(/\\times|\\cdot/g, '·');
  str = str.replace(/\\div/g, '÷');
  str = str.replace(/\\pm/g, '±');
  str = str.replace(/\\le/g, '≤');
  str = str.replace(/\\ge/g, '≥');
  str = str.replace(/\\ne/g, '≠');
  str = str.replace(/\\pi/g, 'π');
  str = str.replace(/\\infty/g, '∞');
  str = str.replace(/\\left|\\right/g, '');
  str = str.replace(/\$/g, '');
  str = str.replace(/\\/g, '');
  return formatCleanEquation(str);
}

interface QuestionEditorProps {
  questions: Question[];
  activeQuestionIndex: number;
  availableSubjects?: string[];
  isListeningActive?: boolean;
  listeningQuestionRange?: string;
  audioTitle?: string;
  onSelectQuestion: (index: number) => void;
  onUpdateQuestion: (index: number, updated: Question) => void;
  onAddQuestion: () => void;
  onAddSituationQuestion?: () => void;
  onDeleteQuestion: (index: number) => void;
  onDuplicateQuestion: (index: number) => void;
  onMoveQuestion: (fromIndex: number, toIndex: number) => void;
  onOpenPdfImport?: () => void;
  isCurrentQuestionSaved?: boolean;
  onSaveQuestionAndNext?: (index: number) => void;
  onFocusQuestionEditor?: (index: number) => void;
  hideQuestionGrid?: boolean;
}

export const QuestionEditor: React.FC<QuestionEditorProps> = ({
  questions,
  activeQuestionIndex,
  availableSubjects,
  isListeningActive,
  listeningQuestionRange,
  audioTitle,
  hideQuestionGrid = false,
  onSelectQuestion,
  onUpdateQuestion,
  onAddQuestion,
  onAddSituationQuestion,
  onDeleteQuestion,
  onDuplicateQuestion,
  onMoveQuestion,
  onOpenPdfImport,
  isCurrentQuestionSaved,
  onSaveQuestionAndNext,
  onFocusQuestionEditor,
}) => {
  const [showGraphLab, setShowGraphLab] = useState<boolean>(false);
  const [newSituationKeyword, setNewSituationKeyword] = useState<string>('');
  const [showSnippetModal, setShowSnippetModal] = useState<boolean>(false);
  const [snippetTarget, setSnippetTarget] = useState<string>('question');
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [showVisualMathModal, setShowVisualMathModal] = useState<boolean>(false);
  const [visualMathTarget, setVisualMathTarget] = useState<string>('question');
  const [visualMathBlockIdx, setVisualMathBlockIdx] = useState<number | null>(null);
  const [visualMathInitial, setVisualMathInitial] = useState<string>('');
  const [savedCursorStart, setSavedCursorStart] = useState<number>(0);
  const [savedCursorEnd, setSavedCursorEnd] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const questionTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [isInlineImageZoomed, setIsInlineImageZoomed] = useState<boolean>(false);

  useEffect(() => {
    setIsInlineImageZoomed(false);
  }, [activeQuestionIndex]);
  const [videoUploading, setVideoUploading] = useState<boolean>(false);
  const [generatingAiDiagram, setGeneratingAiDiagram] = useState<boolean>(false);
  const explanationVideoInputRef = useRef<HTMLInputElement | null>(null);
  const [showExplanationVideoPicker, setShowExplanationVideoPicker] = useState<boolean>(false);
  const [explanationVideoSearch, setExplanationVideoSearch] = useState<string>('');
  const [mediaLibraryVideos, setMediaLibraryVideos] = useState<any[]>([]);
  const [loadingMediaLibrary, setLoadingMediaLibrary] = useState<boolean>(false);

  const filteredMediaLibraryVideos = useMemo(() => {
    const q = explanationVideoSearch.trim().toLowerCase();
    if (!q) return mediaLibraryVideos;
    return mediaLibraryVideos.filter(
      (m: any) =>
        String(m.title || '').toLowerCase().includes(q) ||
        String(m.subject || '').toLowerCase().includes(q) ||
        String(m.grade || '').toLowerCase().includes(q)
    );
  }, [mediaLibraryVideos, explanationVideoSearch]);

  const openExplanationVideoPicker = async () => {
    const next = !showExplanationVideoPicker;
    setShowExplanationVideoPicker(next);
    if (next && mediaLibraryVideos.length === 0) {
      setLoadingMediaLibrary(true);
      try {
        const res = await api.getMediaFeed();
        setMediaLibraryVideos(Array.isArray(res?.items) ? res.items : []);
      } catch {
        setMediaLibraryVideos([]);
      } finally {
        setLoadingMediaLibrary(false);
      }
    }
  };

  const handleExplanationVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentQ) return;
    setVideoUploading(true);
    try {
      const uploaded = await api.uploadVideo(file);
      if (uploaded?.url) {
        onUpdateQuestion(activeQuestionIndex, {
          ...currentQ,
          video_url: uploaded.url,
          explanation_video_title: file.name,
        });
      }
    } catch (err) {
      console.error('Explanation video upload failed:', err);
    } finally {
      setVideoUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  // Sual mətni üçün kursor mövqeyini izləməklə Word Equation açmaq
  const openWordEquationForQuestion = () => {
    const textarea = questionTextareaRef.current;
    let initialFormula = '';
    const fullText = currentQ.question_text || '';
    let start = fullText.length;
    let end = fullText.length;

    if (textarea) {
      start = textarea.selectionStart ?? start;
      end = textarea.selectionEnd ?? end;

      if (start !== end) {
        // İstifadəçi mətni və ya köhnə düsturu seçibsə
        const selected = fullText.substring(start, end).trim();
        initialFormula = selected.replace(/^\$+|\$+$/g, '').trim();
      } else {
        // Əgər kursor mövcud bir $...$ düsturunun daxilindədirsə, onu redaktəyə gətir
        const before = fullText.substring(0, start);
        const after = fullText.substring(start);
        const lastDollar = before.lastIndexOf('$');
        const nextDollar = after.indexOf('$');
        const countBefore = (before.match(/\$/g) || []).length;

        if (lastDollar !== -1 && nextDollar !== -1 && countBefore % 2 === 1) {
          const fStart = lastDollar;
          const fEnd = start + nextDollar + 1;
          initialFormula = fullText.substring(fStart + 1, fEnd - 1).trim();
          start = fStart;
          end = fEnd;
        }
      }
    }

    setSavedCursorStart(start);
    setSavedCursorEnd(end);
    setVisualMathInitial(initialFormula);
    setVisualMathTarget('question');
    setShowVisualMathModal(true);
  };

  const openWordEquationForOption = (optId: string, blockIdx?: number, initialLatex?: string) => {
    if (blockIdx !== undefined) {
      setVisualMathBlockIdx(blockIdx);
      setVisualMathInitial((initialLatex || '').replace(/^\$+|\$+$/g, '').trim());
    } else {
      setVisualMathBlockIdx(null);
      setVisualMathInitial('');
    }
    setVisualMathTarget(`opt-${optId}`);
    setShowVisualMathModal(true);
  };

  const openWordEquationForCorrectAnswer = () => {
    let initialFormula = '';
    if (currentQ.correct_answer) {
      initialFormula = currentQ.correct_answer.replace(/^\$+|\$+$/g, '').trim();
    }
    setVisualMathInitial(initialFormula);
    setVisualMathTarget('correct_answer');
    setShowVisualMathModal(true);
  };

  const openWordEquationForSituation = () => {
    let initialFormula = '';
    if (currentQ.situation_text) {
      initialFormula = currentQ.situation_text.replace(/^\$+|\$+$/g, '').trim();
    }
    setVisualMathInitial(initialFormula);
    setVisualMathTarget('situation');
    setShowVisualMathModal(true);
  };

  const openWordEquationForExplanation = () => {
    let initialFormula = '';
    if (currentQ.explanation) {
      initialFormula = currentQ.explanation.replace(/^\$+|\$+$/g, '').trim();
    }
    setVisualMathInitial(initialFormula);
    setVisualMathTarget('explanation');
    setShowVisualMathModal(true);
  };

  const handleInsertVisualMath = (formulaText: string) => {
    if (!formulaText) return;
    let mathPayload = formulaText.trim();
    mathPayload = convertSlashToFraction(mathPayload);
    // Düsturu KaTeX üçün $ ... $ ilə əhatə etmək
    if (!mathPayload.startsWith('$')) {
      mathPayload = `$${mathPayload}$`;
    }

    if (visualMathTarget === 'question') {
      const prev = currentQ.question_text || '';
      const start = Math.min(savedCursorStart, prev.length);
      const end = Math.min(savedCursorEnd, prev.length);

      const needsLeadingSpace = start > 0 && prev[start - 1] !== ' ' && prev[start - 1] !== '\n';
      const needsTrailingSpace = end < prev.length && prev[end] !== ' ' && prev[end] !== '\n';

      const formatted = (needsLeadingSpace ? ' ' : '') + mathPayload + (needsTrailingSpace ? ' ' : '');
      const updated = prev.substring(0, start) + formatted + prev.substring(end);
      const newCursorPos = start + formatted.length;

      setSavedCursorStart(newCursorPos);
      setSavedCursorEnd(newCursorPos);
      onUpdateQuestion(activeQuestionIndex, { ...currentQ, question_text: updated });

      setTimeout(() => {
        const textarea = questionTextareaRef.current;
        if (textarea) {
          textarea.focus();
          textarea.setSelectionRange(newCursorPos, newCursorPos);
        }
      }, 50);
    } else if (visualMathTarget === 'situation') {
      onUpdateQuestion(activeQuestionIndex, {
        ...currentQ,
        situation_text: (currentQ.situation_text ? currentQ.situation_text + ' ' : '') + mathPayload
      });
    } else if (visualMathTarget === 'explanation') {
      onUpdateQuestion(activeQuestionIndex, {
        ...currentQ,
        explanation: (currentQ.explanation ? currentQ.explanation + ' ' : '') + mathPayload
      });
    } else if (visualMathTarget === 'correct_answer') {
      onUpdateQuestion(activeQuestionIndex, {
        ...currentQ,
        correct_answer: mathPayload
      });
    } else if (visualMathTarget.startsWith('opt-')) {
      const optId = visualMathTarget.replace('opt-', '');
      const newOpts = currentQ.options.map(o => {
        if (o.id !== optId) return o;
        const blocks = parseOptionBlocks(o.text || '');
        if (visualMathBlockIdx !== null) {
          const mathIndices = blocks.reduce<number[]>((acc, b, idx) => (b.type === 'math' ? [...acc, idx] : acc), []);
          const targetIdx = mathIndices[visualMathBlockIdx];
          if (targetIdx !== undefined) {
            const updated = blocks.map((b, i) => (i === targetIdx ? { ...b, content: mathPayload } : b));
            return { ...o, text: serializeOptionBlocks(updated) };
          }
        }
        const cleaned = blocks.filter((b, i) => !(b.type === 'text' && b.content === '' && blocks.length === 1 && i === 0));
        return { ...o, text: serializeOptionBlocks([...cleaned, { type: 'math', content: mathPayload }]) };
      });
      setVisualMathBlockIdx(null);
      onUpdateQuestion(activeQuestionIndex, { ...currentQ, options: newOpts });
    }
  };

  const handleInsertSnippet = (target: string, content: string, type: 'text' | 'image') => {
    const formattedText = content.includes('$') ? content : stripLatex(content);
    if (target === 'question') {
      if (type === 'image') {
        onUpdateQuestion(activeQuestionIndex, { ...currentQ, image_url: content });
      } else {
        onUpdateQuestion(activeQuestionIndex, {
          ...currentQ,
          question_text: (currentQ.question_text ? currentQ.question_text + '\n' : '') + formattedText
        });
      }
    } else if (target === 'situation') {
      onUpdateQuestion(activeQuestionIndex, {
        ...currentQ,
        situation_text: (currentQ.situation_text ? currentQ.situation_text + '\n' : '') + formattedText
      });
    } else if (target.startsWith('opt-')) {
      const optId = target.replace('opt-', '');
      const newOpts = currentQ.options.map(o => {
        if (o.id !== optId) return o;
        const blocks = parseOptionBlocks(o.text || '');
        const cleaned = blocks.filter((b, i) => !(b.type === 'text' && b.content === '' && blocks.length === 1 && i === 0));
        if (type === 'image') {
          const withoutOldImg = cleaned.filter((b) => b.type !== 'image');
          return { ...o, text: serializeOptionBlocks([...withoutOldImg, { type: 'image', content, size: 'md' }]) };
        }
        return { ...o, text: serializeOptionBlocks([...cleaned, { type: 'text', content: formattedText }]) };
      });
      onUpdateQuestion(activeQuestionIndex, { ...currentQ, options: newOpts });
    }
  };

  const currentQ = questions[activeQuestionIndex] || questions[0];

  // Aktiv sual dəyişdikdə şəbəkədə avtomatik görünən sahəyə sürüşdürmək üçün ref
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  const audioQuestionSet = useMemo(
    () => parseQuestionRangeSet(listeningQuestionRange, questions.length || 500),
    [listeningQuestionRange, questions.length]
  );

  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeQuestionIndex]);

  // Hər bir sualın vəziyyətini (Dolu/Hazır və ya Redaktə tələb olunur) təyin edən xəritə
  const { questionStatusMap, completedCount, needsEditCount } = useMemo(() => {
    let completed = 0;
    const map = questions.map((q) => {
      const hasText = Boolean(q.question_text?.trim() || q.image_url);
      let hasAnswer = false;

      if (q.question_type === 'single_choice' || q.question_type === 'multiple_choice') {
        hasAnswer = Boolean(
          q.options?.some(o => o?.is_correct && (o.text?.trim() || isImageContent(o.text))) ||
          q.correct_answer?.trim()
        );
      } else if (q.question_type === 'situation') {
        hasAnswer = Boolean(
          q.situation_text?.trim() ||
          q.question_text?.trim() ||
          (q.situation_keywords && q.situation_keywords.length > 0)
        );
      } else if (q.question_type === 'matching') {
        const parsedMatch = parseMatchingData(q);
        hasAnswer = Boolean(
          parsedMatch.leftItems.some(l => l.text?.trim()) &&
          parsedMatch.rightItems.some(r => r.text?.trim()) &&
          Object.keys(parsedMatch.correctMap).length > 0
        );
      } else {
        hasAnswer = Boolean(q.correct_answer?.trim());
      }

      const isComplete = hasText && hasAnswer;
      if (isComplete) completed++;

      return {
        isComplete,
        hasText,
        hasAnswer
      };
    });

    return {
      questionStatusMap: map,
      completedCount: completed,
      needsEditCount: questions.length - completed
    };
  }, [questions]);

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white border border-slate-200 rounded-xl">
        <p className="text-slate-500 mb-4">Hələ heç bir sual əlavə edilməyib.</p>
        <button
          onClick={onAddQuestion}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold text-xs shadow hover:bg-indigo-700"
        >
          Birinci Sualı Əlavə Et
        </button>
      </div>
    );
  }

  // Clipboard Paste Handlers (Şəkil birbaşa yapışdırılanda dəstəkləyir)
  const handlePasteQuestion = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (loadEvt) => {
              const dataUrl = loadEvt.target?.result as string;
              if (dataUrl) {
                onUpdateQuestion(activeQuestionIndex, { ...currentQ, image_url: dataUrl });
              }
            };
            reader.readAsDataURL(file);
          }
          return;
        }
      }
    }
  };

  const handlePasteSituation = (_e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    // Adi mətni olduğu kimi qəbul edir
  };

  const handlePasteOption = (optId: string, e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (loadEvt) => {
              const dataUrl = loadEvt.target?.result as string;
              if (dataUrl) {
                handleOptionChange(optId, dataUrl);
              }
            };
            reader.readAsDataURL(file);
          }
          return;
        }
      }
    }
  };

  const handlePasteCorrectAnswer = (_e: React.ClipboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    // Adi mətni olduğu kimi qəbul edir
  };

  // Image Upload handler
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      onUpdateQuestion(activeQuestionIndex, { ...currentQ, image_url: dataUrl });
    };
    reader.readAsDataURL(file);
  };

  // Video (MP4) Upload handler
  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setVideoUploading(true);
      const res = await api.uploadVideo(file);
      onUpdateQuestion(activeQuestionIndex, { ...currentQ, video_url: res.url });
    } catch (err: any) {
      alert('Video yüklənərkən xəta: ' + (err.message || ''));
    } finally {
      setVideoUploading(false);
      if (videoFileInputRef.current) videoFileInputRef.current.value = '';
    }
  };

  // Update specific option
  const handleOptionChange = (optId: string, text: string) => {
    const newOptions = currentQ.options.map(opt =>
      opt.id === optId ? { ...opt, text } : opt
    );
    onUpdateQuestion(activeQuestionIndex, { ...currentQ, options: newOptions });
  };

  // Set correct option
  const handleSetCorrectOption = (optId: string) => {
    if (currentQ.question_type === 'multiple_choice') {
      const currentCorrects = currentQ.correct_answer ? currentQ.correct_answer.split(',') : [];
      let nextCorrects: string[];
      if (currentCorrects.includes(optId)) {
        nextCorrects = currentCorrects.filter(id => id !== optId);
      } else {
        nextCorrects = [...currentCorrects, optId];
      }
      onUpdateQuestion(activeQuestionIndex, {
        ...currentQ,
        correct_answer: nextCorrects.sort().join(','),
        options: currentQ.options.map(o => ({ ...o, is_correct: nextCorrects.includes(o.id) }))
      });
    } else {
      onUpdateQuestion(activeQuestionIndex, {
        ...currentQ,
        correct_answer: optId,
        options: currentQ.options.map(o => ({ ...o, is_correct: o.id === optId }))
      });
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* 1. SUAL NAVİQASİYA PANELİ (Minimal Suallar Xəritəsi) */}
      {!hideQuestionGrid && (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
              Suallar
            </h3>
            <span className="h-5 px-2 inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {completedCount}/{questions.length} hazır
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {/* Sual Sayğacı (Stepper) */}
            <div className="flex items-center h-7 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 shrink-0">
              <button
                type="button"
                disabled={questions.length <= 1}
                onClick={() => {
                  if (questions.length > 1) {
                    onDeleteQuestion(questions.length - 1);
                  }
                }}
                className="w-6 h-6 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-rose-600 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                title="Sual sayını azalt"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              <div className="px-1.5 select-none font-mono font-semibold text-[11px] text-[#155EEF] dark:text-blue-400 tabular-nums">
                {questions.length}
              </div>

              <button
                type="button"
                onClick={onAddQuestion}
                className="w-6 h-6 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-emerald-600 transition-colors cursor-pointer"
                title="Sual əlavə et"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* + Situasiya */}
            <button
              type="button"
              onClick={onAddSituationQuestion || onAddQuestion}
              className="h-7 px-2.5 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 hover:bg-amber-100/80 text-amber-800 dark:text-amber-300 font-medium text-[11px] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
              title="Situasiya tipli sual əlavə et"
            >
              <Layers className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              <span>Situasiya</span>
            </button>

            {/* PDF/Word-dən Kəs */}
            <button
              type="button"
              onClick={() => {
                setSnippetTarget('question');
                setShowSnippetModal(true);
              }}
              className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-[11px] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
              title="PDF və ya Word sənədindən kəs"
            >
              <Scissors className="w-3 h-3 text-[#155EEF] dark:text-blue-400" />
              <span>Kəs</span>
            </button>

            {/* Cari Sual Hərəkət və Silmə */}
            <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-1.5">
              <button
                type="button"
                disabled={activeQuestionIndex === 0}
                onClick={() => onMoveQuestion(activeQuestionIndex, activeQuestionIndex - 1)}
                className="w-7 h-7 flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-300 hover:text-[#155EEF] disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
                title="Əvvələ sürüşdür"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={activeQuestionIndex === questions.length - 1}
                onClick={() => onMoveQuestion(activeQuestionIndex, activeQuestionIndex + 1)}
                className="w-7 h-7 flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-300 hover:text-[#155EEF] disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
                title="Sonraya sürüşdür"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteQuestion(activeQuestionIndex)}
                  className="w-7 h-7 flex items-center justify-center border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                  title="Cari sualı sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Kompakt sual nömrələri şəbəkəsi */}
        <div className="max-h-[96px] overflow-y-auto overflow-x-hidden flex flex-wrap gap-1.5 scrollbar-thin">
          {questions.map((q, idx) => {
            const isActive = idx === activeQuestionIndex;
            const status = questionStatusMap[idx] || { isComplete: false };
            const isAudioQuestion = isListeningActive && (listeningQuestionRange ? audioQuestionSet.has(idx + 1) : (q.is_listening ?? true));
            const isSituation = q.question_type === 'situation' || Boolean(q.situation_text?.trim() || q.is_situation);
            const isMatching = q.question_type === 'matching';
            const isOpen = q.question_type === 'open_ended' || q.question_type === 'numeric';

            const activeCls = isSituation
              ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-xs shadow-amber-500/25'
              : isMatching
                ? 'bg-violet-600 hover:bg-violet-700 text-white border-violet-600 shadow-xs shadow-violet-500/25'
                : isOpen
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs shadow-emerald-500/25'
                  : 'bg-[#1677FF] hover:bg-[#0D65E8] text-white border-[#1677FF] shadow-xs shadow-[#1677FF]/25';

            const idleCls = isSituation
              ? 'bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
              : isMatching
                ? 'bg-violet-50 hover:bg-violet-100/80 dark:bg-violet-500/20 text-violet-800 dark:text-violet-300 border-violet-300 dark:border-violet-500/40'
                : isOpen
                  ? 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
                  : 'bg-[#EEF5FF] hover:bg-[#E1EEFF] dark:bg-blue-500/15 text-[#155EEF] dark:text-sky-300 border-[#BFD9FF] dark:border-blue-500/35';

            return (
              <button
                key={q.id || idx}
                ref={isActive ? activeBtnRef : null}
                type="button"
                onClick={() => onSelectQuestion(idx)}
                className={`min-w-[30px] h-7 px-1.5 rounded-lg text-[11px] font-semibold relative flex items-center justify-center gap-1 transition-colors border cursor-pointer select-none tabular-nums ${
                  isActive ? `${activeCls} z-10` : idleCls
                }`}
                title={`Sual ${idx + 1} (${isSituation ? 'Situasiya' : isMatching ? 'Uyğunlaşdırma' : isOpen ? 'Açıq' : 'Qapalı'}${status.isComplete ? ' · Hazır' : ''})`}
              >
                {isAudioQuestion && (
                  <Headphones className={`w-2.5 h-2.5 shrink-0 ${isActive ? 'text-white/90' : 'text-[#1677FF]'}`} />
                )}
                {isSituation && !isAudioQuestion && (
                  <Layers className={`w-2.5 h-2.5 shrink-0 ${isActive ? 'text-amber-100' : 'text-amber-600'}`} />
                )}
                <span className="leading-none">{idx + 1}</span>
                {status.isComplete && !isActive && (
                  <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* 2. QUESTION EDITOR BODY — Sual növünə uyğun zərif Lingora rəngli çərçivə */}
      {(() => {
        const qType = currentQ.question_type;
        const cardFrameCls =
          qType === 'situation'
            ? 'border-amber-300/90 dark:border-amber-500/40 shadow-[0_10px_28px_-14px_rgba(245,158,11,0.22)]'
            : qType === 'matching'
              ? 'border-violet-300/90 dark:border-violet-500/40 shadow-[0_10px_28px_-14px_rgba(139,92,246,0.22)]'
              : qType === 'open_ended' || qType === 'numeric'
                ? 'border-emerald-300/90 dark:border-emerald-500/40 shadow-[0_10px_28px_-14px_rgba(16,185,129,0.22)]'
                : 'border-[#BFD9FF] dark:border-blue-500/40 shadow-[0_10px_28px_-14px_rgba(22,119,255,0.20)]';
        const headerTintCls =
          qType === 'situation'
            ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/40'
            : qType === 'matching'
              ? 'bg-violet-50/70 dark:bg-violet-950/25 border-violet-200/80 dark:border-violet-800/40'
              : qType === 'open_ended' || qType === 'numeric'
                ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/40'
                : 'bg-[#F3F8FF] dark:bg-blue-950/25 border-[#DCEBFF] dark:border-blue-800/40';
        return (
      <div className={`bg-white dark:bg-slate-900 border-[1.5px] rounded-[24px] overflow-hidden flex flex-col text-slate-800 dark:text-slate-100 transition-[border-color,box-shadow] duration-150 ${cardFrameCls}`}>
        {/* Top bar: Vahid sətirdə Sual № + Növ + Fənn + Bal */}
        <div className={`flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b transition-colors duration-150 ${headerTintCls}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`h-6 px-2 rounded-md text-white font-semibold text-xs inline-flex items-center justify-center tabular-nums transition-colors ${
                  currentQ.question_type === 'situation'
                    ? 'bg-amber-500'
                    : currentQ.question_type === 'matching'
                      ? 'bg-violet-600'
                      : currentQ.question_type === 'open_ended' || currentQ.question_type === 'numeric'
                        ? 'bg-emerald-600'
                        : 'bg-[#1677FF]'
                }`}
              >
                #{activeQuestionIndex + 1}
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                Sual {activeQuestionIndex + 1}
              </h3>
            </div>

            {/* Sual Növü Keçidi */}
            <div className="inline-flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
              {([
                { type: 'single_choice' as QuestionType, label: 'Qapalı' },
                { type: 'open_ended' as QuestionType, label: 'Açıq' },
                { type: 'situation' as QuestionType, label: 'Situasiya' },
                { type: 'matching' as QuestionType, label: 'Uyğunlaşdırma' },
              ]).map((pill) => {
                const active = currentQ.question_type === pill.type;
                return (
                  <button
                    key={pill.type}
                    type="button"
                    onClick={() => {
                      if (pill.type === currentQ.question_type) return;
                      if (pill.type === 'matching') {
                        const hasMatchingOpts = currentQ.options?.some(o => o.side === 'left' || o.id?.startsWith('L'));
                        if (!hasMatchingOpts) {
                          const def = createDefaultMatchingData();
                          const ser = serializeMatchingData(def.leftItems, def.rightItems, def.correctMap);
                          onUpdateQuestion(activeQuestionIndex, { ...currentQ, question_type: pill.type, ...ser });
                          return;
                        }
                      } else if (currentQ.question_type === 'matching' && pill.type === 'single_choice') {
                        const defaultOpts = [
                          { id: 'A', text: '', is_correct: true },
                          { id: 'B', text: '', is_correct: false },
                          { id: 'C', text: '', is_correct: false },
                          { id: 'D', text: '', is_correct: false },
                          { id: 'E', text: '', is_correct: false },
                        ];
                        onUpdateQuestion(activeQuestionIndex, { ...currentQ, question_type: pill.type, options: defaultOpts, correct_answer: 'A' });
                        return;
                      }
                      onUpdateQuestion(activeQuestionIndex, { ...currentQ, question_type: pill.type });
                    }}
                    className={`h-6 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Fənn seçimi (UiSelect) */}
            <UiSelect
              size="sm"
              className="w-36"
              value={currentQ.subject || 'Riyaziyyat'}
              onChange={(val) => onUpdateQuestion(activeQuestionIndex, { ...currentQ, subject: val })}
              options={availableSubjects && availableSubjects.length > 0 ? availableSubjects : ALL_SCHOOL_SUBJECTS.map(s => s.name)}
              title="Sualın fənni"
            />

            {/* Dinləmə (Listening) Bağlantısı */}
            {isListeningActive && (
              <label
                className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[#155EEF] dark:text-blue-400 text-[11px] font-medium cursor-pointer"
                title="Bu sual dinləmə audiosuna aiddir"
              >
                <input
                  type="checkbox"
                  checked={currentQ.is_listening ?? true}
                  onChange={(e) => onUpdateQuestion(activeQuestionIndex, { ...currentQ, is_listening: e.target.checked })}
                  className="rounded text-[#155EEF] focus:ring-[#155EEF] w-3.5 h-3.5 cursor-pointer"
                />
                <Headphones className="w-3.5 h-3.5" />
                <span>Audio</span>
              </label>
            )}

            {/* Bal */}
            <div className="flex items-center gap-1 h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Bal:</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={currentQ.points}
                onChange={(e) => onUpdateQuestion(activeQuestionIndex, { ...currentQ, points: parseFloat(e.target.value) || 1 })}
                className="w-10 !p-0 !border-0 !shadow-none !ring-0 !bg-transparent text-xs font-semibold text-slate-900 dark:text-white text-center focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-4">
        {/* SITUATION TYPE: Inline Situasiya Mətni, Model Cavab və Dinamik Açar Sözlər (Popupsız) */}
        {currentQ.question_type === 'situation' && (() => {
          const activeKeywords = (currentQ.situation_keywords || []).filter((k) => k && k.trim());
          const addKeyword = () => {
            const val = newSituationKeyword.trim();
            if (!val || activeKeywords.length >= 10) return;
            onUpdateQuestion(activeQuestionIndex, {
              ...currentQ,
              situation_keywords: [...activeKeywords, val],
            });
            setNewSituationKeyword('');
          };
          const removeKeyword = (idxToRemove: number) => {
            onUpdateQuestion(activeQuestionIndex, {
              ...currentQ,
              situation_keywords: activeKeywords.filter((_, idx) => idx !== idxToRemove),
            });
          };
          const rawModelAns = currentQ.situation_model_answer || currentQ.correct_answer || '';
          const safeModelAns = rawModelAns.trim().startsWith('{') && rawModelAns.includes('"L1"') ? '' : rawModelAns;

          return (
            <div className="p-4 bg-[#FFFBEB]/80 dark:bg-amber-950/25 border border-amber-200/90 dark:border-amber-700/50 rounded-2xl flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-200/70 dark:border-amber-800/40">
                <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                  <Layers className="size-4 text-amber-600 dark:text-amber-400" />
                  <span>Situasiya parametrləri</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {/* Qiymətləndirmə rejimi */}
                  <div className="inline-flex items-center gap-0.5 p-0.5 bg-white/90 dark:bg-slate-900 rounded-full border border-amber-200/80 dark:border-amber-800/60 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQuestion(activeQuestionIndex, {
                          ...currentQ,
                          situation_grading_mode: 'keywords_10',
                        })
                      }
                      className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                        (currentQ.situation_grading_mode || 'keywords_10') === 'keywords_10'
                          ? 'bg-amber-500 text-white font-semibold'
                          : 'text-amber-900/70 dark:text-amber-200/70 hover:text-amber-950'
                      }`}
                    >
                      Açar sözlər
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQuestion(activeQuestionIndex, {
                          ...currentQ,
                          situation_grading_mode: 'dim_tiered',
                        })
                      }
                      className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                        currentQ.situation_grading_mode === 'dim_tiered'
                          ? 'bg-amber-500 text-white font-semibold'
                          : 'text-amber-900/70 dark:text-amber-200/70 hover:text-amber-950'
                      }`}
                    >
                      DİM tipli
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={openWordEquationForSituation}
                    className="h-7 px-2.5 bg-[#EAF3FF] hover:bg-[#DCEBFF] dark:bg-sky-950/60 text-[#1677FF] dark:text-[#60A9FF] font-semibold rounded-full text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                    title="Situasiya üçün Word Equation riyazi redaktorunu aç"
                  >
                    <Calculator className="size-3.5" />
                    <span>Word Equation</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                    Situasiya mətni (ümumi kontekst)
                  </label>
                  <textarea
                    rows={3}
                    value={currentQ.situation_text || ''}
                    onChange={(e) => onUpdateQuestion(activeQuestionIndex, { ...currentQ, situation_text: e.target.value })}
                    onPaste={handlePasteSituation}
                    placeholder="Situasiyanın ümumi mətnini, şərtini və kontekstini daxil edin..."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 focus:border-amber-500 rounded-xl focus:outline-none text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                    Model cavab (nümunə düzgün cavab)
                  </label>
                  <textarea
                    rows={3}
                    value={safeModelAns}
                    onChange={(e) =>
                      onUpdateQuestion(activeQuestionIndex, {
                        ...currentQ,
                        situation_model_answer: e.target.value,
                        correct_answer: e.target.value,
                      })
                    }
                    placeholder="Şagirdin yazmalı olduğu nümunə cavabı qeyd edin..."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 focus:border-amber-500 rounded-xl focus:outline-none text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Dinamik Açar Sözlər (İnline əlavə et + sil) */}
              <div className="flex flex-col gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
                    Açar sözlər ({activeKeywords.length}/10):
                  </span>
                  <div className="flex items-center gap-1.5 flex-1 min-w-[200px] max-w-sm">
                    <input
                      type="text"
                      value={newSituationKeyword}
                      onChange={(e) => setNewSituationKeyword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addKeyword();
                        }
                      }}
                      placeholder="Açar söz yazın və Enter basın..."
                      disabled={activeKeywords.length >= 10}
                      className="flex-1 h-8 px-3 text-xs bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 focus:border-amber-500 rounded-full focus:outline-none text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={addKeyword}
                      disabled={!newSituationKeyword.trim() || activeKeywords.length >= 10}
                      className="h-8 px-3 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                      + Əlavə et
                    </button>
                  </div>
                </div>

                {activeKeywords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeKeywords.map((kw, i) => (
                      <span
                        key={`${kw}-${i}`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700/70 text-amber-950 dark:text-amber-200 pl-2.5 pr-1.5 py-1 rounded-full"
                      >
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => removeKeyword(i)}
                          aria-label={`${kw} açar sözünü sil`}
                          className="size-4 rounded-full hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center cursor-pointer"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Question Text Box */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Sualın mətni
            </label>

            {/* Yığcam Alətlər Zolağı — tək sətirdə */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={openWordEquationForQuestion}
                className="h-7 px-2 text-[11px] font-medium rounded-md border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-[#155EEF] dark:text-blue-400 hover:bg-sky-100 inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="Word Equation riyazi düstur redaktoru"
              >
                <Calculator className="w-3 h-3" />
                <span>Düstur</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGraphLab(prev => !prev)}
                className={`h-7 px-2 text-[11px] font-medium rounded-md border inline-flex items-center gap-1 cursor-pointer transition-colors ${showGraphLab
                    ? 'bg-[#155EEF] text-white border-[#155EEF]'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                title="Qrafik və həndəsə"
              >
                <Compass className="w-3 h-3" />
                <span>Qrafik</span>
              </button>

              <button
                type="button"
                disabled={generatingAiDiagram}
                onClick={async () => {
                  const qText = (currentQ.question_text || '').trim();
                  if (!qText) {
                    alert('AI diaqram yaratmaq üçün əvvəlcə sual mətnini daxil edin.');
                    return;
                  }
                  setGeneratingAiDiagram(true);
                  try {
                    const res = await generateAiQuestionDiagram({
                      questionText: qText,
                      options: currentQ.options,
                      visualStyle: '3d',
                      subject: currentQ.subject || 'Riyaziyyat',
                      grade: currentQ.grade ? `${currentQ.grade}-ci sinif` : '9-cu sinif',
                    });
                    if (!res.success || !res.svg_diagram) {
                      alert(res.error || 'Diaqram yaradıla bilmədi.');
                      return;
                    }
                    const pngUrl = await rasterizeSvgToPngDataUrl(res.svg_diagram);
                    if (pngUrl) {
                      onUpdateQuestion(activeQuestionIndex, { ...currentQ, image_url: pngUrl });
                    }
                  } finally {
                    setGeneratingAiDiagram(false);
                  }
                }}
                className="h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                title="Sual mətninə uyğun AI diaqram yarat"
              >
                <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>{generatingAiDiagram ? 'Çəkilir...' : 'Diaqram'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="Şəkil əlavə et"
              >
                <ImageIcon className="w-3 h-3" />
                <span>Şəkil</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => videoFileInputRef.current?.click()}
                disabled={videoUploading}
                className="h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                title="Video (MP4) əlavə et"
              >
                <Video className="w-3 h-3" />
                <span>{videoUploading ? 'Yüklənir...' : 'Video'}</span>
              </button>
              <input
                ref={videoFileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => {
                  setSnippetTarget('question');
                  setShowSnippetModal(true);
                }}
                className="h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                title="PDF/Word-dən kəs"
              >
                <Scissors className="w-3 h-3" />
                <span>Kəs</span>
              </button>

              {onOpenPdfImport && (
                <button
                  type="button"
                  onClick={onOpenPdfImport}
                  className="h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
                  title="PDF/Word faylından toplu idxal"
                >
                  <Upload className="w-3 h-3" />
                  <span>İdxal</span>
                </button>
              )}
            </div>
          </div>

          {/* Horizontally wide, vertically compact textarea with cursor tracking */}
          <textarea
            ref={questionTextareaRef}
            rows={2}
            value={currentQ.question_text}
            onChange={(e) => {
              onUpdateQuestion(activeQuestionIndex, { ...currentQ, question_text: e.target.value });
              setSavedCursorStart(e.target.selectionStart);
              setSavedCursorEnd(e.target.selectionEnd);
            }}
            onSelect={(e) => {
              const el = e.target as HTMLTextAreaElement;
              setSavedCursorStart(el.selectionStart);
              setSavedCursorEnd(el.selectionEnd);
            }}
            onClick={(e) => {
              const el = e.target as HTMLTextAreaElement;
              setSavedCursorStart(el.selectionStart);
              setSavedCursorEnd(el.selectionEnd);
            }}
            onKeyUp={(e) => {
              const el = e.target as HTMLTextAreaElement;
              setSavedCursorStart(el.selectionStart);
              setSavedCursorEnd(el.selectionEnd);
            }}
            onPaste={handlePasteQuestion}
            placeholder="Sualın mətnini daxil edin..."
            className="w-full px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#155EEF]/15 focus:border-[#155EEF] transition-colors resize-y min-h-[64px]"
          />

          {/* Sual Mətninin Canlı Önizləməsi */}
          {currentQ.question_text && (
            <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-xl">
              <div className="text-[11px] font-medium text-slate-400 dark:text-slate-400 mb-1">
                Önizləmə
              </div>
              <div className="text-[13.5px] text-slate-900 dark:text-slate-100 font-medium leading-relaxed overflow-x-auto">
                <MathRenderer content={currentQ.question_text} />
              </div>
            </div>
          )}
        </div>

        {/* Embedded Image Preview if present (Klikləyəndə böyüyür, bir də vurduqda qayıdır) */}
        {currentQ.image_url && (
          <div className="relative border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 rounded-xl p-3 flex flex-col items-start text-left">
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Sual Şəkli</span>
                <span className="text-[10.5px] text-slate-400 font-normal">(Böyütmək üçün üzərinə klikləyin)</span>
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuestion(activeQuestionIndex, { ...currentQ, image_url: '' })}
                className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Şəkli sil
              </button>
            </div>
            <div
              onClick={() => setIsInlineImageZoomed(prev => !prev)}
              className={`group inline-flex flex-col items-start transition-all ${isInlineImageZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
              title={isInlineImageZoomed ? 'Əvvəlki ölçüyə qaytarmaq üçün klikləyin' : 'Şəkli 2-3 dəfə böyütmək üçün klikləyin'}
            >
              <img
                src={currentQ.image_url}
                alt="Sual Şəkli"
                className={`${isInlineImageZoomed ? 'max-h-[380px] max-w-md w-auto' : 'max-h-40 max-w-sm w-auto'} bg-white p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm object-contain transition-all duration-200`}
              />
              <span className="mt-1.5 px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-semibold flex items-center gap-1">
                {isInlineImageZoomed ? <ZoomOut className="w-3 h-3 text-indigo-600 dark:text-indigo-300" /> : <ZoomIn className="w-3 h-3 text-indigo-600 dark:text-indigo-300" />}
                {isInlineImageZoomed ? 'Əvvəlki ölçüyə qaytar' : 'Böyütmək üçün klikləyin'}
              </span>
            </div>
          </div>
        )}

        {/* Embedded Video Preview if present (Yalnız İnteraktiv Test) */}
        {currentQ.video_url && (
          <div className="relative border border-purple-200 dark:border-purple-800/60 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl p-3 flex flex-col items-start text-left">
            <div className="flex items-center justify-between w-full mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Sual Videosu (MP4)</span>
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                  Yalnız İnteraktiv Testdə görünür
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateQuestion(activeQuestionIndex, { ...currentQ, video_url: '' })}
                className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Videonu sil
              </button>
            </div>
            <video
              src={currentQ.video_url}
              controls
              className="max-h-56 max-w-full rounded-lg border border-purple-200 dark:border-purple-800 shadow-sm"
            />
          </div>
        )}

        {/* Embedded Graph Preview if present */}
        {currentQ.graph_data?.imageDataUrl && (
          <div className="relative border border-indigo-100 bg-indigo-50/20 rounded-xl p-3 flex flex-col items-start text-left">
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-xs font-bold text-indigo-800 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5" /> Suala daxil edilmiş funksiya qrafiki
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuestion(activeQuestionIndex, { ...currentQ, graph_data: null })}
                className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Qrafiki sil
              </button>
            </div>
            <img
              src={currentQ.graph_data.imageDataUrl}
              alt="Funksiya Qrafiki"
              className="max-h-48 rounded-lg border border-slate-200 shadow-sm"
            />
          </div>
        )}

        {showGraphLab && (
          <div className="my-1">
            <GraphLaboratory
              initialData={currentQ.graph_data}
              onSaveToQuestion={(gData: GraphData) => {
                onUpdateQuestion(activeQuestionIndex, { ...currentQ, graph_data: gData });
                setShowGraphLab(false);
              }}
              onClose={() => setShowGraphLab(false)}
            />
          </div>
        )}

        {/* Answer Options OR Open-Ended Answer OR Matching Two-Column Editor */}
        {currentQ.question_type === 'situation' ? null : currentQ.question_type === 'matching' ? (
          <MatchingQuestionEditor
            question={currentQ}
            onChange={(updated) => onUpdateQuestion(activeQuestionIndex, updated)}
          />
        ) : currentQ.question_type === 'open_ended' || currentQ.question_type === 'numeric' ? (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Düzgün Cavab (Açıq Sual / Ədədi / İfadə):</span>
              <button
                type="button"
                onClick={openWordEquationForCorrectAnswer}
                className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-sky-300 dark:border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 hover:bg-sky-100 flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                title="Düzgün cavab üçün Word Equation riyazi redaktorunu aç"
              >
                <Calculator className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Word Equation Cavab</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={currentQ.correct_answer || ''}
                  onChange={(e) => {
                    onUpdateQuestion(activeQuestionIndex, { ...currentQ, correct_answer: e.target.value });
                  }}
                  onPaste={handlePasteCorrectAnswer}
                  placeholder="Düzgün cavabı daxil edin (məs: 24, 3/4, və ya x=3)..."
                  className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-semibold"
                />
              </div>

              {/* Düzgün Cavabın Canlı Dərslik / Riyazi Görünüşü */}
              {currentQ.correct_answer && (
                <div className="p-3 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/80 rounded-xl shadow-2xs">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                    <span className="flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-emerald-600" />
                      Düzgün Cavabın Riyazi Görünüşü:
                    </span>
                  </div>
                  <div className="text-base sm:text-lg md:text-xl font-bold text-slate-900 dark:text-white overflow-x-auto py-0.5 leading-normal option-math-large">
                    <MathRenderer content={currentQ.correct_answer} />
                  </div>
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              Şagird imtahan zamanı bu sahəyə öz cavabını yazacaq və sistem avtomatik yoxlayacaq.
            </p>
          </div>
        ) : (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Cavab variantları
              </h4>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Düzgün cavab üçün A–E seçin
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {currentQ.options.map((opt) => {
                const isCorrect = currentQ.question_type === 'multiple_choice'
                  ? (currentQ.correct_answer || '').split(',').includes(opt.id)
                  : currentQ.correct_answer === opt.id;

                return (
                  <div
                    key={opt.id}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${isCorrect
                        ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/40'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                  >
                    {/* Select button A/B/C/D/E */}
                    <button
                      type="button"
                      onClick={() => handleSetCorrectOption(opt.id)}
                      className={`w-7 h-7 rounded-lg font-semibold text-xs flex items-center justify-center shrink-0 transition-colors cursor-pointer ${isCorrect
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#155EEF] hover:text-[#155EEF]'
                        }`}
                      title={`${opt.id} variantını düzgün cavab kimi seç`}
                    >
                      {opt.id}
                    </button>

                    {/* Unified Option Frame */}
                    <div className="min-w-0 flex-1">
                      <UnifiedOptionEditor
                        optId={opt.id}
                        value={opt.text || ''}
                        onChange={(val) => handleOptionChange(opt.id, val)}
                        onOpenPdfCrop={() => {
                          setSnippetTarget(`opt-${opt.id}`);
                          setShowSnippetModal(true);
                        }}
                        onOpenWordEquation={(blockIdx, initialLatex) =>
                          openWordEquationForOption(opt.id, blockIdx, initialLatex)
                        }
                        onPaste={(e) => handlePasteOption(opt.id, e)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Explanation Section */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Həll izahı
              </h4>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                (mətn və ya video izah)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={openWordEquationForExplanation}
                className="h-7 px-2 text-[11px] font-medium text-[#155EEF] dark:text-blue-400 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-md hover:bg-sky-100 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Calculator className="w-3 h-3" />
                <span>Düstur</span>
              </button>

              <input
                ref={explanationVideoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleExplanationVideoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={videoUploading}
                onClick={() => explanationVideoInputRef.current?.click()}
                className="h-7 px-2 text-[11px] font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 rounded-md hover:bg-violet-100 inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
              >
                <Video className="w-3 h-3" />
                <span>{videoUploading ? 'Yüklənir...' : 'Video yüklə'}</span>
              </button>

              <button
                type="button"
                onClick={openExplanationVideoPicker}
                className={`h-7 px-2 text-[11px] font-medium rounded-md border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showExplanationVideoPicker
                    ? 'bg-[#155EEF] text-white border-[#155EEF]'
                    : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <Link2 className="w-3 h-3" />
                <span>Video izahlardan bağla</span>
              </button>
            </div>
          </div>

          <textarea
            rows={2}
            value={currentQ.explanation || ''}
            onChange={(e) => onUpdateQuestion(activeQuestionIndex, { ...currentQ, explanation: e.target.value })}
            placeholder="Sualın qısa həll izahı..."
            className="w-full px-3.5 py-2 text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#155EEF]/15 focus:border-[#155EEF] transition-colors resize-y min-h-[48px]"
          />

          {/* Yüklənmiş Video / Reels izahlarından axtarış və seçim paneli */}
          {showExplanationVideoPicker && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={explanationVideoSearch}
                  onChange={(e) => setExplanationVideoSearch(e.target.value)}
                  placeholder="Yüklənmiş videolarınızdan ad və ya fənn üzrə axtar..."
                  className="flex-1 min-w-[180px] h-8 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#155EEF]"
                />
                <button
                  type="button"
                  disabled={videoUploading}
                  onClick={() => explanationVideoInputRef.current?.click()}
                  className="h-8 px-3 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{videoUploading ? 'Yüklənir...' : 'Yeni video yüklə'}</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Yüklənmiş videolarınız ({filteredMediaLibraryVideos.length}):
                </div>
                {loadingMediaLibrary ? (
                  <div className="text-[11px] text-slate-400 py-2">Videolar yüklənir...</div>
                ) : filteredMediaLibraryVideos.length === 0 ? (
                  <div className="text-[11px] text-slate-400 py-1.5">
                    {mediaLibraryVideos.length === 0
                      ? 'Hələ yüklənmiş video yoxdur. "Yeni video yüklə" düyməsi ilə cihazınızdan video əlavə edin.'
                      : 'Axtarışa uyğun yüklənmiş video tapılmadı.'}
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                    {filteredMediaLibraryVideos.map((m: any) => {
                      const targetUrl = m.video_url || `edunex-media://${m.id}`;
                      const isLinked = currentQ.video_url === targetUrl;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            onUpdateQuestion(activeQuestionIndex, {
                              ...currentQ,
                              video_url: targetUrl,
                              explanation_video_title: m.title,
                              explanation: currentQ.explanation?.trim()
                                ? currentQ.explanation
                                : m.summary || `Video izah: ${m.title}`,
                            });
                            setShowExplanationVideoPicker(false);
                          }}
                          className={`p-2 rounded-lg border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                            isLinked
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-[#155EEF]/50 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <PlayCircle className="w-4 h-4 text-[#155EEF] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-semibold truncate">{m.title}</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {m.subject} · {m.duration_label || 'Video'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bağlanmış / yüklənmiş video izah önizləməsi */}
          {currentQ.video_url && (
            <div className="p-2.5 rounded-xl bg-violet-50/60 dark:bg-violet-950/25 border border-violet-200 dark:border-violet-800/70 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-violet-900 dark:text-violet-200">
                  <PlayCircle className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span className="truncate">
                    {currentQ.explanation_video_title || 'Həll videosu əlavə edilib'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuestion(activeQuestionIndex, {
                      ...currentQ,
                      video_url: undefined,
                      explanation_video_title: undefined,
                    })
                  }
                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  title="Video izahı sil"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {currentQ.video_url.startsWith('data:video') ||
              /\.(mp4|webm|mov)(\?|$)/i.test(currentQ.video_url) ||
              currentQ.video_url.startsWith('/uploads/') ? (
                <video
                  src={currentQ.video_url}
                  controls
                  className="w-full max-h-48 rounded-lg bg-black"
                />
              ) : currentQ.video_url.startsWith('http') ? (
                <a
                  href={currentQ.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-medium text-[#155EEF] dark:text-sky-400 hover:underline break-all inline-flex items-center gap-1"
                >
                  <Link2 className="w-3 h-3 shrink-0" />
                  {currentQ.video_url}
                </a>
              ) : (
                <span className="text-[11px] text-violet-700 dark:text-violet-300">
                  Video izahlar bölməsi ilə əlaqələndirilib
                </span>
              )}
            </div>
          )}
        </div>

        {/* Hər sualdan sonra: Yadda saxla */}
        {onSaveQuestionAndNext && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isCurrentQuestionSaved ? (
                <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Sual {activeQuestionIndex + 1} yadda saxlanılıb
                </span>
              ) : (
                <span>Sual {activeQuestionIndex + 1} hazır olduqda yadda saxlayın</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (onFocusQuestionEditor) onFocusQuestionEditor(activeQuestionIndex);
                  if (questionTextareaRef.current) questionTextareaRef.current.focus();
                }}
                className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Redaktə</span>
              </button>

              <button
                type="button"
                onClick={() => onSaveQuestionAndNext(activeQuestionIndex)}
                className="h-8 px-3.5 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Sualı saxla</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
        );
      })()}

      {/* PDF / Word Document Snippet & Crop Modal */}
      <DocSnippetModal
        isOpen={showSnippetModal}
        initialTarget={snippetTarget}
        onClose={() => setShowSnippetModal(false)}
        onInsert={handleInsertSnippet}
        onInsertStructured={(parsed) => {
          const keepMath = (txt: string) => (txt.includes('$') ? txt : stripLatex(txt));
          const optMap = new Map(parsed.options.map((o) => [o.id.toUpperCase(), keepMath(o.text)]));
          const nextCorrect = parsed.correct_answer || currentQ.correct_answer;
          const updatedOptions = currentQ.options.map((opt) => {
            const matchedText = optMap.get(opt.id.toUpperCase());
            return {
              ...opt,
              text: matchedText !== undefined ? matchedText : opt.text,
              is_correct: opt.id === nextCorrect,
            };
          });
          onUpdateQuestion(activeQuestionIndex, {
            ...currentQ,
            question_text: keepMath(parsed.question_text),
            options: updatedOptions,
            correct_answer: nextCorrect,
          });
        }}
        allowSituation={true}
      />

      {/* Microsoft Word Equation Tipli Vizual Riyazi Redaktor Modalı */}
      {showVisualMathModal && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowVisualMathModal(false); }}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl">
            <WordEquationEditor
              initialValue={visualMathInitial}
              showTestMode={false}
              title="Microsoft Word Equation – Riyazi Redaktor"
              submitButtonText={
                visualMathTarget === 'correct_answer'
                  ? 'Düzgün Cavaba Əlavə Et'
                  : visualMathTarget.startsWith('opt-')
                  ? `Variant ${visualMathTarget.replace('opt-', '')}-ə Əlavə Et`
                  : 'Sual Mətninə Əlavə Et'
              }
              onSave={(latex, readable) => {
                handleInsertVisualMath(latex || readable);
                setShowVisualMathModal(false);
              }}
              onClose={() => setShowVisualMathModal(false)}
            />
          </div>
        </div>
      )}

      {/* Şəkil Böyütmə (1 kliklə açılma, 1 kliklə qapanma) */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 cursor-zoom-out select-none animate-in fade-in duration-200"
          title="Bağlamaq və normal ölçüyə qayıtmaq üçün bir dəfə klikləyin"
        >
          <div className="relative max-w-5xl max-h-[90vh] flex flex-col items-center">
            <div className="mb-2 px-3 py-1 bg-black/70 text-white text-xs font-semibold rounded-full border border-white/20 flex items-center gap-1.5 shadow-lg">
              <ZoomOut className="w-3.5 h-3.5 text-amber-400" />
              <span>Əvvəlki ölçüsünə qayıtmaq üçün şəklin üzərinə klikləyin</span>
            </div>
            <img
              src={zoomedImage}
              alt="Böyüdülmüş şəkil"
              className="max-w-full max-h-[82vh] object-contain rounded-xl shadow-2xl border border-white/10"
              onClick={() => setZoomedImage(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
