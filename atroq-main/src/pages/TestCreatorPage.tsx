// src/pages/TestCreatorPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import { User, Test, Question, ExamModel, GradingRule, TestMode, TestStatus } from '../types';
import { EXAM_MODELS, ALL_STANDARD_SUBJECTS } from '../lib/constants';
import { QuestionEditor } from '../components/QuestionEditor';
import { MathRenderer } from '../components/MathRenderer';
import { cleanQuestionTextForDisplay } from '../lib/aiTestGenerator';
import { MultiSubjectSelector, SubjectConfig } from '../components/MultiSubjectSelector';
import { DocumentQuestionImportModal } from '../components/DocumentQuestionImportModal';
import { AudioListeningUploader, parseQuestionRangeSet } from '../components/AudioListeningUploader';
import { ListeningAudioPlayer } from '../components/ListeningAudioPlayer';
import { ReviewAllQuestionsModal } from '../components/ReviewAllQuestionsModal';
import { MatchingStudentWidget } from '../components/MatchingStudentWidget';
import { UiSelect } from '../components/ui/Select';
import { api } from '../lib/api';
import {
  Headphones,
  Save,
  Send,
  ArrowLeft,
  Clock,
  Award,
  Layers,
  BookOpen,
  Calendar,
  CheckCircle,
  FileQuestion,
  HelpCircle,
  AlertCircle,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  GraduationCap,
  Sliders,
  FileSpreadsheet,
  Compass,
  FileUp,
  ZoomIn,
  ZoomOut,
  Video,
  ListChecks,
  Edit3,
  Trash2,
  Scissors
} from 'lucide-react';

interface TestCreatorPageProps {
  user: User;
  editTestId?: string | null;
  onBack: () => void;
  onSaved: (test: Test, shouldShare?: boolean) => void;
}

const DEFAULT_QUESTION = (index: number): Question => ({
  id: 'new-' + Math.random().toString(36).substring(2, 9),
  subject: 'Azərbaycan dili',
  question_text: '',
  question_type: 'single_choice',
  options: [
    { id: 'A', text: '', is_correct: true },
    { id: 'B', text: '', is_correct: false },
    { id: 'C', text: '', is_correct: false },
    { id: 'D', text: '', is_correct: false },
    { id: 'E', text: '', is_correct: false },
  ],
  correct_answer: 'A',
  points: 4,
  explanation: '',
  order_index: index,
});

