// src/pages/AiTestCreatorPage.tsx
// Yenidən qurulmuş EDUNEX AI Test Generatoru
// 1-11-ci siniflərin rəsmi dərslik proqramına uyğun 23 fənn, kontekst menyu, interaktiv test və çap kitabçası (OMR çıxarılıb)
import React, { useState, useEffect, useMemo } from 'react';
import { User, Test, Question, QuestionOption, ExamModel } from '../types';
import {
  ALL_SCHOOL_SUBJECTS,
  CURRICULUM_DATA,
  SubjectMetadata,
  SubjectCategory,
  getGradesForSubject,
  getTopicsFor,
  getSubjectMetadata
} from '../lib/curriculumData';
import { generateAiTest, GeneratedAiTestResult, cleanQuestionTextForDisplay } from '../lib/aiTestGenerator';
import { getOfficialArtiDimQuestions } from '../lib/artiDimQuestionBank';
import {
  AiTestEngineMode,
  DEFAULT_GEMINI_MODEL,
  buildModeSpecificPrompt,
  extractQuestionsArrayFromPayload,
  generateQuestionsWithGeminiDetailed,
  generateDiagramWithGemini,
  getStoredAiConfig,
  saveStoredAiConfig
} from '../lib/geminiAiService';
import { normalizeAiQuestionList } from '../lib/aiQuestionNormalizer';
import { VisualTestMode, VisualStyleMode, rasterizeQuestionVisuals, rasterizeSvgToPngDataUrl } from '../lib/aiDiagramRenderer';
import {
  isQuestionRepeatedInHistory,
  recordGeneratedQuestionsToHistory,
  getRecentNegativeStems,
  isQuestionRepeatedInBatch,
  validateQuestionQuality,
  getNextPedagogicalAngle
} from '../lib/questionDiversityEngine';
import { AiProvidersManagerModal } from '../components/AiProvidersManagerModal';
import { fetchAiProviders, executeAiGatewayGeneration, generateAiQuestionDiagram, AiProviderInfo } from '../lib/aiGatewayClient';
import { DocumentQuestionImportModal } from '../components/DocumentQuestionImportModal';
import { PdfMaterialTestPanel } from '../components/PdfMaterialTestPanel';
import { PdfExtractedPage } from '../lib/pdfMaterialExtractor';
import { MultiSubjectSelector, SubjectConfig } from '../components/MultiSubjectSelector';
import { DimExamConfigurator } from '../components/DimExamConfigurator';
import {
  ExamTrackType,
  DimGroupId,
  DIM_ADMISSION_GROUPS,
  BURAXILIS_EXAM_MODELS,
  getFullCurriculumScopeForSubject,
  MultiSubjectItemConfig
} from '../lib/dimExamModels';
import { api } from '../lib/api';
import { MathRenderer } from '../components/MathRenderer';
import { exportTestToProfessionalPdf } from '../lib/pdfTestExporter';
import { generateListeningTest, ListeningLanguage, ListeningLevel } from '../lib/listeningTestEngine';
import { ListeningAudioPlayer } from '../components/ListeningAudioPlayer';
import { UiSelect } from '../components/ui/Select';
import {
  Sparkles,
  Bot,
  GraduationCap,
  Headphones,
  Volume2,
  BookOpen,
  CheckSquare,
  Square,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  FileText,
  Printer,
  Download,
  Edit3,
  Trash2,
  Plus,
  Play,
  RotateCcw,
  Layers,
  HelpCircle,
  Clock,
  Award,
  Check,
  Search,
  Filter,
  X,
  ChevronRight,
  Save,
  AlertCircle,
  Brain,
  Cpu,
  Image as ImageIcon,
  Compass,
  Box,
  Ruler,
  Landmark,
  Zap,
  FolderOpen,
  Library,
  Lightbulb,
  Loader2
} from 'lucide-react';

interface AiTestCreatorPageProps {
  user: User;
  onBack: () => void;
  onOpenInteractiveEditor?: (testId: string) => void;
  onOpenOmrEditor?: (testId: string) => void;
  onTestSaved?: (test: Test, shouldShare?: boolean) => void;
}

// Helper to sanitize Azerbaijani characters for standard jsPDF fonts
function sanitizeForPdf(str: string): string {
  if (!str) return '';
  return str
    .replace(/ə/g, 'e')
    .replace(/Ə/g, 'E')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/[«»]/g, '"')
    .replace(/[–—]/g, '-');
}

