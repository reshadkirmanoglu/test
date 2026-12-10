// src/pages/OmrTestCreatorPage.tsx
// OMR TEST YARAT: PDF və Word (DOC, DOCX) sənədi ilə sual kitabçası, 13px A-E cavab cədvəli və şagirdə eyni sənədin nümayişi
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { jsPDF } from 'jspdf';
import mammoth from 'mammoth';
import { User, Test, Question } from '../types';
import { api } from '../lib/api';
import { SituationQuestionModal } from '../components/SituationQuestionModal';
import { DocSnippetModal } from '../components/DocSnippetModal';
import { evaluateSituationAnswer } from '../lib/situationEvaluator';
import { MathRenderer } from '../components/MathRenderer';
import { MultiSubjectSelector, SubjectConfig } from '../components/MultiSubjectSelector';
import { AudioListeningUploader } from '../components/AudioListeningUploader';
import { ListeningAudioPlayer } from '../components/ListeningAudioPlayer';
import { UiSelect } from '../components/ui/Select';
import {
  extractTextFromPdf,
  extractTextFromWord,
  extractAnswerKeyFromDocumentText,
  parseAnswerKeyString,
  formatAnswerKeyString,
} from '../lib/documentQuestionParser';
import {
  FileText,
  Upload,
  Headphones,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Printer,
  Download,
  Save,
  CheckCircle,
  FileCheck2,
  Trash2,
  AlertTriangle,
  Plus,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Layers,
  ArrowLeft,
  Eye,
  FileUp,
  UploadCloud,
  X,
  HelpCircle,
  Clock,
  Send,
  BookOpen,
  Award,
  Compass,
  ChevronDown,
  Edit3,
  Scissors
} from 'lucide-react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export const OMR_CATEGORIES = [
  {
    id: 'blok',
    label: 'Blok',
    badge: 'I - IV Qrup',
    icon: Layers,
    items: [
      { id: 'blok-1-ri', name: 'I Qrup (Rİ)', subject: 'Riyaziyyat / İnformatika' },
      { id: 'blok-1-rk', name: 'I Qrup (RK)', subject: 'Riyaziyyat / Kimya' },
      { id: 'blok-2', name: 'II Qrup', subject: 'Riyaziyyat / Coğrafiya' },
      { id: 'blok-3', name: 'III Qrup', subject: 'Azərbaycan dili / Tarix' },
      { id: 'blok-4', name: 'IV Qrup', subject: 'Biologiya / Kimya' },
    ]
  },
  {
    id: 'buraxilis',
    label: 'Buraxılış',
    badge: 'DİM 9 & 11',
    icon: Award,
    items: [
      { id: 'buraxilis-9', name: '9-cu sinif Buraxılış', subject: 'Riyaziyyat / Ana dili' },
      { id: 'buraxilis-11', name: '11-ci sinif Buraxılış', subject: 'DİM Buraxılış Standartı' },
      { id: 'buraxilis-msi', name: 'Mövzu Sınaq (MSİ)', subject: 'Fənn üzrə sınaq' },
      { id: 'buraxilis-usi', name: 'Ümumi Sınaq (ÜSİ)', subject: 'Tam Buraxılış Sınağı' },
    ]
  },
  {
    id: 'mektebdaxili',
    label: 'Məktəbdaxili',
    badge: 'KSQ / BSQ',
    icon: BookOpen,
    items: [
      { id: 'ksq', name: 'KSQ Qiymətləndirmə', subject: 'Kiçik Summativ' },
      { id: 'bsq', name: 'BSQ Qiymətləndirmə', subject: 'Böyük Summativ' },
      { id: 'monitorinq', name: 'Məktəb Monitorinqi', subject: 'Diaqnostik test' },
      { id: 'ibtidai', name: 'İbtidai Siniflər (1-4)', subject: 'Sinif Sınaqları' },
    ]
  },
  {
    id: 'liseyler',
    label: 'Liseylər',
    badge: 'Qəbul Sınaqları',
    icon: Compass,
    items: [
      { id: 'frtl', name: 'FRTL Qəbul Sınağı', subject: 'Fizika-Riyaziyyat' },
      { id: 'kbtl', name: 'KBTL Qəbul Sınağı', subject: 'Kimya-Biologiya' },
      { id: 'herbi', name: 'Hərbi Lisey Qəbul', subject: 'Hərbi Lisey Standartı' },
      { id: 'lisey-5-8', name: '5-8-ci Sinif Qəbul', subject: 'İstedadlı Şagird Sınağı' },
    ]
  }
];

// Configure pdfjs worker to local public path
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface OmrQuestionRow {
  number: number;
  type: 'single_choice' | 'numeric_grid' | 'situation';
  selectedAnswer: string; // 'A' | 'B' | 'C' | 'D' | 'E' | string like '0,7896' | written text
  numericColumns: string[]; // 6 items: ['0', ',', '7', '8', '9', '6']
  points: number;
  situation_text?: string;
  question_text?: string;
  situation_model_answer?: string;
  situation_keywords?: string[];
  situation_synonyms?: Record<string, string[]>;
  situation_grading_mode?: 'keywords_10' | 'dim_tiered';
  situation_evaluation?: any;
}

const DIGIT_ROWS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ','];

function parseStringToColumns(val: string): string[] {
  const clean = (val || '').toString().replace(/\s+/g, '').replace('.', ',');
  const cols = ['', '', '', '', '', ''];
  for (let i = 0; i < Math.min(6, clean.length); i++) {
    const ch = clean[i];
    if ((ch >= '0' && ch <= '9') || ch === ',') {
      cols[i] = ch;
    }
  }
  return cols;
}

interface OmrTestCreatorPageProps {
  user: User;
  onBack?: () => void;
  onSaved?: (test: Test) => void;
}

const ContinuousOmrPdfPage: React.FC<{
  pdfDoc: any;
  pageNum: number;
  scale: number;
}> = ({ pdfDoc, pageNum, scale }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: any = null;

    async function renderPage() {
      if (!canvasRef.current || !pdfDoc) return;
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
        });
        await renderTask.promise;
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error(`Error rendering page ${pageNum}:`, err);
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTask) {
        try { renderTask.cancel(); } catch { }
      }
    };
  }, [pdfDoc, pageNum, scale]);

  return (
    <div className="flex flex-col items-center my-3 relative group w-full">
      <div className="w-full max-w-fit self-center flex items-center justify-between px-3 py-1 mb-2 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 shadow-2xs select-none">
        <span>Səhifə {pageNum}</span>
      </div>
      <canvas
        ref={canvasRef}
        className="shadow-sm border border-slate-200 dark:border-slate-800 rounded-lg bg-white max-w-full"
      />
    </div>
  );
};