export const TestCreatorPage: React.FC<TestCreatorPageProps> = ({
  user,
  editTestId,
  onBack,
  onSaved,
}) => {
  // General Parameters State
  const [title, setTitle] = useState<string>('');
  const [examModel, setExamModel] = useState<ExamModel>('Buraxılış imtahanı');
  const [selectedSubGroup, setSelectedSubGroup] = useState<string>('');
  const [gradeGroup, setGradeGroup] = useState<string>('9-cu sinif');
  const [subject, setSubject] = useState<string>('Azərbaycan dili');
  const [topic, setTopic] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [gradingRule, setGradingRule] = useState<GradingRule>('standard');
  const [resultDisplayMode, setResultDisplayMode] = useState<'immediate' | 'after_deadline' | 'manual'>('immediate');
  const [testMode, setTestMode] = useState<TestMode>('interactive');
  const [status, setStatus] = useState<'draft' | 'published'>('published');
  const [isPaid, setIsPaid] = useState<boolean>(false);
  const [testKind, setTestKind] = useState<'free' | 'bsq' | 'ksq' | 'paid'>('free');
  const [saleActive, setSaleActive] = useState<boolean>(true);
  const [description, setDescription] = useState<string>('');

  const allowedSubjects = ALL_STANDARD_SUBJECTS;

  // Questions State
  const [questions, setQuestions] = useState<Question[]>([DEFAULT_QUESTION(0)]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Preview Modal State
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Multi-Subject State (Tələb 1, 2)
  const [isMultiSubject, setIsMultiSubject] = useState<boolean>(false);
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectConfig[]>([
    { subject: 'Riyaziyyat', questionCount: 20 }
  ]);

  // Dinləmə (Listening) Audio Parametrləri (Tələb 10 & 11)
  const [isListening, setIsListening] = useState<boolean>(false);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [audioTitle, setAudioTitle] = useState<string>('');
  const [playLimit, setPlayLimit] = useState<number>(2);
  const [passageText, setPassageText] = useState<string>('');
  const [listeningQuestionRange, setListeningQuestionRange] = useState<string>('1-6');

  // Word / PDF Importer Modal State (Tələb 6)
  const [showWordPdfModal, setShowWordPdfModal] = useState<boolean>(false);
  const [previewQIndex, setPreviewQIndex] = useState<number>(0);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string>>({});
  const [existingShareCode, setExistingShareCode] = useState<string>('');
  const [draftSessionId] = useState<string>(() => {
    if (editTestId) return editTestId;
    try {
      const existing = window.sessionStorage.getItem('atroq_active_test_draft_id');
      if (existing) return existing;
      const fresh = `draft_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      window.sessionStorage.setItem('atroq_active_test_draft_id', fresh);
      return fresh;
    } catch {
      return `draft_${Date.now().toString(36)}`;
    }
  });
  const draftStorageKey = `atroq_test_draft_${editTestId || draftSessionId}`;
  const [savedQuestionIds, setSavedQuestionIds] = useState<string[]>([]);
  const [showReviewAllModal, setShowReviewAllModal] = useState<boolean>(false);
  const [showSituationModal, setShowSituationModal] = useState<boolean>(false);
  const [situationStartNumber, setSituationStartNumber] = useState<number | ''>(1);
  const [situationQuestionCount, setSituationQuestionCount] = useState<number | ''>(3);
  const [situationModalText, setSituationModalText] = useState<string>('');
  const editorContainerRef = useRef<HTMLDivElement | null>(null);

  // Restore saved draft from localStorage on refresh (for new tests)
  useEffect(() => {
    if (editTestId) return;
    try {
      const raw = window.localStorage.getItem(draftStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        if (parsed.title) setTitle(parsed.title);
        if (parsed.subject) setSubject(parsed.subject);
        if (parsed.gradeGroup) setGradeGroup(parsed.gradeGroup);
        if (parsed.durationMinutes) setDurationMinutes(parsed.durationMinutes);
        if (parsed.gradingRule) setGradingRule(parsed.gradingRule);
        setQuestions(parsed.questions);
        if (Array.isArray(parsed.savedQuestionIds)) {
          setSavedQuestionIds(parsed.savedQuestionIds);
        }
      }
    } catch {}
  }, [editTestId, draftStorageKey]);

  // Persist current test draft & saved questions automatically to localStorage (debounced to prevent typing lag)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            id: editTestId || draftSessionId,
            title,
            subject,
            gradeGroup,
            durationMinutes,
            gradingRule,
            questions,
            savedQuestionIds,
            updatedAt: Date.now()
          })
        );
      } catch {}
    }, 600);
    return () => window.clearTimeout(timer);
  }, [draftStorageKey, editTestId, draftSessionId, title, subject, gradeGroup, durationMinutes, gradingRule, questions, savedQuestionIds]);

  // Load existing test if in edit mode
  useEffect(() => {
    if (editTestId) {
      setLoading(true);
      api.getTestById(editTestId)
        .then((t) => {
          setTitle(t.title);
          setExamModel(t.exam_model);
          setGradeGroup(t.grade_group);
          setSubject(t.subject);
          setTopic(t.topic || '');
          setDurationMinutes(t.duration_minutes);
          setGradingRule(t.grading_rule);
          setResultDisplayMode(t.result_display_mode);
          setTestMode(t.test_mode);
          setStatus(t.status as any || 'published');
          setIsPaid(Boolean(t.is_paid));
          if (t.is_paid) setTestKind('paid');
          setSaleActive(t.sale_active !== undefined ? Boolean(t.sale_active) : true);
          setDescription(t.description || '');
          if (t.share_code) setExistingShareCode(t.share_code);
          if (t.is_listening) setIsListening(!!t.is_listening);
          if (t.audio_url) setAudioUrl(t.audio_url);
          if (t.audio_title) setAudioTitle(t.audio_title);
          if (t.listening_play_limit !== undefined) setPlayLimit(t.listening_play_limit);
          if (t.listening_passage) setPassageText(t.listening_passage);
          if ((t as any).listening_question_range) setListeningQuestionRange((t as any).listening_question_range);
          if (t.questions && t.questions.length > 0) {
            setQuestions(t.questions);
            setSavedQuestionIds(t.questions.map((q) => q.id));
          }
        })
        .catch((err) => {
          setErrorMsg('Test yüklənərkən xəta baş verdi');
        })
        .finally(() => setLoading(false));
    }
  }, [editTestId]);

  // Handle Exam Model Change (Populate dynamic subjects)
  const currentModelConfig = EXAM_MODELS[examModel];

  useEffect(() => {
    if (currentModelConfig.subGroups && currentModelConfig.subGroups.length > 0) {
      const firstGroup = currentModelConfig.subGroups[0];
      setSelectedSubGroup(firstGroup.name);
      setSubject(firstGroup.subjects[0]);
    } else if (currentModelConfig.defaultSubjects && currentModelConfig.defaultSubjects.length > 0) {
      setSelectedSubGroup('');
      setSubject(currentModelConfig.defaultSubjects[0]);
    }

    if (currentModelConfig.grades && currentModelConfig.grades.length > 0) {
      setGradeGroup(currentModelConfig.grades[0]);
    }
  }, [examModel]);

  // Handle Sub-group change (e.g. Blok I Qrup RK vs Rİ)
  const handleSubGroupChange = (groupName: string) => {
    setSelectedSubGroup(groupName);
    const grp = currentModelConfig.subGroups?.find(g => g.name === groupName);
    if (grp && grp.subjects.length > 0) {
      setSubject(grp.subjects[0]);
    }
  };

  // Questions Handlers
  const handleAddQuestion = () => {
    const newQ = DEFAULT_QUESTION(questions.length);
    newQ.subject = subject;
    setQuestions([...questions, newQ]);
    setActiveQuestionIndex(questions.length);
  };

  const handleAddSituationQuestion = () => {
    // Seçilmiş mövcud sualı birbaşa popup açmadan Situasiya tipinə çevir
    const idx = Math.max(0, Math.min(questions.length - 1, activeQuestionIndex));
    const current = questions[idx];
    if (!current) return;
    const updated: Question = {
      ...current,
      question_type: 'situation',
      options: [],
      points: current.points || 6,
      situation_text: current.situation_text || '',
      situation_keywords: current.situation_keywords || [],
      situation_grading_mode: current.situation_grading_mode || 'keywords_10',
    };
    const nextList = [...questions];
    nextList[idx] = updated;
    setQuestions(nextList);
  };

  const handleConfirmAddSituation = () => {
    const count = Math.max(1, Math.min(20, Number(situationQuestionCount) || 1));
    const insertIndex = Math.max(0, Math.min(questions.length, (Number(situationStartNumber) || 1) - 1));
    const newSituationQuestions: Question[] = Array.from({ length: count }, (_, idx) => ({
      id: 'new-' + Math.random().toString(36).substring(2, 9),
      subject: subject,
      question_text: `Situasiya üzrə sual №${insertIndex + idx + 1}`,
      question_type: 'situation',
      options: [],
      correct_answer: '',
      points: 6,
      order_index: insertIndex + idx,
      situation_text: situationModalText,
      situation_keywords: Array.from({ length: 10 }, (_, i) => `Açar anlayış ${i + 1}`),
      situation_synonyms: {},
      situation_grading_mode: 'keywords_10',
      is_custom_situation: true,
    } as any));

    const nextList = [...questions];
    nextList.splice(insertIndex, 0, ...newSituationQuestions);
    const renumbered = nextList.map((q, idx) => ({ ...q, order_index: idx }));
    setQuestions(renumbered);
    setActiveQuestionIndex(insertIndex);
    setShowSituationModal(false);
  };

  const handleUpdateQuestion = (index: number, updated: Question) => {
    const updatedList = [...questions];
    updatedList[index] = updated;
    setQuestions(updatedList);
  };

  const handleDeleteQuestion = (index: number) => {
    if (questions.length <= 1) return;
    const nextList = questions
      .filter((_, idx) => idx !== index)
      .map((q, idx) => ({ ...q, order_index: idx }));
    setQuestions(nextList);
    setActiveQuestionIndex(Math.max(0, index - 1));
  };

  const handleDuplicateQuestion = (index: number) => {
    const target = questions[index];
    const duplicated: Question = {
      ...target,
      id: 'new-' + Math.random().toString(36).substring(2, 9),
      order_index: questions.length,
      question_text: target.question_text + ' (Kopya)',
    };
    const nextList = [...questions];
    nextList.splice(index + 1, 0, duplicated);
    setQuestions(nextList);
    setActiveQuestionIndex(index + 1);
  };

  const handleMoveQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= questions.length) return;
    const nextList = [...questions];
    const [moved] = nextList.splice(fromIndex, 1);
    nextList.splice(toIndex, 0, moved);
    setQuestions(nextList);
    setActiveQuestionIndex(toIndex);
  };

  // Calculate totals
  const totalPoints = questions.reduce((acc, q) => acc + (parseFloat(q.points as any) || 0), 0);

  // Save current question into temporary test storage and open blank editor for next question
  const handleSaveQuestionAndNext = (index: number) => {
    const q = questions[index];
    if (!q) return;
    setSavedQuestionIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));

    if (index === questions.length - 1) {
      const nextQ = DEFAULT_QUESTION(questions.length);
      nextQ.subject = subject;
      setQuestions((prev) => [...prev, nextQ]);
      setActiveQuestionIndex(questions.length);
    } else {
      setActiveQuestionIndex(index + 1);
    }
    if (editorContainerRef.current) {
      editorContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Handle imported questions from Word / PDF
  const handleImportQuestions = (imported: Question[]) => {
    if (imported.length === 0) return;
    setSavedQuestionIds((prev) => Array.from(new Set([...prev, ...imported.map((q) => q.id)])));
    setQuestions(prev => {
      const isSingleBlank =
        prev.length === 1 &&
        !prev[0].question_text?.trim() &&
        !prev[0].image_url &&
        prev[0].options.every(o => !o.text?.trim());
      if (isSingleBlank) {
        return imported.map((q, idx) => ({ ...q, order_index: idx }));
      }
      return [...prev, ...imported];
    });
    setActiveQuestionIndex(0);

    // Sync newly imported subjects into selectedSubjects if not already present
    const uniqueImportedSubjects = Array.from(new Set(imported.map(q => q.subject).filter(Boolean)));
    if (uniqueImportedSubjects.length > 1) {
      setIsMultiSubject(true);
    }
    setSelectedSubjects(prev => {
      const existingNames = new Set(prev.map(p => p.subject));
      const additions = uniqueImportedSubjects
        .filter(sub => !existingNames.has(sub))
        .map(sub => ({ subject: sub, questionCount: imported.filter(q => q.subject === sub).length }));
      return [...prev, ...additions];
    });
  };

  // Save / Publish
  const handleSave = async (publish: boolean) => {
    const finalSubject = isMultiSubject && selectedSubjects.length > 0
      ? selectedSubjects.map(s => s.subject).join(', ')
      : subject;

    if (!finalSubject) {
      setErrorMsg('Fənn seçilməlidir');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const effectiveTitle = title.trim() || `${finalSubject} (${gradeGroup}) – Sınaq Testi`;
    if (!title.trim()) {
      setTitle(effectiveTitle);
    }

    // Filter out untouched blank trailing question if other questions exist
    const nonBlankQuestions = questions.filter((q, idx) => {
      if (questions.length <= 1) return true;
      const isBlank =
        !q.question_text?.trim() &&
        !q.image_url &&
        (!q.options || q.options.every((o) => !o.text?.trim()));
      return !(isBlank && idx === questions.length - 1 && !savedQuestionIds.includes(q.id));
    });
    const finalQuestions = nonBlankQuestions.length > 0 ? nonBlankQuestions : questions;

    try {
      setLoading(true);
      setErrorMsg('');

      const payload: Partial<Test> = {
        teacher_id: user.id,
        title: effectiveTitle,
        exam_model: examModel,
        grade_group: gradeGroup,
        subject: finalSubject,
        topic: topic.trim(),
        duration_minutes: durationMinutes,
        total_points: finalQuestions.reduce((acc, q) => acc + (parseFloat(q.points as any) || 0), 0),
        grading_rule: gradingRule,
        result_display_mode: resultDisplayMode,
        test_mode: testMode,
        status: (publish ? 'published' : 'draft') as TestStatus,
        is_paid: isPaid,
        price_azn: isPaid ? 5 : 0,
        sale_active: saleActive,
        description: description.trim(),
        is_listening: isListening,
        audio_url: audioUrl,
        audio_title: audioTitle,
        listening_play_limit: playLimit,
        listening_passage: passageText,
        listening_question_range: listeningQuestionRange,
        questions: (() => {
          if (!isListening) return finalQuestions.map((q, idx) => ({ ...q, order_index: idx, is_listening: false }));
          const audioSet = parseQuestionRangeSet(listeningQuestionRange, finalQuestions.length);
          return finalQuestions.map((q, idx) => ({
            ...q,
            order_index: idx,
            is_listening: audioSet.size > 0 ? audioSet.has(idx + 1) : (q.is_listening ?? true)
          }));
        })(),
      };

      let resultTestId = editTestId;
      let shareCode = existingShareCode;

      if (editTestId) {
        const res = await api.updateTest(editTestId, payload);
        if (res?.share_code) shareCode = res.share_code;
      } else {
        const res = await api.createTest(payload);
        resultTestId = res.id;
        shareCode = res.share_code;
      }

      setShowReviewAllModal(false);
      try {
        window.localStorage.removeItem(draftStorageKey);
        window.sessionStorage.removeItem('atroq_active_test_draft_id');
      } catch {}

      onSaved({
        ...payload,
        id: resultTestId!,
        total_questions: finalQuestions.length,
        share_code: shareCode,
        is_link_active: true
      } as any, publish);
    } catch (err: any) {
      setErrorMsg(err.message || 'Yadda saxlanarkən xəta baş verdi');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  const showAudioUploader =
    examModel === 'Buraxılış imtahanı' &&
    (!isMultiSubject || selectedSubjects.reduce((s, x) => s + (x.questionCount || 0), 0) === 85);

  return (
    <div className="p-3 sm:p-4 max-w-6xl mx-auto w-full flex flex-col gap-3.5">
      {/* SƏHİFƏ BAŞLIĞI — Minimal vahid sətir */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight">
          {editTestId ? 'İnteraktiv testi redaktə et' : 'İnteraktiv test yarat'}
        </h1>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowWordPdfModal(true)}
            className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Word və ya PDF faylından sualları idxal et"
          >
            <FileUp className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>İdxal</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Şagird interfeysində önizləmə"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Önizləmə</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSave(false)}
            className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Qaralama</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSave(true)}
            className="h-8 px-3.5 bg-[#155EEF] hover:bg-[#1249C4] text-white font-medium text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'Saxlanılır...' : 'Yayımla'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs rounded-xl flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* BÖLMƏ 1: TEST PARAMETRLƏRİ — Əsas başlıq + altında kiçik teqlər */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3.5 text-slate-800 dark:text-slate-100">
        {/* Başlıq və altında kiçik teqlər */}
        <div className="flex flex-col gap-1.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
            Test parametrləri
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="h-6 px-2 inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium tabular-nums">
              {questions.length} sual
            </span>
            <span className="h-6 px-2 inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium tabular-nums">
              {totalPoints} bal
            </span>

            <span className="h-3.5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

            {/* Kiçik Tək fənn / Çoxfənli keçidi */}
            <div
              className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700"
              role="group"
              aria-label="Fənn rejimi"
            >
              <button
                type="button"
                onClick={() => setIsMultiSubject(false)}
                className={`h-5 px-2 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  !isMultiSubject
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Tək fənn
              </button>
              <button
                type="button"
                onClick={() => setIsMultiSubject(true)}
                className={`h-5 px-2 rounded text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  isMultiSubject
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Layers className="w-2.5 h-2.5" />
                <span>Çoxfənli</span>
              </button>
            </div>
          </div>
        </div>

        {/* Qrup 1: Testin adı + Dinləmə Audio */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className={showAudioUploader ? 'md:col-span-7 flex flex-col gap-1' : 'md:col-span-12 flex flex-col gap-1'}>
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Testin adı
              </label>
              {!title.trim() && (
                <span className="text-[10.5px] font-medium text-rose-600 dark:text-rose-400">
                  Vacib
                </span>
              )}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Məs: IX sinif buraxılış sınaq 1"
              className={`w-full h-9 px-3 text-xs sm:text-[13px] rounded-lg font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition-colors ${
                !title.trim()
                  ? 'bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-500/50 focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15'
              }`}
            />
          </div>

          {showAudioUploader && (
            <div className="md:col-span-5 flex flex-col gap-1 min-w-0">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Dinləmə (Audio)
              </label>
              <AudioListeningUploader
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
                playLimit={playLimit}
                onPlayLimitChange={setPlayLimit}
                passageText={passageText}
                onPassageChange={setPassageText}
                questionRange={listeningQuestionRange}
                onQuestionRangeChange={setListeningQuestionRange}
                totalQuestions={questions.length}
                compact={true}
              />
            </div>
          )}
        </div>

        {/* Admin ödənişli test təsviri və satış statusu */}
        {isPaid && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Ödənişli test təsviri
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ödənişli test haqqında qısa məlumat"
                className="w-full h-9 px-3 text-xs bg-amber-50/50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-400"
              />
            </div>
            {user.role !== 'admin' && (
              <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-300 sm:max-w-[220px]">
                Ödənişli test admin təsdiqindən sonra satışa çıxır. Təsdiqə qədər test pulsuz qalır.
              </p>
            )}
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setSaleActive((v) => !v)}
                className={`h-9 px-3 rounded-lg text-xs font-medium border cursor-pointer shrink-0 transition-colors ${
                  saleActive
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
                title="Satış statusunu dəyiş"
              >
                {saleActive ? 'Satış: Aktiv (5 AZN)' : 'Satış: Deaktiv'}
              </button>
            )}
          </div>
        )}

        {/* Qrup 2: Akademik və Qiymətləndirmə Ayarları (12 sütunlu nisbi bölgü) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-12 gap-2.5">
          {/* 1. Fənn */}
          <div className="lg:col-span-2 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Fənn
            </label>
            {isMultiSubject ? (
              <div className="h-9 px-2.5 flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium truncate">
                {selectedSubjects.length} fənn
              </div>
            ) : (
              <UiSelect
                size="sm"
                value={allowedSubjects.includes(subject) ? subject : allowedSubjects[0]}
                onChange={setSubject}
                options={allowedSubjects}
                title="Fənn seçimi"
              />
            )}
          </div>

          {/* 2. Sinif */}
          <div className="lg:col-span-2 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Sinif
            </label>
            <UiSelect
              size="sm"
              value={gradeGroup}
              onChange={setGradeGroup}
              options={['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif']}
              title="Sinif seçimi"
            />
          </div>

          {/* 3. Müddət */}
          <div className="lg:col-span-2 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Müddət
            </label>
            <div className="h-9 px-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/15 rounded-lg flex items-center justify-between gap-1.5">
              <input
                type="number"
                min="5"
                step="5"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(parseInt(e.target.value) || 30)}
                className="w-full !p-0 !border-0 !shadow-none !ring-0 !bg-transparent text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none tabular-nums"
              />
              <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">dəq</span>
            </div>
          </div>

          {/* 4. Qiymətləndirmə */}
          <div className="lg:col-span-3 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Qiymətləndirmə
            </label>
            <UiSelect
              size="sm"
              value={gradingRule}
              onChange={(v) => setGradingRule(v as GradingRule)}
              options={[
                { value: 'standard', label: 'Standart (Cəriməsiz)' },
                { value: 'negative_penalty', label: 'Səhvlər düzü aparır (1/4)' },
                { value: 'proportional', label: 'Mütənasib bal' },
              ]}
              title="Qiymətləndirmə qaydası"
            />
          </div>

          {/* 5. Testin növü */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3 flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Testin növü
            </label>
            <UiSelect
              size="sm"
              value={isPaid ? 'paid' : testKind}
              onChange={(val) => {
                const typed = val as 'free' | 'bsq' | 'ksq' | 'paid';
                setTestKind(typed);
                setIsPaid(typed === 'paid');
              }}
              options={[
                { value: 'free', label: 'Sınaq testi (Pulsuz)' },
                { value: 'bsq', label: 'BSQ' },
                { value: 'ksq', label: 'KSQ' },
                {
                  value: 'paid',
                  label: user.role === 'admin' ? 'Ödənişli test – 5 AZN' : 'Ödənişli test – 5 AZN (admin təsdiqi ilə)',
                },
              ]}
              title="Testin növü"
            />
          </div>
        </div>
      </section>

      {/* Çoxfənli Test Seçim Paneli (Vuranda bütün fənlər açılır və sual qutuları avtomatik yaranır) */}
      {isMultiSubject && (
        <MultiSubjectSelector
          selectedSubjects={selectedSubjects}
          currentQuestionsCount={questions.length}
          presetBarActions={
            <>
              <button
                type="button"
                onClick={handleAddSituationQuestion}
                className="h-7 px-2.5 rounded-lg bg-amber-50/90 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Layers className="w-3 h-3" />
                <span>+ Situasiya</span>
              </button>
              <button
                type="button"
                onClick={() => setShowWordPdfModal(true)}
                className="h-7 px-2.5 rounded-lg bg-white hover:bg-[#EEF5FF] dark:bg-white/5 dark:hover:bg-white/10 border border-[#DCE8F8] dark:border-white/10 text-slate-700 dark:text-slate-200 hover:text-[#1677FF] text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Scissors className="w-3 h-3 text-[#1677FF] dark:text-[#60A9FF]" />
                <span>PDF/Word-dən Kəs</span>
              </button>
            </>
          }
          rightPanel={
            <div className="h-full p-3 rounded-2xl bg-[#F6FAFF] dark:bg-white/[0.03] border border-[#E6EFFA] dark:border-white/10 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Sual Xəritəsi
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white dark:bg-white/5 border border-[#DCE8F8] dark:border-white/10 text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                  Hazır: {savedQuestionIds.length} / {questions.length}
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto grid grid-cols-[repeat(auto-fill,minmax(30px,1fr))] gap-1.5 p-2 rounded-xl bg-white/90 dark:bg-[#0D1526]/60 border border-[#E6EFFA] dark:border-white/10 scrollbar-thin">
                {(() => {
                  const audioSet = isListening ? parseQuestionRangeSet(listeningQuestionRange) : new Set<number>();
                  return questions.map((q, idx) => {
                    const isActive = idx === activeQuestionIndex;
                    const isSaved = savedQuestionIds.includes(q.id);
                    const isAudioQ = isListening && (audioSet.size > 0 ? audioSet.has(idx + 1) : Boolean(q.is_listening));
                    const isSituationQ = q.question_type === 'situation' || Boolean((q as any).is_custom_situation);
                    const isMatchingQ = q.question_type === 'matching';
                    const isOpenQ = q.question_type === 'open_ended' || q.question_type === 'numeric';

                    const activeMapCls = isSituationQ
                      ? 'bg-amber-500 text-white border-amber-500 shadow-xs shadow-amber-500/30'
                      : isMatchingQ
                        ? 'bg-violet-600 text-white border-violet-600 shadow-xs shadow-violet-500/30'
                        : isOpenQ
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs shadow-emerald-500/30'
                          : 'bg-[#1677FF] text-white border-[#1677FF] shadow-xs shadow-[#1677FF]/25';

                    const idleMapCls = isAudioQ
                      ? 'bg-[#EEF5FF] dark:bg-[#1677FF]/15 text-[#1677FF] dark:text-[#60A9FF] border-[#CFE3FF] dark:border-[#1677FF]/30'
                      : isSituationQ
                        ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                        : isMatchingQ
                          ? 'bg-violet-50 dark:bg-violet-500/20 text-violet-800 dark:text-violet-300 border-violet-300 dark:border-violet-500/40'
                          : isOpenQ
                            ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
                            : 'bg-[#EEF5FF] dark:bg-blue-500/15 text-[#155EEF] dark:text-sky-300 border-[#BFD9FF] dark:border-blue-500/35 hover:border-[#1677FF]';

                    return (
                      <button
                        key={q.id || idx}
                        type="button"
                        onClick={() => setActiveQuestionIndex(idx)}
                        title={
                          isAudioQ
                            ? `Sual №${idx + 1} (Dinləmə / Audio)`
                            : isSituationQ
                              ? `Sual №${idx + 1} (Situasiya)`
                              : isMatchingQ
                                ? `Sual №${idx + 1} (Uyğunlaşdırma)`
                                : isOpenQ
                                  ? `Sual №${idx + 1} (Açıq)`
                                  : `Sual №${idx + 1} (Qapalı)`
                        }
                        className={`relative h-[28px] rounded-lg text-[11px] font-bold font-mono transition-colors cursor-pointer border flex items-center justify-center ${
                          isActive ? activeMapCls : idleMapCls
                        }`}
                      >
                        <span>{idx + 1}</span>
                        {isAudioQ && (
                          <Headphones
                            className={`w-2.5 h-2.5 shrink-0 ml-0.5 ${
                              isActive ? 'text-white' : 'text-[#1677FF]'
                            }`}
                          />
                        )}
                        {isSaved && (
                          <span
                            className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500"
                            title="Hazır"
                          />
                        )}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>
          }
          onChange={(newSubs) => {
            setSelectedSubjects(newSubs);
            if (newSubs.length > 0) {
              if (!newSubs.some(s => s.subject === subject)) {
                setSubject(newSubs[0].subject);
              }
              // Blok / Buraxılış / Çoxfənli şablon seçildikdə sual qutularını avtomatik yarat
              const targetSubjectsList: string[] = [];
              newSubs.forEach((subCfg) => {
                const count = Math.max(0, subCfg.questionCount || 0);
                for (let i = 0; i < count; i++) {
                  targetSubjectsList.push(subCfg.subject);
                }
              });
              if (targetSubjectsList.length > 0) {
                setQuestions((prev) => {
                  return targetSubjectsList.map((subjName, idx) => {
                    const existing = prev[idx];
                    if (existing) {
                      return { ...existing, subject: subjName };
                    }
                    const fresh = DEFAULT_QUESTION(idx);
                    fresh.subject = subjName;
                    return fresh;
                  });
                });
                if (activeQuestionIndex >= targetSubjectsList.length) {
                  setActiveQuestionIndex(0);
                }
              }
            }
          }}
        />
      )}

      {/* FULL WIDTH QUESTION EDITOR */}
      <div ref={editorContainerRef} className="w-full max-w-6xl mx-auto flex flex-col gap-4">

        <QuestionEditor
          questions={questions}
          activeQuestionIndex={activeQuestionIndex}
          hideQuestionGrid={isMultiSubject}
          availableSubjects={isMultiSubject && selectedSubjects.length > 0 ? selectedSubjects.map(s => s.subject) : allowedSubjects}
          isListeningActive={isListening}
          listeningQuestionRange={listeningQuestionRange}
          audioTitle={audioTitle}
          onSelectQuestion={setActiveQuestionIndex}
          onUpdateQuestion={handleUpdateQuestion}
          onAddQuestion={handleAddQuestion}
          onAddSituationQuestion={handleAddSituationQuestion}
          onDeleteQuestion={handleDeleteQuestion}
          onDuplicateQuestion={handleDuplicateQuestion}
          onMoveQuestion={handleMoveQuestion}
          onOpenPdfImport={() => setShowWordPdfModal(true)}
          isCurrentQuestionSaved={Boolean(questions[activeQuestionIndex] && savedQuestionIds.includes(questions[activeQuestionIndex].id))}
          onSaveQuestionAndNext={handleSaveQuestionAndNext}
          onFocusQuestionEditor={(idx) => {
            setActiveQuestionIndex(idx);
            if (editorContainerRef.current) {
              editorContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
        />

        {/* YADDA SAXLANILAN SUALLAR SİYAHISI — Minimal yığcam cədvəl */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                Sualların siyahısı
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium tabular-nums">
                {questions.filter(q => savedQuestionIds.includes(q.id) || q.question_text?.trim()).length} / {questions.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setShowReviewAllModal(true)}
                className="h-8 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ListChecks className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400" />
                <span>Hamısını yoxla</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSave(true)}
                className="h-8 px-3 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Yayımla</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
            {questions.map((q, idx) => {
              const isSaved = savedQuestionIds.includes(q.id);
              const previewText = cleanQuestionTextForDisplay(q.question_text || '').trim() || '(Mətn daxil edilməyib)';
              return (
                <div
                  key={q.id || idx}
                  className={`py-2 px-2 rounded-lg flex items-center justify-between gap-2.5 text-xs transition-colors ${
                    activeQuestionIndex === idx
                      ? 'bg-sky-50/80 dark:bg-sky-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div
                    onClick={() => {
                      setActiveQuestionIndex(idx);
                      if (editorContainerRef.current) {
                        editorContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isSaved ? 'bg-emerald-500' : 'bg-amber-400'
                      }`}
                    />
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0 w-6">
                      #{idx + 1}
                    </span>
                    <span className="truncate text-slate-700 dark:text-slate-200">
                      {previewText}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuestionIndex(idx);
                        if (editorContainerRef.current) {
                          editorContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      className="h-7 px-2 rounded-md text-slate-500 hover:text-[#155EEF] hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span className="hidden sm:inline">Redaktə</span>
                    </button>
                    <button
                      type="button"
                      disabled={questions.length <= 1}
                      onClick={() => handleDeleteQuestion(idx)}
                      className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 disabled:opacity-30 inline-flex items-center justify-center transition-colors cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bütün Sualları Yoxla Modalı */}
      <ReviewAllQuestionsModal
        isOpen={showReviewAllModal}
        onClose={() => setShowReviewAllModal(false)}
        testTitle={title}
        onTitleChange={setTitle}
        errorMsg={errorMsg}
        questions={questions}
        onUpdateQuestion={handleUpdateQuestion}
        onDeleteQuestion={handleDeleteQuestion}
        onMoveQuestion={handleMoveQuestion}
        onAddQuestion={handleAddQuestion}
        onSaveDraft={() => handleSave(false)}
        onPublish={() => handleSave(true)}
        isSaving={loading}
      />

      {/* =================================================================== */}
      {/* TEST PREVIEW MODAL: Exact representation of Student Exam Interface */}
      {/* =================================================================== */}
      {showPreviewModal && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowPreviewModal(false); }}
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in"
        >
          <div className="bg-[#D8DEE9] dark:bg-slate-900 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-white/60 dark:border-slate-800">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-white/90 dark:bg-slate-900 text-slate-900 dark:text-white border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#007AFF] to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Eye className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Şagird Baxışı (Canlı Önizləmə)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {title || 'Adsız Test'} • {examModel} • {subject}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center transition-all shadow-2xs cursor-pointer"
                title="Pəncərəni bağla (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Canlı Dinləmə Pleyeri (Əgər test dinləmədirsə) */}
            {isListening && (audioUrl || passageText) && (
              <div className="p-1.5 px-3 bg-white/75 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                <ListeningAudioPlayer
                  passageText={passageText}
                  customAudioUrl={audioUrl}
                  maxPlays={playLimit}
                  isTeacherView={true}
                />
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="bg-white/70 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800 p-3 flex items-center gap-1.5 overflow-x-auto scrollbar-thin shrink-0">
              {questions.map((q, idx) => (
                <button
                  key={q.id || idx}
                  type="button"
                  onClick={() => setPreviewQIndex(idx)}
                  className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center transition-all border cursor-pointer ${
                    previewQIndex === idx
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : previewAnswers[q.id]
                      ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {/* Modal Body: Question Screen */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4">
              {questions[previewQIndex] && (() => {
                const q = questions[previewQIndex];
                return (
                  <div className="p-5 sm:p-6 rounded-2xl bg-[#F4F6FA] dark:bg-slate-800/80 border border-white/80 dark:border-slate-700 shadow-sm flex flex-col gap-4">
                    {/* Situation Text if present */}
                    {q.situation_text && (
                      <div className="p-4 bg-white/90 dark:bg-indigo-950/40 border border-slate-200/80 dark:border-indigo-800 rounded-2xl">
                        <div className="flex items-center gap-2 mb-2 text-indigo-700 dark:text-indigo-300 font-bold text-xs uppercase tracking-wider">
                          <BookOpen className="w-4 h-4 text-indigo-600" />
                          <span>Situasiya Mətni</span>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                          <MathRenderer content={q.situation_text} />
                        </div>
                      </div>
                    )}

                    {/* Question Header */}
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-black">
                          Sual №{previewQIndex + 1}
                        </span>
                        {q.subject && (
                          <span className="px-2.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold">
                            {q.subject}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 px-2.5 py-0.5 rounded-full">
                        {q.points || 4} bal
                      </span>
                    </div>

                    {/* Question Text with KaTeX */}
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-sm sm:text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                      <MathRenderer content={cleanQuestionTextForDisplay(q.question_text || `Sual mətni daxil edilməyib`)} />
                    </div>

                    {/* Attached Image (1 kliklə yerində 2-3 dəfə böyütmə, 1 kliklə əvvəlki ölçüsünə qaytarma) */}
                    {q.image_url && (() => {
                      const isZoomed = zoomedImage === q.id;
                      return (
                        <div className="my-2.5 flex justify-start">
                          <div
                            onClick={() => setZoomedImage(isZoomed ? null : q.id)}
                            className={`group flex flex-col items-start p-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-indigo-400 transition-all text-left ${isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                            title={isZoomed ? 'Əvvəlki ölçüyə qaytarmaq üçün klikləyin' : 'Şəkli 2-3 dəfə böyütmək üçün klikləyin'}
                          >
                            <img
                              src={q.image_url}
                              alt="Sual Şəkli"
                              className={`${isZoomed ? 'max-h-[380px] max-w-md' : 'max-h-40 max-w-sm'} w-auto rounded-lg object-contain block ml-0 mr-auto transition-all duration-200`}
                            />
                            <div className="mt-1.5 px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1">
                              {isZoomed ? <ZoomOut className="w-3.5 h-3.5 text-indigo-600 dark:text-amber-400" /> : <ZoomIn className="w-3.5 h-3.5 text-indigo-600 dark:text-amber-400" />}
                              <span>{isZoomed ? 'Əvvəlki ölçüyə qaytar' : 'Böyütmək üçün klikləyin'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Attached MP4 Video Preview (İnteraktiv test üçün) */}
                    {q.video_url && (
                      <div className="my-3 p-3 bg-slate-900 rounded-2xl border border-slate-700 shadow-md">
                        <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-200">
                          <Video className="w-4 h-4 text-rose-400" />
                          <span>Suala aid video izah / material (MP4):</span>
                        </div>
                        <video
                          src={q.video_url}
                          controls
                          playsInline
                          preload="metadata"
                          className="max-h-72 w-full rounded-xl bg-black border border-slate-800"
                        />
                      </div>
                    )}

                    {/* Graph Laboratory Image */}
                    {q.graph_data?.imageDataUrl && (
                      <div className="my-2.5 flex justify-start">
                        <div
                          onClick={() => setZoomedImage(zoomedImage === q.graph_data?.imageDataUrl ? null : (q.graph_data?.imageDataUrl || null))}
                          className="relative group cursor-zoom-in p-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-indigo-400 transition-all"
                          title="Qrafiki böyütmək üçün üzərinə klikləyin"
                        >
                          <img
                            src={q.graph_data.imageDataUrl}
                            alt="Sual Qrafiki"
                            className="max-h-56 rounded-lg object-contain"
                          />
                          <div className="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-black/75 text-white text-[11px] font-semibold flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity backdrop-blur-xs shadow-md">
                            <ZoomIn className="w-3.5 h-3.5 text-amber-400" />
                            <span>Böyütmək üçün klikləyin</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Question Type: Matching vs Open-Ended vs Single Choice */}
                    {q.question_type === 'matching' ? (
                      <MatchingStudentWidget
                        question={q}
                        value={previewAnswers[q.id] || ''}
                        onChange={(nextJson) => setPreviewAnswers(prev => ({ ...prev, [q.id]: nextJson }))}
                        shuffleSeed="preview"
                      />
                    ) : (q.question_type === 'open_ended' || q.question_type === 'numeric') ? (
                      <div className="pt-2">
                        <label className="text-xs font-bold text-slate-700 block mb-1.5">
                          Şagird üçün açıq cavab xanası:
                        </label>
                        <input
                          type="text"
                          value={previewAnswers[q.id] || ''}
                          onChange={(e) => setPreviewAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Şagird cavabı buraya yazır (Məs: 25)"
                          className="w-full px-4 py-3 text-sm font-bold bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono"
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {q.options && q.options.map((opt) => {
                          const isSelected = previewAnswers[q.id] === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setPreviewAnswers(prev => ({ ...prev, [q.id]: opt.id }))}
                              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-600 ring-1 ring-emerald-600 text-emerald-950 dark:text-white font-bold'
                                  : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-700 hover:border-[#007AFF]/50 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className={`w-7 h-7 rounded-lg font-extrabold text-xs flex items-center justify-center shrink-0 transition-colors ${
                                isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}>
                                {opt.id}
                              </span>
                              <span className="flex-1 text-xs sm:text-sm text-left">
                                <MathRenderer content={opt.text ? opt.text.replace(/^[A-E]\)\s*/i, '').trim() : ''} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 px-5 bg-white/90 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between shrink-0">
              <button
                disabled={previewQIndex === 0}
                onClick={() => setPreviewQIndex(p => Math.max(0, p - 1))}
                className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Əvvəlki Sual
              </button>

              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Önizləməni Bağla</span>
              </button>

              <button
                disabled={previewQIndex >= questions.length - 1}
                onClick={() => setPreviewQIndex(p => Math.min(questions.length - 1, p + 1))}
                className="px-4 py-2 bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                Növbəti Sual
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Word və ya PDF-dən Sual Əlavə Etmə Modalı (Tələb 6) */}
      <DocumentQuestionImportModal
        isOpen={showWordPdfModal}
        onClose={() => setShowWordPdfModal(false)}
        onImportQuestions={handleImportQuestions}
        defaultSubject={subject}
        startIndex={questions.length}
      />

      {/* Şəkil Böyütmə (2-3x ölçüdə, tam ekran olmadan) */}
      {zoomedImage && (zoomedImage.startsWith('data:') || zoomedImage.startsWith('http') || zoomedImage.startsWith('/')) && (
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
      {/* Situasiya Əlavə Et Modalı */}
      {showSituationModal && (
        <div
          className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowSituationModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3.5 flex flex-col gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white">
                    Situasiya Əlavə Et
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Başlanğıc nömrəsini və sual sayını seçin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSituationModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold px-1.5 py-0.5 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Başlanğıc sual nömrəsi
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={situationStartNumber}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    if (raw === '') {
                      setSituationStartNumber('');
                    } else {
                      const val = parseInt(raw, 10);
                      setSituationStartNumber(Math.min(questions.length + 1, val));
                    }
                  }}
                  onBlur={() => {
                    if (situationStartNumber === '' || situationStartNumber < 1) {
                      setSituationStartNumber(1);
                    }
                  }}
                  className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Situasiya suallarının sayı
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={situationQuestionCount}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    if (raw === '') {
                      setSituationQuestionCount('');
                    } else {
                      const val = parseInt(raw, 10);
                      setSituationQuestionCount(Math.min(20, val));
                    }
                  }}
                  onBlur={() => {
                    if (situationQuestionCount === '' || situationQuestionCount < 1) {
                      setSituationQuestionCount(1);
                    }
                  }}
                  className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              {(() => {
                const start = Math.max(1, Math.min(questions.length + 1, Number(situationStartNumber) || 1));
                const count = Math.max(1, Math.min(20, Number(situationQuestionCount) || 1));
                const nums = Array.from({ length: count }, (_, i) => `№${start + i}`).join(', ');
                return `Situasiya sualları ${nums} nömrələri ilə ardıcıl yerləşdiriləcək.`;
              })()}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowSituationModal(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={handleConfirmAddSituation}
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shadow-sm cursor-pointer"
              >
                Əlavə et
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
