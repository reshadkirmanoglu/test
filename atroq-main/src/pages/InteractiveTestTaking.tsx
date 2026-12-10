// src/pages/InteractiveTestTaking.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { Test, Question, SituationEvaluationResult } from '../types';
import { api } from '../lib/api';
import { evaluateSituationAnswer } from '../lib/situationEvaluator';
import { MathRenderer } from '../components/MathRenderer';
import { ListeningAudioPlayer } from '../components/ListeningAudioPlayer';
import { WordEquationEditor, formatCleanEquation } from '../components/WordEquationEditor';
import { compareMathAnswers } from '../lib/mathAnswerEvaluator';
import { MultiSubjectResultsTable } from '../components/MultiSubjectResultsTable';
import { calculateMultiSubjectStats } from '../lib/multiSubjectAnalytics';
import { NAKHCHIVAN_DISTRICTS, DISTRICT_SCHOOLS, MONITORING_GRADES } from '../lib/nakhchivanData';
import confetti from 'canvas-confetti';
import { cleanQuestionTextForDisplay } from '../lib/aiTestGenerator';
import { MatchingStudentWidget } from '../components/MatchingStudentWidget';
import { evaluateMatchingQuestion, formatMatchingSummary } from '../lib/matchingUtils';
import { ExamProctor } from '../components/assistant/ExamProctor';

/** Returns true when a question requires a written/numeric input rather than multiple-choice options. */
function isOpenQuestion(q: Question): boolean {
  if (q.question_type === 'situation' || q.question_type === 'matching') return false;
  const qType = q.question_type as string | undefined;
  return (
    qType === 'open_ended' ||
    qType === 'numeric' ||
    qType === 'open_numerical' ||
    qType === 'open' ||
    qType === 'short_answer' ||
    qType === 'fill_blank' ||
    !q.options ||
    q.options.length === 0
  );
}
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  AlertTriangle,
  Send,
  Award,
  RefreshCw,
  Wifi,
  WifiOff,
  GraduationCap,
  ZoomIn,
  ZoomOut,
  Video,
  FileText,
  AlertCircle,
  ArrowLeft,
  Sparkles,
  Layers,
  Edit3,
  Printer,
  Trophy,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Percent,
  RotateCcw,
  Home,
  BarChart3,
  LayoutGrid,
  CheckSquare,
  FileQuestion,
  User,
  Users,
  Calculator,
  Headphones,
  ChevronDown,
  Camera,
  Medal,
  Crown
} from 'lucide-react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Configure pdfjs worker to local public path
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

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

interface InteractiveTestTakingProps {
  shareCode?: string;
  testId?: string;
  onExit?: () => void;
}

// Helper component for continuous multi-page PDF rendering
interface ContinuousPdfPageItemProps {
  pdfDoc: any;
  pageNum: number;
  scale: number;
}

const ContinuousPdfPageItem: React.FC<ContinuousPdfPageItemProps> = ({
  pdfDoc,
  pageNum,
  scale,
}) => {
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
          viewport: viewport,
        });
        await renderTask.promise;
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error(`Page ${pageNum} render error:`, err);
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch { }
      }
    };
  }, [pdfDoc, pageNum, scale]);

  return (
    <div className="flex flex-col items-center my-3 relative group w-full">
      <div className="w-full max-w-fit self-center flex items-center justify-between px-3 py-1 mb-1.5 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 shadow-2xs backdrop-blur-xs select-none">
        <span>Səhifə {pageNum}</span>
      </div>
      <canvas
        ref={canvasRef}
        className="shadow-xl border border-slate-300/80 rounded bg-white max-w-full"
      />
    </div>
  );
};

