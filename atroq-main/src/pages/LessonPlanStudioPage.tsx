// src/pages/LessonPlanStudioPage.tsx
// ATROQ Education — Dərs İcmalı Hazırlama Studiyası
// AI əsaslı dərs planlaşdırma, mərhələli redaktor, A4 PDF ixracı və çap modulu

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Sparkles,
  FolderOpen,
  FileEdit,
  CheckCircle2,
  LayoutTemplate,
  History,
  Save,
  FileDown,
  Printer,
  Eye,
  Plus,
  Trash2,
  RefreshCw,
  Maximize2,
  Minimize2,
  Edit3,
  Clock,
  AlertTriangle,
  BookOpen,
  Layers,
  Paperclip,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Sliders,
  Check,
  RotateCcw,
} from 'lucide-react';
import type { User } from '../types';
import type {
  LessonPlanData,
  LessonPlanMenuSection,
  LessonPlanRecord,
  LessonPlanStatus,
  MaterialTypeKey,
  StageKey,
} from '../types/lessonPlan';
import {
  ACADEMIC_YEAR_OPTIONS,
  LESSON_FORM_OPTIONS,
  LESSON_LANGUAGE_OPTIONS,
  LESSON_TYPE_OPTIONS,
  MATERIAL_TYPE_DEFINITIONS,
  STAGE_DEFINITIONS,
  STANDARDS_BANK,
  TEACHING_METHODS,
  TEACHING_RESOURCES,
  createEmptyLessonPlanData,
  normalizeStageTiming,
  type BuiltInTemplate,
} from '../lib/lessonPlanConstants';
import {
  ALL_GRADES_1_TO_11,
  getSubjectsForGrade,
  getTopicsFor,
} from '../lib/curriculumData';
import { lessonPlansApi } from '../lib/lessonPlansApi';
import { exportLessonPlanToPdf, exportLessonPlanToWord } from '../lib/lessonPlanExporter';
import { LessonPlanPreview } from '../components/lesson-plan/LessonPlanPreview';
import { LessonPlanLibrary } from '../components/lesson-plan/LessonPlanLibrary';

interface LessonPlanStudioPageProps {
  user: User;
}

type EditorStep = 1 | 2 | 3 | 4 | 5;

const glassCard =
  'rounded-2xl bg-white/80 dark:bg-[#0F1B33]/80 backdrop-blur-md border border-slate-500/20 dark:border-slate-500/30 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)]';

const inputCls =
  'w-full px-3 py-2 rounded-xl text-xs sm:text-[13px] bg-white dark:bg-slate-900/90 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-[#1677FF]/15';

const textareaCls = `${inputCls} resize-y leading-relaxed select-text`;

const labelCls = 'block text-[11.5px] font-bold text-slate-700 dark:text-slate-200 mb-1';