export const AiTestCreatorPage: React.FC<AiTestCreatorPageProps> = ({
  user,
  onBack,
  onOpenInteractiveEditor,
  onOpenOmrEditor,
  onTestSaved
}) => {
  // Step: 1 = Fənn və Parametrlər, 2 = AI Generasiyası, 3 = Testə Baxış və Saxlama
  const [currentStep, setCurrentStep] = useState<number>(1);

  // 4 Test İstiqaməti: Bir Fənn, Blok, Buraxılış, PDF Dərs Materialı
  const [creationMode, setCreationMode] = useState<'single' | 'multi' | 'pdf'>('single');
  const [pdfPages, setPdfPages] = useState<PdfExtractedPage[]>([]);
  const [pdfDetectedTopics, setPdfDetectedTopics] = useState<string[]>([]);
  const [pdfQuestionCount, setPdfQuestionCount] = useState<number>(15);
  const [analyzingPdfTopics, setAnalyzingPdfTopics] = useState<boolean>(false);

  // DİM Qəbul (I-IV Qruplar), Buraxılış (9 və 11) və Çoxfənli Parametrləri
  const [examTrack, setExamTrack] = useState<ExamTrackType>('custom');
  const [selectedDimGroup, setSelectedDimGroup] = useState<DimGroupId>('I_RK');
  const [multiCustomGrade, setMultiCustomGrade] = useState<string>('all');
  const [dimSubjectsList, setDimSubjectsList] = useState<MultiSubjectItemConfig[]>([
    { id: 'sub_1', subject: 'Azərbaycan dili', questionCount: 20, topicsScope: 'all', selectedTopics: [] },
    { id: 'sub_2', subject: 'Riyaziyyat', questionCount: 25, topicsScope: 'all', selectedTopics: [] },
    { id: 'sub_3', subject: 'İngilis dili', questionCount: 15, topicsScope: 'all', selectedTopics: [] },
    { id: 'sub_4', subject: 'Tarix', questionCount: 10, topicsScope: 'all', selectedTopics: [] }
  ]);
  const [multiSubjects, setMultiSubjects] = useState<SubjectConfig[]>([
    { subject: 'Azərbaycan dili', questionCount: 20 },
    { subject: 'Riyaziyyat', questionCount: 25 },
    { subject: 'İngilis dili', questionCount: 15 },
    { subject: 'Tarix', questionCount: 10 },
  ]);

  // 1. Fənn Seçimi və Filtrlər
  const [selectedCategory, setSelectedCategory] = useState<SubjectCategory | 'all'>('all');
  const [subjectSearch, setSubjectSearch] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('Azərbaycan dili');

  // 2. Sinif Seçimi (Tək və ya Çoxsinifli 7-11 seçim rejimi)
  const [selectedGrade, setSelectedGrade] = useState<string>('8-ci sinif');
  const [selectedGrades, setSelectedGrades] = useState<string[]>(['8-ci sinif']);
  const [gradeMode, setGradeMode] = useState<'single' | 'multi' | 'bsq'>('single');

  // 3. Mövzuların İdarə Edilməsi
  const [topicSearch, setTopicSearch] = useState<string>('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);

  // 4. Sual Sayı və Çətinlik
  const [closedCount, setClosedCount] = useState<number>(15);
  const [openCount, setOpenCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'mixed'>('mixed');

  // AI Sual Mənbəyi Bölməsi: ARTİ, DİM və Hibrid (Multi-Provider AI Gateway & Rəsmi Baza)
  const [aiSourceMode, setAiSourceMode] = useState<AiTestEngineMode>('hybrid');
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => getStoredAiConfig().apiKey);
  const [showApiModal, setShowApiModal] = useState<boolean>(false);
  const [showAiGatewayModal, setShowAiGatewayModal] = useState<boolean>(false);
  const [activeAiProviders, setActiveAiProviders] = useState<AiProviderInfo[]>([]);
  const [tempApiKey, setTempApiKey] = useState<string>('');

  // AI Test Studio Enhancements
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [customDurationMinutes, setCustomDurationMinutes] = useState<number>(30);
  const [includeExplanations, setIncludeExplanations] = useState<boolean>(true);
  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<string[]>(['Nəzəri', 'Hesablama']);
  const [smartAiOptions, setSmartAiOptions] = useState({
    antiDuplicate: true,
    verifyAnswers: true,
    balanceOptions: true,
    gradeCheck: true,
    difficultyBalance: true,
    variantCount: 1
  });
  const [showSmartAiPanel, setShowSmartAiPanel] = useState<boolean>(false);
  const [showTopicsPanel, setShowTopicsPanel] = useState<boolean>(false);
  const [regeneratingQId, setRegeneratingQId] = useState<string | null>(null);
  const [showDocImportModal, setShowDocImportModal] = useState<boolean>(false);

  // Mərkəzi AI Provayderlərinin statusunu yüklə
  const refreshAiProvidersStatus = async () => {
    try {
      const list = await fetchAiProviders();
      setActiveAiProviders(list.filter(p => p.isConfigured));
    } catch (e) { }
  };

  useEffect(() => {
    refreshAiProvidersStatus();
  }, []);

  // Generasiya və Nəticə Vəziyyəti
  const [generating, setGenerating] = useState<boolean>(false);
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [generatedResult, setGeneratedResult] = useState<GeneratedAiTestResult | null>(null);
  const [aiGenerationMeta, setAiGenerationMeta] = useState<{
    isLiveAi: boolean;
    provider?: string;
    model?: string;
    latencyMs?: number;
    fallbackReason?: string;
  } | null>(null);
  const [editableQuestions, setEditableQuestions] = useState<Question[]>([]);
  const [testTitle, setTestTitle] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string>('');
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [showTeacherAnswerKey, setShowTeacherAnswerKey] = useState<boolean>(false);
  const [examTrackProfile, setExamTrackProfile] = useState<'buraxilis' | 'qrup_1' | 'qrup_2' | 'qrup_3' | 'qrup_4'>('buraxilis');
  const [visualMode, setVisualMode] = useState<VisualTestMode>('none');
  const [visualStyle, setVisualStyle] = useState<VisualStyleMode>('3d');
  const [diagramLoadingId, setDiagramLoadingId] = useState<string | null>(null);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  // PDF İxrac və Avtomatik Yoxlama Vəziyyəti (Tələb: Dəqiq 1 sm kənarlar, kəsilməyən suallar, KaTeX)
  const [pdfExporting, setPdfExporting] = useState<boolean>(false);
  const [pdfExportProgress, setPdfExportProgress] = useState<{ percent: number; message: string }>({
    percent: 0,
    message: ''
  });

  // 5. Xarici Dillər Üzrə Dinləmə (Listening) Testi Parametrləri (Bölmə 10)
  const isForeignLanguageSubject = useMemo(() => {
    const s = selectedSubject.toLowerCase().trim();
    return s.includes('ingilis') || s.includes('rus') || s.includes('alman') || s.includes('fransız') || s.includes('fransiz');
  }, [selectedSubject]);

  const [testFormat, setTestFormat] = useState<'standard' | 'listening'>('standard');
  const [listeningLevel, setListeningLevel] = useState<ListeningLevel>('A2');
  const [listeningSpeed, setListeningSpeed] = useState<number>(1.0);
  const [listeningMaxPlays, setListeningMaxPlays] = useState<number>(2);
  const [listeningVoiceGender, setListeningVoiceGender] = useState<'female' | 'male'>('female');
  const [listeningCustomAudioUrl, setListeningCustomAudioUrl] = useState<string>('');
  const [listeningPassage, setListeningPassage] = useState<string>('');

  // Fənn metadata
  const currentSubjectMeta = useMemo(() => {
    return getSubjectMetadata(selectedSubject) || ALL_SCHOOL_SUBJECTS[0];
  }, [selectedSubject]);

  // Bütün 1-ci sinifdən 11-ci sinfə qədər rəsmi siniflər (Tələb: Harda siniflər varsa 1-dən 11-ə kimi açılsın)
  const ALL_GRADES_1_TO_11 = [
    '1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif',
    '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif',
    '9-cu sinif', '10-cu sinif', '11-ci sinif'
  ];
  const validGradesForSubject = ALL_GRADES_1_TO_11;

  // Fənn dəyişdikdə sinfi və mövzuları sinxronlaşdır
  useEffect(() => {
    if (!validGradesForSubject.includes(selectedGrade)) {
      const nextGrade = validGradesForSubject.includes('8-ci sinif')
        ? '8-ci sinif'
        : validGradesForSubject[0] || '5-ci sinif';
      setSelectedGrade(nextGrade);
      setSelectedGrades([nextGrade]);
    }
  }, [selectedSubject, validGradesForSubject, selectedGrade]);

  // Sinif və ya fənn dəyişdikdə mövzuları yenilə və hamısını seç
  useEffect(() => {
    if (gradeMode === 'single') {
      const topics = getTopicsFor(selectedSubject, selectedGrade);
      setSelectedTopics(topics);
    } else {
      const list: string[] = [];
      selectedGrades.forEach(g => {
        const gTopics = getTopicsFor(selectedSubject, g);
        gTopics.forEach(t => {
          if (!list.includes(t)) list.push(t);
        });
      });
      setSelectedTopics(list);
    }
    setTopicSearch('');
  }, [selectedSubject, selectedGrade, selectedGrades, gradeMode]);

  // Mövcud mövzular
  const availableTopics = useMemo(() => {
    if (gradeMode === 'single') {
      return getTopicsFor(selectedSubject, selectedGrade);
    }
    const list: string[] = [];
    selectedGrades.forEach(g => {
      const gTopics = getTopicsFor(selectedSubject, g);
      gTopics.forEach(t => {
        if (!list.includes(t)) list.push(t);
      });
    });
    return list;
  }, [selectedSubject, selectedGrade, selectedGrades, gradeMode]);

  // Axtarış üzrə filtirlənmiş mövzular
  const filteredTopics = useMemo(() => {
    if (!topicSearch.trim()) return availableTopics;
    const q = topicSearch.toLowerCase().trim();
    return availableTopics.filter(t => t.toLowerCase().includes(q));
  }, [availableTopics, topicSearch]);

  // Axtarış və kateqoriya üzrə fənlər siyahısı
  const filteredSubjects = useMemo(() => {
    return ALL_SCHOOL_SUBJECTS.filter(s => {
      const matchCat = selectedCategory === 'all' || s.category === selectedCategory;
      const matchSearch =
        !subjectSearch.trim() ||
        s.name.toLowerCase().includes(subjectSearch.toLowerCase().trim()) ||
        s.description.toLowerCase().includes(subjectSearch.toLowerCase().trim());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, subjectSearch]);

  const handleToggleTopic = (topic: string) => {
    if (/dinləmə|listening|hörverstehen|аудирование/i.test(topic)) {
      setTestFormat('listening');
    }
    setSelectedTopics(prev =>
      prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic]
    );
  };

  const handleSelectAllTopics = () => {
    if (selectedTopics.length === availableTopics.length) {
      setSelectedTopics([]);
    } else {
      setSelectedTopics([...availableTopics]);
    }
  };

  const totalCount = closedCount + openCount;

  // Mərhələ 2: Şəkilli rejim aktivdirsə, hər tələb olunan sual üçün 3D/2D rəssam pipeline işə sal
  const enrichQuestionsWithVisuals = async (
    baseQuestions: Question[],
    subjectName: string,
    gradeLabel: string,
    useDirectGemini: boolean
  ): Promise<Question[]> => {
    const preRasterized = await rasterizeQuestionVisuals(baseQuestions);
    if (visualMode === 'none' || preRasterized.length === 0) {
      return preRasterized;
    }

    const needIndices: number[] = [];
    if (visualMode === 'visual') {
      preRasterized.forEach((q, idx) => {
        if (!q.image_url) needIndices.push(idx);
      });
    } else {
      const targetHalf = Math.max(1, Math.ceil(preRasterized.length / 2));
      preRasterized.forEach((q, idx) => {
        if (!q.image_url && q.needs_visual) needIndices.push(idx);
      });
      if (needIndices.length < targetHalf) {
        preRasterized.forEach((q, idx) => {
          if (needIndices.length < targetHalf && !q.image_url && !needIndices.includes(idx)) {
            needIndices.push(idx);
          }
        });
      }
    }

    if (needIndices.length === 0) return preRasterized;

    const updated = [...preRasterized];
    let completed = 0;
    const concurrency = 3;
    let cursor = 0;

    const worker = async () => {
      while (cursor < needIndices.length) {
        const currentPtr = cursor++;
        const qIdx = needIndices[currentPtr];
        const q = updated[qIdx];
        setProgressMsg(
          `«${subjectName}» üçün ${visualStyle === 'technical' ? '2D çertyoj' : '3D həcmli illüstrasiya'} hazırlanır (${completed + 1}/${needIndices.length})...`
        );

        try {
          const diagramRes = useDirectGemini && geminiApiKey.trim()
            ? await generateDiagramWithGemini(geminiApiKey.trim(), {
              questionText: q.question_text,
              options: q.options,
              visualSpec: q.visual_spec,
              visualStyle,
              subject: q.subject || subjectName,
              grade: q.grade ? `${q.grade}-ci sinif` : gradeLabel
            })
            : await generateAiQuestionDiagram({
              questionText: q.question_text,
              options: q.options,
              visualSpec: q.visual_spec,
              visualStyle,
              subject: q.subject || subjectName,
              grade: q.grade ? `${q.grade}-ci sinif` : gradeLabel
            });

          if (diagramRes.success && diagramRes.svg_diagram) {
            const pngUrl = await rasterizeSvgToPngDataUrl(diagramRes.svg_diagram);
            if (pngUrl) {
              updated[qIdx] = { ...q, image_url: pngUrl };
            }
          }
        } catch (diagErr) {
          console.warn(`[Visual Enrichment Warning] Sual ${qIdx + 1}:`, diagErr);
        } finally {
          completed++;
          setProgressMsg(
            `«${subjectName}» üzrə 3D/elmi təsvirlər çəkilir (${completed}/${needIndices.length})...`
          );
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, needIndices.length) }, worker));
    return updated;
  };

  // ARTİ, DİM və Hibrid bölmələri üzrə sual tərtibatı mühərriki
  const fetchQuestionsWithEngine = async (params: {
    subject: string;
    grade: string;
    topics: string[];
    closedCount: number;
    openCount: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    mode: AiTestEngineMode;
    examModel: ExamModel;
  }): Promise<Question[]> => {
    const reqTotal = Math.max(1, params.closedCount + params.openCount);
    const modeBadge = params.mode === 'arti' ? 'ARTİ' : params.mode === 'dim' ? 'DİM' : 'Hibrid';
    let collectedAiQuestions: Question[] = [];
    let lastAiError = '';

    // Əgər React state hələ boşdursa, serverdəki aktiv AI provayderlərini təzələ
    let currentProviders = activeAiProviders;
    if (currentProviders.length === 0) {
      try {
        const fresh = await fetchAiProviders();
        currentProviders = fresh.filter(p => p.isConfigured);
        if (currentProviders.length > 0) {
          setActiveAiProviders(currentProviders);
        }
      } catch { }
    }

    // 1. Mərkəzi AI Gateway vasitəsilə canlı generasiya (böyük saylar üçün 12 suallıq paketlərlə)
    if (currentProviders.length > 0) {
      try {
        const topProvider = currentProviders[0];
        const activeModelLabel = topProvider.defaultModel || DEFAULT_GEMINI_MODEL;
        const MAX_BATCH = 12;
        const batches: Array<{ closed: number; open: number }> = [];
        let remClosed = Math.max(0, params.closedCount);
        let remOpen = Math.max(0, params.openCount);

        while (remClosed + remOpen > 0) {
          const bClosed = Math.min(remClosed, MAX_BATCH);
          remClosed -= bClosed;
          const bOpen = Math.min(remOpen, MAX_BATCH - bClosed);
          remOpen -= bOpen;
          batches.push({ closed: bClosed, open: bOpen });
        }

        const extraStems: string[] = [...getRecentNegativeStems(params.subject, 30)];
        let usedModel = activeModelLabel;
        let usedProvider = topProvider.name;
        let totalLatency = 0;

        const isMathSubject = /riyaziyyat|cəbr|həndəsə/i.test(params.subject);
        const sessionNonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

        for (let bIdx = 0; bIdx < batches.length; bIdx++) {
          const batch = batches[bIdx];
          setProgressMsg(
            batches.length > 1
              ? `AI Gateway (${usedModel}): «${params.subject}» üzrə paket ${bIdx + 1}/${batches.length} hazırlanır...`
              : `AI Gateway (${usedModel}): «${params.subject}» üzrə ${modeBadge} standartında suallar hazırlanır...`
          );

          let prompt = buildModeSpecificPrompt({
            subject: params.subject,
            grade: params.grade,
            topics: params.topics,
            closedCount: batch.closed,
            openCount: batch.open,
            difficulty: params.difficulty,
            examModel: params.examModel,
            mode: params.mode,
            visualMode,
            visualStyle,
            extraNegativeStems: extraStems
          });

          // AI Test Studio: Prioritize teacher's custom prompt + smart AI constraints
          const studioDirectives: string[] = [];
          const rotatedAngle = getNextPedagogicalAngle(params.subject);
          studioDirectives.push(`UNİKAL SESSİYA KODU: ${sessionNonce}-${bIdx + 1} | ƏSAS YANAŞMA BUCAĞI: ${rotatedAngle}. (Əvvəlki testlərdən TAMAMİLƏ FƏRQLİ yeni suallar yarat; giriş və ya ən bəsit standart sualları təkrarlama).`);
          if (customPrompt.trim()) {
            studioDirectives.push(`MÜƏLLİMİN ƏSAS TAPŞIRIĞI (BİRİNCİ DƏRƏCƏLİ PRIORİTET):\n${customPrompt.trim()}`);
          }
          if (isMathSubject) {
            studioDirectives.push(
              'RİYAZİ MÜXTƏLİFLİK QAYDASI (MƏCBURİ): Eyni test daxilində yalnız rəqəmləri və ya dəyişənləri dəyişdirməklə oxşar şablon suallar YARATMA. Məntiqi mühakimə, hesablama, real-həyat tətbiqetmə, təhlil, həndəsi/qrafiki interpretasiya və tərs məsələ tiplərini qarışdır. Bütün riyazi hesablamaları iki dəfə yoxla.'
            );
          }
          if (selectedQuestionTypes.length > 0) {
            studioDirectives.push(`Sual növləri bölgüsü (mümkün qədər balanslı qarışdır): ${selectedQuestionTypes.join(', ')}.`);
          }
          studioDirectives.push(includeExplanations ? 'Hər sual üçün qısa və aydın elmi izah (explanation) yaz.' : 'İzah sahəsini boş saxla.');
          if (smartAiOptions.antiDuplicate) studioDirectives.push('Təkrarlanan və quruluşca oxşar suallar yaratma; hər sual fərqli məntiq və şərtə əsaslansın.');
          if (smartAiOptions.verifyAnswers) studioDirectives.push('Hər sualın düzgün cavabını riyazi/elmi cəhətdən yoxla və yanlış variantları məntiqli distraktorlar kimi qur.');
          if (smartAiOptions.balanceOptions) studioDirectives.push('Düzgün cavabları A, B, C, D, E variantları arasında bərabər payla.');
          if (smartAiOptions.gradeCheck) studioDirectives.push(`Suallar tam olaraq ${params.grade} səviyyəsinə uyğun olsun.`);
          if (smartAiOptions.variantCount > 1) studioDirectives.push(`Bu test ${smartAiOptions.variantCount} fərqli variant məntiqi ilə müxtəlif şərtlərdən qurulsun.`);

          if (studioDirectives.length > 0) {
            prompt = `${studioDirectives.join('\n')}\n\n${prompt}`;
          }

          const gatewayRes = await executeAiGatewayGeneration({
            prompt,
            responseFormat: 'json',
            temperature: 0.85,
            maxTokens: 16384
          });

          usedModel = gatewayRes.model || usedModel;
          usedProvider = gatewayRes.provider || usedProvider;
          totalLatency += gatewayRes.latencyMs || 0;

          const list = extractQuestionsArrayFromPayload(gatewayRes.parsedJson);
          const normalized = normalizeAiQuestionList(list, {
            subject: params.subject,
            grade: params.grade,
            examModel: params.examModel,
            topics: params.topics,
            modeBadge,
            sourcePrefix: 'gateway'
          });

          // Quality Control & Structural Deduplication Pass
          for (const q of normalized) {
            extraStems.push(q.question_text);
            const qc = validateQuestionQuality(q);
            if (!qc.ok) continue;
            if (smartAiOptions.antiDuplicate) {
              if (isQuestionRepeatedInBatch(q.question_text, collectedAiQuestions)) continue;
              if (isQuestionRepeatedInHistory(q.question_text, params.subject)) continue;
            }
            collectedAiQuestions.push(q);
          }
        }

        // Replacement pass if quality control filtered out duplicates/clones
        if (collectedAiQuestions.length < reqTotal) {
          const deficit = reqTotal - collectedAiQuestions.length;
          setProgressMsg(`Keyfiyyət nəzarəti: ${deficit} ədəd təkrarsız yeni sual hazırlanır...`);
          const replPrompt = `${isMathSubject ? 'RİYAZİ MÜXTƏLİFLİK: Yalnız rəqəm dəyişməsi ETMƏ, tam yeni həll üsullu suallar yaz.\n' : ''}Əvvəlki və mövcud suallardan TAMAMİLƏ FƏRQLİ ${deficit} ədəd yeni sual yarat.\n\n` + buildModeSpecificPrompt({
            subject: params.subject,
            grade: params.grade,
            topics: params.topics,
            closedCount: deficit,
            openCount: 0,
            difficulty: params.difficulty,
            examModel: params.examModel,
            mode: params.mode,
            visualMode,
            visualStyle,
            extraNegativeStems: extraStems
          });
          try {
            const replRes = await executeAiGatewayGeneration({
              prompt: replPrompt,
              responseFormat: 'json',
              temperature: 0.9,
              maxTokens: 12000
            });
            const replNorm = normalizeAiQuestionList(extractQuestionsArrayFromPayload(replRes.parsedJson), {
              subject: params.subject,
              grade: params.grade,
              examModel: params.examModel,
              topics: params.topics,
              modeBadge,
              sourcePrefix: 'gateway_qc'
            });
            for (const q of replNorm) {
              if (collectedAiQuestions.length >= reqTotal) break;
              const qc = validateQuestionQuality(q);
              if (!qc.ok) continue;
              if (isQuestionRepeatedInBatch(q.question_text, collectedAiQuestions)) continue;
              collectedAiQuestions.push(q);
            }
          } catch { }
        }

        if (collectedAiQuestions.length > 0) {
          recordGeneratedQuestionsToHistory(collectedAiQuestions, params.subject, params.topics[0] || '');
          setAiGenerationMeta({
            isLiveAi: true,
            provider: usedProvider,
            model: usedModel,
            latencyMs: totalLatency
          });
          if (collectedAiQuestions.length >= reqTotal) {
            return await enrichQuestionsWithVisuals(collectedAiQuestions.slice(0, reqTotal), params.subject, params.grade, false);
          }
        }
      } catch (gwErr: any) {
        lastAiError = gwErr.message || 'AI Gateway xətası';
        console.warn(`[AI Gateway Warning] ${lastAiError}. Ehtiyat mexanizminə keçid edilir.`);
      }
    }

    // 2. Lokal brauzer API açarı ilə Google Gemini canlı generasiya (Gateway açarı yoxdursa və ya çatışmırsa)
    if (collectedAiQuestions.length < reqTotal && geminiApiKey && geminiApiKey.trim()) {
      try {
        const remaining = reqTotal - collectedAiQuestions.length;
        const alreadyClosed = collectedAiQuestions.filter(q => q.question_type === 'single_choice').length;
        const alreadyOpen = collectedAiQuestions.length - alreadyClosed;
        const needClosed = Math.max(0, params.closedCount - alreadyClosed);
        const needOpen = Math.max(0, Math.min(params.openCount - alreadyOpen, remaining - needClosed));

        setProgressMsg(`Gemini (${DEFAULT_GEMINI_MODEL}): «${params.subject}» üzrə ${modeBadge} standartında suallar hazırlanır...`);
        const geminiRes = await generateQuestionsWithGeminiDetailed({
          subject: params.subject,
          grade: params.grade,
          topics: params.topics,
          closedCount: needClosed > 0 || needOpen > 0 ? needClosed : remaining,
          openCount: needOpen,
          difficulty: params.difficulty,
          examModel: params.examModel,
          mode: params.mode,
          visualMode,
          visualStyle,
          extraNegativeStems: collectedAiQuestions.map(q => q.question_text)
        }, geminiApiKey.trim());

        if (geminiRes.questions.length > 0) {
          collectedAiQuestions = [...collectedAiQuestions, ...geminiRes.questions];
          setAiGenerationMeta({
            isLiveAi: true,
            provider: 'Google Gemini',
            model: geminiRes.model,
            latencyMs: geminiRes.latencyMs
          });
          if (collectedAiQuestions.length >= reqTotal) {
            return await enrichQuestionsWithVisuals(collectedAiQuestions.slice(0, reqTotal), params.subject, params.grade, true);
          }
        }
      } catch (apiErr: any) {
        lastAiError = apiErr.message || 'Gemini API xətası';
        console.warn(`[Gemini API Warning] ${lastAiError}. Offline ${modeBadge} standart bazasına keçid edilir.`);
      }
    }

    if (collectedAiQuestions.length === 0) {
      setAiGenerationMeta({
        isLiveAi: false,
        fallbackReason: lastAiError || 'Canlı AI açarı quraşdırılmadığı üçün lokal baza istifadə edildi'
      });
    }

    // 3. Canlı API açarı olmadıqda və ya sual sayı çatışmadıqda rəsmi ARTİ/DİM bazası
    const remainingNeeded = reqTotal - collectedAiQuestions.length;
    setProgressMsg(`«${params.subject}» üzrə ${modeBadge} rəsmi standart bazasından suallar toplanır...`);
    const sourceParam = params.mode === 'arti' ? 'ARTİ' : params.mode === 'dim' ? 'DİM' : undefined;
    const officialBankRaw = remainingNeeded > 0
      ? getOfficialArtiDimQuestions({
        subject: params.subject,
        grade: params.grade,
        topics: params.topics,
        count: remainingNeeded,
        difficulty: params.difficulty,
        source: sourceParam
      })
      : [];
    const officialBank = officialBankRaw.filter(
      (q) => !isQuestionRepeatedInHistory(q.question_text, params.subject)
    );
    if (officialBank.length > 0) {
      recordGeneratedQuestionsToHistory(officialBank, params.subject, params.topics[0] || '');
    }

    const combinedSoFar = [...collectedAiQuestions, ...officialBank];
    if (combinedSoFar.length >= reqTotal) {
      return await enrichQuestionsWithVisuals(combinedSoFar.slice(0, reqTotal), params.subject, params.grade, false);
    }

    // 4. Əgər bazada say azdırsa, yerli sinif-uyğun generatorla çatışmayan hissəni tamamla
    const rem = reqTotal - combinedSoFar.length;
    const subResult = await generateAiTest({
      grade: params.grade,
      subject: params.subject,
      selectedTopics: params.topics,
      testMode: 'interactive',
      closedCount: Math.round(rem * 0.8),
      openCount: rem - Math.round(rem * 0.8),
      difficulty: params.difficulty
    });

    const cleanedGen = (subResult.questions || []).map(q => ({
      ...q,
      question_text: `[${modeBadge}] ${cleanQuestionTextForDisplay(q.question_text)}`,
      explanation: q.explanation || `Bu sual ${modeBadge} standartlarına uyğun olaraq ${params.subject} proqramı əsasında tərtib edilmişdir.`
    }));

    return await enrichQuestionsWithVisuals([...combinedSoFar, ...cleanedGen].slice(0, reqTotal), params.subject, params.grade, false);
  };

  // Tək sual üçün AI ilə 3D/2D diaqram yarat və ya yenilə
  const handleGenerateDiagramForQuestion = async (q: Question) => {
    const promptText = (q.question_text || '').trim();
    if (!promptText) return;
    setDiagramLoadingId(q.id);
    try {
      const payload = {
        questionText: promptText,
        options: q.options,
        visualSpec: q.visual_spec,
        visualStyle,
        subject: q.subject || selectedSubject,
        grade: q.grade ? `${q.grade}-ci sinif` : selectedGrade
      };
      const res = activeAiProviders.length === 0 && geminiApiKey.trim()
        ? await generateDiagramWithGemini(geminiApiKey.trim(), payload)
        : await generateAiQuestionDiagram(payload);

      if (!res.success || !res.svg_diagram) {
        alert(res.error || 'Diaqram yaradıla bilmədi.');
        return;
      }
      const pngUrl = await rasterizeSvgToPngDataUrl(res.svg_diagram);
      if (pngUrl) {
        setEditableQuestions(prev =>
          prev.map(item => (item.id === q.id ? { ...item, image_url: pngUrl } : item))
        );
      }
    } finally {
      setDiagramLoadingId(null);
    }
  };

  const renderVisualModeSelector = () => {
    const options: Array<{ id: VisualTestMode; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'none', label: 'Standart (mətn / formul)', desc: 'Yalnız mətn və riyazi düsturlar', icon: FileText },
      { id: 'mixed', label: 'Qarışıq (şəkilli + mətn)', desc: 'Sualların ~50%-i 3D/2D təsvirlə', icon: ImageIcon },
      { id: 'visual', label: 'Tam şəkilli / 3D sxemli', desc: 'Bütün suallar uyğun elmi təsvirlə', icon: Compass },
    ];
    const styles: Array<{ id: VisualStyleMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: '3d', label: '3D həcmli (kölgəli)', icon: Box },
      { id: 'auto', label: 'Avtomatik (3D + 2D)', icon: Sparkles },
      { id: 'technical', label: 'Dəqiq 2D çertyoj', icon: Ruler },
    ];
    return (
      <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Şəkilli və 3D diaqram rejimi
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
            2-mərhələli diaqram generatoru
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {options.map((opt) => {
            const active = visualMode === opt.id;
            const OptIcon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVisualMode(opt.id)}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${active
                    ? 'border-[#155EEF] bg-[#155EEF]/5 dark:bg-[#155EEF]/15 dark:border-[#155EEF]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
              >
                <div className={`text-xs font-semibold flex items-center gap-2 ${active ? 'text-[#155EEF] dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'}`}>
                  <OptIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{opt.desc}</div>
              </button>
            );
          })}
        </div>

        {visualMode !== 'none' && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Təsvir üslubu:</span>
            {styles.map((st) => {
              const stActive = visualStyle === st.id;
              const StIcon = st.icon;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setVisualStyle(st.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${stActive
                      ? 'bg-[#155EEF] text-white border-[#155EEF]'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                  <StIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // PDF Dərs Materialından Mövzu Təhlili
  const handleAnalyzePdfTopics = async () => {
    const selected = pdfPages.filter((p) => p.selected && p.text.trim().length > 0);
    if (selected.length === 0) {
      alert('Zəhmət olmasa əvvəlcə mətni olan PDF səhifələri seçin (skan olunmuş səhifələr üçün OCR düyməsini basın).');
      return;
    }
    setAnalyzingPdfTopics(true);
    try {
      const materialText = selected
        .map((p) => `[${p.fileName} - Səhifə ${p.pageNumber}]\n${p.text}`)
        .join('\n\n')
        .slice(0, 14000);

      const prompt = `Aşağıdakı dərs materialının əsas mövzularını və açar anlayışlarını müəyyən et və yalnız JSON massivi şəklində qaytar (məsələn: ["Mövzu 1", "Mövzu 2"]).\n\nMATERIAL:\n${materialText}`;

      let rawTopics: string[] = [];
      try {
        const gw = await executeAiGatewayGeneration({
          prompt,
          systemPrompt: 'Yalnız JSON string massivi qaytar.',
          responseFormat: 'json',
          temperature: 0.2,
          maxTokens: 500,
        });
        if (Array.isArray(gw.parsedJson)) rawTopics = gw.parsedJson;
      } catch {
        if (geminiApiKey.trim()) {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DEFAULT_GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`;
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
            }),
          });
          if (res.ok) {
            const j = await res.json();
            const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
            const parsed = JSON.parse(txt);
            if (Array.isArray(parsed)) rawTopics = parsed;
          }
        }
      }

      if (rawTopics.length > 0) {
        setPdfDetectedTopics(rawTopics.map((x) => String(x).trim()).filter(Boolean).slice(0, 12));
      } else {
        alert('AI provayderi aktiv deyil və ya mövzu çıxarıla bilmədi. Zəhmət olmasa AI API açarını yoxlayın.');
      }
    } catch (err: any) {
      alert('Mövzu təhlili zamanı xəta: ' + (err.message || 'Xəta'));
    } finally {
      setAnalyzingPdfTopics(false);
    }
  };

  // PDF Dərs Materialından Yalnız Materiala Əsaslanan Test Generasiyası
  const handleGenerateFromPdf = async () => {
    const selected = pdfPages.filter((p) => p.selected && p.text.trim().length > 0);
    if (selected.length === 0) {
      alert('Seçilmiş səhifələrdə oxunaqlı mətn yoxdur. Əgər PDF skan edilmişdirsə, əvvəlcə OCR düyməsini basın.');
      return;
    }

    setGenerating(true);
    setCurrentStep(2);
    setProgressMsg('PDF dərs materialı təhlil edilir və suallar hazırlanır...');
    setAiGenerationMeta(null);

    try {
      const materialText = selected
        .map((p) => `[Mənbə: ${p.fileName} | Səhifə ${p.pageNumber}]\n${p.text}`)
        .join('\n\n')
        .slice(0, 24000);

      const diffText =
        difficulty === 'easy'
          ? 'Asan (əsas anlayışlar və birbaşa faktlar)'
          : difficulty === 'medium'
            ? 'Orta (tətbiq və müqayisə)'
            : difficulty === 'hard'
              ? 'Çətin (dərin təhlil və məntiqi nəticə)'
              : 'Qarışıq (Asan, Orta və Çətin sualların balansı)';

      const prompt = `Sən peşəkar Azərbaycan dili və fənn müəllimisən.
AŞAĞIDAKI PDF DƏRS MATERİALINA ƏSASƏN DƏQİQ ${pdfQuestionCount} ƏDƏD TEST SUALI HAZIRLA.

VACİB QAYDALAR:
1. YALNIZ aşağıdakı verilmiş PDF materialına əsaslan. Materialdan kənar fakt uydurma!
2. Təkrar suallar və ya yalnız rəqəmləri dəyişdirilmiş eyni suallar yaratma.
3. Çətinlik səviyyəsi: ${diffText}.
4. Hər sualda 5 cavab variantı (A, B, C, D, E) və yalnız 1 düzgün cavab olsun.
5. Riyazi düsturlar varsa LaTeX ($...$) formatında yaz. Azərbaycan dilinin orfoqrafiyasına tam riayət et.
6. Hər sualın "topic" sahəsində mövzunu, "source_reference" sahəsində isə materialın hansı fayl və səhifəsinə əsaslandığını göstər (məs: "${selected[0].fileName} • Səhifə ${selected[0].pageNumber}").
7. Çıxışı YALNIZ aşağıdakı JSON formatında qaytar:
{
  "questions": [
    {
      "question_text": "...",
      "options": [
        {"label": "A", "text": "..."},
        {"label": "B", "text": "..."},
        {"label": "C", "text": "..."},
        {"label": "D", "text": "..."},
        {"label": "E", "text": "..."}
      ],
      "correct_answer": "A",
      "explanation": "...",
      "topic": "...",
      "source_reference": "..."
    }
  ]
}

DƏRS MATERİALI:
${materialText}`;

      let rawQuestions: any[] = [];
      let providerUsed = 'AI Gateway';
      let modelUsed = DEFAULT_GEMINI_MODEL;

      const BATCH_SIZE = 10;
      const batchCounts: number[] = [];
      let remaining = pdfQuestionCount;
      while (remaining > 0) {
        const take = Math.min(BATCH_SIZE, remaining);
        batchCounts.push(take);
        remaining -= take;
      }

      for (let bIdx = 0; bIdx < batchCounts.length; bIdx++) {
        const countForBatch = batchCounts[bIdx];
        setProgressMsg(`PDF materialından suallar hazırlanır (${rawQuestions.length}/${pdfQuestionCount})...`);
        const avoidNote = rawQuestions.length > 0
          ? `\nARTIQ YARADILMIŞ BU SUALLARI TƏKRAR ETMƏ:\n${rawQuestions.map((q: any, i: number) => `${i + 1}. ${String(q.question_text || '').slice(0, 90)}`).join('\n')}\n`
          : '';
        const batchPrompt = prompt.replace(
          `DƏQİQ ${pdfQuestionCount} ƏDƏD TEST SUALI HAZIRLA.`,
          `DƏQİQ ${countForBatch} ƏDƏD TEST SUALI HAZIRLA.${avoidNote}`
        );

        let batchRaw: any[] = [];
        try {
          const gw = await executeAiGatewayGeneration({
            prompt: batchPrompt,
            systemPrompt: 'Yalnız verilmiş PDF materialına əsaslanan düzgün JSON qaytar.',
            responseFormat: 'json',
            temperature: 0.35,
            maxTokens: 16384,
          });
          batchRaw = extractQuestionsArrayFromPayload(gw.parsedJson || gw.text);
          providerUsed = gw.provider || 'AI Gateway';
          modelUsed = gw.model || DEFAULT_GEMINI_MODEL;
        } catch (gwErr: any) {
          if (!geminiApiKey.trim()) {
            throw new Error(gwErr?.message || 'AI Gateway və ya Gemini API açarı qoşulmayıb. Tənzimləmələrdən API açarı daxil edin.');
          }
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DEFAULT_GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`;
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: batchPrompt }] }],
              generationConfig: { temperature: 0.35, maxOutputTokens: 16384, responseMimeType: 'application/json' },
            }),
          });
          if (!res.ok) {
            throw new Error(`Gemini API xətası (${res.status}). API açarını və limiti yoxlayın.`);
          }
          const json = await res.json();
          const txt = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          batchRaw = extractQuestionsArrayFromPayload(txt);
          providerUsed = 'Google Gemini';
        }
        if (batchRaw && batchRaw.length > 0) {
          rawQuestions.push(...batchRaw);
        }
      }

      if (!rawQuestions || rawQuestions.length === 0) {
        throw new Error('AI materialdan sual yarada bilmədi. Zəhmət olmasa daha aydın mətnli səhifələr seçib yenidən cəhd edin.');
      }

      const normalized = normalizeAiQuestionList(rawQuestions, {
        subject: pdfDetectedTopics[0] || 'PDF Dərs Materialı',
        grade: selectedGrade,
      }).map((q: any, idx: number) => ({
        ...q,
        id: `pdf-q-${Date.now()}-${idx}`,
        order_index: idx,
        explanation: q.source_reference
          ? `[Mənbə: ${q.source_reference}] ${q.explanation || ''}`.trim()
          : q.explanation,
      }));

      const firstFile = selected[0].fileName.replace(/\.pdf$/i, '');
      const title = `PDF Test: ${firstFile} (${normalized.length} sual)`;

      setAiGenerationMeta({ isLiveAi: true, provider: providerUsed, model: modelUsed });
      setGeneratedResult({
        title,
        exam_model: 'Sinif imtahanı',
        grade_group: selectedGrade,
        subject: pdfDetectedTopics[0] || firstFile,
        topics: pdfDetectedTopics,
        duration_minutes: Math.max(15, normalized.length * 2),
        total_questions: normalized.length,
        closed_questions_count: normalized.length,
        open_questions_count: 0,
        total_points: normalized.length,
        test_mode: 'interactive',
        test_type: 'ai',
        questions: normalized,
        answer_key: {},
        topic_breakdown: {},
        summary: `«${firstFile}» PDF materialının ${selected.length} səhifəsi əsasında ${normalized.length} sual hazırlandı.`,
      });
      setEditableQuestions(normalized);
      setTestTitle(title);
      setCurrentStep(3);
    } catch (err: any) {
      alert('PDF-dən test yaradılarkən xəta: ' + (err.message || 'Naməlum xəta'));
      setCurrentStep(1);
    } finally {
      setGenerating(false);
    }
  };

  // AI ilə Test Hazırla Funksiyası (Tək və Çoxfənli İnteqrasiyası)
  const handleGenerate = async () => {
    setAiGenerationMeta(null);
    // ÇOXFƏNLİ / DİM QƏBUL / BURAXILIŞ TEST GENERASİYASI
    if (creationMode === 'multi') {
      if (dimSubjectsList.length === 0) {
        alert('Zəhmət olmasa ən azı bir fənn seçin.');
        return;
      }
      const totalMultiCount = dimSubjectsList.reduce((sum, s) => sum + (s.questionCount || 0), 0);
      if (totalMultiCount <= 0) {
        alert('Ümumi sual sayı 0-dan böyük olmalıdır.');
        return;
      }

      setGenerating(true);
      setCurrentStep(2);

      const allGeneratedQuestions: Question[] = [];

      try {
        for (let i = 0; i < dimSubjectsList.length; i++) {
          const subConfig = dimSubjectsList[i];
          setProgressMsg(`«${subConfig.subject}» fənni üzrə ${subConfig.questionCount} sual hazırlanır (${i + 1}/${dimSubjectsList.length})...`);
          await new Promise(r => setTimeout(r, 400));

          // 1.4: Fənn üzrə seçilmiş mövzular və ya seçilmiş sinfin/DİM proqramı
          const subGrade = examTrack === 'buraxilis_4'
            ? '4-cü sinif'
            : examTrack === 'buraxilis_9'
              ? '9-cu sinif'
              : examTrack === 'buraxilis_11'
                ? '11-ci sinif'
                : examTrack === 'dim_admission'
                  ? '11-ci sinif (DİM Qəbul)'
                  : (multiCustomGrade !== 'all' ? multiCustomGrade : selectedGrade);

          let subTopics: string[] = [];
          if (subConfig.selectedTopics && subConfig.selectedTopics.length > 0) {
            subTopics = subConfig.selectedTopics;
          } else if (examTrack === 'custom' && multiCustomGrade !== 'all') {
            subTopics = getTopicsFor(subConfig.subject, multiCustomGrade);
          } else {
            const scope = examTrack === 'buraxilis_4' ? 'primary_1_4' : examTrack === 'buraxilis_9' ? 'full_5_9' : 'full_5_11';
            const fullScope = getFullCurriculumScopeForSubject(subConfig.subject, scope);
            subTopics = fullScope.allTopicsFlat.length > 0 ? fullScope.allTopicsFlat : [subConfig.subject];
          }

          const qCount = Math.max(1, subConfig.questionCount);
          const subClosedCount = Math.max(1, Math.round(qCount * 0.8));
          const subOpenCount = Math.max(0, qCount - subClosedCount);

          const subQuestions = await fetchQuestionsWithEngine({
            subject: subConfig.subject,
            grade: subGrade,
            topics: subTopics,
            closedCount: subClosedCount,
            openCount: subOpenCount,
            difficulty,
            mode: aiSourceMode,
            examModel: examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11' ? 'Buraxılış imtahanı' : examTrack === 'dim_admission' ? 'Blok imtahanı' : 'Sinif imtahanı'
          });

          // Hər sualın məlumatında fənnin adı saxlanılır və digər fənlərlə qarışdırılmır
          const tagged = subQuestions.map((q, qIdx) => ({
            ...q,
            question_text: cleanQuestionTextForDisplay(q.question_text),
            subject: subConfig.subject,
            order_index: allGeneratedQuestions.length + qIdx
          }));
          allGeneratedQuestions.push(...tagged);
        }

        // İmtahan növünə uyğun rəsmi başlıq
        let combinedTitle = '';
        let examModelLabel: any = 'Sinif imtahanı';

        if (examTrack === 'dim_admission') {
          const grp = DIM_ADMISSION_GROUPS.find(g => g.id === selectedDimGroup);
          combinedTitle = `DİM Qəbul Sınaq İmtahanı (${grp ? grp.shortName : 'Blok'}: ${dimSubjectsList.map(s => `${s.subject} - ${s.questionCount}`).join(', ')})`;
          examModelLabel = 'Blok imtahanı';
        } else if (examTrack === 'buraxilis_4') {
          combinedTitle = `4-cü Sinif Buraxılış / Monitorinq İmtahanı (${dimSubjectsList.map(s => `${s.subject} - ${s.questionCount}`).join(', ')})`;
          examModelLabel = 'Buraxılış imtahanı';
        } else if (examTrack === 'buraxilis_9') {
          combinedTitle = `9-cu Sinif Buraxılış Sınaq İmtahanı (85 sual: Az dili - 30, Riyaziyyat - 25, İngilis dili - 30)`;
          examModelLabel = 'Buraxılış imtahanı';
        } else if (examTrack === 'buraxilis_11') {
          combinedTitle = `11-ci Sinif Buraxılış Sınaq İmtahanı (85 sual: Az dili - 30, Riyaziyyat - 25, İngilis dili - 30)`;
          examModelLabel = 'Buraxılış imtahanı';
        } else {
          combinedTitle = `Çoxfənli Sınaq İmtahanı (${dimSubjectsList.map(s => `${s.subject}: ${s.questionCount}`).join(', ')})`;
          examModelLabel = 'Sinif imtahanı';
        }

        const combinedSubject = dimSubjectsList.map(s => s.subject).join(', ');

        setGeneratedResult({
          title: combinedTitle,
          exam_model: examModelLabel,
          grade_group: examTrack === 'buraxilis_9' ? '9-cu sinif' : examTrack === 'buraxilis_11' ? '11-ci sinif' : examTrack === 'dim_admission' ? '11-ci sinif (Qəbul)' : (multiCustomGrade !== 'all' ? multiCustomGrade : selectedGrade),
          subject: combinedSubject,
          topics: dimSubjectsList.map(s => s.subject),
          duration_minutes: Math.max(15, allGeneratedQuestions.length * 2),
          total_questions: allGeneratedQuestions.length,
          closed_questions_count: allGeneratedQuestions.filter(q => q.question_type === 'single_choice').length,
          open_questions_count: allGeneratedQuestions.filter(q => q.question_type !== 'single_choice').length,
          total_points: allGeneratedQuestions.reduce((sum, q) => sum + (q.points || 1), 0),
          test_mode: 'interactive',
          test_type: 'ai',
          questions: allGeneratedQuestions,
          answer_key: {},
          topic_breakdown: {},
          summary: `${dimSubjectsList.length} fəndən ümumi ${allGeneratedQuestions.length} sual tərtib edildi.`
        });
        setEditableQuestions(allGeneratedQuestions);
        setTestTitle(combinedTitle);
        setCurrentStep(3);
      } catch (err: any) {
        alert('Xəta: ' + (err.message || 'Çoxfənli test hazırlanarkən xəta baş verdi'));
        setCurrentStep(1);
      } finally {
        setGenerating(false);
      }
      return;
    }

    // DİNLƏMƏ (LISTENING) TEST GENERASİYASI (Bölmə 10)
    const isListeningRequested =
      (creationMode === 'single' && (testFormat === 'listening' || (isForeignLanguageSubject && selectedTopics.some(t => /dinləmə|listening|hörverstehen|аудирование/i.test(t)))));

    if (isListeningRequested) {
      const sLower = selectedSubject.toLowerCase();
      const langKey: ListeningLanguage =
        sLower.includes('rus') ? 'rus_dili' :
          sLower.includes('alman') ? 'alman_dili' :
            sLower.includes('fransız') || sLower.includes('fransiz') ? 'fransiz_dili' :
              'ingilis_dili';

      setGenerating(true);
      setCurrentStep(2);
      setProgressMsg(`«${selectedSubject}» üzrə ${listeningLevel} səviyyəli dinləmə mətni hazırlanır...`);

      await new Promise(r => setTimeout(r, 400));
      setProgressMsg(`Təbii audio nitq və dinləmə üzrə ${closedCount + openCount} sual qurulur...`);

      await new Promise(r => setTimeout(r, 500));

      try {
        const pkg = generateListeningTest({
          language: langKey,
          level: listeningLevel,
          speed: (listeningSpeed as any),
          maxPlays: listeningMaxPlays,
          voiceGender: listeningVoiceGender,
          questionCount: Math.max(3, closedCount + openCount),
          customAudioUrl: listeningCustomAudioUrl || undefined
        });

        setListeningPassage(pkg.passageText);

        setGeneratedResult({
          title: pkg.passageTitle,
          exam_model: 'Sinif imtahanı',
          grade_group: selectedGrade,
          subject: selectedSubject,
          topics: [selectedSubject, `Dinləmə (${listeningLevel})`],
          duration_minutes: 25,
          total_questions: pkg.questions.length,
          closed_questions_count: pkg.questions.filter(q => q.question_type === 'single_choice').length,
          open_questions_count: pkg.questions.filter(q => q.question_type !== 'single_choice').length,
          total_points: pkg.questions.reduce((sum, q) => sum + (q.points || 1), 0),
          test_mode: 'interactive',
          test_type: 'ai',
          questions: pkg.questions,
          answer_key: {},
          topic_breakdown: {},
          summary: `Xarici dil (${selectedSubject}) dinləmə mətni və ${pkg.questions.length} sual tərtib edildi.`,
          is_listening: true,
          listening_language: langKey,
          listening_passage: pkg.passageText,
          listening_speed: listeningSpeed,
          listening_max_plays: listeningMaxPlays,
          listening_voice_gender: listeningVoiceGender,
          listening_audio_url: listeningCustomAudioUrl || undefined
        } as any);

        setEditableQuestions(pkg.questions);
        setTestTitle(pkg.passageTitle);
        setCurrentStep(3);
      } catch (err: any) {
        alert('Xəta: ' + (err.message || 'Dinləmə testi hazırlanarkən xəta baş verdi'));
        setCurrentStep(1);
      } finally {
        setGenerating(false);
      }
      return;
    }

    // TƏK FƏNN TEST GENERASİYASI
    if (selectedTopics.length === 0) {
      alert('Zəhmət olmasa dərslik proqramından ən azı bir mövzu seçin.');
      return;
    }
    if (totalCount <= 0) {
      alert('Sual sayı 0-dan böyük olmalıdır.');
      return;
    }

    setGenerating(true);
    setCurrentStep(2);
    setProgressMsg(`«${selectedSubject}» üzrə ${selectedGrade} dərslik proqramı təhlil edilir...`);

    await new Promise(r => setTimeout(r, 500));
    setProgressMsg(`${selectedTopics.length} mövzu üzrə ${closedCount} qapalı və ${openCount} açıq sualın balansı qurulur...`);

    await new Promise(r => setTimeout(r, 600));
    setProgressMsg(`Riyazi/elmi düsturlar, test variantları və açıq sualların meyarları hazırlanır...`);

    try {
      const finalTopics = selectedTopics.length > 0 ? selectedTopics : [customPrompt.trim().slice(0, 60) || selectedSubject];
      const activeGradeLabel = gradeMode === 'single' ? selectedGrade : selectedGrades.join(', ');
      const generatedQuestions = await fetchQuestionsWithEngine({
        subject: selectedSubject,
        grade: activeGradeLabel,
        topics: finalTopics,
        closedCount,
        openCount,
        difficulty,
        mode: aiSourceMode,
        examModel: gradeMode === 'bsq' ? 'Məktəbdaxili test' : 'Sinif imtahanı'
      });

      await new Promise(r => setTimeout(r, 400));
      let cleanedQuestions = generatedQuestions.map((q, idx) => ({
        ...q,
        question_text: cleanQuestionTextForDisplay(q.question_text),
        order_index: idx
      }));

      // Balance A-E correct answers evenly if smart option enabled
      if (smartAiOptions.balanceOptions) {
        const letters = ['A', 'B', 'C', 'D', 'E'];
        cleanedQuestions = cleanedQuestions.map((q, idx) => {
          if (q.question_type !== 'single_choice' || !Array.isArray(q.options) || q.options.length < 4) return q;
          const currentCorrectIdx = q.options.findIndex(o => o.is_correct || o.id === q.correct_answer);
          const targetIdx = idx % q.options.length;
          if (currentCorrectIdx < 0 || currentCorrectIdx === targetIdx) return q;
          const swapped = q.options.map(o => ({ ...o }));
          const tempText = swapped[targetIdx].text;
          swapped[targetIdx].text = swapped[currentCorrectIdx].text;
          swapped[currentCorrectIdx].text = tempText;
          const reindexed = swapped.map((o, oIdx) => ({
            ...o,
            id: letters[oIdx] || o.id,
            is_correct: oIdx === targetIdx
          }));
          return { ...q, options: reindexed, correct_answer: letters[targetIdx] || q.correct_answer };
        });
      }

      const finalTitle = gradeMode === 'bsq'
        ? `ATROQ AI BSQ: ${selectedSubject} (${activeGradeLabel})`
        : `EDUNEX AI Sınaq: ${selectedSubject} (${finalTopics.slice(0, 2).join(', ')})`;

      setGeneratedResult({
        title: finalTitle,
        exam_model: 'Sinif imtahanı',
        grade_group: activeGradeLabel,
        subject: selectedSubject,
        topics: finalTopics,
        duration_minutes: customDurationMinutes || Math.max(15, cleanedQuestions.length * 2),
        total_questions: cleanedQuestions.length,
        closed_questions_count: cleanedQuestions.filter(q => q.question_type === 'single_choice').length,
        open_questions_count: cleanedQuestions.filter(q => q.question_type !== 'single_choice').length,
        total_points: cleanedQuestions.reduce((sum, q) => sum + (q.points || 1), 0),
        test_mode: 'interactive',
        test_type: 'ai',
        questions: cleanedQuestions,
        answer_key: {},
        topic_breakdown: {},
        summary: `«${selectedSubject}» üzrə ${cleanedQuestions.length} sual uğurla hazırlandı.`
      });
      setEditableQuestions(cleanedQuestions);
      setTestTitle(finalTitle);
      setCurrentStep(3);
    } catch (err: any) {
      alert('Xəta: ' + (err.message || 'Test hazırlanarkən xəta baş verdi'));
      setCurrentStep(1);
    } finally {
      setGenerating(false);
    }
  };

  // Tək bir sualı AI ilə yenidən yarat (Mərhələ 3 redaktoru üçün)
  const handleRegenerateSingleQuestion = async (q: Question, idx: number) => {
    setRegeneratingQId(q.id);
    try {
      const subjectLabel = q.subject || selectedSubject;
      const gradeLabel = q.grade || selectedGrade;
      const isClosedQ = q.question_type === 'single_choice';
      const prompt = `Sən Azərbaycan Respublikası DİM və ARTİ standartlarına uyğun peşəkar test tərtibatçısısan.
Fənn: ${subjectLabel}
Sinif: ${gradeLabel}
Mövzu: ${q.topic || selectedTopics[0] || 'Ümumi proqram'}
Sual tipi: ${isClosedQ ? 'Qapalı (5 variantlı A, B, C, D, E)' : 'Açıq / Situasiya tipli'}
${customPrompt.trim() ? `Müəllimin əlavə tələbi: ${customPrompt.trim()}\n` : ''}
Bu sualın əvəzinə TAMAMİLƏ YENİ, fərqli və keyfiyyətli 1 ədəd sual yarat (əvvəlki sualı təkrarlama: "${q.question_text.slice(0, 120)}").
Yalnız JSON massiv qaytar: [{"question_text":"...","question_type":"${q.question_type}",${isClosedQ ? '"options":[{"id":"A","text":"...","is_correct":false},{"id":"B","text":"...","is_correct":true},{"id":"C","text":"...","is_correct":false},{"id":"D","text":"...","is_correct":false},{"id":"E","text":"...","is_correct":false}],' : ''}"correct_answer":"...","explanation":"...","difficulty":"${q.difficulty || 'medium'}","points":${q.points || 1}}]`;

      const res = await executeAiGatewayGeneration({
        prompt,
        responseFormat: 'json',
        temperature: 0.85,
        maxTokens: 4096
      });
      const rawArr = extractQuestionsArrayFromPayload(res.parsedJson);
      const normalized = normalizeAiQuestionList(rawArr, {
        subject: subjectLabel,
        grade: gradeLabel,
        examModel: 'Sinif imtahanı',
        topics: [q.topic || selectedTopics[0] || 'Ümumi'],
        modeBadge: 'AI Yeniləndi',
        sourcePrefix: `regen_${Date.now()}_${idx}`
      });
      if (!normalized || normalized.length === 0) {
        throw new Error('AI yeni sual qaytarmadı.');
      }
      const replacement = { ...normalized[0], id: q.id, order_index: q.order_index };
      setEditableQuestions(prev => prev.map(item => (item.id === q.id ? replacement : item)));
    } catch (err: any) {
      alert('Sual yenilənərkən xəta baş verdi: ' + (err?.message || 'AI bağlantısı xətası'));
    } finally {
      setRegeneratingQId(null);
    }
  };

  // Yeni boş sual əlavə et (Mərhələ 3 redaktoru üçün)
  const handleAddBlankQuestion = () => {
    const newId = `manual_q_${Date.now()}`;
    const newQuestion: Question = {
      id: newId,
      subject: selectedSubject,
      grade: selectedGrade,
      topic: selectedTopics[0] || 'Ümumi',
      question_text: 'Yeni sualın mətnini buraya yazın...',
      question_type: 'single_choice',
      options: [
        { id: 'A', text: 'A variantı', is_correct: true },
        { id: 'B', text: 'B variantı', is_correct: false },
        { id: 'C', text: 'C variantı', is_correct: false },
        { id: 'D', text: 'D variantı', is_correct: false },
        { id: 'E', text: 'E variantı', is_correct: false }
      ],
      correct_answer: 'A',
      explanation: '',
      difficulty: 'medium',
      points: 1,
      order_index: editableQuestions.length + 1
    };
    setEditableQuestions(prev => [...prev, newQuestion]);
    setEditingQId(newId);
  };

  // Sualı siyahıdan sil (Mərhələ 3 redaktoru üçün)
  const handleDeleteEditableQuestion = (id: string) => {
    if (editableQuestions.length <= 1) {
      alert('Testdə ən azı 1 sual qalmalıdır.');
      return;
    }
    setEditableQuestions(prev =>
      prev
        .filter(item => item.id !== id)
        .map((item, idx) => ({ ...item, order_index: idx + 1 }))
    );
    if (editingQId === id) setEditingQId(null);
  };

  // Sual Kitabçasını A4 PDF olaraq yüklə (Dəqiq 1 sm kənarlar, KaTeX və Avtomatik Yoxlama ilə)
  const handleDownloadQuestionBookletPdf = async () => {
    if (!editableQuestions || editableQuestions.length === 0) return;

    setPdfExporting(true);
    setPdfExportProgress({ percent: 10, message: 'PDF generatoru işə salınır...' });

    try {
      const activeSubjectName = creationMode === 'multi'
        ? dimSubjectsList.map(s => s.subject).join(', ')
        : selectedSubject;

      const validation = await exportTestToProfessionalPdf(editableQuestions as any, {
        testTitle: testTitle || `${selectedGrade} Sual Kitabçası`,
        subject: activeSubjectName,
        grade: selectedGrade,
        durationMinutes: Math.max(15, editableQuestions.length * 2),
        includeAnswerKey: true,
        includeExplanations: true,
        isListening: (generatedResult as any)?.is_listening || testFormat === 'listening',
        listeningPassage: listeningPassage || (generatedResult as any)?.listening_passage || '',
        onProgress: (percent, message) => {
          setPdfExportProgress({ percent, message });
        }
      });

      if (validation.overflowDetected) {
        console.warn('PDF Format xəbərdarlığı:', validation.details);
      }
    } catch (e: any) {
      console.error('PDF export error:', e);
      alert('PDF hazırlanarkən xəta baş verdi: ' + (e.message || 'Xəta'));
    } finally {
      setTimeout(() => {
        setPdfExporting(false);
      }, 500);
    }
  };

  // Testi Sistemdə İnteraktiv İmtahan Kimi Yadda Saxla
  const handleSaveInteractiveTest = async () => {
    if (!editableQuestions || editableQuestions.length === 0) return;

    try {
      setSaving(true);
      setSaveSuccessMsg('');

      const isMulti = creationMode === 'multi';
      const isPdf = creationMode === 'pdf';
      const effectiveSubject = isMulti
        ? dimSubjectsList.map(s => s.subject).join(', ')
        : isPdf
          ? (generatedResult?.subject || pdfDetectedTopics[0] || 'PDF Dərs Materialı')
          : selectedSubject;
      const effectiveTopic = isMulti
        ? dimSubjectsList.map(s => s.subject).join(', ')
        : isPdf
          ? (pdfDetectedTopics.slice(0, 3).join(', ') || 'PDF Materialı')
          : selectedTopics.slice(0, 3).join(', ');
      const effectiveExamModel: ExamModel = isMulti
        ? (examTrack === 'dim_admission' ? 'Blok imtahanı' : (examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11') ? 'Buraxılış imtahanı' : 'Sinif imtahanı')
        : 'Sinif imtahanı';
      const effectiveTitle = testTitle.trim() || `${effectiveSubject} - ${selectedGrade} AI Sınaq`;

      const created = await api.createTest({
        teacher_id: user.id,
        title: effectiveTitle,
        exam_model: effectiveExamModel,
        grade_group: selectedGrade,
        subject: effectiveSubject,
        topic: effectiveTopic,
        duration_minutes: Math.max(15, editableQuestions.length * 2),
        total_questions: editableQuestions.length,
        total_points: editableQuestions.reduce((sum, q) => sum + (q.points || 1), 0),
        grading_rule: 'standard',
        test_mode: 'interactive',
        test_type: 'ai',
        status: 'published',
        is_listening: (generatedResult as any)?.is_listening || testFormat === 'listening',
        listening_language: (generatedResult as any)?.listening_language || 'ingilis_dili',
        listening_passage: listeningPassage || (generatedResult as any)?.listening_passage || '',
        listening_speed: listeningSpeed,
        listening_max_plays: listeningMaxPlays,
        listening_voice_gender: listeningVoiceGender,
        listening_audio_url: listeningCustomAudioUrl || undefined,
        questions: editableQuestions
      });

      setSaveSuccessMsg(`İnteraktiv AI test yadda saxlanıldı. Link kodu: ${created.share_code}`);

      if (onTestSaved) {
        const fullSavedTest: Test = {
          id: created.id,
          share_code: created.share_code,
          teacher_id: user.id,
          title: effectiveTitle,
          exam_model: 'Sinif imtahanı',
          grade_group: selectedGrade,
          subject: effectiveSubject,
          topic: effectiveTopic,
          duration_minutes: Math.max(15, editableQuestions.length * 2),
          total_questions: editableQuestions.length,
          total_points: editableQuestions.reduce((sum, q) => sum + (q.points || 1), 0),
          grading_rule: 'standard',
          test_mode: 'interactive',
          test_type: 'ai',
          status: 'published',
          result_display_mode: 'immediate',
          is_link_active: true,
          is_listening: (generatedResult as any)?.is_listening || testFormat === 'listening',
          listening_language: (generatedResult as any)?.listening_language || 'ingilis_dili',
          listening_passage: listeningPassage || (generatedResult as any)?.listening_passage || '',
          listening_speed: listeningSpeed,
          listening_max_plays: listeningMaxPlays,
          listening_voice_gender: listeningVoiceGender,
          listening_audio_url: listeningCustomAudioUrl || undefined,
          questions: editableQuestions
        };
        onTestSaved(fullSavedTest, true);
      }
    } catch (err: any) {
      alert('Yadda saxlanılarkən xəta baş verdi: ' + (err.message || 'Bilinməyən xəta'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* ==============================================================
          MƏRHƏLƏ 1: FƏNN, SİNİF, MÖVZU VƏ TEST PARAMETRLƏRİ
          ============================================================== */}
      {currentStep === 1 && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Yuxarı Başlıq Zolağı */}
          <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#155EEF] text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                  AI ilə test yarat
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <div className="flex items-center flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setCreationMode('single')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${creationMode === 'single'
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  Bir fənn
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreationMode('multi');
                    setExamTrack('dim_admission');
                  }}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${creationMode === 'multi' && examTrack === 'dim_admission'
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Blok</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreationMode('multi');
                    if (examTrack !== 'buraxilis_4' && examTrack !== 'buraxilis_9' && examTrack !== 'buraxilis_11') {
                      setExamTrack('buraxilis_4');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${creationMode === 'multi' && (examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11')
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Buraxılış (4/9/11)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreationMode('pdf')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${creationMode === 'pdf'
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF material</span>
                </button>
              </div>
            </div>
          </div>

          {/* AI Sual Mənbəyi Seçicisi */}
          <div className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 text-xs shrink-0 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-2 flex-wrap lg:flex-nowrap min-w-0">
              <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <Brain className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Test bölməsi:</span>
              </span>

              {/* 1. ARTİ Bölməsi */}
              <button
                type="button"
                onClick={() => setAiSourceMode('arti')}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${aiSourceMode === 'arti'
                    ? 'bg-[#155EEF] text-white border-[#155EEF]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                title="Azərbaycan Respublikasının Təhsil İnstitutunun kurrikulum və məzmun standartlarına uyğun öyrədici və tətbiqi suallar"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>ARTİ (kurrikulum)</span>
              </button>

              {/* 2. DİM Bölməsi */}
              <button
                type="button"
                onClick={() => setAiSourceMode('dim')}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${aiSourceMode === 'dim'
                    ? 'bg-[#155EEF] text-white border-[#155EEF]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                title="Dövlət İmtahan Mərkəzinin (DİM) qəbul və buraxılış imtahanları formatına tam uyğun akademik suallar"
              >
                <Landmark className="w-3.5 h-3.5 shrink-0" />
                <span>DİM (imtahan modeli)</span>
              </button>

              {/* 3. Hibrid Bölməsi */}
              <button
                type="button"
                onClick={() => setAiSourceMode('hybrid')}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${aiSourceMode === 'hybrid'
                    ? 'bg-[#155EEF] text-white border-[#155EEF]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                title="50% ARTİ tətbiqi/öyrədici + 50% DİM imtahan tipli sualların optimal və balanslı sintezi"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>Hibrid (ARTİ + DİM)</span>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Mərkəzi AI Gateway & Provayderlər Düyməsi */}
              <button
                type="button"
                onClick={() => setShowAiGatewayModal(true)}
                className={`px-2.5 py-1 rounded-lg font-medium flex items-center gap-1.5 text-xs transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${activeAiProviders.length > 0 || geminiApiKey
                    ? 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                title="OpenAI, Gemini, Claude və DeepSeek Mərkəzi Gateway tənzimləmələri"
              >
                <Cpu className={`w-3.5 h-3.5 shrink-0 ${activeAiProviders.length > 0 || geminiApiKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`} />
                <span>
                  {activeAiProviders.length > 0
                    ? `AI Gateway (${activeAiProviders.length} aktiv)`
                    : geminiApiKey
                      ? 'AI Gateway (1 aktiv)'
                      : 'AI Gateway quraşdır'}
                </span>
              </button>

              {/* Sənəddən Sual İdxalı (PDF / Word) */}
              <button
                type="button"
                onClick={() => setShowDocImportModal(true)}
                className="px-2.5 py-1 rounded-lg font-medium bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Rəsmi ARTİ/DİM PDF və ya Word sənədindən test suallarını avtomatik çıxar"
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <span>Kitabçadan sual çıxar</span>
              </button>
            </div>
          </div>

          {/* Aktiv Bölmə Haqqında Məlumat Xülasəsi */}
          <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-2 flex items-center justify-between text-xs shrink-0">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              {aiSourceMode === 'arti' && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
                    <span>ARTİ bölməsi:</span>
                  </span>
                  <span>Azərbaycan Respublikası Təhsil İnstitutunun kurrikulum və məzmun xətlərinə uyğun, öyrədici və metodik izahlı suallar.</span>
                </>
              )}
              {aiSourceMode === 'dim' && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white shrink-0">
                    <Landmark className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
                    <span>DİM bölməsi:</span>
                  </span>
                  <span>Dövlət İmtahan Mərkəzinin rəsmi imtahan modeli: akademik 5 variantlı qapalı və 6-sütunlu kodlaşdırılan açıq suallar.</span>
                </>
              )}
              {aiSourceMode === 'hybrid' && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white shrink-0">
                    <Zap className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400 shrink-0" />
                    <span>Hibrid bölmə:</span>
                  </span>
                  <span>50% ARTİ standartlarına uyğun tətbiqi/izahlı suallar və 50% DİM imtahan tipli sualların balanslaşdırılmış tərkibi.</span>
                </>
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-mono hidden md:inline shrink-0">
              Model: {activeAiProviders.find(p => p.id === 'gemini')?.defaultModel || DEFAULT_GEMINI_MODEL}
            </span>
          </div>

          {/* 4-CÜ REJİM: PDF DƏRS MATERIALINDAN TEST YARATMA */}
          {creationMode === 'pdf' ? (
            <PdfMaterialTestPanel
              pages={pdfPages}
              onChangePages={setPdfPages}
              detectedTopics={pdfDetectedTopics}
              onChangeDetectedTopics={setPdfDetectedTopics}
              questionCount={pdfQuestionCount}
              onChangeQuestionCount={setPdfQuestionCount}
              difficulty={difficulty}
              onChangeDifficulty={setDifficulty}
              geminiApiKey={geminiApiKey}
              onOpenApiModal={() => {
                setTempApiKey(geminiApiKey);
                setShowApiModal(true);
              }}
              onAnalyzeTopicsWithAi={handleAnalyzePdfTopics}
              analyzingTopics={analyzingPdfTopics}
              onGenerateFromPdf={handleGenerateFromPdf}
              generating={generating}
            />
          ) : creationMode === 'multi' ? (
            <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 scrollbar-thin">
              <div className="w-full max-w-5xl mx-auto flex flex-col gap-4">
                {/* DİM Qəbul, Buraxılış və Çoxfənli Konfiqurator */}
                <DimExamConfigurator
                  examTrack={examTrack}
                  onChangeExamTrack={setExamTrack}
                  selectedDimGroup={selectedDimGroup}
                  onChangeDimGroup={setSelectedDimGroup}
                  subjectsList={dimSubjectsList}
                  onChangeSubjectsList={setDimSubjectsList}
                  customGrade={multiCustomGrade}
                  onChangeCustomGrade={setMultiCustomGrade}
                />

                {/* Çətinlik Dərəcəsi Parametri */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Çətinlik səviyyəsi
                    </span>
                  </div>
                  <UiSelect
                    value={difficulty}
                    onChange={(val) => setDifficulty(val as 'easy' | 'medium' | 'hard' | 'mixed')}
                    options={[
                      { value: 'mixed', label: 'Qarışıq (Asan, Orta, Çətin balansı)' },
                      { value: 'easy', label: 'Asan (Baza biliklər və sadə anlayışlar)' },
                      { value: 'medium', label: 'Orta (Standart tətbiq və hesablama)' },
                      { value: 'hard', label: 'Çətin (Yüksək təhlil və mürəkkəb məsələlər)' },
                    ]}
                    className="w-full sm:w-80"
                    ariaLabel="Çətinlik səviyyəsi"
                  />
                </div>

                {renderVisualModeSelector()}

                {/* Əsas Hərəkət Düyməsi */}
                <div className="pt-2 pb-6 flex justify-end">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={dimSubjectsList.length === 0}
                    className="w-full sm:w-auto px-6 py-3 bg-[#155EEF] hover:bg-[#1249C4] text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      AI ilə test hazırla ({dimSubjectsList.reduce((sum, s) => sum + (Number(s.questionCount) || 0), 0)} sual • {dimSubjectsList.length} fənn)
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* TƏK FƏNN REJİMİ — SOL FƏNN SİDEBAR MENYU + SAĞ AI TEST STUDİO */
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden gap-4 p-4 sm:p-5">
              {/* SOL SİDEBAR MENYU: FƏNLƏR */}
              <aside className="w-full lg:w-64 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 max-h-56 lg:max-h-full overflow-hidden">
                <div className="relative shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                    placeholder="Fənn axtar..."
                    className="w-full pl-8 pr-7 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                  />
                  {subjectSearch && (
                    <button
                      type="button"
                      onClick={() => setSubjectSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-0.5 scrollbar-thin">
                  {ALL_SCHOOL_SUBJECTS.filter((s) =>
                    !subjectSearch.trim() || s.name.toLowerCase().includes(subjectSearch.toLowerCase().trim())
                  ).map((sub) => {
                    const active = selectedSubject === sub.name;
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => setSelectedSubject(sub.name)}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${active
                            ? 'bg-[#155EEF] text-white font-semibold'
                            : 'text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                      >
                        <span className="truncate">{sub.name}</span>
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* SAĞ İŞ SAHƏSİ: AI TEST STUDİO */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 scrollbar-thin">
                <div className="max-w-4xl mx-auto flex flex-col gap-4 pb-6">

                  {/* 1. SEÇİLMİŞ FƏNN VƏ SİNİF SEÇİMİ */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold text-xs shrink-0">
                          1
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                            {selectedSubject} — Sinif seçimi
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {currentSubjectMeta.description}
                          </p>
                        </div>
                      </div>

                      {/* Sinif Rejimi: Tək Sinif | Çoxsinifli | BSQ */}
                      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => {
                            setGradeMode('single');
                            setSelectedGrades([selectedGrade]);
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${gradeMode === 'single'
                            ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                          Tək sinif
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGradeMode('multi');
                            const grades7to11 = ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'].filter(g => validGradesForSubject.includes(g));
                            setSelectedGrades(grades7to11.length > 0 ? grades7to11 : validGradesForSubject);
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${gradeMode === 'multi'
                            ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                          Çoxsinifli (7-11)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGradeMode('bsq');
                            const grades7to11 = ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'].filter(g => validGradesForSubject.includes(g));
                            setSelectedGrades(grades7to11.length > 0 ? grades7to11 : validGradesForSubject);
                            setClosedCount(25);
                            setOpenCount(5);
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 ${gradeMode === 'bsq'
                            ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>BSQ</span>
                        </button>
                      </div>
                    </div>

                    {/* Sinif seçimi */}
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1.5">
                        {gradeMode === 'single' ? 'Sinif seçimi' : `Seçilmiş siniflər (${selectedGrades.length})`}
                      </label>
                      {gradeMode === 'single' ? (
                        <UiSelect
                          value={selectedGrade}
                          onChange={(val) => {
                            setSelectedGrade(val);
                            setSelectedGrades([val]);
                          }}
                          options={validGradesForSubject}
                          className="w-full sm:w-64"
                          ariaLabel="Sinif seçimi"
                        />
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                          {validGradesForSubject.map((grade) => {
                            const active = selectedGrades.includes(grade);
                            return (
                              <button
                                key={grade}
                                type="button"
                                onClick={() =>
                                  setSelectedGrades(prev =>
                                    prev.includes(grade)
                                      ? (prev.length > 1 ? prev.filter(g => g !== grade) : prev)
                                      : [...prev, grade]
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${active
                                  ? 'bg-[#155EEF] text-white'
                                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                              >
                                {grade.replace('-ci sinif', '').replace('-cu sinif', '').replace('-cü sinif', '')}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Xarici Dil Dinləmə Seçimi (Yalnız Xarici Dillər üçün) */}
                    {isForeignLanguageSubject && (
                      <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                            <Headphones className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            <span>Xarici dil test formatı</span>
                          </div>
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium">
                            <button
                              type="button"
                              onClick={() => setTestFormat('standard')}
                              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${testFormat === 'standard' ? 'bg-[#155EEF] text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                            >
                              Standart test
                            </button>
                            <button
                              type="button"
                              onClick={() => setTestFormat('listening')}
                              className={`px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 transition-colors ${testFormat === 'listening' ? 'bg-[#155EEF] text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                            >
                              <Headphones className="w-3.5 h-3.5" />
                              <span>Dinləmə (Listening)</span>
                            </button>
                          </div>
                        </div>
                        {testFormat === 'listening' && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                            <UiSelect
                              size="sm"
                              value={listeningLevel}
                              onChange={(val) => setListeningLevel(val as ListeningLevel)}
                              options={[
                                { value: 'A1', label: 'A1 (Başlanğıc)' },
                                { value: 'A2', label: 'A2 (Əsas)' },
                                { value: 'B1', label: 'B1 (Orta)' },
                                { value: 'B2', label: 'B2 (Yüksək)' },
                              ]}
                              ariaLabel="Dinləmə səviyyəsi"
                            />
                            <UiSelect
                              size="sm"
                              value={String(listeningSpeed)}
                              onChange={(val) => setListeningSpeed(Number(val))}
                              options={[
                                { value: '0.8', label: '0.8x (Yavaş)' },
                                { value: '1', label: '1.0x (Normal)' },
                                { value: '1.2', label: '1.2x (Sürətli)' },
                              ]}
                              ariaLabel="Dinləmə sürəti"
                            />
                            <UiSelect
                              size="sm"
                              value={String(listeningMaxPlays)}
                              onChange={(val) => setListeningMaxPlays(Number(val))}
                              options={[
                                { value: '1', label: '1 dəfə dinləmə' },
                                { value: '2', label: '2 dəfə dinləmə' },
                                { value: '0', label: 'Limitsiz' },
                              ]}
                              ariaLabel="Dinləmə sayı"
                            />
                            <UiSelect
                              size="sm"
                              value={listeningVoiceGender}
                              onChange={(val) => setListeningVoiceGender(val as 'female' | 'male')}
                              options={[
                                { value: 'female', label: 'Qadın səsi' },
                                { value: 'male', label: 'Kişi səsi' },
                              ]}
                              ariaLabel="Səs növü"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 2. MÖVZU SEÇİMİ (Kompakt Açılıb-Bağlanan Menyu) */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTopicsPanel(v => !v)}
                        className="flex items-center gap-3 text-left cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold text-xs shrink-0">
                          2
                        </div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Mövzu seçimi ({gradeMode === 'single' ? selectedGrade : `${selectedGrades.length} sinif`})
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs border border-slate-200 dark:border-slate-700">
                          {selectedTopics.length} / {availableTopics.length}
                        </span>
                        <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${showTopicsPanel ? 'rotate-90' : ''}`} />
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSelectAllTopics}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#155EEF] dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                        >
                          {selectedTopics.length === availableTopics.length ? 'Seçimi təmizlə' : 'Hamısını seç'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowTopicsPanel(v => !v)}
                          className="px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          {showTopicsPanel ? 'Gizlət' : 'Mövzuları aç'}
                        </button>
                      </div>
                    </div>

                    {showTopicsPanel && (
                      <>
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={topicSearch}
                            onChange={(e) => setTopicSearch(e.target.value)}
                            placeholder="Mövzularda axtar..."
                            className="w-full pl-8 pr-7 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                          />
                          {topicSearch && (
                            <button
                              type="button"
                              onClick={() => setTopicSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2 bg-slate-50 dark:bg-slate-950/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 scrollbar-thin">
                          {filteredTopics.length === 0 ? (
                            <div className="col-span-full p-3 text-center text-xs text-slate-400">
                              Axtarışa uyğun mövzu tapılmadı
                            </div>
                          ) : (
                            filteredTopics.map((topic) => {
                              const isChecked = selectedTopics.includes(topic);
                              const originalIdx = availableTopics.indexOf(topic) + 1;
                              return (
                                <div
                                  key={topic}
                                  onClick={() => handleToggleTopic(topic)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors select-none ${isChecked
                                    ? 'border-[#155EEF] bg-[#155EEF]/5 dark:bg-[#155EEF]/15 text-slate-900 dark:text-white'
                                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                                    }`}
                                >
                                  <div className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${isChecked ? 'bg-[#155EEF] border-[#155EEF] text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'}`}>
                                    {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                  </div>
                                  <span className="flex-1 truncate" title={topic}>{originalIdx}. {topic}</span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* 3. AI-YƏ TAPŞIRIQ YAZMAQ SAHƏSİ */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold text-xs shrink-0">
                          3
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                            AI-yə tapşırıq sahəsi
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            İstədiyiniz üslub, çətinlik, sual bölgüsü və xüsusi göstərişləri yazın
                          </p>
                        </div>
                      </div>
                      {customPrompt.trim() && (
                        <button
                          type="button"
                          onClick={() => setCustomPrompt('')}
                          className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          Təmizlə
                        </button>
                      )}
                    </div>

                    <textarea
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      rows={4}
                      placeholder="Üslub, çətinlik və ya xüsusi tələbləri yazın..."
                      className="w-full p-3.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-normal text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/15 focus:border-[#155EEF] resize-y min-h-[104px]"
                    />

                    {/* Sürətli Şablon Qutuları (tam oxunaqlı) */}
                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Sürətli şablonlar
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          'DİM qəbul formatında məntiqi və situasiya sualları üstünlük təşkil etsin.',
                          'Hesablama və praktiki məsələlərə üstünlük ver, variantlar bir-birinə yaxın olsun.',
                          'Mövzunu əhatə edən diaqnostik yoxlama testi hazırla, çətinlik asandan çətinə doğru getsin.'
                        ].map((tpl, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setCustomPrompt(prev => prev ? `${prev}\n${tpl}` : tpl)}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-[#155EEF] dark:hover:border-blue-500 hover:bg-sky-50/50 dark:hover:bg-slate-800 text-left text-xs font-normal text-slate-700 dark:text-slate-200 leading-relaxed transition-colors cursor-pointer flex items-start gap-2"
                          >
                            <span className="text-[#155EEF] dark:text-blue-400 font-semibold shrink-0 mt-0.5">+</span>
                            <span>{tpl}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 4. TEST PARAMETRLƏRİ */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold text-xs shrink-0">
                          4
                        </div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Test parametrləri
                        </span>
                      </div>

                      {/* Sual Sayı Hazır Seçimləri */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">Hazır say:</span>
                        {[10, 20, 30, 40, 50].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              const open = Math.round(preset * 0.2);
                              setClosedCount(preset - open);
                              setOpenCount(open);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${totalCount === preset
                              ? 'bg-[#155EEF] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Qapalı (A–E)</label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={closedCount}
                          onChange={(e) => setClosedCount(Math.max(1, parseInt(e.target.value) || 0))}
                          className="w-full h-8 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold text-center text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                        />
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Açıq / situasiya</label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={openCount}
                          onChange={(e) => setOpenCount(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full h-8 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold text-center text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                        />
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Çətinlik</label>
                        <UiSelect
                          size="sm"
                          value={difficulty}
                          onChange={(val) => setDifficulty(val as 'easy' | 'medium' | 'hard' | 'mixed')}
                          options={[
                            { value: 'mixed', label: 'Qarışıq' },
                            { value: 'easy', label: 'Asan' },
                            { value: 'medium', label: 'Orta' },
                            { value: 'hard', label: 'Çətin' },
                          ]}
                          ariaLabel="Çətinlik"
                        />
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Müddət (dəq)</label>
                        <input
                          type="number"
                          min={5}
                          max={240}
                          value={customDurationMinutes}
                          onChange={(e) => setCustomDurationMinutes(Math.max(5, parseInt(e.target.value) || 30))}
                          className="w-full h-8 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold text-center text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                        />
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between">
                        <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1.5">Cavabların izahı</label>
                        <button
                          type="button"
                          onClick={() => setIncludeExplanations(v => !v)}
                          className={`w-full h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${includeExplanations
                            ? 'bg-[#155EEF] text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                        >
                          {includeExplanations ? 'Aktiv' : 'Deaktiv'}
                        </button>
                      </div>
                    </div>

                    {/* Sual Növlərinin Bölgüsü */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 mr-1">Sual növləri:</span>
                      {['Nəzəri', 'Hesablama', 'Situasiya', 'Məntiqi', 'Analitik', 'Qrafik/Diaqram', 'Şəkil', 'Müqayisə'].map((qType) => {
                        const active = selectedQuestionTypes.includes(qType);
                        return (
                          <button
                            key={qType}
                            type="button"
                            onClick={() =>
                              setSelectedQuestionTypes(prev =>
                                prev.includes(qType) ? prev.filter(t => t !== qType) : [...prev, qType]
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${active
                              ? 'bg-[#155EEF] border-[#155EEF] text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                              }`}
                          >
                            {qType}
                          </button>
                        );
                      })}
                    </div>

                    {testFormat !== 'listening' && renderVisualModeSelector()}
                  </div>

                  {/* 5. ƏLAVƏ AĞILLI AI İMKANLARI */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => setShowSmartAiPanel(v => !v)}
                      className="flex items-center justify-between w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold text-xs shrink-0">
                          5
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white block">
                            Əlavə AI imkanları
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Təkrar sualların qarşısı, cavabların yoxlanması, A–E balansı və paralel variantlar
                          </span>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${showSmartAiPanel ? 'rotate-90' : ''}`} />
                    </button>

                    {showSmartAiPanel && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                        {[
                          { key: 'antiDuplicate', label: 'Təkrar sualların qarşısını al' },
                          { key: 'verifyAnswers', label: 'Düzgün cavabları AI ilə yoxla' },
                          { key: 'balanceOptions', label: 'Variantları (A–E) balanslaşdır' },
                          { key: 'gradeCheck', label: 'Sinif və mövzu uyğunluğu yoxla' },
                          { key: 'difficultyBalance', label: 'Çətinlik balansını tənzimlə' }
                        ].map((item) => {
                          const checked = Boolean(smartAiOptions[item.key as keyof typeof smartAiOptions]);
                          return (
                            <label
                              key={item.key}
                              className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-200"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSmartAiOptions(prev => ({ ...prev, [item.key]: e.target.checked }))
                                }
                                className="w-4 h-4 accent-[#155EEF] rounded"
                              />
                              <span>{item.label}</span>
                            </label>
                          );
                        })}

                        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200">
                          <span>Variant sayı:</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3].map((v) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() => setSmartAiOptions(prev => ({ ...prev, variantCount: v }))}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${smartAiOptions.variantCount === v
                                  ? 'bg-[#155EEF] text-white'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                  }`}
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 6. AI İLƏ TEST YARAT DÜYMƏSİ */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Seçilmiş: <strong className="text-slate-800 dark:text-slate-200 font-semibold">{selectedSubject}</strong> • {selectedGrade} • <strong className="text-slate-800 dark:text-slate-200 font-semibold">{totalCount} sual</strong> • {customDurationMinutes} dəq
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={generating || (testFormat === 'listening' ? totalCount <= 0 : ((selectedTopics.length === 0 && !customPrompt.trim()) || totalCount <= 0))}
                      className="w-full sm:w-auto px-6 py-3 bg-[#155EEF] hover:bg-[#1249C4] text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {testFormat === 'listening' ? (
                        <>
                          <Headphones className="w-4 h-4 text-white" />
                          <span>AI ilə dinləmə testi yarat ({totalCount} sual)</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>AI ilə test yarat ({totalCount} sual)</span>
                        </>
                      )}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          MƏRHƏLƏ 2: GENERASİYA VƏZİYYƏTİ
          ============================================================== */}
      {currentStep === 2 && (
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="p-6 sm:p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col items-center justify-center text-center max-w-md w-full gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#155EEF] dark:text-blue-400 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                AI sualları tərtib edir...
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium flex items-center justify-center gap-1.5">
                <span>{progressMsg || 'Dərslik proqramı təhlil edilir...'}</span>
              </p>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden max-w-xs">
              <div className="bg-[#155EEF] h-1.5 rounded-full w-3/4 transition-all duration-300" />
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-500">
              {selectedGrade} • {selectedSubject} • {selectedTopics.length} mövzu • {totalCount} sual
            </p>
          </div>
        </div>
      )}

      {/* ==============================================================
          MƏRHƏLƏ 3: YOXLAMA, REDAKTƏ VƏ İNTERAKTİV SAXLAMA (OMR TAMAMİLƏ SİLİNİB)
          ============================================================== */}
      {currentStep === 3 && generatedResult && (
        <div className="h-full w-full flex flex-col overflow-hidden">
          {/* Yuxarı Fəaliyyət Zolağı */}
          <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 z-10">
            <div className="flex-1 min-w-[240px] max-w-xl">
              <input
                type="text"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                className={`w-full px-3 py-2 text-xs sm:text-sm rounded-lg font-semibold text-slate-900 dark:text-white focus:outline-none transition-colors ${!testTitle.trim()
                    ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-400 dark:border-rose-600 placeholder:text-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15'
                  }`}
                placeholder="Testin adı..."
                title="Testin adı (Redaktə edə bilərsiniz)"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Parametrlər</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQuestionBookletPdf}
                className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                title="A4 formatında Sual Kitabçasını PDF olaraq yüklə"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Sual kitabçası (PDF)</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveInteractiveTest}
                className="px-4 py-2 bg-[#155EEF] hover:bg-[#1249C4] text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saxlanılır...' : 'İnteraktiv testi saxla'}</span>
              </button>
            </div>
          </div>

          {/* Məlumat Paneli */}
          <div className="shrink-0 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-3">
              <span><strong className="font-semibold text-slate-800 dark:text-slate-200">Fənn:</strong> {creationMode === 'multi' ? dimSubjectsList.map(s => s.subject).join(', ') : `${selectedSubject} (${selectedGrade})`}</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span><strong className="font-semibold text-slate-800 dark:text-slate-200">Suallar:</strong> {editableQuestions.length}</span>
              {aiGenerationMeta && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  {aiGenerationMeta.isLiveAi ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                      <Sparkles className="w-3 h-3 text-[#155EEF] dark:text-blue-400 shrink-0" />
                      <span>
                        Canlı AI: {aiGenerationMeta.model || DEFAULT_GEMINI_MODEL}
                        {aiGenerationMeta.latencyMs ? ` (${(aiGenerationMeta.latencyMs / 1000).toFixed(1)} san)` : ''}
                      </span>
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800"
                      title={aiGenerationMeta.fallbackReason}
                    >
                      <Library className="w-3 h-3 shrink-0" />
                      <span>Offline baza ({aiGenerationMeta.fallbackReason || 'Ehtiyat rejim'})</span>
                    </span>
                  )}
                </>
              )}
            </div>
            {saveSuccessMsg && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                <Check className="w-3 h-3 shrink-0" />
                <span>{saveSuccessMsg}</span>
              </span>
            )}
          </div>

          {/* SUALLAR SAHƏSİ */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 scrollbar-thin bg-slate-50 dark:bg-slate-950">
            <div className="w-full max-w-5xl mx-auto flex flex-col gap-4">
              {/* Dinləmə (Listening) Audio Pleyeri və Transkript */}
              {((generatedResult as any)?.is_listening || listeningPassage || editableQuestions.some(q => q.is_listening || q.listening_passage)) && (
                <div className="mb-1">
                  <ListeningAudioPlayer
                    passageText={listeningPassage || (generatedResult as any)?.listening_passage || editableQuestions[0]?.listening_passage || ''}
                    customAudioUrl={listeningCustomAudioUrl || (generatedResult as any)?.listening_audio_url}
                    language={(generatedResult as any)?.listening_language || 'ingilis_dili'}
                    level={listeningLevel}
                    speed={listeningSpeed}
                    maxPlays={listeningMaxPlays}
                    voiceGender={listeningVoiceGender}
                    isTeacherView={true}
                  />
                </div>
              )}

              {/* Sual Kitabçası Başlıq və Görünüş Rejimi Paneli */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Sual kitabçası ({editableQuestions.length} sual)
                  </h3>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    Dərslik və DİM formatı
                  </span>
                </div>

                {/* Təmiz İmtahan Vərəqi və Müəllim Cavab Açarı Keçidi */}
                <button
                  type="button"
                  onClick={() => setShowTeacherAnswerKey(prev => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border ${showTeacherAnswerKey
                      ? 'bg-[#155EEF] text-white border-[#155EEF]'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  title="Düzgün cavabları göstər və ya gizlət"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{showTeacherAnswerKey ? 'Müəllim baxışı (cavablar açıq)' : 'İmtahan vərəqi (şagird baxışı)'}</span>
                </button>
              </div>

              {editableQuestions.map((q, idx) => {
                const isClosed = q.question_type === 'single_choice';
                const isEditing = editingQId === q.id;

                return (
                  <div
                    key={q.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-baseline gap-2 flex-1">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white shrink-0 min-w-[22px] select-none">
                          {idx + 1}.
                        </span>
                        {isEditing ? (
                          <div className="flex-1 flex flex-col gap-2">
                            <textarea
                              rows={2}
                              value={q.question_text}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditableQuestions(prev => prev.map(item => item.id === q.id ? { ...item, question_text: val } : item));
                              }}
                              className="w-full p-2.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                            />
                          </div>
                        ) : (
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed flex-1 select-text">
                            <MathRenderer content={cleanQuestionTextForDisplay(q.question_text)} />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={regeneratingQId === q.id}
                          onClick={() => handleRegenerateSingleQuestion(q, idx)}
                          className="px-2.5 py-1.5 text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          title="Bu sualı AI ilə yenidən yarat"
                        >
                          <RotateCcw className={`w-3.5 h-3.5 ${regeneratingQId === q.id ? 'animate-spin' : ''}`} />
                          <span className="hidden sm:inline">
                            {regeneratingQId === q.id ? 'Yenilənir...' : 'AI yenilə'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={diagramLoadingId === q.id}
                          onClick={() => handleGenerateDiagramForQuestion(q)}
                          className="px-2.5 py-1.5 text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          title="Bu sual üçün AI ilə avtomatik diaqram/şəkil yarat"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">
                            {diagramLoadingId === q.id ? 'Çəkilir...' : (q.image_url ? 'Şəkli yenilə' : 'AI şəkil')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingQId(isEditing ? null : q.id)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer border ${isEditing
                            ? 'bg-[#155EEF] text-white border-[#155EEF]'
                            : 'text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                            }`}
                          title={isEditing ? 'Yadda saxla' : 'Redaktə et'}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{isEditing ? 'Tamamla' : 'Redaktə'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteEditableQuestion(q.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          title="Sualı sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Redaktə Rejimi: Sual tipi, Variantlar, Düzgün cavab və İzah */}
                    {isEditing && (
                      <div className="pl-0 sm:pl-7 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Sual tipi:</span>
                            <UiSelect
                              size="sm"
                              value={q.question_type}
                              onChange={(val) => {
                                const newType = val as Question['question_type'];
                                setEditableQuestions(prev => prev.map(item => {
                                  if (item.id !== q.id) return item;
                                  if (newType === 'single_choice' && (!item.options || item.options.length === 0)) {
                                    return {
                                      ...item,
                                      question_type: newType,
                                      options: [
                                        { id: 'A', text: 'A variantı', is_correct: true },
                                        { id: 'B', text: 'B variantı', is_correct: false },
                                        { id: 'C', text: 'C variantı', is_correct: false },
                                        { id: 'D', text: 'D variantı', is_correct: false },
                                        { id: 'E', text: 'E variantı', is_correct: false }
                                      ],
                                      correct_answer: 'A'
                                    };
                                  }
                                  return { ...item, question_type: newType };
                                }));
                              }}
                              options={[
                                { value: 'single_choice', label: 'Qapalı (A–E)' },
                                { value: 'open_ended', label: 'Açıq sual' },
                                { value: 'situation', label: 'Situasiya' },
                                { value: 'numeric', label: 'Hesablama / rəqəm' },
                              ]}
                              className="w-44"
                              ariaLabel="Sual tipi"
                            />
                          </div>
                        </div>

                        {q.question_type === 'single_choice' && q.options && q.options.length > 0 ? (
                          <div className="flex flex-col gap-2">
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Variantlar (düzgün cavabı seçin):</span>
                            {q.options.map((opt, oIdx) => (
                              <div key={opt.id || oIdx} className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditableQuestions(prev => prev.map(item => {
                                      if (item.id !== q.id) return item;
                                      return {
                                        ...item,
                                        correct_answer: opt.id,
                                        options: (item.options || []).map(o => ({ ...o, is_correct: o.id === opt.id }))
                                      };
                                    }));
                                  }}
                                  className={`w-7 h-7 rounded-lg font-semibold text-xs shrink-0 cursor-pointer transition-colors ${opt.is_correct
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                                    }`}
                                  title="Düzgün cavab kimi işarələ"
                                >
                                  {opt.id}
                                </button>
                                <input
                                  type="text"
                                  value={opt.text}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEditableQuestions(prev => prev.map(item => {
                                      if (item.id !== q.id) return item;
                                      return {
                                        ...item,
                                        options: (item.options || []).map(o => o.id === opt.id ? { ...o, text: val } : o)
                                      };
                                    }));
                                  }}
                                  className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div>
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1">Düzgün / nümunəvi cavab:</label>
                            <input
                              type="text"
                              value={q.correct_answer || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditableQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correct_answer: val } : item));
                              }}
                              className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
                            />
                          </div>
                        )}

                        <div>
                          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1">Sualın izahı:</label>
                          <textarea
                            rows={2}
                            value={q.explanation || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditableQuestions(prev => prev.map(item => item.id === q.id ? { ...item, explanation: val } : item));
                            }}
                            placeholder="Həll yolu və ya izah..."
                            className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
                          />
                        </div>
                      </div>
                    )}

                    {/* Sual Şəkli və ya AI Diaqramı */}
                    {(q.graph_data?.imageDataUrl || q.image_url) && (
                      <div className="pl-7">
                        <div className="inline-flex flex-col gap-2 bg-white p-2 rounded-xl border border-slate-200 dark:border-slate-700 max-w-md">
                          <img
                            src={q.graph_data?.imageDataUrl || q.image_url}
                            alt={`Sual ${idx + 1} şəkli`}
                            onClick={() => setZoomedImageUrl(q.graph_data?.imageDataUrl || q.image_url || null)}
                            title="Böyütmək üçün klikləyin"
                            className="max-h-52 w-auto max-w-full object-contain rounded-lg block cursor-zoom-in"
                          />
                          {isEditing && q.image_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditableQuestions(prev =>
                                  prev.map(item => (item.id === q.id ? { ...item, image_url: undefined } : item))
                                )
                              }
                              className="self-end text-[11px] font-medium text-rose-600 hover:text-rose-700 px-2 py-0.5 rounded-md bg-rose-50 cursor-pointer"
                            >
                              Şəkli sil
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Qapalı Sual Variantları (A, B, C, D, E) */}
                    {isClosed && q.options && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-1 pl-7">
                        {q.options.map((opt, oIdx) => {
                          if (!opt) return null;
                          const isCorrect = Boolean(opt?.is_correct);
                          const optCleanText = opt.text ? opt.text.replace(/^[A-E]\)\s*/i, '').trim() : '';
                          return (
                            <div
                              key={opt.id || oIdx}
                              className={`text-xs flex items-baseline gap-2 transition-colors ${showTeacherAnswerKey && isCorrect
                                  ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-700 dark:text-slate-200'
                                }`}
                            >
                              <span className="font-semibold text-slate-900 dark:text-white shrink-0 min-w-[16px]">
                                {opt.id})
                              </span>
                              <div className="flex-1">
                                <MathRenderer content={optCleanText} />
                              </div>
                              {showTeacherAnswerKey && isCorrect && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 shrink-0">
                                  <Check className="w-3 h-3 shrink-0" />
                                  <span>Düzgün cavab</span>
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Açıq Sual */}
                    {!isClosed && (
                      <div className="pt-2 pl-7 flex flex-col gap-2">
                        <div className="border-b border-dotted border-slate-300 dark:border-slate-700 h-7"></div>
                        {showTeacherAnswerKey && (
                          <div className="flex flex-col gap-2 mt-1">
                            {/* Düzgün / Nümunəvi Cavab */}
                            <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex flex-col gap-1.5 text-xs">
                              <div className="font-semibold text-emerald-900 dark:text-emerald-300 flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  Düzgün / nümunəvi cavab
                                </span>
                                <span className="text-[11px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded-md font-medium">
                                  {q.points || 6} bal
                                </span>
                              </div>
                              <div className="text-slate-800 dark:text-slate-200 pl-5 leading-relaxed font-mono text-[11px] whitespace-pre-line">
                                {q.correct_answer || 'Mövzu üzrə həll yolu daxil edilib'}
                              </div>
                            </div>

                            {/* Qiymətləndirmə Meyarı */}
                            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col gap-1.5 text-xs">
                              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                                <Award className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                                <span>Qiymətləndirmə meyarı və balların bölgüsü</span>
                              </div>
                              <div className="text-slate-700 dark:text-slate-300 pl-5 leading-relaxed text-[11px] whitespace-pre-line">
                                {(q as any).criteria || (q as any).grading_criteria || 'Tam doğru cavab: 6 bal. Qismən doğru izah: 3 bal. Yanlış və ya cavabsız: 0 bal.'}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* İzah Bölməsi */}
                    {showTeacherAnswerKey && q.explanation && (
                      <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 flex flex-col gap-1.5 leading-relaxed">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                          <Brain className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400" />
                          <span>Elmi izah və həll mərhələləri</span>
                        </div>
                        <div className="pl-1 text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          <MathRenderer content={q.explanation} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={handleAddBlankQuestion}
                  className="px-5 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 hover:border-[#155EEF] hover:text-[#155EEF] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Yeni sual əlavə et</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          PDF HAZIRLANMA MODALI
          ============================================================== */}
      {pdfExporting && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 flex flex-col items-center text-center border border-slate-200 dark:border-slate-800 gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#155EEF] dark:text-blue-400 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                A4 formatında PDF kitabçası hazırlanır
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {pdfExportProgress.message || 'Format yoxlaması aparılır...'}
              </p>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#155EEF] h-2 rounded-full transition-all duration-300"
                style={{ width: `${pdfExportProgress.percent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 w-full text-left text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Dəqiq 1 sm kənarlar</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Kəsilməyən suallar</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>KaTeX riyazi düstur</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Avtomatik yoxlama</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          GOOGLE GEMINI API AÇARI SAZLAMA MODALI
          ============================================================== */}
      {showApiModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Google Gemini API açarı
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Aktiv model: {DEFAULT_GEMINI_MODEL}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs mb-5">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Google Gemini <strong className="font-semibold text-slate-900 dark:text-white">{DEFAULT_GEMINI_MODEL}</strong> modeli ARTİ və DİM standartları əsasında təkrarsız test sualları tərtib edir.
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Gemini API açarı
                </label>
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
                />
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  <Lightbulb className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>API açarını necə əldə etmək olar?</span>
                </span>
                <br />
                Google AI Studio (<a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="underline font-medium text-[#155EEF] dark:text-blue-400">aistudio.google.com</a>) səhifəsindən pulsuz açar yarada bilərsiniz.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              {geminiApiKey && (
                <button
                  type="button"
                  onClick={() => {
                    saveStoredAiConfig({ provider: 'gemini', apiKey: '' });
                    setGeminiApiKey('');
                    setTempApiKey('');
                    setShowApiModal(false);
                  }}
                  className="px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-xs font-medium mr-auto cursor-pointer transition-colors"
                >
                  Açarı sil
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium cursor-pointer transition-colors"
              >
                Bağla
              </button>

              <button
                type="button"
                onClick={() => {
                  saveStoredAiConfig({ provider: 'gemini', apiKey: tempApiKey.trim() });
                  setGeminiApiKey(tempApiKey.trim());
                  setShowApiModal(false);
                }}
                className="px-4 py-2 bg-[#155EEF] hover:bg-[#1249C4] text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Yadda saxla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          MƏRKƏZİ MULTİ-PROVAYDER AI GATEWAY İDARƏETMƏ MODALI (Mərhələ 1)
          ============================================================== */}
      {showAiGatewayModal && (
        <AiProvidersManagerModal
          isOpen={showAiGatewayModal}
          onClose={() => setShowAiGatewayModal(false)}
          onProvidersUpdated={refreshAiProvidersStatus}
        />
      )}

      {/* ==============================================================
          RƏSMİ ARTİ / DİM PDF VƏ WORD SƏNƏDLƏRİNDƏN SUAL İDXALI MODALI
          ============================================================== */}
      {showDocImportModal && (
        <DocumentQuestionImportModal
          isOpen={showDocImportModal}
          onClose={() => setShowDocImportModal(false)}
          defaultSubject={creationMode === 'multi' ? (dimSubjectsList[0]?.subject || 'Riyaziyyat') : selectedSubject}
          onImportQuestions={(imported) => {
            if (imported.length > 0) {
              setEditableQuestions(prev => [...prev, ...imported]);
              if (currentStep === 1) {
                const subTitle = creationMode === 'multi' ? dimSubjectsList.map(s => s.subject).join(', ') : selectedSubject;
                const finalTitle = `${subTitle} - İdxal Edilmiş Sual Kitabçası (${imported.length} Sual)`;
                setGeneratedResult({
                  title: finalTitle,
                  exam_model: 'Sinif imtahanı',
                  grade_group: selectedGrade,
                  subject: subTitle,
                  topics: [subTitle],
                  duration_minutes: Math.max(15, imported.length * 2),
                  total_questions: imported.length,
                  closed_questions_count: imported.filter(q => q.question_type === 'single_choice').length,
                  open_questions_count: imported.filter(q => q.question_type !== 'single_choice').length,
                  total_points: imported.reduce((sum, q) => sum + (q.points || 1), 0),
                  test_mode: 'interactive',
                  test_type: 'ai',
                  questions: imported,
                  answer_key: {},
                  topic_breakdown: {},
                  summary: `Sənəddən ${imported.length} sual uğurla çıxarıldı və testə əlavə edildi.`
                });
                setTestTitle(finalTitle);
                setCurrentStep(3);
              }
              setShowDocImportModal(false);
            }
          }}
        />
      )}

      {/* Şəkil Böyütmə Modalı */}
      {zoomedImageUrl && (
        <div
          onClick={() => setZoomedImageUrl(null)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
          title="Bağlamaq üçün klikləyin"
        >
          <div className="relative max-w-2xl w-full flex flex-col items-center gap-2">
            <img
              src={zoomedImageUrl}
              alt="Böyüdülmüş sual şəkli"
              className="max-h-[68vh] w-auto max-w-full bg-white p-2 rounded-2xl shadow-2xl object-contain"
            />
            <span className="text-xs font-bold text-white/90 bg-black/60 px-3 py-1 rounded-full">
              Bağlamaq üçün şəklin üzərinə klikləyin
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