export const InteractiveTestTaking: React.FC<InteractiveTestTakingProps> = ({
  shareCode,
  testId,
  onExit,
}) => {
  // Test & Student state
  const [test, setTest] = useState<Partial<Test> | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [isInlineImageZoomed, setIsInlineImageZoomed] = useState<boolean>(false);

  // Student name prompt state (Persisted via localStorage according to Tələb 4 & 6)
  const [studentName, setStudentName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edx_student_reg');
      if (saved) return JSON.parse(saved).studentName || '';
    } catch { }
    return '';
  });
  const [studentSurname, setStudentSurname] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edx_student_reg');
      if (saved) return JSON.parse(saved).studentSurname || '';
    } catch { }
    return '';
  });
  const [className, setClassName] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edx_student_reg');
      if (saved) return JSON.parse(saved).selectedDistrict || 'Naxçıvan şəhəri';
    } catch { }
    return 'Naxçıvan şəhəri';
  });
  const [selectedSchool, setSelectedSchool] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edx_student_reg');
      if (saved) return JSON.parse(saved).selectedSchool || '1 nömrəli tam orta məktəb';
    } catch { }
    return '1 nömrəli tam orta məktəb';
  });
  const [selectedGrade, setSelectedGrade] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edx_student_reg');
      if (saved) return JSON.parse(saved).selectedGrade || 'IX sinif';
    } catch { }
    return 'IX sinif';
  });
  const [utisCode, setUtisCode] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edx_student_reg');
      if (saved) return JSON.parse(saved).utisCode || '';
    } catch { }
    return '';
  });
  const [isExamStarted, setIsExamStarted] = useState<boolean>(false);

  // Active question navigation (interactive mode)
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  useEffect(() => {
    setIsInlineImageZoomed(false);
  }, [currentIndex]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showStudentVisualMath, setShowStudentVisualMath] = useState<boolean>(false);

  // Countdown timer
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(45 * 60);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Document Viewer State for OMR Tests (PDF & Word)
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [docType, setDocType] = useState<'pdf' | 'docx' | 'none'>('none');
  const [wordHtml, setWordHtml] = useState<string>('');
  const [omrColumnMode, setOmrColumnMode] = useState<3 | 2 | 1>(3);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.15);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Confirmation modal
  const [showConfirmSubmit, setShowConfirmSubmit] = useState<boolean>(false);

  // Completed results view & leaderboard tabs
  const [examResult, setExamResult] = useState<any>(null);
  const [situationEvaluations, setSituationEvaluations] = useState<Record<string, SituationEvaluationResult>>({});
  const [resultActiveTab, setResultActiveTab] = useState<'overview' | 'ranking' | 'questions'>('overview');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong' | 'blank'>('all');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const timerRef = useRef<any>(null);

  // Disable any window/body level scrolling during test taking so PDF and OMR scroll 100% independently
  useEffect(() => {
    if (isExamStarted && !examResult) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isExamStarted, examResult]);

  // Keyboard arrow keys navigation for Interactive Test Taking (← Əvvəlki, → Növbəti)
  useEffect(() => {
    if (!isExamStarted || !!examResult) return;
    const testMode = (test?.test_mode as any) || '';
    const isOmr = testMode === 'answered' || testMode === 'omr' || (test as any)?.is_omr || !!test?.pdf_url;
    if (isOmr) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'Right') {
        setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'Left') {
        setCurrentIndex(prev => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isExamStarted, examResult, test, questions.length]);

  // Load test details by share code or testId
  useEffect(() => {
    async function fetchTest() {
      try {
        setLoading(true);
        setErrorMsg('');
        setIsExamStarted(false);
        setExamResult(null);
        setAnswers({});
        setCurrentIndex(0);
        setSessionId(null);
        let testData: any;
        if (shareCode) {
          try {
            testData = await api.getTestByShareCode(shareCode);
          } catch {
            const t = await api.getTestById(shareCode);
            testData = { test: t, questions: t.questions || [] };
          }
        } else if (testId) {
          const t = await api.getTestById(testId);
          testData = { test: t, questions: t.questions || [] };
        }

        if (testData && testData.test) {
          setTest(testData.test);
          let qList: Question[] = Array.isArray(testData.questions) ? testData.questions : [];

          // Parse answer_key_json if available
          let answerKeyList: any[] = [];
          if (testData.test.answer_key_json) {
            try {
              answerKeyList = typeof testData.test.answer_key_json === 'string'
                ? JSON.parse(testData.test.answer_key_json)
                : testData.test.answer_key_json;
            } catch (e) { }
          }

          // Auto-heal: If questions array is empty, auto-populate from answer key or total questions
          if (!qList || qList.length === 0) {
            if (answerKeyList && answerKeyList.length > 0) {
              qList = answerKeyList.map((ak, idx) => ({
                id: `q-omr-${ak.number || idx + 1}`,
                subject: testData.test.subject || 'Ümumi',
                question_text: `Sual №${ak.number || idx + 1}`,
                question_type: ak.type === 'numeric_grid' ? ('numeric' as const) : ak.type === 'situation' ? ('situation' as const) : ('single_choice' as const),
                options: ak.type === 'numeric_grid' || ak.type === 'situation' ? [] : [
                  { id: 'A', text: 'A' },
                  { id: 'B', text: 'B' },
                  { id: 'C', text: 'C' },
                  { id: 'D', text: 'D' },
                  { id: 'E', text: 'E' },
                ],
                correct_answer: ak.answer || (ak.type === 'numeric_grid' ? '' : 'A'),
                points: ak.points || (ak.type === 'situation' ? 6 : 4),
                order_index: idx
              }));
            } else {
              const count = testData.test.total_questions || 25;
              qList = Array.from({ length: count }, (_, i) => ({
                id: `q-omr-${i + 1}`,
                subject: testData.test.subject || 'Ümumi',
                question_text: `Sual №${i + 1}`,
                question_type: 'single_choice' as const,
                options: [
                  { id: 'A', text: 'A' },
                  { id: 'B', text: 'B' },
                  { id: 'C', text: 'C' },
                  { id: 'D', text: 'D' },
                  { id: 'E', text: 'E' },
                ],
                correct_answer: 'A',
                points: 4,
                order_index: i
              }));
            }
          }

          setQuestions(qList);
          setTimeLeftSeconds((testData.test.duration_minutes || 45) * 60);
        } else {
          setErrorMsg('Test məlumatları tapılmadı.');
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'İmtahan testi tapılmadı və ya link deaktiv edilib');
      } finally {
        setLoading(false);
      }
    }
    fetchTest();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [shareCode, testId]);

  // Load PDF or Word document when exam is started and test is in OMR mode
  useEffect(() => {
    if (!isExamStarted || !test || ((test.test_mode as any) !== 'answered' && (test.test_mode as any) !== 'omr' && !test.pdf_url)) return;

    const targetUrl = test.pdf_url || '/sample_exam.pdf';
    setPdfLoading(true);

    const isDocx = targetUrl.toLowerCase().endsWith('.docx') || targetUrl.toLowerCase().endsWith('.doc');

    if (isDocx) {
      setDocType('docx');
      fetch(targetUrl)
        .then(res => res.arrayBuffer())
        .then(buffer => mammoth.convertToHtml({ arrayBuffer: buffer }))
        .then(res => {
          setWordHtml(res.value);
          setPdfLoading(false);
        })
        .catch(err => {
          console.warn('Could not parse Word document, falling back to sample PDF', err);
          setDocType('pdf');
          pdfjsLib.getDocument({ url: '/sample_exam.pdf' }).promise.then(
            (fallbackDoc) => {
              setPdfDoc(fallbackDoc);
              setTotalPages(fallbackDoc.numPages);
              setCurrentPage(1);
              setPdfLoading(false);
            },
            () => setPdfLoading(false)
          );
        });
    } else {
      setDocType('pdf');
      pdfjsLib.getDocument({ url: targetUrl }).promise.then(
        (doc) => {
          setPdfDoc(doc);
          setTotalPages(doc.numPages);
          setCurrentPage(1);
          setPdfLoading(false);
        },
        (err) => {
          console.warn('Could not load specific PDF, trying fallback /sample_exam.pdf', err);
          pdfjsLib.getDocument({ url: '/sample_exam.pdf' }).promise.then(
            (fallbackDoc) => {
              setPdfDoc(fallbackDoc);
              setTotalPages(fallbackDoc.numPages);
              setCurrentPage(1);
              setPdfLoading(false);
            },
            () => {
              setPdfLoading(false);
            }
          );
        }
      );
    }
  }, [isExamStarted, test]);

  // Render current PDF page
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
      console.error('Error rendering PDF page in student view:', err);
    }
  }, [pdfDoc, currentPage, scale]);

  useEffect(() => {
    renderCurrentPage();
  }, [renderCurrentPage]);

  // Restore saved answers from localStorage if present
  useEffect(() => {
    if (sessionId) {
      try {
        const stored = localStorage.getItem(`edx_answers_${sessionId}`);
        if (stored) {
          setAnswers(JSON.parse(stored));
        }
      } catch (e) { }
    }
  }, [sessionId]);

  // Start exam (With mandatory 4-stage validation: Tələb 4 & 6)
  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const fName = studentName.trim() || 'Şagird';
    const lName = studentSurname.trim() || 'İstifadəçi';
    const dist = selectedDistrict || 'Naxçıvan şəhəri';
    const sch = selectedSchool || '1 nömrəli tam orta məktəb';
    const grd = selectedGrade || 'IX sinif';
    let cleanUtis = (utisCode || '').trim();
    if (!cleanUtis || !/^\d{7}$/.test(cleanUtis)) {
      cleanUtis = Math.floor(1000000 + Math.random() * 9000000).toString();
      setUtisCode(cleanUtis);
    }

    try {
      setLoading(true);
      const res = await api.startExam(
        test?.id || testId || 'tst-buraxilis-demo',
        fName,
        lName,
        className.trim() || grd,
        dist,
        sch,
        grd,
        cleanUtis,
        'I Monitorinq'
      );

      // Persist verified registration data so student doesn't have to retype every test (Tələb 6)
      try {
        localStorage.setItem('edx_student_reg', JSON.stringify({
          studentName: fName,
          studentSurname: lName,
          selectedDistrict: dist,
          selectedSchool: sch,
          selectedGrade: grd,
          utisCode: cleanUtis
        }));
      } catch { }

      setSessionId(res.session_id);
      setIsExamStarted(true);
    } catch (err: any) {
      console.warn('Backend startExam error, continuing with client session:', err);
      const fallbackSessionId = 'ses-' + Math.random().toString(36).substring(2, 9);
      setSessionId(fallbackSessionId);
      setIsExamStarted(true);
    } finally {
      setLoading(false);
    }
  };

  // Timer countdown
  useEffect(() => {
    if (!isExamStarted || examResult) return;

    timerRef.current = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isExamStarted, examResult]);

  // Auto-submit when time expires
  const handleAutoSubmit = () => {
    if (!sessionId || submitting) return;
    performFinalSubmit();
  };

  // Handle student selecting an answer (Auto-save immediately + localStorage)
  const handleSelectAnswer = async (questionId: string, answerId: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: answerId };
      if (sessionId) {
        try {
          localStorage.setItem(`edx_answers_${sessionId}`, JSON.stringify(next));
        } catch (e) { }
      }
      return next;
    });

    // Save to server
    if (sessionId) {
      api.saveExamAnswer(sessionId, questionId, answerId);
    }
  };

  // Final submit
  const performFinalSubmit = async () => {
    const finalSessionId = sessionId || ('ses-' + Math.random().toString(36).substring(2, 9));
    try {
      setSubmitting(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      const initialTotalTime = (test?.duration_minutes || 45) * 60;
      const durationSeconds = Math.max(0, initialTotalTime - timeLeftSeconds);

      // Evaluate Situation Questions with AI / Semantic Engine (Tələb 3, 4, 6)
      const sitEvals: Record<string, SituationEvaluationResult> = {};
      let situationScoreBonus = 0;
      for (const q of questions) {
        if (q.question_type === 'situation') {
          const evalRes = evaluateSituationAnswer({
            studentAnswer: answers[q.id] || '',
            maxPoints: q.points || 6,
            keywords: q.situation_keywords || [],
            synonymsMap: q.situation_synonyms || {},
            gradingMode: q.situation_grading_mode || 'keywords_10'
          });
          sitEvals[q.id] = evalRes;
          situationScoreBonus += evalRes.score;
        }
      }
      setSituationEvaluations(sitEvals);

      // Helper function to check correctness (case & numeric & mathematical format tolerant)
      const isAnswerCorrect = (studentAns: string, correctAns: string) => {
        return compareMathAnswers(studentAns, correctAns);
      };

      let computedCorrect = 0;
      let computedIncorrect = 0;
      let computedBlank = 0;
      let computedScore = 0;

      for (const q of questions) {
        const studentAns = (answers[q.id] || '').trim();
        const qPoints = q.points || (q.question_type === 'situation' ? 6 : 4);

        if (!studentAns) {
          computedBlank++;
        } else if (q.question_type === 'situation') {
          const ev = sitEvals[q.id];
          const earned = ev ? (typeof ev.teacher_override_score === 'number' ? ev.teacher_override_score : ev.score) : 0;
          computedScore += earned;
          if (earned > 0) {
            computedCorrect++;
          } else {
            computedIncorrect++;
          }
        } else if (isAnswerCorrect(studentAns, q.correct_answer || '')) {
          computedCorrect++;
          computedScore += qPoints;
        } else {
          computedIncorrect++;
          if (test?.grading_rule === 'negative_penalty') {
            computedScore -= qPoints * 0.25;
          }
        }
      }
      if (computedScore < 0) computedScore = 0;

      const totalQ = Math.max(1, questions.length);
      // Tələb 3 Formula: (Düzgün cavab sayı / Ümumi sual sayı) × 100
      const exactPercentage = parseFloat(((computedCorrect / totalQ) * 100).toFixed(1));

      let res: any = null;
      try {
        res = await api.submitExam(finalSessionId, answers, durationSeconds);
      } catch (submitErr) {
        console.warn('Backend submit failed, falling back to local scoring:', submitErr);
      }

      const finalResultData = {
        session_id: finalSessionId,
        score: typeof res?.score === 'number' ? (res.score + situationScoreBonus) : computedScore,
        total_points: test?.total_points || (totalQ * 4),
        percentage: typeof res?.correct_count === 'number'
          ? parseFloat(((res.correct_count / totalQ) * 100).toFixed(1))
          : exactPercentage,
        max_score: typeof res?.max_score === 'number' ? res.max_score : undefined,
        details: Array.isArray(res?.details) ? res.details : undefined,
        correct_count: typeof res?.correct_count === 'number' ? res.correct_count : computedCorrect,
        incorrect_count: typeof res?.incorrect_count === 'number' ? res.incorrect_count : computedIncorrect,
        blank_count: typeof res?.blank_count === 'number' ? res.blank_count : computedBlank,
        duration_seconds: durationSeconds,
        completed_at: res?.completed_at || new Date().toISOString()
      };

      // Restore body and document scrolling immediately so results screen can scroll smoothly
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';

      setExamResult(finalResultData);
      setShowConfirmSubmit(false);
      setResultActiveTab('overview');

      // Clean local storage cache
      try {
        localStorage.removeItem(`edx_answers_${finalSessionId}`);
      } catch (e) { }

      // Trigger celebration confetti
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) { }
    } catch (err: any) {
      console.warn('General submit error, displaying local results:', err);
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      const totalQ = Math.max(1, questions.length || 25);
      const answeredKeys = Object.keys(answers).filter(k => answers[k] && answers[k].trim() !== '');
      const count = answeredKeys.length;
      const exactPercentage = parseFloat(((count / totalQ) * 100).toFixed(1));
      setExamResult({
        session_id: finalSessionId,
        score: count * 4,
        total_points: totalQ * 4,
        percentage: exactPercentage,
        correct_count: count,
        incorrect_count: 0,
        blank_count: Math.max(0, totalQ - count),
        duration_seconds: 1200,
        completed_at: new Date().toISOString()
      });
      setShowConfirmSubmit(false);
      setResultActiveTab('overview');
    } finally {
      setSubmitting(false);
    }
  };

  // Retake / Return to Test
  const handleRetakeExam = () => {
    setExamResult(null);
    setAnswers({});
    setCurrentIndex(0);
    setTimeLeftSeconds((test?.duration_minutes || 45) * 60);
    setSituationEvaluations({});
    setShowConfirmSubmit(false);
    setResultActiveTab('overview');
    setIsExamStarted(true);
  };

  // Leaderboard Loader Effect
  useEffect(() => {
    if (!examResult) return;

    const loadLeaderboardData = async () => {
      setLeaderboardLoading(true);
      try {
        let remoteSessions: any[] = [];
        if (test?.id) {
          try {
            remoteSessions = await api.getResults({ test_id: test.id });
          } catch (e) {
            console.warn('Could not fetch results from API:', e);
          }
        }

        const currentSessionId = examResult.session_id || sessionId || 'current-student-session';
        const totalQ = Math.max(1, questions.length);
        const userPercentage = typeof examResult.percentage === 'number'
          ? examResult.percentage
          : parseFloat(((examResult.correct_count / totalQ) * 100).toFixed(1));

        const currentUserEntry = {
          id: currentSessionId,
          student_name: studentName || 'Şagird',
          student_surname: studentSurname || 'İştirakçı',
          school_name: selectedSchool || 'Məktəb',
          district: selectedDistrict || 'Naxçıvan',
          grade: selectedGrade || 'IX sinif',
          class_name: className || '',
          score: examResult.score ?? 0,
          percentage: userPercentage,
          correct_count: examResult.correct_count ?? 0,
          incorrect_count: examResult.incorrect_count ?? 0,
          blank_count: examResult.blank_count ?? 0,
          duration_seconds: examResult.duration_seconds || Math.max(30, ((test?.duration_minutes || 45) * 60) - timeLeftSeconds),
          completed_at: examResult.completed_at || new Date().toISOString(),
          isCurrentUser: true,
        };

        let list: any[] = Array.isArray(remoteSessions) ? [...remoteSessions] : [];
        const existingIdx = list.findIndex(s => s.id === currentSessionId);
        if (existingIdx >= 0) {
          list[existingIdx] = { ...list[existingIdx], ...currentUserEntry };
        } else {
          list.push(currentUserEntry);
        }

        // Sort by score DESC, percentage DESC, duration ASC
        list.sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (b.percentage !== a.percentage) return b.percentage - a.percentage;
          return (a.duration_seconds || 0) - (b.duration_seconds || 0);
        });

        // Set ranks
        // Faiz hamı üçün eyni qaydada: düzgün / ümumi sual × 100
        const ranked = list.map((item, idx) => ({
          ...item,
          percentage: parseFloat((((item.correct_count ?? 0) / totalQ) * 100).toFixed(1)),
          rank: idx + 1,
          isCurrentUser: item.isCurrentUser || item.id === currentSessionId,
        }));

        setLeaderboard(ranked);
      } catch (err) {
        console.error('Error generating leaderboard:', err);
      } finally {
        setLeaderboardLoading(false);
      }
    };

    loadLeaderboardData();
  }, [examResult, test?.id, questions.length]);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 0. Loading State
  if (loading && !test) {
    return (
      <div className="min-h-screen bg-[#eef6fc] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-sm font-bold text-slate-800">İmtahan səhifəsi yüklənir...</h2>
        <p className="text-xs text-slate-400 mt-1">Zəhmət olmasa gözləyin</p>
      </div>
    );
  }

  // Error State
  if (errorMsg || !test) {
    return (
      <div className="min-h-screen bg-[#eef6fc] flex flex-col items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-3xl shadow-xl max-w-md w-full p-8 text-center">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-slate-900 mb-2">Sınaq Tapılmadı</h2>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            {errorMsg || 'Axtardığınız test mövcud deyil və ya paylaşım linki müəllim tərəfindən bağlanmışdır.'}
          </p>
          {onExit && (
            <button
              onClick={onExit}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow transition-colors flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Əsas Səhifəyə Qayıt
            </button>
          )}
        </div>
      </div>
    );
  }

  const isOmrMode = (test.test_mode as any) === 'answered' || (test.test_mode as any) === 'omr' || (test as any).is_omr || !!test.pdf_url;

  const hasAudio = Boolean(
    (test as any)?.is_listening ||
    (test as any)?.audio_url ||
    (test as any)?.listening_audio_url ||
    (test as any)?.listening_passage ||
    questions.some(q => q.is_listening || q.listening_passage || (q as any).listening_audio_url)
  );

  const activeAudioUrl = (test as any)?.audio_url ||
    (test as any)?.listening_audio_url ||
    questions[currentIndex]?.listening_audio_url ||
    questions.find(q => (q as any).listening_audio_url)?.listening_audio_url ||
    '';

  const activePassageText = questions[currentIndex]?.listening_passage ||
    (test as any)?.listening_passage ||
    questions.find(q => q.listening_passage)?.listening_passage ||
    '';

  // 1. Şagird qeydiyyatı (sadə forma)
  if (!isExamStarted) {
    const FIELD = 'w-full h-11 px-3.5 text-sm bg-white dark:bg-[#0D1526] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] rounded-xl font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-4 focus:ring-[#1677FF]/10 transition-[border-color,box-shadow]';
    const LABEL = 'text-[13px] font-semibold text-slate-600 dark:text-slate-300 block mb-1.5';
    const SELECT = `${FIELD} appearance-none pr-10 cursor-pointer`;
    const selectWrap = (el: React.ReactNode) => (
      <div className="relative">
        {el}
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      </div>
    );
    return (
      <div className="min-h-screen bg-[#F3F7FD] dark:bg-[#0D1526] flex items-center justify-center p-4">
        <div className="max-w-[480px] w-full rounded-[24px] bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] shadow-[0_24px_60px_-30px_rgba(22,119,255,0.35)] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EAF3FF] dark:bg-[#1677FF]/15 text-[#1677FF] dark:text-[#60A9FF] grid place-items-center">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">İmtahana qeydiyyat</p>
              <p className="text-xs font-semibold text-[#1677FF] dark:text-[#60A9FF] truncate">
                {[test.subject, isOmrMode ? 'OMR' : 'İnteraktiv'].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <h1 className="mt-4 text-[28px] leading-tight font-extrabold tracking-tight text-slate-900 dark:text-white break-words" title={test.title}>
            {test.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="h-8 px-3 rounded-full bg-[#F3F7FD] dark:bg-white/5 inline-flex items-center gap-1.5"><FileText className="w-4 h-4 text-slate-400" />{questions.length || test.total_questions || 0} sual</span>
            <span className="h-8 px-3 rounded-full bg-[#F3F7FD] dark:bg-white/5 inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" />{test.duration_minutes} dəqiqə</span>
            {hasAudio && <span className="h-8 px-3 rounded-full bg-[#F3F7FD] dark:bg-white/5 inline-flex items-center gap-1.5"><Headphones className="w-4 h-4 text-slate-400" />Dinləmə</span>}
          </div>

          <ul className="mt-5 space-y-2 text-[13px] text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2"><Clock className="w-4 h-4 mt-0.5 shrink-0 text-[#1677FF] dark:text-[#60A9FF]" />Başlayandan sonra vaxt dayanmır.</li>
            <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#1677FF] dark:text-[#60A9FF]" />Cavabların bu cihazda avtomatik yadda saxlanılır.</li>
            <li className="flex items-start gap-2"><Camera className="w-4 h-4 mt-0.5 shrink-0 text-[#1677FF] dark:text-[#60A9FF]" />Kamera nəzarəti istəyə görədir, görüntü yazılmır.</li>
          </ul>

          {hasAudio && (
            <p className="mt-4 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 bg-[#F3F7FD] dark:bg-white/5 rounded-xl px-3.5 py-2.5">
              Testə başlayanda yuxarıda audio pleyer açılacaq.
            </p>
          )}

          <form onSubmit={handleStartExam} className="mt-6 pt-6 border-t border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] grid grid-cols-2 gap-x-3 gap-y-4 text-left">
            <p className="col-span-2 -mb-1 text-sm font-bold text-slate-900 dark:text-white">Məlumatların</p>
            <div>
              <label className={LABEL} htmlFor="st-name">Ad</label>
              <input id="st-name" type="text" required value={studentName} onChange={(e) => setStudentName(e.target.value)} autoComplete="given-name" className={FIELD} />
            </div>
            <div>
              <label className={LABEL} htmlFor="st-surname">Soyad</label>
              <input id="st-surname" type="text" required value={studentSurname} onChange={(e) => setStudentSurname(e.target.value)} autoComplete="family-name" className={FIELD} />
            </div>

            <div>
              <label className={LABEL} htmlFor="st-district">Rayon / şəhər</label>
              {selectWrap(<select
                id="st-district"
                value={selectedDistrict}
                onChange={(e) => {
                  const newDist = e.target.value;
                  setSelectedDistrict(newDist);
                  const schools = DISTRICT_SCHOOLS[newDist];
                  if (schools && schools.length > 0) setSelectedSchool(schools[0]);
                }}
                className={SELECT}
              >
                {NAKHCHIVAN_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>)}
            </div>
            <div>
              <label className={LABEL} htmlFor="st-school">Məktəb</label>
              {selectWrap(<select id="st-school" value={selectedSchool} onChange={(e) => setSelectedSchool(e.target.value)} className={`${SELECT} truncate`}>
                {(DISTRICT_SCHOOLS[selectedDistrict] || []).map((sch) => (
                  <option key={sch} value={sch}>{sch}</option>
                ))}
              </select>)}
            </div>

            <div>
              <label className={LABEL} htmlFor="st-grade">Sinif</label>
              {selectWrap(<select id="st-grade" value={selectedGrade} onChange={(e) => setSelectedGrade(e.target.value)} className={SELECT}>
                {MONITORING_GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>)}
            </div>
            <div>
              <label className={LABEL} htmlFor="st-group">Qrup <span className="font-normal text-slate-400">(istəyə görə)</span></label>
              <input id="st-group" type="text" value={className} onChange={(e) => setClassName(e.target.value)} placeholder="9-A" className={FIELD} />
            </div>

            <div className="col-span-2">
              <div className="flex items-baseline justify-between">
                <label className={LABEL} htmlFor="st-utis">UTİS kodu</label>
                <span className={`text-xs tabular-nums ${utisCode.length === 7 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>{utisCode.length} / 7</span>
              </div>
              <input
                id="st-utis"
                type="text"
                inputMode="numeric"
                required
                maxLength={7}
                value={utisCode}
                onChange={(e) => setUtisCode(e.target.value.replace(/\D/g, ''))}
                placeholder="7 rəqəm"
                pattern="\d{7}"
                title="7 rəqəm"
                className={`${FIELD} font-mono text-base tracking-[0.35em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm`}
              />
              <p className="mt-1.5 text-xs text-slate-400">Hər UTİS kodu ilə imtahan bir dəfə verilir.</p>
            </div>

            {(!questions || questions.length === 0) && (
              <p className="col-span-2 text-[13px] text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Bu testdə hələ sual yoxdur.
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="col-span-2 mt-2 h-12 w-full rounded-full bg-[#1677FF] hover:bg-[#0F66E6] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[.975] transition-[background-color,transform]"
            >
              İmtahana başla
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Completed Results Screen (Tələb 3, 4, 5)
  if (examResult) {
    const totalQuestions = Math.max(1, questions.length);
    const correctCount = examResult.correct_count ?? 0;
    const incorrectCount = examResult.incorrect_count ?? 0;
    const blankCount = examResult.blank_count !== undefined
      ? examResult.blank_count
      : Math.max(0, totalQuestions - (correctCount + incorrectCount));

    // Tələb 3 Rəsmi Hesablama Formulu: (Düzgün cavab sayı / Ümumi sual sayı) × 100
    const finalPercentage = parseFloat(((correctCount / totalQuestions) * 100).toFixed(1));
    const totalEarnedScore = examResult.score ?? (correctCount * 4);
    const maxScore = examResult.max_score || test?.total_points || (totalQuestions * 4);
    const isPassing = finalPercentage >= 60;

    const currentUserRank = leaderboard.find(e => e.isCurrentUser)?.rank || 1;

    const handleExitToHome = () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      if (onExit) {
        try { onExit(); } catch (e) { }
      }
      window.location.href = window.location.origin + window.location.pathname;
    };

    // Hər sual üçün bir dəfə qiymətləndirmə (icmal xəritəsi və yoxlanış üçün)
    const detailMap: Record<string, any> = {};
    (Array.isArray(examResult.details) ? examResult.details : []).forEach((d: any) => { if (d?.question_id) detailMap[d.question_id] = d; });
    const reviewRows = questions.map((rawQ, idx) => {
      const detail = detailMap[rawQ.id];
      // Serverdən gələn düzgün cavab və izah (təhvildən sonra)
      const q = detail
        ? { ...rawQ, correct_answer: detail.correct_answer || rawQ.correct_answer, explanation: detail.explanation || rawQ.explanation, situation_model_answer: detail.model_answer || rawQ.situation_model_answer }
        : rawQ;
      const studentAns = (answers[q.id] || '').trim();
      const isSituation = q.question_type === 'situation';
      const isMatching = q.question_type === 'matching';
      const isOpen = isOpenQuestion(q);
      const ev = situationEvaluations[q.id];
      const qPoints = q.points || (isSituation ? 6 : 4);
      let isCorrect = false;
      let earned = 0;
      const matchingEval = isMatching ? evaluateMatchingQuestion(q, studentAns) : null;
      if (isMatching && matchingEval) {
        earned = matchingEval.earnedPoints;
        isCorrect = matchingEval.isFullyCorrect || matchingEval.isPartiallyCorrect;
      } else if (isSituation && ev) {
        earned = typeof ev.teacher_override_score === 'number' ? ev.teacher_override_score : ev.score;
        isCorrect = earned > 0;
      } else if (isOpen) {
        isCorrect = compareMathAnswers(studentAns, q.correct_answer || '');
        earned = isCorrect ? qPoints : 0;
      } else {
        isCorrect = !!studentAns && studentAns.toUpperCase() === (q.correct_answer || '').trim().toUpperCase();
        earned = isCorrect ? qPoints : 0;
      }
      const isBlank = isMatching && matchingEval ? matchingEval.isBlank : !studentAns;
      let status: 'correct' | 'wrong' | 'blank' = isBlank ? 'blank' : isCorrect ? 'correct' : 'wrong';
      let points = qPoints;
      if (detail && !(isSituation && ev)) {
        status = detail.status;
        earned = detail.earned;
        points = detail.points || qPoints;
      }
      return { q, idx, studentAns, isSituation, isMatching, qPoints: points, earned, status };
    });
    // Variant hərfinin yanında mətnini də göstər
    const optionLabel = (q: any, letter: string) => {
      const opt = Array.isArray(q.options) ? q.options.find((o: any) => String(o.id).toUpperCase() === String(letter).toUpperCase()) : null;
      const txt = opt?.text ? String(opt.text).replace(/^[A-E]\)\s*/i, '').trim() : '';
      return txt ? `${letter}) ${txt}` : letter;
    };
    const visibleRows = reviewFilter === 'all' ? reviewRows : reviewRows.filter((r) => r.status === reviewFilter);
    const gradeLabel = finalPercentage >= 80 ? 'Əla' : finalPercentage >= 60 ? 'Yaxşı' : finalPercentage >= 40 ? 'Kafi' : 'Zəif';
    const gradeTone = finalPercentage >= 60 ? 'text-emerald-600 dark:text-emerald-400' : finalPercentage >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400';
    const RING_R = 52;
    const RING_C = 2 * Math.PI * RING_R;
    const CARD = 'bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] rounded-[24px]';
    const STATUS_DOT: Record<string, string> = {
      correct: 'bg-emerald-500 text-white',
      wrong: 'bg-rose-500 text-white',
      blank: 'bg-[#F3F7FD] dark:bg-white/10 text-slate-500 dark:text-slate-300',
    };
    const STATUS_TEXT: Record<string, string> = { correct: 'Düzgün', wrong: 'Səhv', blank: 'Boş' };
    const subjectMap = new Map<string, { subject: string; total: number; correct: number; incorrect: number; blank: number; score: number; percentage: number }>();
    reviewRows.forEach((r) => {
      const key = r.q.subject || test?.subject || 'Ümumi';
      const row = subjectMap.get(key) || { subject: key, total: 0, correct: 0, incorrect: 0, blank: 0, score: 0, percentage: 0 };
      row.total += 1;
      if (r.status === 'correct') row.correct += 1; else if (r.status === 'wrong') row.incorrect += 1; else row.blank += 1;
      row.score = Number((row.score + (r.earned || 0)).toFixed(2));
      subjectMap.set(key, row);
    });
    const subjectRows = [...subjectMap.values()].map((r) => ({ ...r, percentage: Math.round((r.correct / Math.max(1, r.total)) * 100) }));
    const barTone = (pct: number) => (pct >= 60 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-400' : 'bg-rose-500');
    const tabs: { id: 'overview' | 'ranking' | 'questions'; label: string }[] = [
      { id: 'overview', label: 'İcmal' },
      { id: 'questions', label: 'Cavabların yoxlanışı' },
      { id: 'ranking', label: 'Reytinq' },
    ];

    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-[#F3F7FD] dark:bg-[#0D1526]">
        <header className="sticky top-0 z-30 no-print bg-white dark:bg-[#111B2E] border-b border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)]">
          <div className="max-w-4xl mx-auto h-16 px-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nəticə</p>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white truncate">{test?.title || 'İmtahan'}</h2>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => window.print()} title="Çap et" aria-label="Çap et"
                className="w-9 h-9 rounded-full grid place-items-center text-slate-500 hover:text-slate-800 hover:bg-[#F3F7FD] dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-[background-color,color] cursor-pointer">
                <Printer className="w-4 h-4" />
              </button>
              <button type="button" onClick={handleRetakeExam} title="Yenidən cəhd et" aria-label="Yenidən cəhd et"
                className="w-9 h-9 rounded-full grid place-items-center text-slate-500 hover:text-slate-800 hover:bg-[#F3F7FD] dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-[background-color,color] cursor-pointer">
                <RotateCcw className="w-4 h-4" />
              </button>
              <button type="button" onClick={handleExitToHome}
                className="h-9 px-4 rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-sm font-bold inline-flex items-center gap-1.5 active:scale-[.975] transition-[background-color,transform] cursor-pointer">
                <Home className="w-4 h-4" />
                Ana səhifə
              </button>
            </div>
          </div>
        </header>

        <div className="max-w-4xl mx-auto px-4 py-6 flex flex-col gap-4">
          <nav aria-label="Nəticə bölmələri" className="no-print inline-flex self-start p-1 rounded-full bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)]">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setResultActiveTab(t.id)}
                aria-current={resultActiveTab === t.id ? 'page' : undefined}
                className={`h-9 px-4 rounded-full text-[13px] font-semibold transition-[background-color,color] cursor-pointer ${resultActiveTab === t.id
                  ? 'bg-[#1677FF] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#F3F7FD] dark:hover:bg-white/10'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {resultActiveTab === 'overview' && (
            <div id="printable-exam-report" className="print-clean-area flex flex-col gap-4">
              {/* Əsas nəticə */}
              <section className={`${CARD} p-6 sm:p-8`}>
                <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                  <div className="relative w-[132px] h-[132px] shrink-0 self-center sm:self-auto">
                    <svg width="132" height="132" viewBox="0 0 132 132" className="-rotate-90" aria-hidden="true">
                      <circle cx="66" cy="66" r={RING_R} fill="none" strokeWidth="12" className="stroke-[#EAF3FF] dark:stroke-white/10" />
                      <circle cx="66" cy="66" r={RING_R} fill="none" strokeWidth="12" strokeLinecap="round"
                        className="stroke-[#1677FF] dark:stroke-[#60A9FF]"
                        strokeDasharray={RING_C} strokeDashoffset={RING_C - (RING_C * Math.min(100, finalPercentage)) / 100} />
                    </svg>
                    <div className="absolute inset-0 grid place-items-center text-center">
                      <div>
                        <p className="text-[26px] leading-none font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">{Math.round(finalPercentage)}%</p>
                        <p className={`mt-1 text-xs font-bold ${gradeTone}`}>{gradeLabel}</p>
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{studentName} {studentSurname}</h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {[selectedSchool, selectedGrade, className, utisCode ? `UTİS ${utisCode}` : ''].filter(Boolean).join(' · ')}
                    </p>
                    <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { k: 'Düzgün', v: correctCount, tone: 'text-emerald-600 dark:text-emerald-400' },
                        { k: 'Səhv', v: incorrectCount, tone: 'text-rose-600 dark:text-rose-400' },
                        { k: 'Boş', v: blankCount, tone: 'text-slate-700 dark:text-slate-200' },
                        { k: 'Bal', v: `${totalEarnedScore} / ${maxScore}`, tone: 'text-[#1677FF] dark:text-[#60A9FF]' },
                      ].map((m) => (
                        <div key={m.k} className="rounded-2xl bg-[#F3F7FD] dark:bg-white/5 px-4 py-3">
                          <dt className="text-xs text-slate-500 dark:text-slate-400">{m.k}</dt>
                          <dd className={`text-xl font-bold tabular-nums ${m.tone}`}>{m.v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
                <p className="mt-5 text-xs text-slate-400">
                  Faiz: {correctCount} düzgün / {totalQuestions} sual × 100. Nəticə yadda saxlanıldı.
                </p>
              </section>

              {/* Fənlər üzrə hesabat */}
              <section className={`${CARD} p-6`}>
                <div className="flex items-baseline justify-between gap-3 mb-4">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Fənlər üzrə hesabat</h3>
                  <span className="text-xs text-slate-400">{subjectRows.length} fənn</span>
                </div>
                <ul className="flex flex-col gap-4">
                  {subjectRows.map((sub) => (
                    <li key={sub.subject}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">{sub.subject || 'Ümumi'}</span>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums">{sub.percentage}%</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-[#EAF3FF] dark:bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={sub.percentage} aria-valuemin={0} aria-valuemax={100} aria-label={sub.subject}>
                        <div className={`h-full rounded-full ${barTone(sub.percentage)}`} style={{ width: `${Math.min(100, Math.max(0, sub.percentage))}%` }} />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {sub.total} sual · {sub.correct} düzgün · {sub.incorrect} səhv · {sub.blank} boş · {sub.score} bal
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Cavab xəritəsi */}
              <section className={`${CARD} p-6`}>
                <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Cavab xəritəsi</h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Düzgün</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" />Səhv</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#E6EFFA] dark:bg-white/20" />Boş</span>
                  </div>
                </div>
                <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
                  {reviewRows.map((r) => (
                    <button
                      key={r.q.id || r.idx}
                      type="button"
                      onClick={() => { setReviewFilter('all'); setResultActiveTab('questions'); window.setTimeout(() => document.getElementById(`rv-${r.idx}`)?.scrollIntoView({ block: 'center' }), 50); }}
                      title={`Sual ${r.idx + 1}: ${STATUS_TEXT[r.status]}`}
                      className={`h-9 rounded-xl text-[13px] font-semibold tabular-nums cursor-pointer transition-[opacity] hover:opacity-80 ${STATUS_DOT[r.status]}`}
                    >
                      {r.idx + 1}
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {resultActiveTab === 'questions' && (
            <section className="flex flex-col gap-3">
              <div className="no-print flex flex-wrap gap-1.5">
                {([
                  ['all', `Hamısı ${reviewRows.length}`],
                  ['correct', `Düzgün ${reviewRows.filter((r) => r.status === 'correct').length}`],
                  ['wrong', `Səhv ${reviewRows.filter((r) => r.status === 'wrong').length}`],
                  ['blank', `Boş ${reviewRows.filter((r) => r.status === 'blank').length}`],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setReviewFilter(id)}
                    aria-pressed={reviewFilter === id}
                    className={`h-9 px-4 rounded-full text-[13px] font-semibold border transition-[background-color,color,border-color] cursor-pointer ${reviewFilter === id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                      : 'bg-white dark:bg-[#111B2E] text-slate-600 dark:text-slate-300 border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] hover:border-[#1677FF]/50'
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {visibleRows.length === 0 && (
                <p className={`${CARD} p-6 text-sm text-slate-500 dark:text-slate-400`}>Bu bölmədə sual yoxdur.</p>
              )}

              {visibleRows.map(({ q, idx, studentAns, isSituation, isMatching, qPoints, earned, status }) => (
                <article id={`rv-${idx}`} key={q.id || idx} className={`${CARD} p-5 sm:p-6`}>
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-500 dark:text-slate-400">
                      <span className={`w-7 h-7 rounded-full grid place-items-center text-xs font-bold ${STATUS_DOT[status]}`}>{idx + 1}</span>
                      <span className={status === 'correct' ? 'text-emerald-600 dark:text-emerald-400' : status === 'wrong' ? 'text-rose-600 dark:text-rose-400' : ''}>{STATUS_TEXT[status]}</span>
                      {q.subject && <span>· {q.subject}</span>}
                    </span>
                    <span className="font-semibold text-slate-500 dark:text-slate-400 tabular-nums">{earned} / {qPoints} bal</span>
                  </div>

                  <div className="mt-3 text-[15px] font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    <MathRenderer content={cleanQuestionTextForDisplay(q.question_text || `Sual ${idx + 1}`)} />
                  </div>

                  <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div className={`rounded-2xl px-4 py-3 ${status === 'correct' ? 'bg-emerald-50 dark:bg-emerald-500/10' : status === 'wrong' ? 'bg-rose-50 dark:bg-rose-500/10' : 'bg-[#F3F7FD] dark:bg-white/5'}`}>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Sənin cavabın</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white overflow-x-auto">
                        {status === 'blank'
                          ? <span className="text-slate-400 font-normal">Cavab verilməyib</span>
                          : isMatching ? formatMatchingSummary(q, studentAns, false) : <MathRenderer content={optionLabel(q, studentAns)} />}
                      </dd>
                    </div>
                    <div className="rounded-2xl px-4 py-3 bg-[#F3F7FD] dark:bg-white/5">
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Düzgün cavab</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white overflow-x-auto">
                        {isMatching
                          ? formatMatchingSummary(q, '', true)
                          : isSituation
                            ? (q.situation_model_answer || 'Meyar üzrə qiymətləndirilir')
                            : (q.correct_answer ? <MathRenderer content={optionLabel(q, q.correct_answer)} /> : '—')}
                      </dd>
                    </div>
                  </dl>

                  {(q.explanation || q.video_url) && (
                    <div className="mt-3 pt-3 border-t border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] text-sm text-slate-600 dark:text-slate-300 space-y-2">
                      {q.explanation && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">İzah</p>
                          <MathRenderer content={q.explanation} />
                        </div>
                      )}
                      {q.video_url && (
                        q.video_url.startsWith('data:video') || /\.(mp4|webm|mov)(\?|$)/i.test(q.video_url) || q.video_url.startsWith('/uploads/') ? (
                          <video src={q.video_url} controls className="w-full max-h-56 rounded-2xl bg-black" />
                        ) : q.video_url.startsWith('http') ? (
                          <a href={q.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center h-9 px-4 rounded-full bg-[#EAF3FF] dark:bg-white/10 text-[#1677FF] dark:text-[#60A9FF] text-[13px] font-semibold">
                            Video izaha bax
                          </a>
                        ) : null
                      )}
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}

          {resultActiveTab === 'ranking' && (() => {
            const total = leaderboard.length;
            const me = leaderboard.find((e) => e.isCurrentUser);
            const beat = me && total > 1 ? Math.round(((total - me.rank) / (total - 1)) * 100) : null;
            const AVATAR_TONES = [
              'bg-[#EAF3FF] text-[#1677FF] dark:bg-[#1677FF]/20 dark:text-[#60A9FF]',
              'bg-[#F2EEFF] text-[#7C5CFC] dark:bg-violet-500/20 dark:text-violet-300',
              'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/20 dark:text-emerald-300',
              'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/20 dark:text-amber-300',
              'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/20 dark:text-rose-300',
            ];
            const toneOf = (k: string) => {
              let h = 0;
              for (const ch of k || '-') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
              return AVATAR_TONES[h % AVATAR_TONES.length];
            };
            const initialsOf = (e: any) => `${(e.student_name || '?')[0] || ''}${(e.student_surname || '')[0] || ''}`.toUpperCase();
            const PODIUM = [
              { pos: 1, step: 'h-20', num: 'text-3xl', ring: 'ring-[#CBD5E1]', avatar: 'w-14 h-14 text-base',
                bg: 'bg-gradient-to-b from-[#E2E8F0] to-[#F1F5F9] dark:from-white/15 dark:to-white/5', numTone: 'text-slate-500 dark:text-slate-300', label: '2-ci yer' },
              { pos: 0, step: 'h-28', num: 'text-4xl', ring: 'ring-[#FBBF24]', avatar: 'w-[72px] h-[72px] text-lg',
                bg: 'bg-gradient-to-b from-[#FFE7A3] to-[#FFF7DF] dark:from-amber-400/30 dark:to-amber-400/5', numTone: 'text-amber-600 dark:text-amber-300', label: '1-ci yer' },
              { pos: 2, step: 'h-14', num: 'text-2xl', ring: 'ring-[#FDBA74]', avatar: 'w-14 h-14 text-base',
                bg: 'bg-gradient-to-b from-[#FFD9BC] to-[#FFF2E8] dark:from-orange-400/25 dark:to-orange-400/5', numTone: 'text-orange-600 dark:text-orange-300', label: '3-cü yer' },
            ];
            return (
              <section className={`${CARD} overflow-hidden`}>
                {/* Başlıq */}
                <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-2xl bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300 grid place-items-center">
                      <Trophy className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">Reytinq</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{total} iştirakçı</p>
                    </div>
                  </div>
                  {me && (
                    <div className="flex items-center gap-3 h-12 pl-4 pr-2 rounded-full bg-[#EAF3FF] dark:bg-[#1677FF]/15">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {beat ? <>İştirakçıların <b className="text-slate-900 dark:text-white tabular-nums">{beat}%</b>-ni qabaqladın</> : 'Sənin yerin'}
                      </span>
                      <span className="h-9 min-w-9 px-3 rounded-full bg-[#1677FF] dark:bg-[#60A9FF] text-white dark:text-[#0D1526] text-sm font-extrabold tabular-nums grid place-items-center">
                        #{me.rank}
                      </span>
                    </div>
                  )}
                </div>

                {leaderboardLoading ? (
                  <p className="px-6 pb-6 text-sm text-slate-400">Yüklənir…</p>
                ) : total === 0 ? (
                  <p className="px-6 pb-6 text-sm text-slate-400">Hələ başqa iştirakçı yoxdur.</p>
                ) : (
                  <>
                    {/* Podium */}
                    <div className="px-4 sm:px-10 pt-2 grid grid-cols-3 gap-2 sm:gap-4 items-end">
                      {PODIUM.map((m) => {
                        const e = leaderboard[m.pos];
                        if (!e) return <div key={m.pos} />;
                        return (
                          <div key={e.id || m.pos} className="flex flex-col items-center text-center min-w-0">
                            <div className="relative">
                              {m.pos === 0 && (
                                <Crown className="absolute -top-6 left-1/2 -translate-x-1/2 w-6 h-6 text-amber-400 fill-amber-300" aria-hidden />
                              )}
                              <div className={`${m.avatar} rounded-full ring-4 ${m.ring} ring-offset-2 ring-offset-white dark:ring-offset-[#111B2E] grid place-items-center font-extrabold ${toneOf(e.student_name + e.student_surname)}`}>
                                {initialsOf(e)}
                              </div>
                              {e.isCurrentUser && (
                                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-5 px-2 rounded-full bg-[#1677FF] text-white text-[10px] font-bold grid place-items-center">sən</span>
                              )}
                            </div>
                            <p className="mt-3 w-full text-[13px] sm:text-sm font-bold text-slate-900 dark:text-white truncate" title={`${e.student_name} ${e.student_surname}`}>
                              {e.student_name} {e.student_surname}
                            </p>
                            <p className="w-full text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:block" title={e.school_name}>{e.school_name || '—'}</p>
                            <span className="mt-2 h-7 px-3 rounded-full bg-white dark:bg-white/10 border border-[#E6EFFA] dark:border-white/10 text-sm font-extrabold tabular-nums text-slate-900 dark:text-white inline-flex items-center">
                              {e.percentage}%
                            </span>
                            <div className={`mt-3 w-full ${m.step} rounded-t-2xl ${m.bg} flex flex-col items-center justify-start pt-2`} aria-label={m.label}>
                              <span className={`${m.num} font-black leading-none ${m.numTone}`}>{m.pos + 1}</span>
                              <span className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">{e.score} bal</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Qalan iştirakçılar */}
                    {total > 3 && (
                      <ol className="border-t border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] p-2 sm:p-3 space-y-1">
                        {leaderboard.slice(3).map((entry) => (
                          <li
                            key={entry.id || entry.rank}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl ${entry.isCurrentUser ? 'bg-[#EAF3FF] dark:bg-[#1677FF]/10 ring-1 ring-[#1677FF]/30' : 'hover:bg-[#F3F7FD] dark:hover:bg-white/5'} transition-[background-color]`}
                          >
                            <span className="w-7 h-7 rounded-full bg-[#F3F7FD] dark:bg-white/5 text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400 grid place-items-center shrink-0">{entry.rank}</span>
                            <span className={`w-9 h-9 rounded-full grid place-items-center text-xs font-extrabold shrink-0 ${toneOf(entry.student_name + entry.student_surname)}`}>{initialsOf(entry)}</span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {entry.student_name} {entry.student_surname}
                                {entry.isCurrentUser && <span className="ml-2 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF]">sən</span>}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{entry.school_name || '—'}</p>
                            </div>
                            <div className="hidden sm:flex flex-col items-end gap-1 w-32 shrink-0">
                              <div className="w-full h-1.5 rounded-full bg-[#E6EFFA] dark:bg-white/10 overflow-hidden">
                                <div className="h-full rounded-full bg-[#1677FF] dark:bg-[#60A9FF]" style={{ width: `${Math.min(100, Math.max(0, entry.percentage))}%` }} />
                              </div>
                              <span className="text-[11px] tabular-nums text-slate-400" title="Düzgün / Səhv / Boş">
                                {entry.correct_count} D · {entry.incorrect_count} S · {entry.blank_count} B
                              </span>
                            </div>
                            <div className="w-16 text-right shrink-0">
                              <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{entry.percentage}%</p>
                              <p className="text-[11px] tabular-nums text-slate-400">{entry.score} bal</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </>
                )}
              </section>
            );
          })()}
        </div>
      </div>
    );
  }

  // 3. Exam In-Progress Screen
  const answeredCount = Object.keys(answers).filter(k => answers[k] && answers[k].trim() !== '').length;

  return (
    <div className="fixed inset-0 h-screen w-screen max-h-screen max-w-screen overflow-hidden bg-[#F3F7FD] dark:bg-[#0D1526] flex flex-col select-none z-50">
      {/* Bilgin kamera nəzarəti: yalnız imtahan gedərkən */}
      {isExamStarted && !examResult && <ExamProctor />}
      {/* Top Header Bar */}
      <header className="h-16 shrink-0 bg-white dark:bg-[#111B2E] border-b border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] z-30 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold text-[15px] text-slate-900 dark:text-white truncate">
            {test?.title || 'Sınaq imtahanı'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {studentName} {studentSurname}{className ? ` · ${className}` : ''}
            {!isOnline && (
              <span className="ml-2 inline-flex items-center gap-1 text-amber-600 font-semibold" title="Cavablar cihazda saxlanılır">
                <WifiOff className="w-3 h-3" /> Oflayn
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${timeLeftSeconds < 300
              ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300'
              : 'bg-[#F3F7FD] text-slate-700 dark:bg-white/5 dark:text-slate-200'
              }`}
            aria-label="Qalan vaxt"
          >
            <Clock className="w-4 h-4" />
            {formatTime(timeLeftSeconds)}
          </div>

          <button
            type="button"
            onClick={() => {
              document.body.style.overflow = '';
              document.documentElement.style.overflow = '';
              if (onExit) {
                try { onExit(); } catch (e) {}
              } else {
                window.location.href = window.location.origin + window.location.pathname;
              }
            }}
            className="w-9 h-9 rounded-full grid place-items-center text-slate-500 hover:text-slate-800 hover:bg-[#F3F7FD] dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-[background-color,color] cursor-pointer"
            title="Ana səhifə"
            aria-label="Ana səhifə"
          >
            <Home className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowConfirmSubmit(true)}
            className="h-9 px-4 rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-sm font-bold inline-flex items-center gap-1.5 active:scale-[.975] transition-[background-color,transform] cursor-pointer"
          >
            Bitir
          </button>
        </div>
      </header>

      {/* Dinləmə (Listening) Audio Pleyeri - Bütün rejimdə (Həm OMR, həm İnteraktiv) şagird üçün görünən */}
      {hasAudio && (
        <div className="w-full bg-slate-100/90 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800 py-1 px-2.5 sm:px-4 shrink-0 z-20">
          <div className="max-w-4xl mx-auto">
            <ListeningAudioPlayer
              passageText={activePassageText}
              customAudioUrl={activeAudioUrl}
              language={(test as any)?.listening_language || 'ingilis_dili'}
              level={(test as any)?.listening_level || 'A2'}
              speed={(test as any)?.listening_speed || 1.0}
              maxPlays={(test as any)?.listening_play_limit ?? (test as any)?.listening_max_plays ?? 2}
              voiceGender={(test as any)?.listening_voice_gender || 'female'}
              questionRange={(test as any)?.listening_question_range || ''}
              storageKey={`listening_plays_${(test as any)?.id || 'test'}`}
            />
          </div>
        </div>
      )}

      {/* Main Body */}
      {isOmrMode ? (
        /* ==================================================================== */
        /* OMR TEST MODE: Left PDF Document Viewer, Right OMR Optical Bubbles   */
        /* (Hər iki hissə tam müstəqil olaraq sürüşdürülür - Tələb 9)          */
        /* ==================================================================== */
        <main className="flex-1 min-h-0 w-full flex flex-col lg:flex-row overflow-hidden">
          {/* Left Column: PDF Viewer */}
          <div className="flex-1 min-w-0 flex flex-col h-1/2 lg:h-full overflow-hidden min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-950">
            {/* Document Toolbar */}
            <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                  {docType === 'docx' ? 'Sınaq Sənədi (Word)' : 'Sınaq Sənədi (PDF)'}
                </span>
              </div>

              {docType === 'pdf' && pdfDoc && (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-100 dark:border-indigo-800 rounded-lg text-[11px] font-bold text-indigo-800 dark:text-indigo-300">
                    <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Davamlı Baxış (Cəmi {totalPages} Səhifə)</span>
                  </div>

                  <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

                  <button
                    onClick={() => setScale(s => Math.max(0.7, s - 0.15))}
                    className="p-1 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="Uzaqlaşdır"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono w-9 text-center font-bold">
                    {Math.round(scale * 100)}%
                  </span>
                  <button
                    onClick={() => setScale(s => Math.min(2.0, s + 0.15))}
                    className="p-1 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="Yaxınlaşdır"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Canvas / Word Viewer Container (Müstəqil Təkərlə Aşağı-Yuxarı Sürüşdürmə) */}
            <div
              id="pdf-scroll-pane"
              onWheel={(e) => e.stopPropagation()}
              className="flex-1 min-h-0 w-full overflow-y-auto overscroll-contain independent-scroll p-4 flex flex-col items-center"
              style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
            >
              {pdfLoading ? (
                <div className="m-auto text-center text-xs text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-500" />
                  Sənəd yüklənir...
                </div>
              ) : docType === 'docx' && wordHtml ? (
                <div className="bg-white dark:bg-slate-900 shadow-xl rounded-xl p-8 sm:p-10 max-w-3xl w-full border border-slate-200 dark:border-slate-800 font-serif leading-relaxed text-slate-800 dark:text-slate-200 prose prose-slate">
                  <div dangerouslySetInnerHTML={{ __html: wordHtml }} />
                </div>
              ) : pdfDoc ? (
                <div className="flex flex-col items-center w-full max-w-full pb-8">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                    <ContinuousPdfPageItem
                      key={pNum}
                      pdfDoc={pdfDoc}
                      pageNum={pNum}
                      scale={scale}
                    />
                  ))}
                </div>
              ) : (
                <div className="m-auto text-center p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-sm">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-bold">Sənəd birbaşa göstərilmir</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Zəhmət olmasa sualları müəlliminizdən aldığınız kağız və ya elektron vərəq üzrə oxuyaraq sağ tərəfdəki OMR cavab kartını doldurun.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: OMR Optical Bubble Answer Sheet (Müstəqil Sürüşdürmə, Çox İncə və Tünd Çərçivə) */}
          <aside
            className="w-full lg:w-[530px] xl:w-[570px] 2xl:w-[610px] flex flex-col h-1/2 lg:h-full overflow-hidden border-l border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md shrink-0 min-h-0"
          >
            {/* OMR Header */}
            <div className="p-2 sm:p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300 animate-pulse"></span>
                  Optik Cavab Kartı
                </h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cavablandırılıb: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{answeredCount} / {questions.length}</strong>
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-semibold">Qalan Boş</span>
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                  {questions.length - answeredCount} sual
                </span>
              </div>
            </div>

            {/* Question Rows List: Müstəqil Scroll Konteyneri */}
            <div
              id="omr-scroll-pane"
              onWheel={(e) => e.stopPropagation()}
              className="flex-1 min-h-0 w-full overflow-y-auto overscroll-contain independent-scroll p-2 scrollbar-thin"
              style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
            >
              {questions.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Suallar yüklənir...
                </div>
              ) : (
                (() => {
                  const closedQuestions = questions.filter(
                    q => q.question_type !== 'situation' && !isOpenQuestion(q)
                  );
                  const openQuestions = questions.filter(isOpenQuestion);
                  const situationQuestions = questions.filter(
                    q => q.question_type === 'situation'
                  );

                  const numCols = 3;
                  const perCol = Math.ceil(closedQuestions.length / numCols);
                  const columnSlices = Array.from({ length: numCols }, (_, colIdx) =>
                    closedQuestions.slice(colIdx * perCol, (colIdx + 1) * perCol)
                  );

                  return (
                    <div className="flex flex-col gap-3">
                      {/* 1. QAPALI OMR SUALLARI (DƏQİQ 3 SÜTUN, KƏSİK İP CIZGİSİ / DASHED BORDER) */}
                      {closedQuestions.length > 0 && (
                        <div className="flex flex-col gap-1.5 p-2.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/80 border-2 border-dashed border-red-500/70 dark:border-red-500/80 shadow-2xs">
                          <div className="flex items-center justify-between px-1 mb-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-red-950 dark:text-rose-300">
                              Qapalı Suallar (1 - {closedQuestions.length})
                            </span>
                            <span className="text-[9px] text-red-900 dark:text-rose-400 font-bold">
                              3 Sütunlu Standart A-E
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 items-stretch">
                            {columnSlices.map((colQuestions, colIdx) => (
                              <div key={colIdx} className="omr-column-card bg-white dark:bg-slate-900 border-[1.5px] border-dashed border-red-600 dark:border-red-500 rounded-xl shadow-2xs">
                                <div className="flex flex-col gap-0.5">
                                  {colQuestions.map((q, idxInCol) => {
                                    const originalIndex = questions.findIndex(orig => orig.id === q.id);
                                    const qNum = originalIndex >= 0 ? originalIndex + 1 : (colIdx * perCol + idxInCol + 1);
                                    const currentSelection = answers[q.id] || '';

                                    return (
                                      <div
                                        key={q.id || qNum}
                                        className={`px-1.5 sm:px-2 py-0.5 rounded-md border flex items-center justify-between gap-1.5 transition-colors relative ${currentSelection
                                          ? 'bg-emerald-50/70 border-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-700'
                                          : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                                          }`}
                                      >
                                        {/* Sual nömrəsi: Həmişə sabit mövqedə, z-index 10, variant seçildikdə heç vaxt itmir */}
                                        <div className="flex items-center shrink-0 w-6 min-w-[24px] text-left select-none relative z-10">
                                          <span className="font-mono font-bold text-[10.5px] text-slate-900 dark:text-slate-100">
                                            {qNum < 10 ? `0${qNum}` : qNum}.
                                          </span>
                                        </div>

                                        {/* A, B, C, D, E Circular Buttons: Sabit 19px dairə, transform: none */}
                                        <div className="omr-bubble-row shrink-0 flex items-center gap-[2.5px] relative z-10" role="radiogroup">
                                          {['A', 'B', 'C', 'D', 'E'].map((letter) => {
                                            const isSelected = currentSelection === letter;
                                            return (
                                              <button
                                                key={letter}
                                                type="button"
                                                onClick={() => handleSelectAnswer(q.id, isSelected ? '' : letter)}
                                                className={`omr-bubble-btn ${isSelected ? 'omr-selected' : ''}`}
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

                      {/* 2. AÇIQ SUALLAR (RƏQƏMLİ) - İNCƏ TÜND QIRMIZI ÇƏRÇİVƏ */}
                      {openQuestions.length > 0 && (
                        <div className="flex flex-col gap-1.5 p-2.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/80 border border-red-950/80 dark:border-red-700/80 shadow-2xs dark:shadow-[0_0_10px_rgba(185,28,28,0.22)]">
                          <div className="flex items-center justify-between px-1 mb-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-red-950 dark:text-rose-300">
                              Açıq Cavablı Suallar ({openQuestions.length})
                            </span>
                            <span className="text-[9px] text-red-900 dark:text-rose-400 font-bold">
                              6-Sütunlu Standart Rəqəm Matrisi
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {openQuestions.map((q) => {
                              const originalIndex = questions.findIndex(orig => orig.id === q.id);
                              const qNum = originalIndex >= 0 ? originalIndex + 1 : 1;
                              const currentSelection = answers[q.id] || '';
                              const currentCols = parseStringToColumns(currentSelection);

                              return (
                                <div
                                  key={q.id || qNum}
                                  className="w-full bg-white dark:bg-slate-900 border border-red-800 dark:border-red-600 shadow-2xs rounded-xl p-2.5 flex flex-col gap-1.5"
                                >
                                  <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800 text-[10px]">
                                    <div className="flex items-center gap-1.5">
                                      <span className="w-6 min-w-[24px] font-mono font-black text-[12px] text-slate-900 dark:text-slate-100 shrink-0 select-none">
                                        {qNum < 10 ? '0' + qNum : qNum}.
                                      </span>
                                      <span className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-extrabold px-1.5 py-0.2 rounded text-[8.5px]">
                                        Açıq Sual
                                      </span>
                                    </div>
                                    {currentSelection && (
                                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-800 px-1 py-0.2 rounded text-[9px]">
                                        {currentSelection}
                                      </span>
                                    )}
                                  </div>

                                  {/* 6 Sütun x 12 Sətir Grid */}
                                  <div className="flex justify-center pt-0.5">
                                    <div className="omr-numeric-grid">
                                      {[0, 1, 2, 3, 4, 5].map((cIdx) => {
                                        const colVal = currentCols[cIdx] || '';
                                        return (
                                          <div key={cIdx} className="omr-numeric-col">
                                            <input
                                              type="text"
                                              maxLength={1}
                                              value={colVal}
                                              onChange={(e) => {
                                                let val = e.target.value.slice(-1);
                                                if (val === '.') val = ',';
                                                if (val !== '' && !DIGIT_ROWS.includes(val)) return;
                                                const newCols = [...currentCols];
                                                newCols[cIdx] = val;
                                                handleSelectAnswer(q.id, newCols.join(''));
                                              }}
                                              className="omr-numeric-box"
                                            />
                                            {DIGIT_ROWS.map((ch) => {
                                              const isSelected = colVal === ch;
                                              return (
                                                <button
                                                  key={ch}
                                                  type="button"
                                                  onClick={() => {
                                                    const newCols = [...currentCols];
                                                    newCols[cIdx] = newCols[cIdx] === ch ? '' : ch;
                                                    handleSelectAnswer(q.id, newCols.join(''));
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
                      {situationQuestions.length > 0 && (
                        <div className="pt-2 border-t border-amber-200 flex flex-col gap-2">
                          <span className="text-[10px] font-extrabold text-amber-900 block mb-0.5 uppercase tracking-wider">
                            Situasiya Sualları ({situationQuestions.length})
                          </span>
                          {situationQuestions.map((q) => {
                            const originalIndex = questions.findIndex(orig => orig.id === q.id);
                            const qNum = originalIndex >= 0 ? originalIndex + 1 : 1;
                            const currentSelection = answers[q.id] || '';

                            return (
                              <div
                                key={q.id || qNum}
                                className="bg-amber-50/70 border-2 border-amber-300 rounded-xl p-2.5 flex flex-col gap-1.5 shadow-2xs"
                              >
                                <div className="flex items-center justify-between pb-1 border-b border-amber-200 text-[10px]">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-bold text-slate-800 shrink-0 min-w-[28px]">
                                      {qNum < 10 ? '0' + qNum : qNum}.
                                    </span>
                                    <span className="bg-amber-100 text-amber-900 border border-amber-200 font-extrabold px-1.5 py-0.2 rounded text-[8.5px] flex items-center gap-0.5">
                                      <Layers className="w-2.5 h-2.5 text-amber-700" />
                                      Situasiya
                                    </span>
                                  </div>
                                  <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1 py-0.2 rounded">
                                    {q.situation_grading_mode === 'dim_tiered' ? 'DİM Modeli' : '10 Açar Söz'} • {q.points || 6} bal
                                  </span>
                                </div>

                                {q.situation_text && (
                                  <div className="text-[9.5px] text-slate-700 leading-relaxed bg-white/90 p-1.5 rounded-md border border-amber-100 font-sans line-clamp-3">
                                    <strong>Situasiya:</strong> <MathRenderer content={q.situation_text} />
                                  </div>
                                )}

                                {q.question_text && (
                                  <div className="text-[9.5px] text-slate-900 font-bold px-0.5">
                                    <MathRenderer content={cleanQuestionTextForDisplay(q.question_text)} />
                                  </div>
                                )}

                                <div className="flex flex-col gap-1 pt-1 border-t border-amber-200/60">
                                  <label className="text-[9px] font-bold text-slate-600">
                                    Şagirdin Yazılı Cavabı:
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={currentSelection}
                                    onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                                    placeholder="Yazılı cavabınızı bura daxil edin..."
                                    className="w-full px-2 py-1 text-[10px] bg-white border border-amber-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-800 resize-none font-sans"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>

            {/* Bottom Actions */}
            <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50 shrink-0 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-medium">
                {questions.length - answeredCount > 0 ? (
                  <span className="text-amber-600 font-bold">
                    {questions.length - answeredCount} sual boş qalıb
                  </span>
                ) : (
                  <span className="text-emerald-600 font-bold">
                    Bütün suallar cavablandırıldı
                  </span>
                )}
              </span>

              <button
                onClick={() => setShowConfirmSubmit(true)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                İmtahanı Bitir
              </button>
            </div>
          </aside>
        </main>
      ) : (
        /* ==================================================================== */
        /* INTERACTIVE TEST MODE: 1. SOL ƏSAS SUAL SAHƏSİ + SAĞ 6-SÜTUNLU PANEL */
        /* ==================================================================== */
        <main className="flex-1 min-h-0 w-full overflow-hidden flex flex-col lg:flex-row bg-[#F3F7FD] dark:bg-[#0D1526]">
          {/* ================================================================= */}
          {/* 1. SOL / MƏRKƏZ: ƏSAS SUAL SAHƏSİ                                 */}
          {/* ================================================================= */}
          <div className="flex-1 min-w-0 flex flex-col justify-between overflow-y-auto overscroll-contain scrollbar-thin">
            <div className="max-w-4xl w-full mx-auto p-3 sm:p-6 lg:p-7 flex flex-col gap-4 sm:gap-5 flex-1">
              {/* Question Card */}
              {questions.length === 0 ? (
                <div className="bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] rounded-[24px] p-8 text-center text-slate-500 dark:text-slate-400">
                  Bu testdə suallar hazırlanır.
                </div>
              ) : questions[currentIndex] ? (
                (() => {
                  const currentQ = questions[currentIndex];
                  return (
                    <div className="bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] rounded-[24px] p-5 sm:p-8 flex flex-col gap-5 text-slate-900 dark:text-white">
                      {/* Question Header & Points */}
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-slate-500 dark:text-slate-400">
                          <span className="text-[#1677FF] dark:text-[#60A9FF] font-bold">Sual {currentIndex + 1}</span>
                          <span className="text-slate-400"> / {questions.length}</span>
                          {currentQ.subject && <span> · {currentQ.subject}</span>}
                        </span>
                        <span className="font-semibold text-slate-500 dark:text-slate-400">{currentQ.points} bal</span>
                      </div>

                      {/* Situation Text / Scenario Passage if present */}
                      {currentQ.situation_text && (
                        <div className="px-5 py-4 bg-[#F3F7FD] dark:bg-white/5 rounded-2xl">
                          <p className="mb-1.5 text-[13px] font-semibold text-slate-500 dark:text-slate-400">Situasiya</p>
                          <div className="text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed">
                            <MathRenderer content={currentQ.situation_text} />
                          </div>
                        </div>
                      )}

                      {/* Vertically compact, horizontally wide question text */}
                      <div className="text-[17px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                        <MathRenderer content={cleanQuestionTextForDisplay(currentQ.question_text || `Sual №${currentIndex + 1}`)} />
                      </div>

                      {/* Attached Image if present - 1 kliklə böyütmə və 1 kliklə əvvəlki ölçüyə qaytarma */}
                      {currentQ.image_url && (
                        <div className="flex flex-col items-start w-full">
                          <div
                            onClick={() => setIsInlineImageZoomed(prev => !prev)}
                            className={`relative group max-w-full rounded-2xl border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] bg-white dark:bg-white/5 p-2 ${isInlineImageZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                            title={isInlineImageZoomed ? 'Əvvəlki ölçüyə qaytarmaq üçün klikləyin' : 'Şəkli 2-3 dəfə böyütmək üçün klikləyin'}
                          >
                            <img
                              src={currentQ.image_url}
                              alt="Sual Şəkli"
                              className={`${isInlineImageZoomed ? 'max-h-[420px] max-w-2xl' : 'max-h-64 max-w-md'} w-auto rounded-xl object-contain`}
                            />
                            <span className="absolute bottom-3.5 right-3.5 w-8 h-8 rounded-full grid place-items-center bg-white/90 dark:bg-[#111B2E]/90 text-slate-600 dark:text-slate-200 shadow-sm opacity-80 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                              {isInlineImageZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Attached MP4 Video for Interactive Test if present */}
                      {currentQ.video_url && (
                        <div>
                          <div className="rounded-2xl overflow-hidden bg-black flex justify-center">
                            <video
                              src={currentQ.video_url}
                              controls
                              playsInline
                              preload="metadata"
                              className="max-h-80 w-full object-contain"
                            />
                          </div>
                        </div>
                      )}

                      {/* Embedded Graph if present */}
                      {currentQ.graph_data?.imageDataUrl && (
                        <div className="flex flex-col items-start">
                          <div
                            onClick={() => setZoomedImage(zoomedImage === currentQ.graph_data?.imageDataUrl ? null : (currentQ.graph_data?.imageDataUrl || null))}
                            className="relative group cursor-zoom-in p-2 bg-white dark:bg-white/5 rounded-2xl border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)]"
                            title="Böyütmək üçün klikləyin"
                          >
                            <img
                              src={currentQ.graph_data.imageDataUrl}
                              alt="Sual qrafiki"
                              className="max-h-64 rounded-xl object-contain"
                            />
                            <span className="absolute bottom-3.5 right-3.5 w-8 h-8 rounded-full grid place-items-center bg-white/90 dark:bg-[#111B2E]/90 text-slate-600 dark:text-slate-200 shadow-sm opacity-80 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                              <ZoomIn className="w-4 h-4" />
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Matching Interactive Board OR Situation Question Written Input */}
                      {currentQ.question_type === 'matching' ? (
                        <MatchingStudentWidget
                          question={currentQ}
                          value={answers[currentQ.id] || ''}
                          onChange={(nextJson) => handleSelectAnswer(currentQ.id, nextJson)}
                          shuffleSeed={sessionId || test?.id || 'student'}
                        />
                      ) : currentQ.question_type === 'situation' ? (
                        <div className="flex flex-col gap-2">
                          <label htmlFor="sit-answer" className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">Cavabın</label>
                          <textarea
                            id="sit-answer"
                            rows={6}
                            value={answers[currentQ.id] || ''}
                            onChange={(e) => handleSelectAnswer(currentQ.id, e.target.value)}
                            placeholder="Cavabını və izahını bura yaz"
                            className="w-full px-4 py-3 text-[15px] bg-white dark:bg-transparent border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] rounded-2xl focus:outline-none focus:border-[#1677FF] focus:ring-4 focus:ring-[#1677FF]/10 text-slate-800 dark:text-slate-100 leading-relaxed placeholder:text-slate-400 transition-[border-color,box-shadow]"
                          />
                        </div>
                      ) : isOpenQuestion(currentQ) ? (
                        /* Open-Ended / Numeric Input */
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <label htmlFor="open-answer" className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">Cavabın</label>
                            <button
                              type="button"
                              onClick={() => setShowStudentVisualMath(true)}
                              className="h-8 px-3 text-[13px] font-semibold rounded-full text-[#1677FF] dark:text-[#60A9FF] hover:bg-[#EAF3FF] dark:hover:bg-white/10 inline-flex items-center gap-1.5 cursor-pointer transition-[background-color]"
                            >
                              <Calculator className="w-4 h-4" />
                              Düstur yaz
                            </button>
                          </div>

                          <input
                            type="text"
                            value={answers[currentQ.id] || ''}
                            onChange={(e) => handleSelectAnswer(currentQ.id, e.target.value)}
                            id="open-answer"
                            placeholder="Cavabı bura yaz"
                            className="w-full h-12 px-4 text-base font-semibold bg-white dark:bg-transparent border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] rounded-2xl focus:outline-none focus:border-[#1677FF] focus:ring-4 focus:ring-[#1677FF]/10 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 placeholder:font-normal transition-[border-color,box-shadow]"
                          />

                          {/* Şagirdin daxil etdiyi cavabın canlı böyük riyazi dərslik görünüşü */}
                          {answers[currentQ.id] && (
                            <div className="px-4 py-3 bg-[#F3F7FD] dark:bg-white/5 rounded-2xl">
                              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Önizləmə</p>
                              <div className="text-xl font-bold text-slate-900 dark:text-white overflow-x-auto leading-normal option-math-large">
                                <MathRenderer content={answers[currentQ.id]} />
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Horizontally wide options for Closed Questions with larger legible math font */
                        <div className="flex flex-col gap-2.5 pt-1">
                          {currentQ.options && currentQ.options.map((opt) => {
                            const isSelected = answers[currentQ.id] === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleSelectAnswer(currentQ.id, opt.id)}
                                aria-pressed={isSelected}
                                className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border text-left transition-[background-color,border-color] cursor-pointer ${isSelected
                                  ? 'bg-[#EAF3FF] dark:bg-[#1677FF]/15 border-[#1677FF] dark:border-[#60A9FF] text-slate-900 dark:text-white'
                                  : 'bg-white dark:bg-transparent border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] hover:border-[#1677FF]/50 hover:bg-[#F8FBFF] dark:hover:bg-white/5 text-slate-800 dark:text-slate-200'
                                  }`}
                              >
                                <span className={`w-8 h-8 rounded-full font-bold text-[13px] flex items-center justify-center shrink-0 transition-[background-color,color] ${isSelected
                                  ? 'bg-[#1677FF] text-white'
                                  : 'bg-[#F3F7FD] dark:bg-white/10 text-slate-600 dark:text-slate-300'
                                  }`}>
                                  {opt.id}
                                </span>

                                <span className="flex-1 text-[15px] leading-relaxed text-left font-medium overflow-x-auto option-math-large">
                                  <MathRenderer content={opt.text ? opt.text.replace(/^[A-E]\)\s*/i, '').trim() : ''} />
                                </span>

                                {isSelected && (
                                  <CheckCircle className="w-5 h-5 text-[#1677FF] dark:text-[#60A9FF] shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : null}
            </div>

            {/* Sticky Bottom Navigation Bar */}
            <div className="sticky bottom-0 z-30 w-full bg-white dark:bg-[#111B2E] border-t border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] py-3 px-4 sm:px-8 flex items-center justify-between gap-3 select-none">
              <button
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex(currentIndex - 1)}
                className="h-11 px-4 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#F3F7FD] dark:hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-[background-color] cursor-pointer"
                title="Əvvəlki sual (←)"
              >
                <ChevronLeft className="w-4 h-4" />
                Əvvəlki
              </button>

              <span className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                {answeredCount} / {questions.length} cavablanıb
              </span>

              {currentIndex === questions.length - 1 ? (
                <button
                  onClick={() => setShowConfirmSubmit(true)}
                  className="h-11 px-6 rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-sm font-bold inline-flex items-center gap-2 active:scale-[.975] transition-[background-color,transform] cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Təhvil ver
                </button>
              ) : (
                <button
                  onClick={() => setCurrentIndex(currentIndex + 1)}
                  className="h-11 px-6 rounded-full bg-[#1677FF] hover:bg-[#0F66E6] text-white text-sm font-bold inline-flex items-center gap-1.5 active:scale-[.975] transition-[background-color,transform] cursor-pointer"
                  title="Növbəti sual (→)"
                >
                  Növbəti
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <aside className="w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-[#E6EFFA] dark:border-[rgba(148,184,238,0.12)] bg-white dark:bg-[#111B2E] p-5 overflow-y-auto scrollbar-thin">
            {(() => {
              const total = Math.max(1, questions.length);
              const pct = Math.round((answeredCount / total) * 100);
              const totalSec = Math.max(1, (test?.duration_minutes || 45) * 60);
              const timePct = Math.min(100, Math.max(0, Math.round((timeLeftSeconds / totalSec) * 100)));
              const emptyCount = questions.length - answeredCount;
              const firstEmpty = questions.findIndex((q) => !(answers[q.id] && answers[q.id].trim() !== ''));
              const R = 30;
              const C = 2 * Math.PI * R;
              return (
                <div className="mb-6">
                  <div className="flex items-center gap-4">
                    <svg width="76" height="76" viewBox="0 0 76 76" className="shrink-0 -rotate-90" aria-hidden="true">
                      <circle cx="38" cy="38" r={R} fill="none" strokeWidth="7" className="stroke-[#EAF3FF] dark:stroke-white/10" />
                      <circle
                        cx="38" cy="38" r={R} fill="none" strokeWidth="7" strokeLinecap="round"
                        className="stroke-[#1677FF] dark:stroke-[#60A9FF] transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
                        strokeDasharray={C}
                        strokeDashoffset={C - (C * pct) / 100}
                      />
                    </svg>
                    <div>
                      <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">{pct}%</p>
                      <p className="text-[13px] text-slate-500 dark:text-slate-400">{answeredCount} / {questions.length} cavablanıb</p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-[#F3F7FD] dark:bg-white/5 px-3.5 py-2.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Boş</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">{emptyCount}</p>
                    </div>
                    <div className="rounded-2xl bg-[#F3F7FD] dark:bg-white/5 px-3.5 py-2.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Cari</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">{currentIndex + 1}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Qalan vaxt</span>
                      <span className={`font-semibold tabular-nums ${timeLeftSeconds < 300 ? 'text-rose-600 dark:text-rose-300' : 'text-slate-700 dark:text-slate-200'}`}>{formatTime(timeLeftSeconds)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-[#EAF3FF] dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none ${timeLeftSeconds < 300 ? 'bg-rose-500' : 'bg-[#1677FF] dark:bg-[#60A9FF]'}`}
                        style={{ width: `${timePct}%` }}
                      />
                    </div>
                  </div>

                  {firstEmpty >= 0 && firstEmpty !== currentIndex && (
                    <button
                      type="button"
                      onClick={() => setCurrentIndex(firstEmpty)}
                      className="mt-4 w-full h-10 rounded-full text-[13px] font-semibold text-[#1677FF] dark:text-[#60A9FF] bg-[#EAF3FF] dark:bg-white/5 hover:bg-[#DCEBFF] dark:hover:bg-white/10 transition-[background-color] cursor-pointer"
                    >
                      Boş suala keç ({firstEmpty + 1})
                    </button>
                  )}
                </div>
              );
            })()}
            <p className="text-[13px] font-semibold text-slate-500 dark:text-slate-400 mb-3">Suallar</p>
            <div className="grid grid-cols-6 gap-1.5">
              {questions.map((q, idx) => {
                const isAnswered = !!answers[q.id] && answers[q.id].trim() !== '';
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`h-9 rounded-xl text-[13px] font-semibold tabular-nums transition-[background-color,color,box-shadow] cursor-pointer ${isAnswered
                      ? 'bg-[#1677FF] text-white hover:bg-[#0F66E6]'
                      : 'bg-[#F3F7FD] dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-[#EAF3FF] dark:hover:bg-white/10'
                      } ${isCurrent ? 'ring-2 ring-offset-2 ring-[#1677FF] ring-offset-white dark:ring-offset-[#111B2E] dark:ring-[#60A9FF]' : ''}`}
                    title={`Sual ${idx + 1}: ${isAnswered ? 'cavablanıb' : 'boş'}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#1677FF]" />Cavablanıb</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#E6EFFA] dark:bg-white/20" />Boş</span>
            </div>
          </aside>
        </main>
      )}

      {/* Confirmation Modal before Submit */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 text-slate-900 dark:text-white">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="font-bold text-slate-900 dark:text-white text-base mb-1">
              İmtahanı təhvil vermək istəyirsiniz?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Ümumi <strong>{questions.length}</strong> sualdan <strong>{answeredCount}</strong> sualı cavablandırmısınız.{' '}
              {questions.length - answeredCount > 0 && (
                <span className="text-rose-600 dark:text-rose-400 font-bold block mt-1">
                  Diqqət: {questions.length - answeredCount} sual cavabsız qalıb!
                </span>
              )}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmSubmit(false)}
                className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Davam Et (Qayıt)
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={performFinalSubmit}
                className="w-1/2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-100 dark:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Göndərilir...' : 'Bəli, Təhvil Ver'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Şagird üçün Microsoft Word Equation Tipli Vizual Riyazi Redaktor Modalı */}
      {showStudentVisualMath && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl border border-slate-700">
            <WordEquationEditor
              showTestMode={false}
              title="Microsoft Word Equation – Şagird Riyazi Cavab Sahəsi"
              submitButtonText="Cavabı Suala Daxil Et"
              onSave={(_latex, readable) => {
                const targetQ = questions[currentIndex];
                if (targetQ) {
                  handleSelectAnswer(targetQ.id, formatCleanEquation(readable));
                }
                setShowStudentVisualMath(false);
              }}
              onClose={() => setShowStudentVisualMath(false)}
            />
          </div>
        </div>
      )}

      {/* Şəkil Tam Ekran Böyütmə (1 kliklə açılır, 1 kliklə əvvəlki ölçüsünə qayıdır) */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 cursor-zoom-out select-none animate-in fade-in duration-200"
          title="Bağlamaq və normal ölçüyə qayıtmaq üçün bir dəfə klikləyin"
        >
          <div className="relative max-w-5xl max-h-[90vh] flex flex-col items-center">
            <div className="mb-2 px-3.5 py-1.5 bg-black/75 text-white text-xs font-semibold rounded-full border border-white/20 flex items-center gap-2 shadow-xl backdrop-blur-sm">
              <ZoomOut className="w-4 h-4 text-amber-400" />
              <span>Əvvəlki ölçüsünə qayıtmaq üçün şəklin və ya ekranın üzərinə klikləyin</span>
            </div>
            <img
              src={zoomedImage}
              alt="Böyüdülmüş sual şəkli"
              className="max-w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl border border-white/10"
              onClick={() => setZoomedImage(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