export const OmrTestCreatorPage: React.FC<OmrTestCreatorPageProps> = ({
  user,
  onBack,
  onSaved,
}) => {
  // Test Parameters
  const [title, setTitle] = useState<string>('9-cu sinif Buraxılış - OMR Test');
  const [omrAnswerKeyInput, setOmrAnswerKeyInput] = useState<string>('');
  const [omrAnswerKeyNotice, setOmrAnswerKeyNotice] = useState<string>('');
  const [subject, setSubject] = useState<string>('Riyaziyyat / Ana dili');
  const [gradeGroup, setGradeGroup] = useState<string>('9-cu sinif');
  const [variant, setVariant] = useState<string>('A');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [questionCount, setQuestionCount] = useState<number>(25);

  // Çoxfənli Test Rejimi (Tələb 1, 2, 3)
  const [isMultiSubject, setIsMultiSubject] = useState<boolean>(false);
  const [omrRightView, setOmrRightView] = useState<'subjects' | 'answers'>('subjects');
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectConfig[]>([
    { subject: 'Azərbaycan dili', questionCount: 15 },
    { subject: 'Riyaziyyat', questionCount: 15 },
  ]);

  // Dinləmə (Listening) Audio Parametrləri
  const [isListening, setIsListening] = useState<boolean>(false);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [audioTitle, setAudioTitle] = useState<string>('');
  const [listeningPlayLimit, setListeningPlayLimit] = useState<number>(2);
  const [listeningPassage, setListeningPassage] = useState<string>('');
  const [listeningQuestionRange, setListeningQuestionRange] = useState<string>('1-6');

  // Dinləməyə aid sualların nömrələri (Məs: 1-ci sualdan 6-cı suala qədər)
  const [listeningStartQ, listeningEndQ] = useMemo(() => {
    const parts = (listeningQuestionRange || '1-6').split('-').map(p => parseInt(p.trim()));
    const s = !isNaN(parts[0]) && parts[0] > 0 ? parts[0] : 1;
    const e = !isNaN(parts[1]) && parts[1] >= s ? parts[1] : Math.min(questionCount, Math.max(s, 6));
    return [s, e];
  }, [listeningQuestionRange, questionCount]);

  // 5 & 6. ƏSAS MENYU (Blok, Buraxılış, Məktəbdaxili, Liseylər)
  const [selectedCategory, setSelectedCategory] = useState<string>('buraxilis');
  const [activeCategoryMenu, setActiveCategoryMenu] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('9-cu sinif Buraxılış');
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setActiveCategoryMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Column Mode: Dəqiq 3 sütun (Standart rejim)
  const [columnMode, setColumnMode] = useState<3 | 2 | 1>(3);

  // OMR Answer Key Rows (1 to questionCount)
  const [omrRows, setOmrRows] = useState<OmrQuestionRow[]>(() => {
    try {
      const saved = localStorage.getItem('edunex_omr_standalone_answers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((r: any) => ({
            ...r,
            type: r.type || 'single_choice',
            numericColumns: r.numericColumns || parseStringToColumns(r.selectedAnswer || ''),
          }));
        }
      }
    } catch { }
    return Array.from({ length: 25 }, (_, i) => ({
      number: i + 1,
      type: 'single_choice',
      selectedAnswer: '',
      numericColumns: ['', '', '', '', '', ''],
      points: 4,
    }));
  });

  // Student Answers (for simulation/testing)
  const [studentAnswers, setStudentAnswers] = useState<Record<number, string>>(() => {
    try {
      const saved = localStorage.getItem('edunex_omr_standalone_student');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Active view tab for right column: 'teacher_key' or 'student_omr'
  const [activeOmrTab, setActiveOmrTab] = useState<'teacher_key' | 'student_omr'>('teacher_key');

  // Document Viewer State (PDF & Word)
  const [documentType, setDocumentType] = useState<'pdf' | 'docx' | 'none'>('none');
  const [documentUrl, setDocumentUrl] = useState<string>('');
  const [wordHtmlContent, setWordHtmlContent] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [uploadingDoc, setUploadingDoc] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // PDF Viewer State
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.25);
  const [docLoading, setDocLoading] = useState<boolean>(false);
  const [docError, setDocError] = useState<string>('');

  // Preview Modal
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string>>({});
  const [showSnippetModal, setShowSnippetModal] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Synchronize omrRows length when questionCount changes
  const handleQuestionCountChange = (count: number) => {
    const validCount = Math.max(1, Math.min(100, count));
    setQuestionCount(validCount);
    setOmrRows(prev => {
      const updated = Array.from({ length: validCount }, (_, i) => {
        const existing = prev.find(r => r.number === i + 1);
        return existing || {
          number: i + 1,
          type: 'single_choice' as const,
          selectedAnswer: '',
          numericColumns: ['', '', '', '', '', ''],
          points: 4
        };
      });
      return updated;
    });
  };

  // Persist answers to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('edunex_omr_standalone_answers', JSON.stringify(omrRows));
    } catch { }
  }, [omrRows]);

  useEffect(() => {
    try {
      localStorage.setItem('edunex_omr_standalone_student', JSON.stringify(studentAnswers));
    } catch { }
  }, [studentAnswers]);

  // Load PDF from ArrayBuffer
  const loadPdfFromBuffer = async (buffer: ArrayBuffer, name: string) => {
    try {
      setDocLoading(true);
      setDocError('');
      setFileName(name);
      setDocumentType('pdf');

      const loadingTask = pdfjsLib.getDocument({
        data: buffer,
        cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
        cMapPacked: true,
      });
      const doc = await loadingTask.promise;
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setCurrentPage(1);
    } catch (err: any) {
      console.error(err);
      setDocError(err.message || 'PDF sənədi oxuna bilmədi');
    } finally {
      setDocLoading(false);
    }
  };

  // Process Document File (PDF or Word DOC/DOCX)
  const processAndUploadFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const isPdf = lowerName.endsWith('.pdf');
    const isDocx = lowerName.endsWith('.docx') || lowerName.endsWith('.doc');

    if (!isPdf && !isDocx) {
      alert('Yalnız PDF və ya Word (.docx, .doc) formatında sənədlər qəbul edilir.');
      return;
    }

    try {
      setUploadingDoc(true);
      setDocLoading(true);
      setDocError('');
      setFileName(file.name);

      // 1. Read array buffer for local viewer + clone a copy for automatic answer key extraction
      const arrayBuffer = await file.arrayBuffer();
      const textScanBuffer = arrayBuffer.slice(0);

      if (isPdf) {
        await loadPdfFromBuffer(arrayBuffer, file.name);
      } else if (isDocx) {
        setDocumentType('docx');
        try {
          const res = await mammoth.convertToHtml({ arrayBuffer });
          setWordHtmlContent(res.value);
        } catch (mErr) {
          console.warn('Word conversion fallback', mErr);
          setWordHtmlContent(`<div class="p-6 text-slate-700"><strong>${file.name}</strong> sənədi yükləndi.</div>`);
        }
      }

      // 1b. PDF və ya Word sənədinin altındakı cavab açarını avtomatik oxu və OMR kartına tətbiq et
      try {
        const extractedDocText = isPdf
          ? await extractTextFromPdf(textScanBuffer)
          : await extractTextFromWord(textScanBuffer);
        const { answerKeyMap } = extractAnswerKeyFromDocumentText(extractedDocText);
        if (answerKeyMap.size > 0) {
          applyAnswerKeyMapToOmr(answerKeyMap, true);
        }
      } catch (scanErr) {
        console.warn('Auto answer-key scan skipped:', scanErr);
      }

      // 2. Upload to server to get permanent server URL
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const uploadRes = await api.uploadDocument(file.name, base64Data);
      if (uploadRes && uploadRes.url) {
        setDocumentUrl(uploadRes.url);
      }
    } catch (err: any) {
      console.error('File upload error:', err);
      setDocError('Sənəd yüklənərkən xəta: ' + (err.message || ''));
    } finally {
      setUploadingDoc(false);
      setDocLoading(false);
    }
  };

  // Load sample PDF initially if no document is loaded
  useEffect(() => {
    const loadSample = async () => {
      try {
        const response = await fetch('/sample_exam.pdf');
        if (response.ok) {
          const buffer = await response.arrayBuffer();
          await loadPdfFromBuffer(buffer, 'RFO-I-tur-Riyaziyyat-XI-sinif.pdf');
          setDocumentUrl('/sample_exam.pdf');
        }
      } catch (e) {
        console.warn('Sample PDF could not be loaded automatically', e);
      }
    };
    loadSample();
  }, []);

  // Handle local file selection via input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processAndUploadFile(file);
    }
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processAndUploadFile(file);
    }
  };

  // Render current PDF page on canvas
  const renderCurrentPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current) return;
    try {
      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const renderContext = {
        canvasContext: ctx,
        viewport: viewport,
      };
      await page.render(renderContext).promise;
    } catch (err) {
      console.error('Error rendering PDF page:', err);
    }
  }, [pdfDoc, currentPage, scale]);

  useEffect(() => {
    if (documentType === 'pdf') {
      renderCurrentPage();
    }
  }, [renderCurrentPage, documentType]);

  // Render Preview modal PDF
  useEffect(() => {
    if (showPreviewModal && pdfDoc && previewCanvasRef.current) {
      pdfDoc.getPage(currentPage).then((page) => {
        const viewport = page.getViewport({ scale: 1.0 });
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        page.render({ canvasContext: ctx, viewport }).promise.catch(console.error);
      });
    }
  }, [showPreviewModal, pdfDoc, currentPage]);

  // Apply parsed Map<questionNumber, letter> to OMR rows (used by both auto-scan and manual "Tətbiq Et")
  const applyAnswerKeyMapToOmr = (keyMap: Map<number, string>, fromDocument = false) => {
    if (keyMap.size === 0) {
      setOmrAnswerKeyNotice('Cavab açarı tapılmadı (nümunə: 1-D 2-C 3-A).');
      return;
    }
    const maxNum = Math.min(100, Math.max(...Array.from(keyMap.keys())));
    let applied = 0;
    setOmrRows((prev) => {
      let next = [...prev];
      if (maxNum > next.length) {
        for (let n = next.length + 1; n <= maxNum; n++) {
          next.push({
            number: n,
            subject: subject || 'Riyaziyyat',
            type: 'single_choice',
            selectedAnswer: '',
            points: 1,
          } as any);
        }
      }
      return next.map((row) => {
        const ans = keyMap.get(row.number);
        if (!ans) return row;
        applied++;
        return { ...row, selectedAnswer: ans };
      });
    });
    setOmrAnswerKeyInput(formatAnswerKeyString(keyMap));
    setOmrAnswerKeyNotice(
      fromDocument
        ? `Sənəddən avtomatik ${keyMap.size} cavab oxundu və OMR kartına işarələndi.`
        : `${applied || keyMap.size} sualın cavab açarı tətbiq edildi.`
    );
  };

  const handleApplyManualOmrKey = () => {
    const parsed = parseAnswerKeyString(omrAnswerKeyInput);
    applyAnswerKeyMapToOmr(parsed, false);
  };

  // Teacher selects answer for question №
  const handleTeacherSelect = (num: number, letter: string) => {
    setOmrRows(prev =>
      prev.map(row => {
        if (row.number === num) {
          const nextVal = row.selectedAnswer === letter ? '' : letter;
          return { ...row, selectedAnswer: nextVal };
        }
        return row;
      })
    );
  };

  // Student selects answer for question №
  const handleStudentSelect = (num: number, letter: string) => {
    setStudentAnswers(prev => {
      const current = prev[num];
      const nextVal = current === letter ? '' : letter;
      return { ...prev, [num]: nextVal };
    });
  };

  // Clear all selections
  const handleClearTeacherKeys = () => {
    if (confirm('Bütün düzgün cavab açarlarını sıfırlamaq istəyirsiniz?')) {
      setOmrRows(prev => prev.map(r => ({ ...r, selectedAnswer: '' })));
    }
  };

  const handleClearStudentAnswers = () => {
    if (confirm('Bütün şagird cavablarını təmizləmək istəyirsiniz?')) {
      setStudentAnswers({});
    }
  };

  // Quick auto-fill random keys for testing / speed
  const handleQuickFill = () => {
    const variants = ['A', 'B', 'C', 'D', 'E'];
    setOmrRows(prev =>
      prev.map(r => {
        if (r.type === 'numeric_grid') {
          const sampleDigits = ['0', ',', '2', '5', '', ''];
          return {
            ...r,
            selectedAnswer: sampleDigits.join(''),
            numericColumns: sampleDigits
          };
        }
        return {
          ...r,
          selectedAnswer: variants[Math.floor(Math.random() * variants.length)]
        };
      })
    );
  };

  // 6. OMR MENYUSUNA AÇIQ SUAL ƏLAVƏ ET FUNKSİYASI
  const handleAddOpenQuestion = () => {
    setOmrRows(prev => {
      const nextNum = prev.length + 1;
      const newRow: OmrQuestionRow = {
        number: nextNum,
        type: 'numeric_grid',
        selectedAnswer: '',
        numericColumns: ['', '', '', '', '', ''],
        points: 4,
      };
      return [...prev, newRow];
    });
    setQuestionCount(prev => prev + 1);
  };

  // Açıq sualı və ya qeyd olunan sualı sil
  const handleDeleteQuestion = (qNum: number) => {
    setOmrRows(prev => {
      const filtered = prev.filter(r => r.number !== qNum);
      return filtered.map((r, idx) => ({
        ...r,
        number: idx + 1
      }));
    });
    setQuestionCount(prev => Math.max(1, prev - 1));

    // Clear and re-index student and preview answers
    setStudentAnswers(prev => {
      const next: Record<number, string> = {};
      let targetIdx = 1;
      for (let i = 1; i <= questionCount; i++) {
        if (i !== qNum) {
          if (prev[i] !== undefined) next[targetIdx] = prev[i];
          targetIdx++;
        }
      }
      return next;
    });

    setPreviewAnswers(prev => {
      const next: Record<number, string> = {};
      let targetIdx = 1;
      for (let i = 1; i <= questionCount; i++) {
        if (i !== qNum) {
          if (prev[i] !== undefined) next[targetIdx] = prev[i];
          targetIdx++;
        }
      }
      return next;
    });
  };

  // Situasiya Tipli Sual State və Handlers (Tələb 1, 2, 5)
  const [showSituationModal, setShowSituationModal] = useState<boolean>(false);
  const [editingSituationNumber, setEditingSituationNumber] = useState<number | null>(null);
  const [situationDeleteConfirmNum, setSituationDeleteConfirmNum] = useState<number | null>(null);

  // Situasiya sualı əlavə et
  const handleAddSituationQuestion = () => {
    setEditingSituationNumber(null);
    setShowSituationModal(true);
  };

  // Situasiya sualını redaktə et
  const handleEditSituationQuestion = (qNum: number) => {
    setEditingSituationNumber(qNum);
    setShowSituationModal(true);
  };

  // Situasiya sualını saxla (istənilən sual nömrəsinə təyin etmə və ya sona əlavə etmə)
  const handleSaveSituationModal = (data: Partial<Question>, targetNumber?: number) => {
    const chosenNum = targetNumber || editingSituationNumber || (omrRows.length + 1);

    if (chosenNum <= omrRows.length) {
      setOmrRows(prev =>
        prev.map(r => {
          if (r.number === chosenNum) {
            return {
              ...r,
              type: 'situation',
              selectedAnswer: '',
              numericColumns: [],
              points: data.points || 6,
              situation_text: data.situation_text,
              question_text: data.question_text,
              situation_model_answer: data.situation_model_answer,
              situation_keywords: data.situation_keywords,
              situation_synonyms: data.situation_synonyms,
              situation_grading_mode: data.situation_grading_mode,
            };
          }
          if (editingSituationNumber && r.number === editingSituationNumber && chosenNum !== editingSituationNumber) {
            return {
              ...r,
              type: 'single_choice',
              points: 1,
              situation_text: undefined,
              question_text: undefined,
              situation_model_answer: undefined,
              situation_keywords: undefined,
              situation_synonyms: undefined,
              situation_grading_mode: undefined,
            };
          }
          return r;
        })
      );
    } else {
      const nextNum = omrRows.length + 1;
      const newRow: OmrQuestionRow = {
        number: nextNum,
        type: 'situation',
        selectedAnswer: '',
        numericColumns: [],
        points: data.points || 6,
        situation_text: data.situation_text,
        question_text: data.question_text,
        situation_model_answer: data.situation_model_answer,
        situation_keywords: data.situation_keywords,
        situation_synonyms: data.situation_synonyms,
        situation_grading_mode: data.situation_grading_mode,
      };
      setOmrRows(prev => [...prev, newRow]);
      setQuestionCount(prev => prev + 1);
    }
  };

  // Sonuncu açıq sualı sil
  const handleDeleteLastOpenQuestion = () => {
    const openQuestions = omrRows.filter(r => r.type === 'numeric_grid' || r.type === 'situation');
    if (openQuestions.length > 0) {
      const lastOpen = openQuestions[openQuestions.length - 1];
      handleDeleteQuestion(lastOpen.number);
    }
  };

  // Format dəyiş: A-E rejimi ↔ Açıq sual rejimi
  const handleToggleQuestionType = (qNum: number) => {
    setOmrRows(prev =>
      prev.map(r => {
        if (r.number === qNum) {
          const nextType = r.type === 'numeric_grid' ? 'single_choice' : 'numeric_grid';
          return {
            ...r,
            type: nextType,
            selectedAnswer: '',
            numericColumns: ['', '', '', '', '', ''],
          };
        }
        return r;
      })
    );
  };

  // 7. RƏQƏMLİ OMR CAVAB KARTI - DƏQİQ 6 SÜTUN (Bubble click)
  const handleNumericBubbleClick = (qNum: number, colIdx: number, char: string, isTeacher: boolean) => {
    if (isTeacher) {
      setOmrRows(prev =>
        prev.map(r => {
          if (r.number === qNum) {
            const newCols = [...(r.numericColumns || ['', '', '', '', '', ''])];
            newCols[colIdx] = newCols[colIdx] === char ? '' : char;
            return {
              ...r,
              numericColumns: newCols,
              selectedAnswer: newCols.join(''),
            };
          }
          return r;
        })
      );
    } else {
      setStudentAnswers(prev => {
        const currentAns = prev[qNum] || '';
        const currentCols = parseStringToColumns(currentAns);
        currentCols[colIdx] = currentCols[colIdx] === char ? '' : char;
        return { ...prev, [qNum]: currentCols.join('') };
      });
    }
  };

  // Rəqəmi birinci sətrdəki xanaya əllə yazdıqda müvafiq dairə qaralır
  const handleNumericBoxInput = (qNum: number, colIdx: number, inputChar: string, isTeacher: boolean) => {
    let val = inputChar.slice(-1);
    if (val === '.') val = ',';
    if (val !== '' && !DIGIT_ROWS.includes(val)) return;

    if (isTeacher) {
      setOmrRows(prev =>
        prev.map(r => {
          if (r.number === qNum) {
            const newCols = [...(r.numericColumns || ['', '', '', '', '', ''])];
            newCols[colIdx] = val;
            return {
              ...r,
              numericColumns: newCols,
              selectedAnswer: newCols.join(''),
            };
          }
          return r;
        })
      );
    } else {
      setStudentAnswers(prev => {
        const currentAns = prev[qNum] || '';
        const currentCols = parseStringToColumns(currentAns);
        currentCols[colIdx] = val;
        return { ...prev, [qNum]: currentCols.join('') };
      });
    }
  };

  // 8. RƏQƏMLİ CAVABLARIN YOXLAMASI - Müəllim cavabı bütöv şəkildə yazır (Məs: 0,7896 və ya 125)
  const handleNumericWholeInput = (qNum: number, wholeStr: string) => {
    const newCols = parseStringToColumns(wholeStr);
    setOmrRows(prev =>
      prev.map(r => {
        if (r.number === qNum) {
          return {
            ...r,
            selectedAnswer: newCols.join(''),
            numericColumns: newCols,
          };
        }
        return r;
      })
    );
  };

  // ==========================================
  // EXPORT FUNCTIONS: PDF & PRINT
  // ==========================================
  const handleDownloadOmrSheetPdf = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;
    let y = margin;

    doc.setFontSize(16);
    doc.text('BILORA - OMR OPTİK CAVAB KARTI', margin, y + 4);
    y += 10;

    doc.setFontSize(10);
    doc.text(`İmtahan: ${title}`, margin, y);
    y += 5;
    doc.text(`Fənn: ${subject}   |   Sinif: ${gradeGroup}   |   Variant: ${variant}   |   Cəmi Sual: ${questionCount}`, margin, y);
    y += 6;

    doc.rect(margin, y, pageWidth - (margin * 2), 16);
    doc.setFontSize(9);
    doc.text('Şagirdin Adı, Soyadı: ___________________________________________   Sinif: _________   Tarix: ____________', margin + 3, y + 6);
    doc.text('İş nömrəsi (Şagird Kodu): [  ][  ][  ][  ][  ][  ]            İmza: __________________   Toplanan Bal: _______', margin + 3, y + 12);
    y += 22;

    doc.setFontSize(11);
    doc.text('OMR CAVAB FORMASI (Variantı dairə daxilində tam qaralayın):', margin, y);
    y += 6;

    const columns = 3; // Dəqiq 3 sütun (Tələb 4 & 9)
    const perCol = Math.ceil(questionCount / columns);
    const colWidth = (pageWidth - (margin * 2)) / columns;

    doc.setFontSize(9);
    omrRows.forEach((row, idx) => {
      const colIdx = Math.floor(idx / perCol);
      const rowInCol = idx % perCol;
      const x = margin + (colIdx * colWidth);
      const rowY = y + (rowInCol * 7.5);

      const numStr = row.number < 10 ? `0${row.number}` : `${row.number}`;
      doc.text(`${numStr}.`, x, rowY + 3.5);

      if (row.type === 'numeric_grid') {
        doc.setFontSize(6);
        doc.rect(x + 8, rowY + 0.5, 34, 4.5);
        doc.text('6 Sütunlu Rəqəmli Xana', x + 9, rowY + 3.5);
        doc.setFontSize(9);
      } else {
        const letters = ['A', 'B', 'C', 'D', 'E'];
        letters.forEach((l, lIdx) => {
          const bubbleX = x + 9 + (lIdx * 6.5);
          const bubbleY = rowY + 2.5;

          doc.circle(bubbleX, bubbleY, 2.2);
          doc.setFontSize(6.5);
          doc.text(l, bubbleX - 1.1, bubbleY + 0.8);
          doc.setFontSize(9);
        });
      }
    });

    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('Bilora - OMR Test Vərəqi Sistemi • Standart 3 Sütunlu Optik Format', margin, 285);

    doc.save(`${title.replace(/[^a-zA-Z0-9_]/g, '_')}_OMR_Cavab_Karti.pdf`);
  };

  const handleDownloadKeyPdf = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;
    let y = margin;

    doc.setFontSize(16);
    doc.text('BILORA - DÜZGÜN CAVAB AÇARLARI', margin, y + 4);
    y += 10;

    doc.setFontSize(10);
    doc.text(`İmtahan: ${title}`, margin, y);
    y += 5;
    doc.text(`Fənn: ${subject}   |   Variant: ${variant}   |   Cəmi Sual: ${questionCount}`, margin, y);
    y += 8;

    doc.setLineWidth(0.4);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    const columns = 3;
    const perCol = Math.ceil(questionCount / columns);
    const colWidth = (pageWidth - (margin * 2)) / columns;

    doc.setFontSize(10);
    omrRows.forEach((row, idx) => {
      const colIdx = Math.floor(idx / perCol);
      const rowInCol = idx % perCol;
      const x = margin + (colIdx * colWidth);
      const rowY = y + (rowInCol * 8.5);

      const typeLabel = row.type === 'numeric_grid' ? '(Açıq)' : '';
      const ans = row.selectedAnswer || '—';
      doc.text(`${row.number}. ${ans} ${typeLabel}`, x, rowY);
    });

    doc.save(`${title.replace(/[^a-zA-Z0-9_]/g, '_')}_Cavab_Acari.pdf`);
  };

  // Save as a Test in EDUNEX system
  const handleSaveToTests = async () => {
    try {
      const totalPoints = omrRows.reduce((sum, r) => sum + (r.points || 4), 0);
      // Compute question-to-subject map for multi-subject tests
      const questionSubjectMap = new Map<number, string>();
      if (isMultiSubject && selectedSubjects.length > 0) {
        let currentNum = 1;
        selectedSubjects.forEach(sub => {
          for (let k = 0; k < sub.questionCount; k++) {
            questionSubjectMap.set(currentNum, sub.subject);
            currentNum++;
          }
        });
      }

      const questionsToSave = omrRows.map((r, i) => ({
        id: `new-omr-${Date.now()}-${r.number}`,
        subject: questionSubjectMap.get(r.number) || (r as any).subject || subject,
        question_text: r.question_text || `Sual №${r.number}`,
        question_type:
          r.type === 'situation'
            ? ('situation' as const)
            : r.type === 'numeric_grid'
              ? ('numeric' as const)
              : ('single_choice' as const),
        options:
          r.type === 'numeric_grid' || r.type === 'situation'
            ? []
            : [
              { id: 'A', text: 'A', is_correct: r.selectedAnswer === 'A' },
              { id: 'B', text: 'B', is_correct: r.selectedAnswer === 'B' },
              { id: 'C', text: 'C', is_correct: r.selectedAnswer === 'C' },
              { id: 'D', text: 'D', is_correct: r.selectedAnswer === 'D' },
              { id: 'E', text: 'E', is_correct: r.selectedAnswer === 'E' },
            ],
        correct_answer:
          r.type === 'situation'
            ? (r.situation_model_answer || '')
            : r.selectedAnswer || (r.type === 'numeric_grid' ? '' : 'A'),
        points: r.points || (r.type === 'situation' ? 6 : 4),
        order_index: i,
        situation_text: r.situation_text,
        situation_model_answer: r.situation_model_answer,
        situation_keywords: r.situation_keywords,
        situation_synonyms: r.situation_synonyms,
        situation_grading_mode: r.situation_grading_mode,
      }));

      const finalPdfUrl = documentUrl || (fileName ? `/uploads/${fileName}` : '/sample_exam.pdf');

      const res = await api.createTest({
        teacher_id: user.id,
        title,
        exam_model: 'Buraxılış imtahanı',
        grade_group: gradeGroup,
        subject: isMultiSubject && selectedSubjects.length > 0 ? selectedSubjects.map(s => s.subject).join(', ') : subject,
        topic: fileName || 'OMR Sınaq Testi',
        duration_minutes: durationMinutes,
        total_questions: questionCount,
        total_points: totalPoints,
        grading_rule: 'standard',
        result_display_mode: 'immediate',
        test_mode: 'answered',
        status: 'published',
        questions: questionsToSave,
        pdf_url: finalPdfUrl,
        is_listening: isListening ? 1 : 0,
        audio_url: audioUrl,
        audio_title: audioTitle,
        listening_play_limit: listeningPlayLimit,
        listening_passage: listeningPassage,
        listening_question_range: listeningQuestionRange,
        answer_key_json: JSON.stringify(omrRows.map(r => ({
          number: r.number,
          type: r.type,
          answer: r.type === 'situation' ? (r.situation_model_answer || '') : r.selectedAnswer,
          numericColumns: r.numericColumns,
          points: r.points,
          situation_text: r.situation_text,
          question_text: r.question_text,
          situation_model_answer: r.situation_model_answer,
          situation_keywords: r.situation_keywords,
          situation_synonyms: r.situation_synonyms,
          situation_grading_mode: r.situation_grading_mode,
          is_listening: isListening && r.number >= listeningStartQ && r.number <= listeningEndQ
        })))
      } as any);

      alert('OMR test "Testlərim" bölməsinə yadda saxlanıldı.');
      if (onSaved) onSaved(res as any);
    } catch (err: any) {
      alert('Yadda saxlanılarkən xəta: ' + (err.message || 'Bilinməyən xəta'));
    }
  };

  const answeredCount = omrRows.filter(r => r.selectedAnswer).length;
  const unansweredCount = questionCount - answeredCount;

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950/60 overflow-hidden">
      {/* 1. TOP HEADER TOOLBAR: Yuxarı İdarəetmə Paneli */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between gap-3 shrink-0 z-30 sticky top-0 overflow-visible">
        <div className="flex items-center justify-between gap-2 flex-wrap w-full">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Yadda saxla (Primary CTA) */}
            <button
              type="button"
              onClick={handleSaveToTests}
              className="h-8 px-3 bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="Testlərim siyahısına əlavə et"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Yadda saxla</span>
            </button>

            {/* Çoxfənli Düyməsi */}
            <button
              type="button"
              onClick={() => {
                const next = !isMultiSubject;
                setIsMultiSubject(next);
                if (next) {
                  setOmrRightView('subjects');
                  if (selectedSubjects.length === 0) {
                    const defaultSubs = [
                      { subject: 'Azərbaycan dili', questionCount: 10 },
                      { subject: 'Riyaziyyat', questionCount: 10 }
                    ];
                    setSelectedSubjects(defaultSubs);
                    handleQuestionCountChange(20);
                  }
                }
              }}
              className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border shrink-0 ${isMultiSubject
                ? 'bg-[#155EEF] text-white border-[#155EEF]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              title="Çoxfənli OMR test rejimini aç"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Çoxfənli</span>
            </button>

            {/* + Açıq sual */}
            <button
              type="button"
              onClick={handleAddOpenQuestion}
              className="h-8 px-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="Rəqəmli 6 sütunlu açıq sual əlavə et"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Açıq sual</span>
            </button>

            {/* + Situasiya */}
            <button
              type="button"
              onClick={handleAddSituationQuestion}
              className="h-8 px-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="Situasiya tipli sual əlavə et"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Situasiya</span>
            </button>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

            {/* Sinif seçimi */}
            <UiSelect
              value={gradeGroup}
              onChange={setGradeGroup}
              size="sm"
              className="w-28 shrink-0"
              title="Sinif seçimi"
              options={['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif']}
            />

            {/* Müddət */}
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="number"
                min={5}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(parseInt(e.target.value) || 45)}
                className="w-14 h-8 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                title="Müddət (dəq)"
              />
              <span className="text-xs text-slate-500 dark:text-slate-400">dəq</span>
            </label>

            {/* Sual sayı */}
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">Sual:</span>
              <input
                type="number"
                min={1}
                max={100}
                value={questionCount}
                onChange={(e) => handleQuestionCountChange(parseInt(e.target.value) || 25)}
                className="w-14 h-8 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-xs font-semibold text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                title="Sual sayı (1-100)"
              />
            </label>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Ön izləmə */}
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="h-8 px-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              title="Şagird interfeysində necə görünəcəyinə bax"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Ön izləmə</span>
            </button>

            {/* Cavab açarı / Şagird */}
            <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs shrink-0">
              <button
                type="button"
                onClick={() => setActiveOmrTab('teacher_key')}
                className={`h-7 px-2.5 rounded-md transition-colors cursor-pointer ${activeOmrTab === 'teacher_key'
                  ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 shadow-2xs font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium'
                  }`}
              >
                Cavab açarı ({answeredCount}/{omrRows.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveOmrTab('student_omr')}
                className={`h-7 px-2.5 rounded-md transition-colors cursor-pointer ${activeOmrTab === 'student_omr'
                  ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 shadow-2xs font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium'
                  }`}
              >
                Şagird ({Object.values(studentAnswers).filter(Boolean).length})
              </button>
            </div>

            {activeOmrTab === 'teacher_key' && (
              <button
                type="button"
                onClick={handleClearTeacherKeys}
                className="h-8 px-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Bütün seçilmiş açar cavabları sıfırla"
              >
                Sıfırla
              </button>
            )}

            {activeOmrTab === 'student_omr' && (
              <button
                type="button"
                onClick={handleClearStudentAnswers}
                className="h-8 px-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Şagird cavablarını təmizlə"
              >
                Təmizlə
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. MAIN SPLIT SCREEN: LEFT DOCUMENT VIEWER + RIGHT OMR ANSWER SHEET */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* ==============================================================
            SOL TƏRƏF: SEÇİLMİŞ PDF / WORD SƏNƏDİ TAM GÖSTƏRİLİR
            ============================================================== */}
        <section
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 overflow-hidden relative transition-colors ${isDragOver ? 'bg-slate-100 dark:bg-slate-900 ring-2 ring-[#155EEF] ring-inset' : ''
            }`}
        >
          {/* Drag & Drop Overlay */}
          {isDragOver && (
            <div className="absolute inset-0 z-30 bg-[#155EEF]/10 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none">
              <UploadCloud className="w-12 h-12 text-[#155EEF] mb-3" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">PDF və ya Word faylını buraya buraxın</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Dəstəklənir: PDF, DOC, DOCX</p>
            </div>
          )}

          {/* Document Top Navigation Toolbar */}
          <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between text-xs gap-3 shrink-0">
            <div className="flex items-center gap-2 truncate">
              <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <span className="font-medium text-slate-800 dark:text-slate-100 truncate max-w-xs" title={fileName}>
                {fileName || 'PDF və ya Word sənədi yüklənməyib'}
              </span>
              {documentType === 'pdf' && numPages > 0 && (
                <span className="text-xs text-slate-500 dark:text-slate-400 font-normal shrink-0">
                  ({numPages} səhifə)
                </span>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingDoc}
                className="h-7 px-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 shrink-0"
                title="Kompüterdən PDF və ya Word sənədi seç"
              >
                {uploadingDoc ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#155EEF]" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                )}
                <span>Fayl seç</span>
              </button>
              {documentType === 'docx' && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Word sənədi
                </span>
              )}
            </div>

            {/* Zoom Controls */}
            {documentType === 'pdf' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setScale(s => Math.max(0.6, s - 0.15))}
                  className="p-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Kiçilt"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-300 w-11 text-center">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setScale(s => Math.min(2.5, s + 0.15))}
                  className="p-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  title="Böyüt"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Document Content View Area (Müstəqil Sürüşdürmə - Tələb 9) */}
          <div className="flex-1 overflow-y-auto overscroll-contain independent-scroll p-4 flex flex-col items-center min-h-0">
            {docLoading && (
              <div className="m-auto flex flex-col items-center justify-center p-12 text-slate-500 dark:text-slate-400 gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-[#155EEF]" />
                <span className="text-xs font-medium">Sənəd səhifəsi yüklənir...</span>
              </div>
            )}

            {docError && (
              <div className="m-auto bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 p-4 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{docError}</span>
              </div>
            )}

            {!docLoading && !docError && documentType === 'none' && !pdfDoc && (
              <div className="m-auto bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center max-w-md">
                <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <FileUp className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">PDF və ya Word sənədi əlavə edin</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
                  Faylı buraya sürükləyib buraxın və ya kompüterinizdən seçin.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-[#155EEF] hover:bg-[#1249C4] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Faylı kompüterdən seç
                </button>
              </div>
            )}

            {/* Word Document Render */}
            {documentType === 'docx' && (
              <div className="bg-white shadow-sm rounded-2xl p-8 sm:p-10 max-w-3xl w-full border border-slate-200 font-serif leading-relaxed text-slate-800 prose prose-slate">
                <div dangerouslySetInnerHTML={{ __html: wordHtmlContent }} />
              </div>
            )}

            {/* PDF Canvas Render (Davamlı Multi-Page Sürüşdürmə) */}
            {documentType === 'pdf' && pdfDoc && (
              <div className="flex flex-col items-center w-full max-w-full pb-8">
                {Array.from({ length: numPages || 1 }, (_, i) => i + 1).map((pageNum) => (
                  <ContinuousOmrPdfPage
                    key={pageNum}
                    pdfDoc={pdfDoc}
                    pageNum={pageNum}
                    scale={scale}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ==============================================================
            SAĞ TƏRƏF: OMR CAVAB DÜYMƏLƏRİ (SABİT 3 SÜTUNLU REJİM - Tələb 3, 4)
            ============================================================== */}
        <aside
          className={`w-full ${isMultiSubject && omrRightView === 'subjects' ? 'lg:w-[600px] xl:w-[680px] 2xl:w-[740px]' : 'lg:w-[500px] xl:w-[560px] 2xl:w-[620px]'} bg-white dark:bg-slate-900 flex flex-col shrink-0 overflow-hidden z-10 border-l border-slate-200 dark:border-slate-800 sticky top-0 right-0 h-full transition-all duration-300`}
        >
          {/* 1. Dinləmə (Listening) Audio Yükləmə Sahəsi */}
          {selectedCategory === 'buraxilis' && (
            <AudioListeningUploader
              compact={true}
              isListening={isListening}
              onToggleListening={setIsListening}
              audioUrl={audioUrl}
              audioTitle={audioTitle}
              onAudioChange={(url, title) => {
                setAudioUrl(url);
                setAudioTitle(title);
              }}
              onAudioRemove={() => {
                setAudioUrl('');
                setAudioTitle('');
              }}
              playLimit={listeningPlayLimit}
              onPlayLimitChange={setListeningPlayLimit}
              passageText={listeningPassage}
              onPassageChange={setListeningPassage}
              questionRange={listeningQuestionRange}
              onQuestionRangeChange={setListeningQuestionRange}
              totalQuestions={questionCount}
              flush={true}
            />
          )}

          {/* Çoxfənli Rejimdə Tab Switcher: Fənn Seçimi vs Cavab Kartı */}
          {isMultiSubject && (
            <div className="flex items-center p-1.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setOmrRightView('subjects')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${omrRightView === 'subjects'
                  ? 'bg-[#155EEF] text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                  }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Fənn seçimi ({selectedSubjects.length} fənn • {questionCount} sual)</span>
              </button>
              <button
                type="button"
                onClick={() => setOmrRightView('answers')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${omrRightView === 'answers'
                  ? 'bg-[#155EEF] text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                  }`}
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Cavab kartı ({answeredCount}/{questionCount})</span>
              </button>
            </div>
          )}

          {/* ƏSAS GÖVDƏ: Ya Genişləndirilmiş Çoxfənli Seçici, ya da OMR Cavab Kartı */}
          {isMultiSubject && omrRightView === 'subjects' ? (
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50 dark:bg-slate-950/60 scrollbar-thin min-h-0 flex flex-col">
              <MultiSubjectSelector
                selectedSubjects={selectedSubjects}
                currentQuestionsCount={omrRows.length}
                rightPanel={
                  <div className="h-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col gap-2">
                    <div className="flex items-center justify-end">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Hazır: {answeredCount} / {omrRows.length}
                      </span>
                    </div>
                    <div className="max-h-56 overflow-y-auto grid grid-cols-[repeat(auto-fill,minmax(25px,1fr))] gap-1 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 scrollbar-thin">
                      {omrRows.map((row, idx) => {
                        const qNum = row.questionNumber;
                        const isSaved = Boolean(row.correct_answer);
                        const isSituationQ = row.question_type === 'situation';
                        return (
                          <button
                            key={qNum}
                            type="button"
                            onClick={() => setOmrRightView('answers')}
                            title={isSituationQ ? `Sual №${qNum} (Situasiya)` : `Sual №${qNum}`}
                            className={`relative h-[23px] rounded-md text-[10.5px] font-medium font-mono transition-colors cursor-pointer border flex items-center justify-center ${isSituationQ
                              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                              : isSaved
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#155EEF]'
                              }`}
                          >
                            <span>{idx + 1}</span>
                            {isSaved && (
                              <span
                                className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500"
                                title="Hazır"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                }
                onChange={(newSubs) => {
                  setSelectedSubjects(newSubs);
                  const count = newSubs.reduce((sum, s) => sum + (s.questionCount || 0), 0);
                  if (count > 0) {
                    handleQuestionCountChange(count);
                  }
                }}
                onConfirm={() => setOmrRightView('answers')}
                className="flex-1"
              />
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto overscroll-contain independent-scroll p-3 sm:p-4 scrollbar-thin min-h-0">
              {/* Cavab açarı sürətli tətbiq zolağı (1-D 2-C 3-A...) */}
              {activeOmrTab === 'teacher_key' && (
                <div className="mb-3 flex flex-col gap-1.5">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={omrAnswerKeyInput}
                      onChange={(e) => setOmrAnswerKeyInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyManualOmrKey();
                        }
                      }}
                      placeholder="Cavab açarı: 1-D 2-C 3-A..."
                      className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                    />
                    <button
                      type="button"
                      onClick={handleApplyManualOmrKey}
                      className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      Tətbiq et
                    </button>
                  </div>
                  {omrAnswerKeyNotice && (
                    <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      {omrAnswerKeyNotice}
                    </div>
                  )}
                </div>
              )}

              {/* Çoxfənli olduqda Cavab Kartının yuxarısında fənlər üzrə xülasə zolağı */}
              {isMultiSubject && (
                <div className="p-2 mb-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 text-xs font-medium">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 flex-1 min-w-0">
                    {selectedSubjects.map((s, idx) => (
                      <span
                        key={s.subject}
                        className={`bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 truncate text-center ${selectedSubjects.length > 3 ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1 text-[11px]'
                          }`}
                        title={`${idx + 1}. ${s.subject} (${s.questionCount} sual)`}
                      >
                        {idx + 1}. {s.subject} ({s.questionCount} sual)
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {(() => {
                const closedRows = omrRows.filter(r => r.type === 'single_choice');
                const openRows = omrRows.filter(r => r.type === 'numeric_grid');
                const situationRows = omrRows.filter(r => r.type === 'situation');

                const numCols = 3;
                const perCol = Math.ceil(closedRows.length / numCols);
                const columnSlices = Array.from({ length: numCols }, (_, colIdx) => {
                  return closedRows.slice(colIdx * perCol, (colIdx + 1) * perCol);
                });

                return (
                  <div className="flex flex-col gap-4">
                    {/* 1. QAPALI SUALLAR - DƏQİQ VƏ BƏRABƏR 3 SÜTUNLU OPTİK QABARCIQLAR */}
                    {closedRows.length > 0 && (
                      <div className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            Qapalı suallar (1–{closedRows.length})
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                            3 sütunlu A–E
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 items-stretch">
                          {columnSlices.map((colRows, colIdx) => (
                            <div key={colIdx} className="omr-column-card h-full min-h-full">
                              <div className="flex flex-col gap-0.5">
                                {colRows.map((row) => {
                                  const currentChoice = activeOmrTab === 'teacher_key'
                                    ? row.selectedAnswer
                                    : (studentAnswers[row.number] || '');

                                  return (
                                    <div
                                      key={row.number}
                                      className={`px-1.5 sm:px-2 py-0.5 rounded-md border flex items-center justify-between gap-1.5 transition-colors relative ${currentChoice
                                        ? 'bg-emerald-50/70 border-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-700'
                                        : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                        }`}
                                    >
                                      {/* Sual nömrəsi: Həmişə sabit mövqedə, z-index 10, variant seçildikdə heç vaxt itmir */}
                                      <div className="flex items-center shrink-0 min-w-[26px] text-left select-none relative z-10 gap-0.5">
                                        <span className="font-mono font-semibold text-[10.5px] text-slate-900 dark:text-slate-100">
                                          {row.number < 10 ? `0${row.number}` : row.number}.
                                        </span>
                                        {isListening && row.number >= listeningStartQ && row.number <= listeningEndQ && (
                                          <span title={`Dinləmə sualı №${row.number}`} className="inline-flex items-center">
                                            <Headphones className="w-2.5 h-2.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
                                          </span>
                                        )}
                                      </div>

                                      {/* A, B, C, D, E Circular Buttons: Sabit 19px dairə, transform: none */}
                                      <div className="omr-bubble-row shrink-0 flex items-center gap-[2.5px] relative z-10" role="radiogroup">
                                        {['A', 'B', 'C', 'D', 'E'].map((letter) => {
                                          const isSelected = currentChoice === letter;
                                          return (
                                            <button
                                              key={letter}
                                              type="button"
                                              onClick={() => {
                                                if (activeOmrTab === 'teacher_key') {
                                                  handleTeacherSelect(row.number, letter);
                                                } else {
                                                  handleStudentSelect(row.number, letter);
                                                }
                                              }}
                                              className={`omr-bubble-btn ${isSelected ? 'omr-selected' : ''}`}
                                              aria-label={`Sual ${row.number} Variant ${letter}`}
                                            >
                                              {letter}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 2. AÇIQ SUALLAR (RƏQƏMLİ 6-SÜTUNLU GRİD) */}
                    {openRows.length > 0 && (
                      <div className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            Açıq cavablı suallar ({openRows.length})
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                            6 sütunlu rəqəm matrisi
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {openRows.map((row) => {
                            const studentCols = parseStringToColumns(studentAnswers[row.number] || '');
                            const currentCols = activeOmrTab === 'teacher_key'
                              ? (row.numericColumns || ['', '', '', '', '', ''])
                              : studentCols;
                            const currentChoice = activeOmrTab === 'teacher_key'
                              ? row.selectedAnswer
                              : (studentAnswers[row.number] || '');

                            return (
                              <div
                                key={row.number}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2"
                              >
                                {/* Header */}
                                <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-800 text-xs">
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-6 min-w-[24px] font-mono font-semibold text-xs text-slate-900 dark:text-slate-100 shrink-0 select-none flex items-center gap-0.5">
                                      {row.number < 10 ? `0${row.number}` : row.number}.
                                      {isListening && row.number >= listeningStartQ && row.number <= listeningEndQ && (
                                        <span title={`Dinləmə sualı №${row.number}`} className="inline-flex items-center">
                                          <Headphones className="w-2.5 h-2.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
                                        </span>
                                      )}
                                    </span>
                                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium px-1.5 py-0.5 rounded-md text-[10px]">
                                      Açıq sual
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {currentChoice && (
                                      <span className="font-mono font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded-md text-[10px]">
                                        {currentChoice}
                                      </span>
                                    )}
                                    {activeOmrTab === 'teacher_key' && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleQuestionType(row.number)}
                                        className="text-[10px] font-medium text-slate-500 hover:text-[#155EEF] underline cursor-pointer"
                                        title="A-E variantına keç"
                                      >
                                        A-E
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteQuestion(row.number)}
                                      className="px-1.5 py-0.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 rounded-md transition-colors flex items-center gap-0.5 text-[10px] font-medium cursor-pointer"
                                      title={`Açıq sual №${row.number}-i sil`}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Sil</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Teacher whole input */}
                                {activeOmrTab === 'teacher_key' && (
                                  <div className="flex items-center gap-2 text-[11px]">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium shrink-0">Cavab:</span>
                                    <input
                                      type="text"
                                      value={row.selectedAnswer}
                                      onChange={(e) => handleNumericWholeInput(row.number, e.target.value)}
                                      placeholder="0,7896"
                                      maxLength={6}
                                      className="w-full h-7 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-semibold text-slate-900 dark:text-slate-100 text-xs focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 focus:outline-none"
                                    />
                                  </div>
                                )}

                                {/* Dəqiq 6 Sütun x 12 Sətir Grid */}
                                <div className="flex justify-center pt-0.5">
                                  <div className="omr-numeric-grid">
                                    {[0, 1, 2, 3, 4, 5].map((cIdx) => {
                                      const colVal = currentCols[cIdx] || '';
                                      return (
                                        <div key={cIdx} className="omr-numeric-col">
                                          {/* Sətir 1: Boş xana */}
                                          <input
                                            type="text"
                                            maxLength={1}
                                            value={colVal}
                                            onChange={(e) => handleNumericBoxInput(row.number, cIdx, e.target.value, activeOmrTab === 'teacher_key')}
                                            className="omr-numeric-box"
                                          />
                                          {/* Sətir 2-12: 0..9 və Vergül (,) */}
                                          {DIGIT_ROWS.map((ch) => {
                                            const isSelected = colVal === ch;
                                            return (
                                              <button
                                                key={ch}
                                                type="button"
                                                onClick={() => handleNumericBubbleClick(row.number, cIdx, ch, activeOmrTab === 'teacher_key')}
                                                className={`omr-numeric-bubble ${isSelected ? 'omr-selected' : ''}`}
                                              >
                                                {ch}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 3. SİTUASİYA SUALLARI - TAM ENLİ KARTLAR */}
                    {situationRows.length > 0 && (
                      <div className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            Situasiya sualları ({situationRows.length})
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Mətn və meyar əsaslı
                          </span>
                        </div>

                        <div className="flex flex-col gap-3">
                          {situationRows.map((row) => {
                            const studentText = studentAnswers[row.number] || '';
                            const isTeacher = activeOmrTab === 'teacher_key';

                            return (
                              <div
                                key={row.number}
                                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2"
                              >
                                {/* Header */}
                                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800 text-xs">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                      {row.number < 10 ? `0${row.number}` : row.number}.
                                    </span>
                                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium px-2 py-0.5 rounded-md text-[10px]">
                                      Situasiya
                                    </span>
                                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                      {row.points || 6} bal
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleEditSituationQuestion(row.number)}
                                      className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 cursor-pointer"
                                      title="Situasiya mətni, 10 açar söz və meyarları redaktə et"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>Redaktə</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setSituationDeleteConfirmNum(row.number)}
                                      className="px-2 py-1 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium border border-slate-200 dark:border-slate-800 cursor-pointer"
                                      title="Situasiya sualını sil"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Sil</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Situation text / question snippet */}
                                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 font-sans">
                                  {row.situation_text ? (
                                    <span><strong className="font-semibold text-slate-900 dark:text-slate-100">Situasiya:</strong> <MathRenderer content={row.situation_text} /></span>
                                  ) : (
                                    <span className="italic text-slate-400">Situasiya mətni daxil edilməyib. Redaktə düyməsinə klikləyin.</span>
                                  )}
                                </div>

                                {row.question_text && (
                                  <div className="text-xs text-slate-900 dark:text-slate-100 font-medium px-0.5">
                                    <span>Sual: <MathRenderer content={row.question_text} /></span>
                                  </div>
                                )}

                                {/* Teacher View: 10 Keywords summary & Model answer */}
                                {isTeacher ? (
                                  <div className="flex flex-col gap-1.5 text-[11px] pt-2 border-t border-slate-200 dark:border-slate-800">
                                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                                      <span>Model: <strong className="font-semibold text-slate-700 dark:text-slate-200">{row.situation_grading_mode === 'dim_tiered' ? 'DİM tipli' : '10 açar söz'}</strong></span>
                                      <span className="font-mono text-[#155EEF] dark:text-blue-400 font-semibold">
                                        {(row.situation_keywords || []).filter(k => k && k.trim()).length}/10 açar söz
                                      </span>
                                    </div>
                                    {row.situation_model_answer && (
                                      <div className="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
                                        <strong className="font-semibold">Etalon cavab:</strong> {row.situation_model_answer}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  /* Student View: Written Answer Textarea */
                                  <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                                      Şagirdin yazılı cavabı
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={studentText}
                                      onChange={(e) => handleStudentSelect(row.number, e.target.value)}
                                      placeholder="Yazılı cavab..."
                                      className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 text-slate-800 dark:text-slate-100 resize-none font-sans"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </aside>
      </div>

      {/* ==============================================================
          PREVIEW MODAL: ŞAGİRD İNTERFEYSİ İLƏ EYNİ GÖRÜNÜŞ
          ============================================================== */}
      {showPreviewModal && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowPreviewModal(false); }}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-6xl w-full h-[90vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Şagird imtahan baxışı: {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Pəncərəni bağla (Esc)"
              >
                <X className="w-3.5 h-3.5" />
                <span>Bağla</span>
              </button>
            </div>

            {/* Dinləmə Audio Pleyeri (Əgər test dinləmədirsə) */}
            {isListening && audioUrl && (
              <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <ListeningAudioPlayer
                  passageText={listeningPassage}
                  customAudioUrl={audioUrl}
                  maxPlays={listeningPlayLimit}
                  isTeacherView={true}
                  questionRange={listeningQuestionRange}
                />
              </div>
            )}

            {/* Modal Body: Left Document + Right OMR */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-slate-100 dark:bg-slate-950">
              {/* Left Doc in preview */}
              <div className="flex-1 overflow-y-auto overscroll-contain independent-scroll p-4 flex justify-center items-start border-r border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 min-h-0">
                {documentType === 'docx' ? (
                  <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-2xl w-full text-slate-800 prose prose-slate">
                    <div dangerouslySetInnerHTML={{ __html: wordHtmlContent }} />
                  </div>
                ) : (
                  <canvas ref={previewCanvasRef} className="bg-white shadow-sm border border-slate-200 rounded-lg" />
                )}
              </div>

              {/* Right OMR bubbles in preview (3 Sütun Qapalı + 2 Sütun Açıq Suallar) */}
              <div className="w-full lg:w-[520px] xl:w-[560px] 2xl:w-[600px] bg-white dark:bg-slate-900 flex flex-col p-4 overflow-y-auto overscroll-contain independent-scroll shrink-0 border-l border-slate-200 dark:border-slate-800 min-h-0">
                <div className="mb-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Optik cavab forması</h4>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Cavablandırılıb: {Object.keys(previewAnswers).length} / {questionCount}
                  </span>
                </div>

                {(() => {
                  const closedRows = omrRows.filter(r => r.type === 'single_choice');
                  const openRows = omrRows.filter(r => r.type === 'numeric_grid');
                  const situationRows = omrRows.filter(r => r.type === 'situation');

                  const numCols = 3;
                  const perCol = Math.ceil(closedRows.length / numCols);
                  const columnSlices = Array.from({ length: numCols }, (_, colIdx) =>
                    closedRows.slice(colIdx * perCol, (colIdx + 1) * perCol)
                  );

                  return (
                    <div className="flex flex-col gap-4 flex-1 overflow-y-auto scrollbar-thin">
                      {/* 1. QAPALI SUALLAR - DƏQİQ 3 SÜTUN VƏ BƏRABƏR BOŞLUQ */}
                      {closedRows.length > 0 && (
                        <div className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 items-stretch">
                            {columnSlices.map((colRows, colIdx) => (
                              <div key={colIdx} className="omr-column-card">
                                <div className="flex flex-col gap-0.5">
                                  {colRows.map((r) => {
                                    const ans = previewAnswers[r.number];
                                    return (
                                      <div
                                        key={r.number}
                                        className={`px-1.5 py-0.5 rounded-md border flex items-center justify-between gap-1.5 transition-colors relative ${ans
                                          ? 'bg-emerald-50/70 border-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-700'
                                          : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                          }`}
                                      >
                                        <div className="flex items-center shrink-0 w-6 min-w-[24px] text-left select-none relative z-10">
                                          <span className="font-mono font-semibold text-[10.5px] text-slate-900 dark:text-slate-100">
                                            {r.number < 10 ? `0${r.number}` : r.number}.
                                          </span>
                                        </div>

                                        <div className="omr-bubble-row shrink-0 flex items-center gap-[2.5px] relative z-10">
                                          {['A', 'B', 'C', 'D', 'E'].map((l) => (
                                            <button
                                              key={l}
                                              type="button"
                                              onClick={() => setPreviewAnswers(prev => ({ ...prev, [r.number]: prev[r.number] === l ? '' : l }))}
                                              className={`omr-bubble-btn ${ans === l ? 'omr-selected' : ''}`}
                                            >
                                              {l}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. AÇIQ SUALLAR (RƏQƏMLİ) */}
                      {openRows.length > 0 && (
                        <div className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                              Açıq cavablı suallar ({openRows.length})
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                              6 sütunlu rəqəm matrisi
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            {openRows.map((r) => {
                              const studentCols = parseStringToColumns(previewAnswers[r.number] || '');
                              return (
                                <div key={r.number} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                                  <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-200 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-6 min-w-[24px] font-mono font-semibold text-xs text-slate-900 dark:text-slate-100 shrink-0 select-none">
                                        {r.number < 10 ? `0${r.number}` : r.number}.
                                      </span>
                                      <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium px-1.5 py-0.5 rounded-md text-[10px]">Açıq sual</span>
                                    </div>
                                    {previewAnswers[r.number] && (
                                      <span className="font-mono font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded-md text-[10px]">
                                        {previewAnswers[r.number]}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex justify-center pt-0.5">
                                    <div className="omr-numeric-grid">
                                      {[0, 1, 2, 3, 4, 5].map((cIdx) => {
                                        const colVal = studentCols[cIdx] || '';
                                        return (
                                          <div key={cIdx} className="omr-numeric-col">
                                            <input
                                              type="text"
                                              value={colVal}
                                              maxLength={1}
                                              readOnly
                                              className="omr-numeric-box"
                                            />
                                            {DIGIT_ROWS.map((ch) => {
                                              const isSelected = colVal === ch;
                                              return (
                                                <button
                                                  key={ch}
                                                  type="button"
                                                  onClick={() => {
                                                    const newCols = [...studentCols];
                                                    newCols[cIdx] = newCols[cIdx] === ch ? '' : ch;
                                                    setPreviewAnswers(prev => ({ ...prev, [r.number]: newCols.join('') }));
                                                  }}
                                                  className={`omr-numeric-bubble ${isSelected ? 'omr-selected' : ''}`}
                                                >
                                                  {ch}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 3. SİTUASİYA SUALLARI */}
                      {situationRows.length > 0 && (
                        <div className="flex flex-col gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 px-1">
                            Situasiya sualları ({situationRows.length})
                          </span>
                          {situationRows.map((r) => {
                            const ans = previewAnswers[r.number];
                            return (
                              <div key={r.number} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-2">
                                <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-200 dark:border-slate-800">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 shrink-0 min-w-[28px]">{r.number}.</span>
                                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium px-1.5 py-0.5 rounded-md text-[10px]">
                                      Situasiya
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-md">
                                    {r.situation_grading_mode === 'dim_tiered' ? 'DİM modeli' : '10 açar söz'} • {r.points || 6} bal
                                  </span>
                                </div>

                                {r.situation_text && (
                                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 font-sans">
                                    <strong className="font-semibold text-slate-900 dark:text-slate-100">Situasiya:</strong> <MathRenderer content={r.situation_text} />
                                  </p>
                                )}

                                {r.question_text && (
                                  <div className="text-xs text-slate-900 dark:text-slate-100 font-medium px-0.5">
                                    <MathRenderer content={r.question_text} />
                                  </div>
                                )}

                                <div className="flex flex-col gap-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800">
                                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                                    Yazılı cavab sahəsi
                                  </span>
                                  <textarea
                                    rows={2}
                                    value={ans || ''}
                                    onChange={(e) => setPreviewAnswers(prev => ({ ...prev, [r.number]: e.target.value }))}
                                    placeholder="Yazılı cavab..."
                                    className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15 text-slate-800 dark:text-slate-100 resize-none font-sans"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Bu pəncərə sınağın şagirdə necə görünəcəyini nümayiş etdirir.
              </span>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Önizləməni bağla</span>
              </button>
            </div>
          </div>
        </div>
      )}



      {/* Situation Question Modal (Tələb 1, 2) */}
      <SituationQuestionModal
        isOpen={showSituationModal}
        onClose={() => {
          setShowSituationModal(false);
          setEditingSituationNumber(null);
        }}
        onSave={handleSaveSituationModal}
        initialQuestion={
          editingSituationNumber
            ? (() => {
              const target = omrRows.find(r => r.number === editingSituationNumber);
              if (!target) return null;
              return {
                question_type: 'situation',
                situation_text: target.situation_text,
                question_text: target.question_text,
                points: target.points,
                correct_answer: target.situation_model_answer,
                situation_model_answer: target.situation_model_answer,
                situation_keywords: target.situation_keywords,
                situation_synonyms: target.situation_synonyms,
                situation_grading_mode: target.situation_grading_mode,
              };
            })()
            : null
        }
        questionNumber={editingSituationNumber || omrRows.length + 1}
        totalQuestionsCount={omrRows.length}
        allowTargetNumberSelection={true}
        onDelete={
          editingSituationNumber
            ? () => setSituationDeleteConfirmNum(editingSituationNumber)
            : undefined
        }
      />

      {/* Delete Confirmation Modal for Situation Question (Tələb 5: Təsdiq olmadan silinməsin) */}
      {situationDeleteConfirmNum !== null && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl max-w-sm w-full p-6 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
              Situasiya sualını silmək istəyirsiniz?
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              Sual №<strong className="font-semibold text-slate-700 dark:text-slate-200">{situationDeleteConfirmNum}</strong> və ona aid 10 açar söz siyahıdan silinəcək və sonrakı suallar avtomatik yenidən nömrələnəcək.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSituationDeleteConfirmNum(null)}
                className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                İmtina
              </button>
              <button
                type="button"
                onClick={() => {
                  const num = situationDeleteConfirmNum;
                  setSituationDeleteConfirmNum(null);
                  handleDeleteQuestion(num);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Bəli, sil</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF / Word Snippet & Crop Modal */}
      <DocSnippetModal
        isOpen={showSnippetModal}
        defaultDocUrl={pdfDoc ? undefined : '/sample_exam.pdf'}
        onClose={() => setShowSnippetModal(false)}
        onInsert={(tgt, content, type) => {
          if (tgt === 'situation') {
            setShowSituationModal(true);
          } else {
            alert('Kəsilmiş məlumat yadda saxlanıldı. Situasiya və ya açıq sualda istifadə edə bilərsiniz.');
          }
        }}
        allowSituation={true}
      />
    </div>
  );
};