export const LessonPlanStudioPage: React.FC<LessonPlanStudioPageProps> = ({ user }) => {
  const teacherId = user?.id || 'usr-teacher-1';

  // 1. Studio Main Menu State (6 required sections)
  const [menuSection, setMenuSection] = useState<LessonPlanMenuSection>('new');
  const [editorStep, setEditorStep] = useState<EditorStep>(1);

  // 2. Active Lesson Plan State
  const [activePlanId, setActivePlanId] = useState<string | undefined>(undefined);
  const [planStatus, setPlanStatus] = useState<LessonPlanStatus>('draft');
  const [isTemplateFlag, setIsTemplateFlag] = useState<boolean>(false);
  const [plan, setPlan] = useState<LessonPlanData>(() =>
    createEmptyLessonPlanData({
      teacherName: user?.full_name || '',
      schoolName: user?.school || '',
    })
  );

  // 3. Library State
  const [libraryPlans, setLibraryPlans] = useState<LessonPlanRecord[]>([]);
  const [libraryLoading, setLibraryLoading] = useState<boolean>(false);

  // 4. UI / Async States
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSuggestingStandards, setIsSuggestingStandards] = useState<boolean>(false);
  const [busySectionKey, setBusySectionKey] = useState<string | null>(null);
  const [busyMaterialType, setBusyMaterialType] = useState<MaterialTypeKey | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [autoSaveNote, setAutoSaveNote] = useState<string>('');
  const [toast, setToast] = useState<{ type: 'info' | 'success' | 'warning' | 'error'; text: string } | null>(null);
  const [printMode, setPrintMode] = useState<boolean>(false);
  const [expandedStage, setExpandedStage] = useState<StageKey | null>('org');
  const [showStandardsBank, setShowStandardsBank] = useState<boolean>(false);
  const [extraAiInstruction, setExtraAiInstruction] = useState<string>('');

  const isDirtyRef = useRef<boolean>(false);
  const autoSaveTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (type: 'info' | 'success' | 'warning' | 'error', text: string) => {
      setToast({ type, text });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Load library list
  const refreshLibrary = useCallback(async () => {
    setLibraryLoading(true);
    try {
      const list = await lessonPlansApi.list(teacherId);
      setLibraryPlans(list);
    } finally {
      setLibraryLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    refreshLibrary();
  }, [refreshLibrary]);

  // Dynamic grade -> subjects -> topics
  const subjectsForGrade = useMemo(
    () => getSubjectsForGrade(plan.meta.grade),
    [plan.meta.grade]
  );

  const topicsForSelection = useMemo(
    () => getTopicsFor(plan.meta.subject, plan.meta.grade),
    [plan.meta.subject, plan.meta.grade]
  );

  // Active stages & timing sum
  const hiddenSet = useMemo(() => new Set(plan.hiddenStages || []), [plan.hiddenStages]);
  const activeStages = useMemo(
    () => STAGE_DEFINITIONS.filter((s) => !hiddenSet.has(s.key)),
    [hiddenSet]
  );
  const totalStageMinutes = useMemo(
    () => activeStages.reduce((sum, s) => sum + (Number(plan.stages[s.key]?.minutes) || 0), 0),
    [activeStages, plan.stages]
  );
  const timingMatches = totalStageMinutes === Number(plan.meta.durationMinutes || 45);

  // Helper to update plan and mark dirty for auto-draft save
  const updatePlan = useCallback((updater: (prev: LessonPlanData) => LessonPlanData) => {
    isDirtyRef.current = true;
    setPlan((prev) => updater(prev));
  }, []);

  // Auto-draft save (debounced 2.5s) whenever topic is filled and changes occur
  useEffect(() => {
    if (!isDirtyRef.current) return;
    if (!plan.meta.topic.trim() && !activePlanId) return;

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(async () => {
      try {
        const saved = await lessonPlansApi.save(teacherId, {
          id: activePlanId,
          title: plan.meta.topic.trim() || `${plan.meta.subject} — ${plan.meta.grade}`,
          status: planStatus,
          is_template: isTemplateFlag,
          data: plan,
        });
        isDirtyRef.current = false;
        if (!activePlanId) setActivePlanId(saved.id);
        const nowStr = new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
        setAutoSaveNote(`Avto-saxlanıldı (${nowStr})`);
        refreshLibrary();
      } catch {
        // Silent auto-save failure; user can still manually save
      }
    }, 2500);

    return () => {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    };
  }, [plan, activePlanId, planStatus, isTemplateFlag, teacherId, refreshLibrary]);

  // ==========================================
  // HANDLERS — SAVE, NEW, LOAD, DUPLICATE, DELETE
  // ==========================================

  const handleSave = async (overrideStatus?: LessonPlanStatus, asTemplate?: boolean) => {
    setIsSaving(true);
    try {
      const nextStatus = overrideStatus || planStatus;
      const nextTemplate = typeof asTemplate === 'boolean' ? asTemplate : isTemplateFlag;
      const saved = await lessonPlansApi.save(teacherId, {
        id: activePlanId,
        title: plan.meta.topic.trim() || `${plan.meta.subject} — ${plan.meta.grade}`,
        status: nextStatus,
        is_template: nextTemplate,
        data: plan,
      });
      isDirtyRef.current = false;
      setActivePlanId(saved.id);
      setPlanStatus(saved.status);
      setIsTemplateFlag(saved.is_template);
      setAutoSaveNote('Yadda saxlanıldı');
      showToast(
        'success',
        nextTemplate
          ? 'Şablon kimi yadda saxlanıldı.'
          : nextStatus === 'ready'
            ? 'Dərs icmalı "Hazır icmal" kimi yadda saxlanıldı.'
            : 'Dərs icmalı yadda saxlanıldı.'
      );
      await refreshLibrary();
    } catch (err: any) {
      showToast('error', err?.message || 'İcmal saxlanılarkən xəta baş verdi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartNew = () => {
    isDirtyRef.current = false;
    setActivePlanId(undefined);
    setPlanStatus('draft');
    setIsTemplateFlag(false);
    setPlan(
      createEmptyLessonPlanData({
        teacherName: user?.full_name || '',
        schoolName: user?.school || '',
      })
    );
    setEditorStep(1);
    setMenuSection('new');
    setAutoSaveNote('');
  };

  const handleUseBuiltInTemplate = (tpl: BuiltInTemplate) => {
    const fresh = createEmptyLessonPlanData({
      teacherName: user?.full_name || '',
      schoolName: user?.school || '',
    });
    fresh.meta.durationMinutes = tpl.durationMinutes;
    fresh.meta.lessonType = tpl.lessonType;
    fresh.methods = [...tpl.methods];
    fresh.resources = [...tpl.resources];
    for (const def of STAGE_DEFINITIONS) {
      fresh.stages[def.key].minutes = tpl.stageWeights[def.key];
    }
    isDirtyRef.current = true;
    setActivePlanId(undefined);
    setPlanStatus('draft');
    setIsTemplateFlag(false);
    setPlan(fresh);
    setEditorStep(1);
    setMenuSection('new');
    showToast('info', `"${tpl.name}" şablonu tətbiq edildi. Mövzunu daxil edib AI ilə doldura bilərsiniz.`);
  };

  const handleOpenPlan = async (id: string, openPrint = false) => {
    try {
      const full = await lessonPlansApi.getById(teacherId, id);
      if (!full || !full.data) {
        showToast('error', 'İcmal məlumatları yüklənə bilmədi.');
        return;
      }
      const base = createEmptyLessonPlanData({
        teacherName: user?.full_name || '',
        schoolName: user?.school || '',
      });
      const merged: LessonPlanData = {
        ...base,
        ...full.data,
        meta: { ...base.meta, ...(full.data.meta || {}) },
        standards: { ...base.standards, ...(full.data.standards || {}) },
        goals: { ...base.goals, ...(full.data.goals || {}) },
        outcomes: { ...base.outcomes, ...(full.data.outcomes || {}) },
        stages: { ...base.stages, ...(full.data.stages || {}) },
        differentiation: { ...base.differentiation, ...(full.data.differentiation || {}) },
        materials: Array.isArray(full.data.materials) ? full.data.materials : [],
        customSections: Array.isArray(full.data.customSections) ? full.data.customSections : [],
        hiddenStages: Array.isArray(full.data.hiddenStages) ? full.data.hiddenStages : [],
      };
      isDirtyRef.current = false;
      setActivePlanId(full.id);
      setPlanStatus(full.status);
      setIsTemplateFlag(full.is_template);
      setPlan(merged);
      setMenuSection('new');
      setEditorStep(openPrint ? 5 : 3);
      if (openPrint) {
        setPrintMode(true);
      }
      refreshLibrary();
    } catch (err: any) {
      showToast('error', err?.message || 'İcmal açılarkən xəta baş verdi.');
    }
  };

  const handleDuplicatePlan = async (id: string) => {
    try {
      await lessonPlansApi.duplicate(teacherId, id);
      showToast('success', 'İcmalın kopyası yaradıldı.');
      refreshLibrary();
    } catch (err: any) {
      showToast('error', err?.message || 'Kopyalama zamanı xəta baş verdi.');
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (!window.confirm('Bu dərs icmalını silmək istədiyinizə əminsiniz?')) return;
    try {
      await lessonPlansApi.remove(teacherId, id);
      if (activePlanId === id) {
        setActivePlanId(undefined);
      }
      showToast('info', 'Dərs icmalı silindi.');
      refreshLibrary();
    } catch (err: any) {
      showToast('error', err?.message || 'Silmə zamanı xəta baş verdi.');
    }
  };

  const handleExportPdf = async (targetPlan?: LessonPlanData) => {
    setIsExportingPdf(true);
    try {
      await exportLessonPlanToPdf(targetPlan || plan);
      showToast('success', 'Dərs icmalı A4 PDF formatında uğurla ixrac olundu.');
    } catch (err: any) {
      showToast('error', err?.message || 'PDF ixracı zamanı xəta baş verdi.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportPdfById = async (id: string) => {
    const full = await lessonPlansApi.getById(teacherId, id);
    if (full?.data) {
      await handleExportPdf(full.data);
    } else {
      showToast('error', 'PDF ixracı üçün icmal tapılmadı.');
    }
  };

  const handleExportWord = () => {
    try {
      exportLessonPlanToWord(plan);
      showToast('success', 'Word (.doc) faylı yükləndi.');
    } catch (err: any) {
      showToast('error', err?.message || 'Word ixracında xəta baş verdi.');
    }
  };

  const handleTriggerPrint = () => {
    setPrintMode(true);
    window.setTimeout(() => {
      window.print();
    }, 220);
  };

  // ==========================================
  // HANDLERS — AI GENERATION & SECTION ACTIONS
  // ==========================================

  const handleAiGenerateFull = async () => {
    if (!plan.meta.topic.trim()) {
      showToast('warning', 'AI ilə dərs icmalı hazırlamaq üçün əvvəlcə mövzunu daxil edin.');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await lessonPlansApi.generateFullPlan(teacherId, {
        meta: plan.meta,
        standards: plan.standards,
        prefs: {
          methods: plan.methods,
          resources: plan.resources,
          extraInstruction: extraAiInstruction,
        },
      });
      const generated = res.plan;
      updatePlan((prev) => {
        const nextStages = { ...prev.stages };
        for (const def of STAGE_DEFINITIONS) {
          const st = generated.stages?.[def.key];
          if (st) {
            nextStages[def.key] = {
              minutes: Number(st.minutes) || def.defaultMinutes,
              content: st.content || '',
              teacher: st.teacher || '',
              student: st.student || '',
              ...(st.rubric ? { rubric: st.rubric } : nextStages[def.key]?.rubric ? { rubric: nextStages[def.key].rubric } : {}),
            };
          }
        }
        return {
          ...prev,
          concept: generated.concept || prev.concept,
          goals: { ...prev.goals, ...(generated.goals || {}) },
          outcomes: { ...prev.outcomes, ...(generated.outcomes || {}) },
          methods: Array.isArray(generated.methods) && generated.methods.length ? generated.methods : prev.methods,
          methodsRationale: generated.methodsRationale || prev.methodsRationale,
          resources: Array.isArray(generated.resources) && generated.resources.length ? generated.resources : prev.resources,
          extraResources: generated.extraResources || prev.extraResources,
          researchQuestion: generated.researchQuestion || prev.researchQuestion,
          stages: nextStages,
          hiddenStages: [],
          differentiation: { ...prev.differentiation, ...(generated.differentiation || {}) },
          aiMeta: {
            provider: res.provider,
            model: res.model,
            usedFallback: res.usedFallback,
            generatedAt: new Date().toISOString(),
          },
        };
      });
      setEditorStep(3);
      setExpandedStage('motivation');
      showToast(
        res.usedFallback ? 'warning' : 'success',
        res.usedFallback
          ? res.notice || 'Metodiki şablon əsasında tam icmal hazırlandı.'
          : `AI (${res.provider}) geniş dərs icmalını uğurla hazırladı!`
      );
    } catch (err: any) {
      showToast('error', err?.message || 'AI generasiya zamanı xəta baş verdi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSuggestStandards = async () => {
    if (!plan.meta.topic.trim()) {
      showToast('warning', 'Standart təklifi almaq üçün əvvəlcə 1-ci addımda mövzunu daxil edin.');
      return;
    }
    setIsSuggestingStandards(true);
    try {
      const res = await lessonPlansApi.suggestStandards(teacherId, plan.meta);
      updatePlan((prev) => ({
        ...prev,
        standards: {
          contentStandard: res.suggestion.contentStandard || prev.standards.contentStandard,
          subStandard: res.suggestion.subStandard || prev.standards.subStandard,
          learningObjective: res.suggestion.learningObjective || prev.standards.learningObjective,
          learningOutcomes: res.suggestion.learningOutcomes || prev.standards.learningOutcomes,
          keyCompetencies: res.suggestion.keyCompetencies || prev.standards.keyCompetencies,
          interdisciplinary: res.suggestion.interdisciplinary || prev.standards.interdisciplinary,
          skills: res.suggestion.skills || prev.standards.skills,
          isAiSuggested: true,
          sourceNote: res.disclaimer,
        },
      }));
      showToast('warning', 'AI standart təklifi əlavə edildi. Qeyd: bu, rəsmi dövlət standartı deyil, təklifdir.');
    } catch (err: any) {
      showToast('error', err?.message || 'Standart təklifi alınarkən xəta baş verdi.');
    } finally {
      setIsSuggestingStandards(false);
    }
  };

  const handleStageAiAction = async (
    stageKey: StageKey,
    action: 'regenerate' | 'expand' | 'shorten'
  ) => {
    const def = STAGE_DEFINITIONS.find((s) => s.key === stageKey);
    if (!def) return;
    setBusySectionKey(`${stageKey}:${action}`);
    try {
      const current = plan.stages[stageKey];
      const res = await lessonPlansApi.transformSection(teacherId, {
        context: {
          meta: plan.meta,
          standards: plan.standards,
          researchQuestion: plan.researchQuestion,
          concept: plan.concept,
        },
        section: {
          title: def.title,
          kind: 'stage',
          minutes: current.minutes,
          content: current.content,
          teacher: current.teacher,
          student: current.student,
          rubric: current.rubric,
        },
        action,
      });
      updatePlan((prev) => ({
        ...prev,
        stages: {
          ...prev.stages,
          [stageKey]: {
            ...prev.stages[stageKey],
            content: res.result.content ?? prev.stages[stageKey].content,
            teacher: res.result.teacher ?? prev.stages[stageKey].teacher,
            student: res.result.student ?? prev.stages[stageKey].student,
            ...(Array.isArray(res.result.rubric) ? { rubric: res.result.rubric } : {}),
          },
        },
      }));
      showToast('success', `"${def.title}" bölməsi yeniləndi.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Bölmə yenilənərkən xəta baş verdi.');
    } finally {
      setBusySectionKey(null);
    }
  };

  const handleDiffAiAction = async (action: 'regenerate' | 'expand' | 'shorten') => {
    setBusySectionKey(`diff:${action}`);
    try {
      const res = await lessonPlansApi.transformSection(teacherId, {
        context: {
          meta: plan.meta,
          standards: plan.standards,
          researchQuestion: plan.researchQuestion,
          concept: plan.concept,
        },
        section: {
          title: 'Diferensiallaşdırma və Fərqli Səviyyəli Tapşırıqlar',
          kind: 'levels',
          levels: plan.differentiation,
        },
        action,
      });
      if (res.result?.levels) {
        updatePlan((prev) => ({
          ...prev,
          differentiation: { ...prev.differentiation, ...res.result.levels },
        }));
      } else if (res.result?.content) {
        updatePlan((prev) => ({
          ...prev,
          differentiation: { ...prev.differentiation, core: res.result.content },
        }));
      }
      showToast('success', 'Diferensiallaşdırılmış tapşırıqlar yeniləndi.');
    } catch (err: any) {
      showToast('error', err?.message || 'Tapşırıqlar yenilənə bilmədi.');
    } finally {
      setBusySectionKey(null);
    }
  };

  const handleGenerateMaterial = async (type: MaterialTypeKey) => {
    setBusyMaterialType(type);
    try {
      const res = await lessonPlansApi.generateMaterial(teacherId, {
        context: {
          meta: plan.meta,
          standards: plan.standards,
          researchQuestion: plan.researchQuestion,
        },
        type,
      });
      updatePlan((prev) => ({
        ...prev,
        materials: [
          ...prev.materials,
          {
            id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type,
            title: res.material.title,
            content: res.material.content,
            includeInPdf: true,
          },
        ],
      }));
      showToast('success', `"${res.material.title}" əlavə edildi.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Material yaradıla bilmədi.');
    } finally {
      setBusyMaterialType(null);
    }
  };

  const handleAutoBalanceTiming = () => {
    const currentMap: Partial<Record<StageKey, number>> = {};
    for (const s of STAGE_DEFINITIONS) {
      currentMap[s.key] = plan.stages[s.key]?.minutes || s.defaultMinutes;
    }
    const balanced = normalizeStageTiming(currentMap, plan.meta.durationMinutes, plan.hiddenStages);
    updatePlan((prev) => {
      const nextStages = { ...prev.stages };
      for (const s of STAGE_DEFINITIONS) {
        nextStages[s.key] = { ...nextStages[s.key], minutes: balanced[s.key] };
      }
      return { ...prev, stages: nextStages };
    });
    showToast('info', `Zaman bölgüsü ${plan.meta.durationMinutes} dəqiqəyə tam uyğunlaşdırıldı.`);
  };

  // ==========================================
  // PRINT MODE OVERLAY
  // ==========================================
  if (printMode) {
    return (
      <LessonPlanPreview
        plan={plan}
        fullPrintMode
        isExportingPdf={isExportingPdf}
        isSaving={isSaving}
        onExportPdf={() => handleExportPdf()}
        onExportWord={handleExportWord}
        onPrint={() => window.print()}
        onSave={() => handleSave()}
        onClosePrintMode={() => setPrintMode(false)}
      />
    );
  }

  const menuTabs: Array<{ id: LessonPlanMenuSection; label: string; icon: any; count?: number }> = [
    { id: 'new', label: 'Yeni dərs icmalı hazırla', icon: Sparkles },
    {
      id: 'my_plans',
      label: 'İcmallarım',
      icon: FolderOpen,
      count: libraryPlans.filter((p) => !p.is_template).length,
    },
    {
      id: 'drafts',
      label: 'Qaralamalar',
      icon: FileEdit,
      count: libraryPlans.filter((p) => p.status === 'draft' && !p.is_template).length,
    },
    {
      id: 'ready',
      label: 'Hazır icmallar',
      icon: CheckCircle2,
      count: libraryPlans.filter((p) => p.status === 'ready' && !p.is_template).length,
    },
    {
      id: 'templates',
      label: 'Şablonlar',
      icon: LayoutTemplate,
    },
    {
      id: 'recent',
      label: 'Son istifadə edilənlər',
      icon: History,
    },
  ];

  const editorSteps: Array<{ step: EditorStep; title: string; short: string }> = [
    { step: 1, title: '1. İlkin Məlumatlar', short: 'İlkin' },
    { step: 2, title: '2. Standartlar və Metodika', short: 'Standartlar' },
    { step: 3, title: '3. Dərsin Gedişatı və Zaman', short: 'Gedişat' },
    { step: 4, title: '4. Diferensiallaşdırma və Materiallar', short: 'Materiallar' },
    { step: 5, title: '5. Önizləmə, PDF və Çap', short: 'PDF / Çap' },
  ];

  return (
    <div className="p-3 sm:p-5 max-w-[1440px] mx-auto space-y-4 pb-12 select-text">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md text-xs font-semibold flex items-center gap-2.5 ${
            toast.type === 'success'
              ? 'bg-emerald-50/95 dark:bg-emerald-950/90 border-emerald-400/50 text-emerald-900 dark:text-emerald-100'
              : toast.type === 'warning'
                ? 'bg-amber-50/95 dark:bg-amber-950/90 border-amber-400/50 text-amber-900 dark:text-amber-100'
                : toast.type === 'error'
                  ? 'bg-rose-50/95 dark:bg-rose-950/90 border-rose-400/50 text-rose-900 dark:text-rose-100'
                  : 'bg-blue-50/95 dark:bg-blue-950/90 border-blue-400/50 text-blue-900 dark:text-blue-100'
          }`}
        >
          <span>{toast.text}</span>
        </div>
      )}

      {/* Studio Header + 6 Sub-menu Tabs */}
      <div className={`${glassCard} p-4 space-y-3`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#1677FF] via-[#2B8CFF] to-[#06B6D4] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                Dərs İcmalı Hazırlama Studiyası
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AI əsaslı dərs planlaşdırma, mərhələli redaktor, A4 PDF ixracı və çap sistemi
              </p>
            </div>
          </div>

          {/* Quick Export & Save Toolbar when in Editor */}
          {menuSection === 'new' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {autoSaveNote && (
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mr-1">
                  {autoSaveNote}
                </span>
              )}
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Yadda saxla
              </button>
              <button
                type="button"
                onClick={() => setEditorStep(5)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-500/12 hover:bg-slate-500/20 text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Önizləmə
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf()}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1677FF] hover:bg-[#0958D9] text-white shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                PDF ixrac et
              </button>
              <button
                type="button"
                onClick={handleTriggerPrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-900 dark:bg-slate-200 dark:hover:bg-white dark:text-slate-900 text-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Çap et
              </button>
            </div>
          )}
        </div>

        {/* 6 Main Menu Sections */}
        <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
          {menuTabs.map((tab) => {
            const Icon = tab.icon;
            const active = menuSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMenuSection(tab.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1677FF] text-white shadow-sm shadow-blue-500/25'
                    : 'bg-slate-500/8 hover:bg-slate-500/15 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ================================================== */}
      {/* LIBRARY VIEWS (İcmallarım, Qaralamalar, Hazır, ...) */}
      {/* ================================================== */}
      {menuSection !== 'new' ? (
        <LessonPlanLibrary
          section={menuSection}
          plans={libraryPlans}
          loading={libraryLoading}
          onCreateNew={handleStartNew}
          onUseBuiltInTemplate={handleUseBuiltInTemplate}
          onOpenPlan={(id) => handleOpenPlan(id, false)}
          onDuplicatePlan={handleDuplicatePlan}
          onExportPdfPlan={handleExportPdfById}
          onPrintPlan={(id) => handleOpenPlan(id, true)}
          onDeletePlan={handleDeletePlan}
        />
      ) : (
        /* ================================================== */
        /* EDITOR WORKSPACE (5-STEP PROGRESSIVE FLOW)         */
        /* ================================================== */
        <div className="space-y-4">
          {/* Stepper Bar */}
          <div className={`${glassCard} p-2.5 flex flex-wrap items-center justify-between gap-2`}>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 flex-1">
              {editorSteps.map((st) => {
                const isActive = editorStep === st.step;
                const isPassed = editorStep > st.step;
                return (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => setEditorStep(st.step)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#1677FF]/15 text-[#0050B3] dark:text-[#69B1FF] border border-[#1677FF]/40'
                        : isPassed
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-500/10'
                    }`}
                  >
                    {isPassed && <Check className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{st.title}</span>
                    <span className="sm:hidden">{st.step}. {st.short}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={planStatus}
                onChange={(e) => setPlanStatus(e.target.value as LessonPlanStatus)}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                title="İcmal statusu"
              >
                <option value="draft">Status: Qaralama</option>
                <option value="ready">Status: Hazır icmal</option>
              </select>

              <button
                type="button"
                onClick={handleStartNew}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200 cursor-pointer"
                title="Yeni boş icmal başlat"
              >
                <Plus className="w-3.5 h-3.5" />
                Yeni
              </button>
            </div>
          </div>

          {/* ========================================== */}
          {/* STEP 1: İLKİN MƏLUMATLAR + AI GENERATOR    */}
          {/* ========================================== */}
          {editorStep === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${glassCard} p-4 sm:p-5 lg:col-span-2 space-y-4`}>
                <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/60 pb-2.5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Dərs İcmalının İlkin Məlumatları
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Sinif seçildikdə uyğun fənlər, fənn seçildikdə isə mövzular avtomatik təqdim olunur.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelCls}>Məktəbin adı</label>
                    <input
                      type="text"
                      value={plan.meta.schoolName}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, schoolName: e.target.value } }))
                      }
                      placeholder="Məs: Bakı 132-134 nömrəli Təhsil Kompleksi"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Müəllimin adı, soyadı və atasının adı</label>
                    <input
                      type="text"
                      value={plan.meta.teacherName}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, teacherName: e.target.value } }))
                      }
                      placeholder="Məs: Nərmin Əli qızı Məmmədova"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Tədris ili</label>
                    <select
                      value={plan.meta.academicYear}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, academicYear: e.target.value } }))
                      }
                      className={inputCls}
                    >
                      {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Sinif</label>
                    <select
                      value={plan.meta.grade}
                      onChange={(e) => {
                        const nextGrade = e.target.value;
                        const gradeSubjs = getSubjectsForGrade(nextGrade);
                        const nextSubj = gradeSubjs.some((s) => s.name === plan.meta.subject)
                          ? plan.meta.subject
                          : gradeSubjs[0]?.name || plan.meta.subject;
                        updatePlan((p) => ({
                          ...p,
                          meta: { ...p.meta, grade: nextGrade, subject: nextSubj },
                        }));
                      }}
                      className={inputCls}
                    >
                      {ALL_GRADES_1_TO_11.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Fənn ({subjectsForGrade.length} fənn)</label>
                    <select
                      value={plan.meta.subject}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, subject: e.target.value } }))
                      }
                      className={inputCls}
                    >
                      {subjectsForGrade.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Dərsin müddəti (dəqiqə)</label>
                    <input
                      type="number"
                      min={15}
                      max={180}
                      value={plan.meta.durationMinutes}
                      onChange={(e) => {
                        const mins = Math.max(15, Math.min(180, Number(e.target.value) || 45));
                        const balanced = normalizeStageTiming(
                          Object.fromEntries(
                            STAGE_DEFINITIONS.map((d) => [d.key, plan.stages[d.key]?.minutes || d.defaultMinutes])
                          ),
                          mins,
                          plan.hiddenStages
                        );
                        updatePlan((p) => {
                          const nextStages = { ...p.stages };
                          for (const d of STAGE_DEFINITIONS) {
                            nextStages[d.key] = { ...nextStages[d.key], minutes: balanced[d.key] };
                          }
                          return {
                            ...p,
                            meta: { ...p.meta, durationMinutes: mins },
                            stages: nextStages,
                          };
                        });
                      }}
                      className={inputCls}
                    />
                  </div>

                  {/* Topic selector + free custom topic input */}
                  <div className="sm:col-span-2 space-y-2">
                    <label className={labelCls}>Mövzu (bazadan seçin və ya özünüz yazın)</label>
                    <input
                      type="text"
                      value={plan.meta.topic}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, topic: e.target.value } }))
                      }
                      placeholder="Məs: Kvadrat tənliklər və onların həlli üsulları"
                      className={inputCls}
                    />
                    {topicsForSelection.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          value=""
                          onChange={(e) => {
                            if (e.target.value) {
                              updatePlan((p) => ({ ...p, meta: { ...p.meta, topic: e.target.value } }));
                            }
                          }}
                          className={`${inputCls} text-slate-600 dark:text-slate-300`}
                        >
                          <option value="">— Mövzu bazasından seçin ({topicsForSelection.length} mövzu) —</option>
                          {topicsForSelection.map((t, i) => (
                            <option key={i} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>Dərsin tarixi</label>
                    <input
                      type="date"
                      value={plan.meta.lessonDate}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, lessonDate: e.target.value } }))
                      }
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Dərsin nömrəsi</label>
                    <input
                      type="text"
                      value={plan.meta.lessonNumber}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, lessonNumber: e.target.value } }))
                      }
                      placeholder="Məs: 14"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Dərsin tipi</label>
                    <select
                      value={plan.meta.lessonType}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, lessonType: e.target.value } }))
                      }
                      className={inputCls}
                    >
                      {LESSON_TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Tədris dili</label>
                    <select
                      value={plan.meta.language}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, language: e.target.value } }))
                      }
                      className={inputCls}
                    >
                      {LESSON_LANGUAGE_OPTIONS.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelCls}>Şagirdlərin sayı</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={plan.meta.studentCount}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          meta: { ...p.meta, studentCount: Math.max(1, Number(e.target.value) || 24) },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Dərsin keçirilmə forması</label>
                    <select
                      value={plan.meta.lessonForm}
                      onChange={(e) =>
                        updatePlan((p) => ({ ...p, meta: { ...p.meta, lessonForm: e.target.value } }))
                      }
                      className={inputCls}
                    >
                      {LESSON_FORM_OPTIONS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Right Column: AI Generator Card */}
              <div className={`${glassCard} p-4 sm:p-5 flex flex-col justify-between gap-4`}>
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-[#1677FF] text-white flex items-center justify-center shadow-md">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        AI Dərs İcmalı Generatoru
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Geniş, 10 mərhələli metodiki icmal
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sinif, fənn, mövzu və müddəti daxil etdikdən sonra bir kliklə tam dərs icmalı yaradın: məqsədlər, nəticələr, motivasiya, tədqiqat sualı, müəllim/şagird fəaliyyətləri, rubrik, refleksiya, ev tapşırığı və 3 səviyyəli diferensiallaşdırma.
                  </p>

                  <div>
                    <label className={labelCls}>AI üçün əlavə istək (istəyə bağlı)</label>
                    <textarea
                      rows={3}
                      value={extraAiInstruction}
                      onChange={(e) => setExtraAiInstruction(e.target.value)}
                      placeholder="Məs: Qrup işində real həyat məsələləri olsun, vizual sxem təklifi əlavə et..."
                      className={textareaCls}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAiGenerateFull}
                    disabled={isGenerating}
                    className="w-full py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold bg-gradient-to-r from-[#1677FF] to-violet-600 hover:from-[#0958D9] hover:to-violet-700 text-white shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        AI geniş icmal hazırlayır...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        AI ilə dərs icmalı hazırla
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSave('draft', true)}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#1677FF] cursor-pointer"
                  >
                    Şablon kimi saxla
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorStep(2)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                  >
                    Növbəti: Standartlar
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* STEP 2: STANDARTLAR VƏ METODİKİ STRUKTUR   */}
          {/* ========================================== */}
          {editorStep === 2 && (
            <div className="space-y-4">
              {/* Teaching Standards Section */}
              <div className={`${glassCard} p-4 sm:p-5 space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#1677FF]" />
                      Dərsin Tədris Standartları
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Standartı özünüz yazın, bazadan seçin və ya AI-dən təklif istəyin.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowStandardsBank((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Bazadan seç
                    </button>
                    <button
                      type="button"
                      onClick={handleSuggestStandards}
                      disabled={isSuggestingStandards}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-60 cursor-pointer"
                    >
                      {isSuggestingStandards ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      AI-dən təklif istə
                    </button>
                  </div>
                </div>

                {/* AI Suggestion Disclaimer Banner (VACİB tələb) */}
                {plan.standards.isAiSuggested && (
                  <div className="flex items-start justify-between gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-3 text-xs text-amber-900 dark:text-amber-200">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <div>
                        <span className="font-bold">AI Standart Təklifi (Rəsmi təsdiqlənməmiş): </span>
                        Bu sahələr AI təklifidir və rəsmi dövlət kurikulum sənədi kimi təqdim edilmir. Rəsmi fənn kurikulumu ilə tutuşdurduqdan sonra təsdiqləyə bilərsiniz.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, isAiSuggested: false },
                        }))
                      }
                      className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                    >
                      Yoxladım / Təsdiqlə
                    </button>
                  </div>
                )}

                {/* Standards Bank Drawer */}
                {showStandardsBank && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Standartlar bazasından nümunə seçin:
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {STANDARDS_BANK.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            updatePlan((p) => ({
                              ...p,
                              standards: {
                                contentStandard: item.contentStandard,
                                subStandard: item.subStandard,
                                learningObjective: item.learningObjective,
                                learningOutcomes: item.learningOutcomes,
                                keyCompetencies: item.keyCompetencies,
                                interdisciplinary: item.interdisciplinary,
                                skills: item.skills,
                                isAiSuggested: false,
                                sourceNote: 'Standartlar bazasından seçilib',
                              },
                            }));
                            setShowStandardsBank(false);
                            showToast('success', `"${item.title}" standartı tətbiq edildi.`);
                          }}
                          className="text-left p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#1677FF] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300">
                              {item.subject} • {item.gradeRange}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {item.contentStandard}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelCls}>Məzmun standartı</label>
                    <textarea
                      rows={2}
                      value={plan.standards.contentStandard}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, contentStandard: e.target.value },
                        }))
                      }
                      className={textareaCls}
                      placeholder="Məzmun standartını daxil edin..."
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Alt standart</label>
                    <textarea
                      rows={2}
                      value={plan.standards.subStandard}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, subStandard: e.target.value },
                        }))
                      }
                      className={textareaCls}
                      placeholder="Alt standartı daxil edin..."
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Təlim məqsədi</label>
                    <textarea
                      rows={2}
                      value={plan.standards.learningObjective}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, learningObjective: e.target.value },
                        }))
                      }
                      className={textareaCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Fənlərarası inteqrasiya</label>
                    <textarea
                      rows={2}
                      value={plan.standards.interdisciplinary}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, interdisciplinary: e.target.value },
                        }))
                      }
                      className={textareaCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Təlim nəticələri</label>
                    <textarea
                      rows={3}
                      value={plan.standards.learningOutcomes}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, learningOutcomes: e.target.value },
                        }))
                      }
                      className={textareaCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Əsas kompetensiyalar</label>
                    <textarea
                      rows={3}
                      value={plan.standards.keyCompetencies}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, keyCompetencies: e.target.value },
                        }))
                      }
                      className={textareaCls}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Şagirdlərdə formalaşdırılacaq bacarıqlar</label>
                    <textarea
                      rows={2}
                      value={plan.standards.skills}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          standards: { ...p.standards, skills: e.target.value },
                        }))
                      }
                      className={textareaCls}
                    />
                  </div>
                </div>
              </div>

              {/* Methodological Structure (A, B, C, D) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* A. Dərsin məqsədi */}
                <div className={`${glassCard} p-4 space-y-3`}>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">A. Dərsin məqsədi</h3>
                  {(
                    [
                      ['general', 'Ümumi məqsəd'],
                      ['knowledge', 'Biliklərin mənimsənilməsi'],
                      ['skills', 'Bacarıqların inkişafı'],
                      ['practical', 'Praktik tətbiq'],
                      ['upbringing', 'Tərbiyəvi məqsəd'],
                    ] as const
                  ).map(([field, lbl]) => (
                    <div key={field}>
                      <label className={labelCls}>{lbl}</label>
                      <textarea
                        rows={2}
                        value={plan.goals[field]}
                        onChange={(e) =>
                          updatePlan((p) => ({
                            ...p,
                            goals: { ...p.goals, [field]: e.target.value },
                          }))
                        }
                        className={textareaCls}
                      />
                    </div>
                  ))}
                </div>

                {/* B. Gözlənilən təlim nəticələri */}
                <div className={`${glassCard} p-4 space-y-3`}>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    B. Gözlənilən təlim nəticələri (Dərsin sonunda şagird)
                  </h3>
                  {(
                    [
                      ['know', 'Nəyi bilməlidir?'],
                      ['explain', 'Nəyi izah etməlidir?'],
                      ['perform', 'Hansı tapşırıqları yerinə yetirməlidir?'],
                      ['demonstrate', 'Hansı bacarıqları nümayiş etdirməlidir?'],
                    ] as const
                  ).map(([field, lbl]) => (
                    <div key={field}>
                      <label className={labelCls}>{lbl}</label>
                      <textarea
                        rows={2}
                        value={plan.outcomes[field]}
                        onChange={(e) =>
                          updatePlan((p) => ({
                            ...p,
                            outcomes: { ...p.outcomes, [field]: e.target.value },
                          }))
                        }
                        className={textareaCls}
                      />
                    </div>
                  ))}
                </div>

                {/* C. Təlim metodları */}
                <div className={`${glassCard} p-4 space-y-3`}>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">C. Təlim metodları</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {TEACHING_METHODS.map((m) => {
                      const selected = plan.methods.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            updatePlan((p) => ({
                              ...p,
                              methods: selected
                                ? p.methods.filter((x) => x !== m)
                                : [...p.methods, m],
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#1677FF] text-white shadow-xs'
                              : 'bg-slate-500/10 text-slate-700 dark:text-slate-200 hover:bg-slate-500/20'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className={labelCls}>Metodların tətbiqi izahı</label>
                    <textarea
                      rows={2}
                      value={plan.methodsRationale}
                      onChange={(e) => updatePlan((p) => ({ ...p, methodsRationale: e.target.value }))}
                      className={textareaCls}
                    />
                  </div>
                </div>

                {/* D. Resurslar */}
                <div className={`${glassCard} p-4 space-y-3`}>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">D. Resurslar</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {TEACHING_RESOURCES.map((r) => {
                      const selected = plan.resources.includes(r);
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() =>
                            updatePlan((p) => ({
                              ...p,
                              resources: selected
                                ? p.resources.filter((x) => x !== r)
                                : [...p.resources, r],
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            selected
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-500/10 text-slate-700 dark:text-slate-200 hover:bg-slate-500/20'
                          }`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className={labelCls}>Əlavə resurslar (AI və ya müəllim təklifləri)</label>
                    <textarea
                      rows={2}
                      value={plan.extraResources}
                      onChange={(e) => updatePlan((p) => ({ ...p, extraResources: e.target.value }))}
                      className={textareaCls}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setEditorStep(1)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-500/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Geri
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAiGenerateFull}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#1677FF] to-violet-600 text-white cursor-pointer"
                  >
                    {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    AI ilə bütün gedişatı doldur
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorStep(3)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                  >
                    Növbəti: Dərsin Gedişatı <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* STEP 3: DƏRSİN GEDİŞATI (10 MƏRHƏLƏ) + ZAMAN */}
          {/* ========================================== */}
          {editorStep === 3 && (
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 items-start">
              {/* Left Sticky Column: Timing Distribution Table */}
              <div className={`${glassCard} p-4 space-y-3 xl:sticky xl:top-3`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#1677FF]" />
                    Zaman Bölgüsü
                  </h3>
                  <button
                    type="button"
                    onClick={handleAutoBalanceTiming}
                    className="text-[11px] font-bold text-[#1677FF] hover:underline cursor-pointer"
                    title="Dəqiqələri seçilmiş dərs müddətinə uyğunlaşdır"
                  >
                    Avto-balansla
                  </button>
                </div>

                <div
                  className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
                    timingMatches
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <span>Cəmi: {totalStageMinutes} dəq.</span>
                  <span>Hədəf: {plan.meta.durationMinutes} dəq.</span>
                </div>

                <div className="space-y-1.5">
                  {activeStages.map((def, idx) => (
                    <div
                      key={def.key}
                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl text-xs cursor-pointer transition-colors ${
                        expandedStage === def.key
                          ? 'bg-[#1677FF]/12 text-[#0050B3] dark:text-[#69B1FF] font-bold'
                          : 'hover:bg-slate-500/8 text-slate-700 dark:text-slate-200'
                      }`}
                      onClick={() => setExpandedStage(def.key)}
                    >
                      <span className="truncate">
                        {idx + 1}. {def.shortTitle}
                      </span>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={plan.stages[def.key]?.minutes || 0}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            updatePlan((p) => ({
                              ...p,
                              stages: {
                                ...p.stages,
                                [def.key]: { ...p.stages[def.key], minutes: val },
                              },
                            }));
                          }}
                          className="w-12 px-1.5 py-0.5 text-right rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                        <span className="text-[10.5px] text-slate-400">dəq</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Restore Hidden Stages */}
                {plan.hiddenStages.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1">
                    <div className="text-[11px] font-bold text-slate-500">Silinmiş mərhələləri bərpa et:</div>
                    <div className="flex flex-wrap gap-1">
                      {plan.hiddenStages.map((hk) => {
                        const d = STAGE_DEFINITIONS.find((x) => x.key === hk);
                        return (
                          <button
                            key={hk}
                            type="button"
                            onClick={() =>
                              updatePlan((p) => ({
                                ...p,
                                hiddenStages: p.hiddenStages.filter((k) => k !== hk),
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> {d?.shortTitle}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    updatePlan((p) => ({
                      ...p,
                      customSections: [
                        ...p.customSections,
                        { id: `cs-${Date.now()}`, title: 'Əlavə bölmə', content: '' },
                      ],
                    }))
                  }
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Yeni bölmə əlavə et
                </button>
              </div>

              {/* Right Main Column: 10 Stages Editor */}
              <div className="xl:col-span-3 space-y-3">
                {activeStages.map((def, idx) => {
                  const st = plan.stages[def.key];
                  const isOpen = expandedStage === def.key;
                  const isBusy = busySectionKey?.startsWith(`${def.key}:`);
                  return (
                    <div key={def.key} className={`${glassCard} overflow-hidden`}>
                      {/* Stage Header + Per-Section Action Buttons */}
                      <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-700/50">
                        <button
                          type="button"
                          onClick={() => setExpandedStage(isOpen ? null : def.key)}
                          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
                        >
                          <span className="w-6 h-6 rounded-lg bg-[#1677FF] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                              {def.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {def.hint}
                            </div>
                          </div>
                        </button>

                        {/* Required per-section controls: Redaktə et, Yenidən hazırla, Genişləndir, Qısalt, Sil */}
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-blue-500/10 text-[#1677FF] dark:text-[#69B1FF]">
                            {st.minutes} dəq.
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedStage(isOpen ? null : def.key)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200 cursor-pointer"
                            title="Redaktə et"
                          >
                            <Edit3 className="w-3 h-3" /> Redaktə
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(isBusy)}
                            onClick={() => handleStageAiAction(def.key, 'regenerate')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-violet-500/12 hover:bg-violet-500/22 text-violet-700 dark:text-violet-300 disabled:opacity-50 cursor-pointer"
                            title="Yalnız bu bölməni yenidən hazırla"
                          >
                            {busySectionKey === `${def.key}:regenerate` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <RefreshCw className="w-3 h-3" />
                            )}
                            Yenidən
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(isBusy)}
                            onClick={() => handleStageAiAction(def.key, 'expand')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-500/12 hover:bg-blue-500/22 text-blue-700 dark:text-blue-300 disabled:opacity-50 cursor-pointer"
                            title="Bölməni genişləndir"
                          >
                            {busySectionKey === `${def.key}:expand` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Maximize2 className="w-3 h-3" />
                            )}
                            Genişləndir
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(isBusy)}
                            onClick={() => handleStageAiAction(def.key, 'shorten')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/12 hover:bg-amber-500/22 text-amber-800 dark:text-amber-300 disabled:opacity-50 cursor-pointer"
                            title="Bölməni qısalt"
                          >
                            {busySectionKey === `${def.key}:shorten` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Minimize2 className="w-3 h-3" />
                            )}
                            Qısalt
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updatePlan((p) => ({
                                ...p,
                                hiddenStages: [...p.hiddenStages, def.key],
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 cursor-pointer"
                            title="Bu mərhələni gizlət / sil"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Stage Body */}
                      {isOpen ? (
                        <div className="p-4 space-y-3">
                          <div>
                            <label className={labelCls}>Mərhələnin ətraflı gedişatı</label>
                            <textarea
                              rows={5}
                              value={st.content}
                              onChange={(e) =>
                                updatePlan((p) => ({
                                  ...p,
                                  stages: {
                                    ...p.stages,
                                    [def.key]: { ...p.stages[def.key], content: e.target.value },
                                  },
                                }))
                              }
                              placeholder={`${def.title} üzrə ətraflı məzmun, suallar, tapşırıqlar...`}
                              className={textareaCls}
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className={labelCls}>Müəllimin fəaliyyəti</label>
                              <textarea
                                rows={3}
                                value={st.teacher}
                                onChange={(e) =>
                                  updatePlan((p) => ({
                                    ...p,
                                    stages: {
                                      ...p.stages,
                                      [def.key]: { ...p.stages[def.key], teacher: e.target.value },
                                    },
                                  }))
                                }
                                placeholder="Müəllim bu mərhələdə nə edir..."
                                className={textareaCls}
                              />
                            </div>
                            <div>
                              <label className={labelCls}>Şagirdlərin fəaliyyəti</label>
                              <textarea
                                rows={3}
                                value={st.student}
                                onChange={(e) =>
                                  updatePlan((p) => ({
                                    ...p,
                                    stages: {
                                      ...p.stages,
                                      [def.key]: { ...p.stages[def.key], student: e.target.value },
                                    },
                                  }))
                                }
                                placeholder="Şagirdlər bu mərhələdə nə edir..."
                                className={textareaCls}
                              />
                            </div>
                          </div>

                          {/* Assessment 4-Level Rubric Editor */}
                          {def.key === 'assessment' && (
                            <div className="pt-2 space-y-2">
                              <div className="flex items-center justify-between">
                                <label className={labelCls}>
                                  Qiymətləndirmə meyarları və nailiyyət səviyyələri (I–IV)
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updatePlan((p) => ({
                                      ...p,
                                      stages: {
                                        ...p.stages,
                                        assessment: {
                                          ...p.stages.assessment,
                                          rubric: [
                                            ...(p.stages.assessment.rubric || []),
                                            {
                                              criterion: '',
                                              levels: ['', '', '', ''],
                                            },
                                          ],
                                        },
                                      },
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#1677FF]/12 text-[#1677FF] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" /> Meyar əlavə et
                                </button>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                                      <th className="border border-slate-300 dark:border-slate-700 p-1.5 text-left">Meyar</th>
                                      <th className="border border-slate-300 dark:border-slate-700 p-1.5 text-left">I səviyyə</th>
                                      <th className="border border-slate-300 dark:border-slate-700 p-1.5 text-left">II səviyyə</th>
                                      <th className="border border-slate-300 dark:border-slate-700 p-1.5 text-left">III səviyyə</th>
                                      <th className="border border-slate-300 dark:border-slate-700 p-1.5 text-left">IV səviyyə</th>
                                      <th className="border border-slate-300 dark:border-slate-700 p-1.5 w-8"></th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(st.rubric || []).map((row, rIdx) => (
                                      <tr key={rIdx}>
                                        <td className="border border-slate-300 dark:border-slate-700 p-1">
                                          <input
                                            type="text"
                                            value={row.criterion}
                                            onChange={(e) =>
                                              updatePlan((p) => {
                                                const next = [...(p.stages.assessment.rubric || [])];
                                                next[rIdx] = { ...next[rIdx], criterion: e.target.value };
                                                return {
                                                  ...p,
                                                  stages: {
                                                    ...p.stages,
                                                    assessment: { ...p.stages.assessment, rubric: next },
                                                  },
                                                };
                                              })
                                            }
                                            className="w-full bg-transparent px-1 py-0.5 focus:outline-none"
                                          />
                                        </td>
                                        {[0, 1, 2, 3].map((li) => (
                                          <td key={li} className="border border-slate-300 dark:border-slate-700 p-1">
                                            <input
                                              type="text"
                                              value={row.levels[li] || ''}
                                              onChange={(e) =>
                                                updatePlan((p) => {
                                                  const next = [...(p.stages.assessment.rubric || [])];
                                                  const lvls = [...next[rIdx].levels] as [string, string, string, string];
                                                  lvls[li] = e.target.value;
                                                  next[rIdx] = { ...next[rIdx], levels: lvls };
                                                  return {
                                                    ...p,
                                                    stages: {
                                                      ...p.stages,
                                                      assessment: { ...p.stages.assessment, rubric: next },
                                                    },
                                                  };
                                                })
                                              }
                                              className="w-full bg-transparent px-1 py-0.5 focus:outline-none"
                                            />
                                          </td>
                                        ))}
                                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updatePlan((p) => ({
                                                ...p,
                                                stages: {
                                                  ...p.stages,
                                                  assessment: {
                                                    ...p.stages.assessment,
                                                    rubric: (p.stages.assessment.rubric || []).filter((_, i) => i !== rIdx),
                                                  },
                                                },
                                              }))
                                            }
                                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        st.content && (
                          <div
                            onClick={() => setExpandedStage(def.key)}
                            className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                          >
                            {st.content}
                          </div>
                        )
                      )}
                    </div>
                  );
                })}

                {/* Custom Sections Added by Teacher */}
                {plan.customSections.map((cs) => (
                  <div key={cs.id} className={`${glassCard} p-4 space-y-2.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={cs.title}
                        onChange={(e) =>
                          updatePlan((p) => ({
                            ...p,
                            customSections: p.customSections.map((x) =>
                              x.id === cs.id ? { ...x, title: e.target.value } : x
                            ),
                          }))
                        }
                        className={`${inputCls} font-bold`}
                        placeholder="Bölmənin başlığı"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePlan((p) => ({
                            ...p,
                            customSections: p.customSections.filter((x) => x.id !== cs.id),
                          }))
                        }
                        className="p-2 rounded-xl bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={cs.content}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          customSections: p.customSections.map((x) =>
                            x.id === cs.id ? { ...x, content: e.target.value } : x
                          ),
                        }))
                      }
                      className={textareaCls}
                      placeholder="Bölmənin məzmununu daxil edin..."
                    />
                  </div>
                ))}

                {/* Teacher Free Notes */}
                <div className={`${glassCard} p-4 space-y-2`}>
                  <label className={labelCls}>Müəllimin şəxsi qeydləri (sərbəst mətn sahəsi)</label>
                  <textarea
                    rows={3}
                    value={plan.teacherNotes}
                    onChange={(e) => updatePlan((p) => ({ ...p, teacherNotes: e.target.value }))}
                    placeholder="Dərslə bağlı əlavə qeydləriniz, sinfin xüsusiyyətləri, xatırlatmalar..."
                    className={textareaCls}
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setEditorStep(2)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-500/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Geri
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorStep(4)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                  >
                    Növbəti: Diferensiallaşdırma və Materiallar <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* STEP 4: DİFERENSİALLAŞDIRMA + MATERİALLAR  */}
          {/* ========================================== */}
          {editorStep === 4 && (
            <div className="space-y-4">
              {/* Differentiation */}
              <div className={`${glassCard} p-4 sm:p-5 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-[#1677FF]" />
                      Diferensiallaşdırma və Fərqli Səviyyəli Tapşırıqlar
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Hər şagird qrupu üçün səviyyəyə uyğun tapşırıqları redaktə edin və ya AI ilə yeniləyin.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['regenerate', 'expand', 'shorten'] as const).map((act) => (
                      <button
                        key={act}
                        type="button"
                        disabled={Boolean(busySectionKey)}
                        onClick={() => handleDiffAiAction(act)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-violet-500/12 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 disabled:opacity-50 cursor-pointer"
                      >
                        {busySectionKey === `diff:${act}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : act === 'regenerate' ? (
                          <RefreshCw className="w-3.5 h-3.5" />
                        ) : act === 'expand' ? (
                          <Maximize2 className="w-3.5 h-3.5" />
                        ) : (
                          <Minimize2 className="w-3.5 h-3.5" />
                        )}
                        {act === 'regenerate' ? 'Yenidən hazırla' : act === 'expand' ? 'Genişləndir' : 'Qısalt'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300/50 dark:border-amber-700/40 space-y-2">
                    <label className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      Dəstəyə ehtiyacı olan şagirdlər üçün
                    </label>
                    <textarea
                      rows={6}
                      value={plan.differentiation.support}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          differentiation: { ...p.differentiation, support: e.target.value },
                        }))
                      }
                      className={textareaCls}
                      placeholder="Addım-addım göstərişli, baza səviyyəli tapşırıqlar..."
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-300/50 dark:border-blue-700/40 space-y-2">
                    <label className="text-xs font-bold text-blue-900 dark:text-blue-300">
                      Orta səviyyəli şagirdlər üçün
                    </label>
                    <textarea
                      rows={6}
                      value={plan.differentiation.core}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          differentiation: { ...p.differentiation, core: e.target.value },
                        }))
                      }
                      className={textareaCls}
                      placeholder="Standart kurikulum tapşırıqları və tətbiq çalışmaları..."
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-300/50 dark:border-emerald-700/40 space-y-2">
                    <label className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      Yüksək nailiyyətli şagirdlər üçün yaradıcı tapşırıqlar
                    </label>
                    <textarea
                      rows={6}
                      value={plan.differentiation.advanced}
                      onChange={(e) =>
                        updatePlan((p) => ({
                          ...p,
                          differentiation: { ...p.differentiation, advanced: e.target.value },
                        }))
                      }
                      className={textareaCls}
                      placeholder="Qeyri-standart, araşdırma və yaradıcı tətbiq tapşırıqları..."
                    />
                  </div>
                </div>
              </div>

              {/* Supplementary Materials (9 required types) */}
              <div className={`${glassCard} p-4 sm:p-5 space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-[#1677FF]" />
                    Müəllim üçün Əlavə Materiallar
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    İstənilən material növünü AI ilə bir kliklə yaradın və ya əl ilə əlavə edin. PDF-ə daxil edilib-edilməməsini ayrıca seçə bilərsiniz.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {MATERIAL_TYPE_DEFINITIONS.map((def) => {
                    const busy = busyMaterialType === def.key;
                    return (
                      <div
                        key={def.key}
                        className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {def.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {def.description}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(busyMaterialType)}
                          onClick={() => handleGenerateMaterial(def.key)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#1677FF] hover:bg-[#0958D9] text-white disabled:opacity-50 cursor-pointer"
                        >
                          {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          Hazırla
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Added Materials List */}
                {plan.materials.length > 0 && (
                  <div className="space-y-3 pt-2">
                    {plan.materials.map((mat) => (
                      <div
                        key={mat.id}
                        className="p-3.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <input
                            type="text"
                            value={mat.title}
                            onChange={(e) =>
                              updatePlan((p) => ({
                                ...p,
                                materials: p.materials.map((m) =>
                                  m.id === mat.id ? { ...m, title: e.target.value } : m
                                ),
                              }))
                            }
                            className={`${inputCls} max-w-md font-bold`}
                          />
                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={mat.includeInPdf !== false}
                                onChange={(e) =>
                                  updatePlan((p) => ({
                                    ...p,
                                    materials: p.materials.map((m) =>
                                      m.id === mat.id ? { ...m, includeInPdf: e.target.checked } : m
                                    ),
                                  }))
                                }
                              />
                              PDF-ə daxil et
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updatePlan((p) => ({
                                  ...p,
                                  materials: p.materials.filter((m) => m.id !== mat.id),
                                }))
                              }
                              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={4}
                          value={mat.content}
                          onChange={(e) =>
                            updatePlan((p) => ({
                              ...p,
                              materials: p.materials.map((m) =>
                                m.id === mat.id ? { ...m, content: e.target.value } : m
                              ),
                            }))
                          }
                          className={textareaCls}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setEditorStep(3)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-500/12 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Geri
                </button>
                <button
                  type="button"
                  onClick={() => setEditorStep(5)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold bg-[#1677FF] hover:bg-[#0958D9] text-white cursor-pointer"
                >
                  Önizləmə, PDF və Çap <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* STEP 5: ÖNİZLƏMƏ, PDF, WORD VƏ ÇAP         */}
          {/* ========================================== */}
          {editorStep === 5 && (
            <LessonPlanPreview
              plan={plan}
              isExportingPdf={isExportingPdf}
              isSaving={isSaving}
              onExportPdf={() => handleExportPdf()}
              onExportWord={handleExportWord}
              onPrint={handleTriggerPrint}
              onSave={() => handleSave('ready')}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default LessonPlanStudioPage;
