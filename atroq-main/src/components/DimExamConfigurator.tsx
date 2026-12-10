// src/components/DimExamConfigurator.tsx
// EDUNEX – DİM Qəbul İmtahanı, Buraxılış İmtahanı və Çoxfənli Test Konfiquratoru
// İstifadəçi bir və ya bir neçə fənn seçir, hər fənn üzrə sual sayını və tam DİM mövzu proqramını təyin edir.

import React, { useState, useMemo } from 'react';
import {
  ExamTrackType,
  DimGroupId,
  DIM_ADMISSION_GROUPS,
  BURAXILIS_EXAM_MODELS,
  getFullCurriculumScopeForSubject,
  MultiSubjectItemConfig
} from '../lib/dimExamModels';
import { ALL_SCHOOL_SUBJECTS, getSubjectsForGrade, ALL_GRADES_1_TO_11 } from '../lib/curriculumData';
import {
  GraduationCap,
  Award,
  BookOpen,
  Plus,
  Trash2,
  Check,
  CheckCircle2,
  Search,
  X,
  Filter,
  Layers,
  ChevronDown,
  ChevronUp,
  Sparkles,
  HelpCircle,
  Clock,
  ArrowRight,
  SlidersHorizontal,
  Pencil,
  Headphones,
  RotateCcw,
  FileText,
  Image as ImageIcon,
  Box
} from 'lucide-react';
import { UiSelect } from './ui/Select';
import { MultiSelectDropdown } from './ui/MultiSelectDropdown';

interface DimExamConfiguratorProps {
  examTrack: ExamTrackType;
  onChangeExamTrack: (track: ExamTrackType) => void;
  selectedDimGroup: DimGroupId;
  onChangeDimGroup: (group: DimGroupId) => void;
  subjectsList: MultiSubjectItemConfig[];
  onChangeSubjectsList: (subjects: MultiSubjectItemConfig[]) => void;
  customGrade?: string;
  onChangeCustomGrade?: (grade: string) => void;
  className?: string;
}

export const DimExamConfigurator: React.FC<DimExamConfiguratorProps> = ({
  examTrack,
  onChangeExamTrack,
  selectedDimGroup,
  onChangeDimGroup,
  subjectsList,
  onChangeSubjectsList,
  customGrade: propCustomGrade,
  onChangeCustomGrade,
  className = ''
}) => {
  // Mövzu modalı üçün state
  const [activeTopicModalSubject, setActiveTopicModalSubject] = useState<string | null>(null);
  const [topicModalSearch, setTopicModalSearch] = useState<string>('');
  const [activeGradeFilter, setActiveGradeFilter] = useState<string>('all');
  // Fənn üzrə fərdi parametrlər & AI tapşırıq modalı üçün state
  const [activeSettingsSubjectId, setActiveSettingsSubjectId] = useState<string | null>(null);
  const [localCustomGrade, setLocalCustomGrade] = useState<string>('all');
  const customGrade = propCustomGrade !== undefined ? propCustomGrade : localCustomGrade;
  const setCustomGrade = (g: string) => {
    setLocalCustomGrade(g);
    onChangeCustomGrade?.(g);
  };

  // Yeni fənn əlavə etmə menyusu
  const [showAddSubjectDropdown, setShowAddSubjectDropdown] = useState<boolean>(false);
  const [addSubjectSearch, setAddSubjectSearch] = useState<string>('');

  // Ümumi sual sayının real-time hesablanması
  const totalQuestions = useMemo(() => {
    return subjectsList.reduce((sum, s) => sum + (Number(s.questionCount) || 0), 0);
  }, [subjectsList]);

  // Track dəyişdikdə uyğun standart fənləri yükləmək
  const handleSelectTrack = (track: ExamTrackType) => {
    onChangeExamTrack(track);

    if (track === 'dim_admission') {
      const group = DIM_ADMISSION_GROUPS.find(g => g.id === selectedDimGroup) || DIM_ADMISSION_GROUPS[0];
      onChangeSubjectsList(
        group.subjects.map(s => ({
          id: `${s.subject}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          subject: s.subject,
          questionCount: s.defaultCount,
          topicsScope: 'all',
          selectedTopics: []
        }))
      );
    } else if (track === 'buraxilis_4') {
      const model = BURAXILIS_EXAM_MODELS.buraxilis_4;
      onChangeSubjectsList(
        model.subjects.map(s => ({
          id: `${s.subject}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          subject: s.subject,
          questionCount: s.defaultCount,
          topicsScope: 'all',
          selectedTopics: []
        }))
      );
    } else if (track === 'buraxilis_9') {
      const model = BURAXILIS_EXAM_MODELS.buraxilis_9;
      onChangeSubjectsList(
        model.subjects.map(s => ({
          id: `${s.subject}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          subject: s.subject,
          questionCount: s.defaultCount,
          topicsScope: 'all',
          selectedTopics: []
        }))
      );
    } else if (track === 'buraxilis_11') {
      const model = BURAXILIS_EXAM_MODELS.buraxilis_11;
      onChangeSubjectsList(
        model.subjects.map(s => ({
          id: `${s.subject}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          subject: s.subject,
          questionCount: s.defaultCount,
          topicsScope: 'all',
          selectedTopics: []
        }))
      );
    }
  };

  // Qrup dəyişdikdə
  const handleSelectGroup = (groupId: DimGroupId) => {
    onChangeDimGroup(groupId);
    const group = DIM_ADMISSION_GROUPS.find(g => g.id === groupId);
    if (group) {
      onChangeSubjectsList(
        group.subjects.map(s => ({
          id: `${s.subject}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          subject: s.subject,
          questionCount: s.defaultCount,
          topicsScope: 'all',
          selectedTopics: []
        }))
      );
    }
  };

  // Sual sayını dəyişmək
  const handleUpdateQuestionCount = (id: string, count: number) => {
    const validCount = Math.max(1, Math.min(100, count));
    onChangeSubjectsList(
      subjectsList.map(s => (s.id === id ? { ...s, questionCount: validCount } : s))
    );
  };

  // Fənni siyahıdan silmək
  const handleRemoveSubject = (id: string) => {
    onChangeSubjectsList(subjectsList.filter(s => s.id !== id));
  };

  // Yeni fənn əlavə etmək
  const handleAddSubject = (subjectName: string) => {
    // Əgər artıq varsa, təkrar əlavə etmə
    if (subjectsList.some(s => s.subject === subjectName)) {
      setShowAddSubjectDropdown(false);
      return;
    }
    const newItem: MultiSubjectItemConfig = {
      id: `${subjectName}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      subject: subjectName,
      questionCount: 20,
      topicsScope: 'all',
      selectedTopics: []
    };
    onChangeSubjectsList([...subjectsList, newItem]);
    setShowAddSubjectDropdown(false);
    setAddSubjectSearch('');
  };

  // Fərdi parametr modalı üçün cari fənn
  const activeSettingsItem = useMemo(() => {
    return subjectsList.find((s) => s.id === activeSettingsSubjectId) || null;
  }, [subjectsList, activeSettingsSubjectId]);

  const handleUpdateSubjectSettings = (id: string, patch: Partial<MultiSubjectItemConfig>) => {
    onChangeSubjectsList(
      subjectsList.map((s) => {
        if (s.id !== id) return s;
        const next = { ...s, ...patch };
        if (patch.closedCount !== undefined || patch.openCount !== undefined) {
          const c = Math.max(0, Number(next.closedCount ?? Math.round(next.questionCount * 0.8)));
          const o = Math.max(0, Number(next.openCount ?? Math.max(0, next.questionCount - c)));
          next.closedCount = c;
          next.openCount = o;
          next.questionCount = Math.max(1, c + o);
        }
        return next;
      })
    );
  };

  const hasCustomSubjectSettings = (item: MultiSubjectItemConfig): boolean => {
    return Boolean(
      item.aiSourceMode ||
      item.difficulty ||
      item.visualMode ||
      item.customPrompt?.trim() ||
      (item.questionTypes && item.questionTypes.length > 0) ||
      item.testFormat === 'listening' ||
      item.includeExplanations === false ||
      item.closedCount !== undefined ||
      item.openCount !== undefined
    );
  };

  const isForeignLang = (subjectName: string): boolean => {
    const s = subjectName.toLowerCase();
    return (
      s.includes('ingilis') ||
      s.includes('alman') ||
      s.includes('fransız') ||
      s.includes('rus dili') ||
      s.includes('ərəb') ||
      s.includes('fars')
    );
  };

  // Mövzu modalı üçün cari fənn
  const activeSubjectItem = useMemo(() => {
    return subjectsList.find(s => s.subject === activeTopicModalSubject);
  }, [subjectsList, activeTopicModalSubject]);

  // Cari fənnin tam DİM və ya sinif mövzu proqramı (1-ci sinifdən 11-ci sinfə qədər)
  const activeCurriculumScope = useMemo(() => {
    if (!activeTopicModalSubject) return null;
    let scope: string = 'full_5_11';
    if (examTrack === 'buraxilis_4') scope = 'primary_1_4';
    else if (examTrack === 'buraxilis_9') scope = 'full_5_9';
    else if (examTrack === 'buraxilis_11') scope = 'full_5_11';
    else if (examTrack === 'custom') {
      scope = customGrade === 'all' ? 'all_1_11' : customGrade;
    }
    return getFullCurriculumScopeForSubject(activeTopicModalSubject, scope);
  }, [activeTopicModalSubject, examTrack, customGrade]);

  // Mövzu axtarışı və sinif filteri
  const filteredModalTopics = useMemo(() => {
    if (!activeCurriculumScope) return [];
    let list: { grade: string; topic: string }[] = [];

    activeCurriculumScope.gradeGroups.forEach(grp => {
      if (activeGradeFilter === 'all' || grp.gradeKey === activeGradeFilter) {
        grp.topics.forEach(t => {
          list.push({ grade: grp.gradeLabel, topic: t });
        });
      }
    });

    if (topicModalSearch.trim()) {
      const q = topicModalSearch.toLowerCase().trim();
      list = list.filter(item => item.topic.toLowerCase().includes(q));
    }

    return list;
  }, [activeCurriculumScope, activeGradeFilter, topicModalSearch]);

  // Mövzu seçimini saxlamaq
  const handleToggleTopic = (topic: string) => {
    if (!activeTopicModalSubject) return;
    onChangeSubjectsList(
      subjectsList.map(item => {
        if (item.subject !== activeTopicModalSubject) return item;
        const currentList = item.selectedTopics || [];
        const nextList = currentList.includes(topic)
          ? currentList.filter(t => t !== topic)
          : [...currentList, topic];
        return {
          ...item,
          topicsScope: nextList.length === 0 ? 'all' : 'custom',
          selectedTopics: nextList
        };
      })
    );
  };

  const handleSelectAllTopics = () => {
    if (!activeTopicModalSubject || !activeCurriculumScope) return;
    onChangeSubjectsList(
      subjectsList.map(item => {
        if (item.subject !== activeTopicModalSubject) return item;
        return {
          ...item,
          topicsScope: 'all',
          selectedTopics: []
        };
      })
    );
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* ==============================================================
          1. SEÇİLMİŞ İMTAHAN REJİMİ ÜZRƏ QRUP / SİNİF PARAMETRLƏRİ
          ============================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 border-l-[#155EEF] rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800 text-[#155EEF] dark:text-sky-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                {examTrack === 'dim_admission'
                  ? 'DİM Qəbul (Blok) — İxtisas qrupu'
                  : examTrack === 'custom'
                  ? 'Sərbəst Çoxfənli — Sinif seçimi'
                  : 'Buraxılış İmtahanı — Sinif seçimi'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {examTrack === 'dim_admission'
                  ? 'I–IV ixtisas qrupunu seçin, fənlər avtomatik yüklənəcək'
                  : examTrack === 'custom'
                  ? 'Sinif seçin və aşağıdan istənilən fənləri əlavə edin'
                  : '4, 9 və ya 11-ci sinif buraxılış modelini seçin'}
              </p>
            </div>
          </div>

          {/* Real-time Total Count */}
          <div className="flex items-center gap-1.5 bg-sky-50/80 dark:bg-sky-950/50 px-3 py-1 rounded-xl border border-sky-200/80 dark:border-sky-800/70">
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Ümumi:</span>
            <span className="text-xs font-bold text-[#155EEF] dark:text-sky-300 tabular-nums">
              {totalQuestions} sual
            </span>
          </div>
        </div>

        {/* 1.1. DİM Qrup Seçimi (Əgər dim_admission seçilibsə) */}
        {examTrack === 'dim_admission' && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              İxtisas qrupu:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
              {DIM_ADMISSION_GROUPS.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleSelectGroup(grp.id)}
                  className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    selectedDimGroup === grp.id
                      ? 'bg-sky-50 dark:bg-sky-950/60 border-[#155EEF] text-[#155EEF] dark:text-sky-300 font-semibold'
                      : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#155EEF]/40'
                  }`}
                >
                  <span className="text-xs font-bold">{grp.shortName}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {grp.subjects.map(s => s.subject).join(', ')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 1.2. Buraxılış Sinif Seçimi (4, 9, 11 — Böyük Mərkəzləşdirilmiş Bloklar) */}
        {(examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11') && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                { id: 'buraxilis_4', title: '4-cü sinif', sub: '1–4 proqramı' },
                { id: 'buraxilis_9', title: '9-cu sinif', sub: '5–9 proqramı' },
                { id: 'buraxilis_11', title: '11-ci sinif', sub: '5–11 proqramı' },
              ] as const
            ).map((b) => {
              const active = examTrack === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectTrack(b.id)}
                  className={`py-3.5 px-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-0.5 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${
                    active
                      ? 'bg-[#155EEF] text-white border-[#155EEF] shadow-sm shadow-[#155EEF]/25'
                      : 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-[#155EEF]/50 hover:bg-sky-50/40 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-sm sm:text-base font-extrabold tracking-tight">
                    {b.title}
                  </span>
                  <span className={`text-[11px] font-medium ${active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {b.sub}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* 1.3. Sərbəst Çoxfənli Test üçün Sinif Seçimi (Böyük Qalın Bloklar — 11 Sinif) */}
        {examTrack === 'custom' && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {[
                { id: 'all', title: 'Hamısı', sub: '1–11' },
                { id: '1-ci sinif', title: '1', sub: 'sinif' },
                { id: '2-ci sinif', title: '2', sub: 'sinif' },
                { id: '3-cü sinif', title: '3', sub: 'sinif' },
                { id: '4-cü sinif', title: '4', sub: 'sinif' },
                { id: '5-ci sinif', title: '5', sub: 'sinif' },
                { id: '6-cı sinif', title: '6', sub: 'sinif' },
                { id: '7-ci sinif', title: '7', sub: 'sinif' },
                { id: '8-ci sinif', title: '8', sub: 'sinif' },
                { id: '9-cu sinif', title: '9', sub: 'sinif' },
                { id: '10-cu sinif', title: '10', sub: 'sinif' },
                { id: '11-ci sinif', title: '11', sub: 'sinif' }
              ].map((g) => {
                const active = customGrade === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setCustomGrade(g.id);
                      if (['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif'].includes(g.id)) {
                        onChangeSubjectsList([
                          { id: `Riyaziyyat_${Date.now()}_1`, subject: 'Riyaziyyat', questionCount: 20, topicsScope: 'all', selectedTopics: [], grade: g.id },
                          { id: `Azərbaycan dili_${Date.now()}_2`, subject: 'Azərbaycan dili', questionCount: 20, topicsScope: 'all', selectedTopics: [], grade: g.id },
                          { id: `Həyat bilgisi_${Date.now()}_3`, subject: 'Həyat bilgisi', questionCount: 15, topicsScope: 'all', selectedTopics: [], grade: g.id },
                          { id: `İngilis dili_${Date.now()}_4`, subject: 'İngilis dili', questionCount: 15, topicsScope: 'all', selectedTopics: [], grade: g.id }
                        ]);
                      }
                    }}
                    className={`py-2 px-2 rounded-2xl border text-center flex flex-col items-center justify-center transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${
                      active
                        ? 'bg-[#1677FF] text-white border-[#1677FF] shadow-sm shadow-[#1677FF]/25'
                        : 'bg-[#F4F8FE]/80 dark:bg-slate-800/70 border-[#DCEBFF] dark:border-slate-700 text-slate-900 dark:text-white hover:border-[#1677FF]/50 hover:bg-[#EAF3FF] dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-sm sm:text-base font-extrabold leading-tight tabular-nums">
                      {g.title}
                    </span>
                    <span className={`text-[10px] font-medium mt-0.5 ${active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {g.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ==============================================================
          2. SEÇİLMİŞ FƏNLƏR, SUAL SAYLARI VƏ TAM MÖVZU PROQRAMI (Düz Divide-Y Siyahı — Nested Card Yoxdur)
          ============================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-[#E6EFFA] dark:border-slate-800 rounded-[24px] overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF4FC] dark:border-slate-800 px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Fənlər və sual sayları
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF5FF] dark:bg-slate-800 text-[#1677FF] dark:text-[#60A9FF] tabular-nums">
                {subjectsList.length} fənn
              </span>
            </h3>
          </div>

          {/* Fənn Əlavə Et Düyməsi */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddSubjectDropdown(prev => !prev)}
              className="h-8 px-3.5 bg-[#EAF3FF] dark:bg-sky-950/60 hover:bg-[#DCEBFF] dark:hover:bg-sky-900/50 border border-[#CFE3FC] dark:border-sky-800 text-[#1677FF] dark:text-[#60A9FF] rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="size-3.5" />
              <span>Yeni fənn</span>
              <ChevronDown className="size-3 ml-0.5" />
            </button>

            {/* Fənn Seçim Açılan Pəncərəsi */}
            {showAddSubjectDropdown && (
              <div className="animate-popover origin-top-right absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-800 border border-[#DCEBFF] dark:border-slate-700 rounded-2xl shadow-xl z-30 p-2.5 flex flex-col gap-2">
                <div className="relative">
                  <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={addSubjectSearch}
                    onChange={(e) => setAddSubjectSearch(e.target.value)}
                    placeholder="Fənn axtar..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#F4F8FE] dark:bg-slate-900 border border-[#DCEBFF] dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#1677FF]"
                    autoFocus
                  />
                </div>
                <div className="max-h-48 overflow-y-auto flex flex-col gap-0.5 pr-1 scrollbar-thin">
                  {getSubjectsForGrade(customGrade === 'all' ? '' : customGrade).filter(s =>
                    !addSubjectSearch || s.name.toLowerCase().includes(addSubjectSearch.toLowerCase().trim())
                  ).map(s => {
                    const alreadyAdded = subjectsList.some(item => item.subject === s.name);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleAddSubject(s.name)}
                        className={`px-2.5 py-1.5 text-xs text-left rounded-lg font-medium flex items-center justify-between transition-colors ${
                          alreadyAdded
                            ? 'opacity-40 cursor-not-allowed text-slate-400'
                            : 'hover:bg-[#EEF5FF] dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer'
                        }`}
                      >
                        <span>{s.name}</span>
                        {alreadyAdded && <Check className="size-3.5 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FƏNLƏR VƏ SUAL SAYLARI SİYAHISI (Təmiz divide-y sətirlər) */}
        {subjectsList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Heç bir fənn seçilməyib. Yuxarıdan şablon seçin və ya «Yeni fənn» düyməsinə klikləyin.
          </div>
        ) : (
          <div className="divide-y divide-[#EEF4FC] dark:divide-slate-800">
            {subjectsList.map((item, idx) => {
              const scopeData = getFullCurriculumScopeForSubject(
                item.subject,
                examTrack === 'buraxilis_4'
                  ? 'primary_1_4'
                  : examTrack === 'buraxilis_9'
                  ? 'full_5_9'
                  : examTrack === 'buraxilis_11'
                  ? 'full_5_11'
                  : customGrade === 'all'
                  ? 'all_1_11'
                  : customGrade
              );
              const selectedCount = item.selectedTopics.length;
              const hasCustomTopics = selectedCount > 0;
              const isCustomized = hasCustomSubjectSettings(item);

              return (
                <div
                  key={item.id}
                  className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors hover:bg-[#F7FAFF] dark:hover:bg-slate-800/40"
                >
                  {/* Fənn Adı, Mövzu və Fərdi Parametr Göstəricisi */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-7 rounded-full bg-[#EEF5FF] dark:bg-sky-950/60 text-[#1677FF] dark:text-[#60A9FF] font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col min-w-0 gap-0.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.subject}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap tabular-nums">
                        <span>{scopeData.totalTopicsCount} mövzu</span>
                        <span>·</span>
                        <span className={hasCustomTopics ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
                          {hasCustomTopics ? `${selectedCount} mövzu seçilib` : 'Tam proqram'}
                        </span>
                        {isCustomized && (
                          <>
                            <span>·</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#EEF5FF] dark:bg-sky-950/60 text-[#1677FF] dark:text-[#60A9FF] font-semibold text-[10.5px]">
                              Fərdi ayarlar
                            </span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Sağ: Sual Sayı Stepper, Mövzular, Parametrlər və Sil */}
                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0">
                    {/* Sual Sayı İdarəetməsi */}
                    <div className="flex items-center gap-1 bg-[#F4F8FE] dark:bg-slate-800 p-1 rounded-full border border-[#DCEBFF] dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => handleUpdateQuestionCount(item.id, item.questionCount - 5)}
                        aria-label="5 sual azalt"
                        className="size-6 rounded-full bg-white dark:bg-slate-900 hover:bg-[#EAF3FF] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center cursor-pointer transition-colors"
                        title="5 sual azalt"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        aria-label={`${item.subject} sual sayı`}
                        value={item.questionCount}
                        onChange={(e) => handleUpdateQuestionCount(item.id, parseInt(e.target.value) || 1)}
                        className="w-10 text-center font-bold text-xs text-[#1677FF] dark:text-[#60A9FF] !bg-transparent !border-0 focus:outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateQuestionCount(item.id, item.questionCount + 5)}
                        aria-label="5 sual artır"
                        className="size-6 rounded-full bg-white dark:bg-slate-900 hover:bg-[#EAF3FF] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center cursor-pointer transition-colors"
                        title="5 sual artır"
                      >
                        +
                      </button>
                    </div>

                    {/* Mövzuları Seç Düyməsi */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTopicModalSubject(item.subject);
                        setTopicModalSearch('');
                        setActiveGradeFilter('all');
                      }}
                      className="h-8 px-3 bg-[#F4F8FE] dark:bg-slate-800 hover:bg-[#EAF3FF] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#1677FF] rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      title="Bu fənn üçün mövzu proqramından seçim et"
                    >
                      <BookOpen className="size-3.5 text-[#1677FF] dark:text-[#60A9FF]" />
                      <span>Mövzular</span>
                    </button>

                    {/* Fənn Parametrləri & AI Tapşırıq Redaktə Düyməsi */}
                    <button
                      type="button"
                      onClick={() => setActiveSettingsSubjectId(item.id)}
                      className={`h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isCustomized
                          ? 'bg-[#1677FF] text-white font-semibold shadow-xs shadow-[#1677FF]/25'
                          : 'bg-[#F4F8FE] dark:bg-slate-800 hover:bg-[#EAF3FF] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-[#1677FF]'
                      }`}
                      title="Bu fənn üçün test parametrlərini və AI tapşırığını redaktə et"
                    >
                      <SlidersHorizontal className={`size-3.5 ${isCustomized ? 'text-white' : 'text-[#1677FF] dark:text-[#60A9FF]'}`} />
                      <span>Parametrlər</span>
                    </button>

                    {/* Sil Düyməsi */}
                    <button
                      type="button"
                      onClick={() => handleRemoveSubject(item.id)}
                      aria-label={`${item.subject} fənnini sil`}
                      className="size-8 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                      title="Fənni sil"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==============================================================
          3. FƏNN ÜZRƏ TAM MÖVZU PROQRAMI MODALI (5-11-ci Siniflər)
          ============================================================== */}
      {activeTopicModalSubject && activeCurriculumScope && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-fadeIn">
            {/* Modal Başlığı */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    «{activeTopicModalSubject}» – Tam Mövzu Proqramı
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    DİM qəbul və buraxılış standartlarına uyğun bütün siniflərin rəsmi mündəricatı
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopicModalSubject(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Axtarış və Sinif Filteri */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={topicModalSearch}
                    onChange={(e) => setTopicModalSearch(e.target.value)}
                    placeholder="Mövzu axtar (məs: Fonetika, Kəsrlər, Funksiyalar)..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSelectAllTopics}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  Bütün Proqramı Seç
                </button>
              </div>

              {/* Siniflər Filter Zolağı */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setActiveGradeFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-colors cursor-pointer ${
                    activeGradeFilter === 'all'
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Bütün Siniflər (Tam Proqram)
                </button>
                {activeCurriculumScope.gradeGroups.map(grp => (
                  <button
                    key={grp.gradeKey}
                    type="button"
                    onClick={() => setActiveGradeFilter(grp.gradeKey)}
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-colors cursor-pointer ${
                      activeGradeFilter === grp.gradeKey
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
                    }`}
                  >
                    {grp.gradeLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Mövzular Siyahısı */}
            <div className="p-3 sm:p-4 overflow-y-auto max-h-[50vh] flex flex-col gap-1.5 scrollbar-thin">
              {filteredModalTopics.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Axtarışa uyğun mövzu tapılmadı.
                </div>
              ) : (
                filteredModalTopics.map((item, idx) => {
                  const isChecked = activeSubjectItem?.selectedTopics.includes(item.topic) || false;
                  return (
                    <div
                      key={idx}
                      onClick={() => handleToggleTopic(item.topic)}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-[#155EEF]/10 dark:bg-[#155EEF]/25 border-[#155EEF] text-[#155EEF] dark:text-sky-200 font-semibold'
                          : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 hover:border-[#155EEF]/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="leading-relaxed">{item.topic}</span>
                      <div className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#155EEF] border-[#155EEF] text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Aşağı Paneli */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Seçilmiş: {activeSubjectItem?.selectedTopics.length === 0 ? 'Bütün Proqram (Avtomatik)' : `${activeSubjectItem?.selectedTopics.length} mövzu`}
              </span>
              <button
                type="button"
                onClick={() => setActiveTopicModalSubject(null)}
                className="h-9 px-4 bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
              >
                Təsdiq Et və Bağla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          4. FƏNN ÜZRƏ FƏRDİ PARAMETRLƏR VƏ AI TAPŞIRIQ MODALI (Bir fənn səviyyəsində)
          ============================================================== */}
      {activeSettingsItem && (() => {
        const closedVal =
          activeSettingsItem.closedCount ?? Math.round(activeSettingsItem.questionCount * 0.8);
        const openVal =
          activeSettingsItem.openCount ?? Math.max(0, activeSettingsItem.questionCount - closedVal);
        const curModel = activeSettingsItem.aiSourceMode || 'dim';
        const curDifficulty = activeSettingsItem.difficulty || 'mixed';
        const curVisual = activeSettingsItem.visualMode || 'standard';
        const curExplanations = activeSettingsItem.includeExplanations !== false;
        const curTypes = activeSettingsItem.questionTypes || [];
        const curPrompt = activeSettingsItem.customPrompt || '';
        const showListening = isForeignLang(activeSettingsItem.subject);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setActiveSettingsSubjectId(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#155EEF]/10 dark:bg-[#155EEF]/25 text-[#155EEF] dark:text-sky-300 flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                      «{activeSettingsItem.subject}» — Parametrlər və AI tapşırığı
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Yalnız bu fənn üçün sual bölgüsü, çətinlik, diaqram və xüsusi AI göstərişi
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hasCustomSubjectSettings(activeSettingsItem) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSubjectSettings(activeSettingsItem.id, {
                          aiSourceMode: undefined,
                          closedCount: undefined,
                          openCount: undefined,
                          difficulty: undefined,
                          includeExplanations: undefined,
                          questionTypes: undefined,
                          visualMode: undefined,
                          customPrompt: undefined,
                          testFormat: undefined,
                        })
                      }
                      className="h-8 px-2.5 rounded-xl text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                      title="Bu fənnin ayarlarını sıfırla"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Sıfırla</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveSettingsSubjectId(null)}
                    className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body — Ultra-minimal flat sections with hairline dividers */}
              <div className="flex-1 overflow-y-auto divide-y divide-[#EEF4FC] dark:divide-slate-800 scrollbar-thin">
                {/* 1. Test Parametrləri */}
                <div className="p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Test parametrləri
                    </h4>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Model */}
                      <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#EEF5FF] dark:bg-slate-800 rounded-full border border-[#DCEBFF] dark:border-slate-700 text-[11px] font-medium">
                        {(['arti', 'dim', 'hybrid'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              handleUpdateSubjectSettings(activeSettingsItem.id, { aiSourceMode: m })
                            }
                            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                              curModel === m
                                ? 'bg-[#1677FF] text-white font-semibold shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {m === 'arti' ? 'ARTİ' : m === 'dim' ? 'DİM' : 'Hibrid'}
                          </button>
                        ))}
                      </div>

                      {/* Cavabların izahı On/Off Switch */}
                      <div className="inline-flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          İzah
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={curExplanations}
                          onClick={() =>
                            handleUpdateSubjectSettings(activeSettingsItem.id, {
                              includeExplanations: !curExplanations,
                            })
                          }
                          className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                            curExplanations ? 'bg-[#1677FF]' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block size-4 transform rounded-full bg-white shadow-xs transition-transform ${
                              curExplanations ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 1 Sətirli Yığcam Qruplaşdırılmış Parametrlər */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* Sual bölgüsü: Qapalı + Açıq vahid sahədə */}
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                        Qapalı / Açıq
                      </label>
                      <div className="h-9 bg-[#F4F8FE]/80 dark:bg-slate-800/60 border border-[#DCEBFF] dark:border-slate-700 rounded-xl flex items-center divide-x divide-[#DCEBFF] dark:divide-slate-700 overflow-hidden">
                        <div className="flex-1 flex items-center justify-center gap-1 px-2">
                          <span className="text-[10px] font-medium text-slate-400">Q:</span>
                          <input
                            type="number"
                            min={0}
                            max={80}
                            aria-label="Qapalı sual sayı"
                            value={closedVal}
                            onChange={(e) =>
                              handleUpdateSubjectSettings(activeSettingsItem.id, {
                                closedCount: Math.max(0, parseInt(e.target.value) || 0),
                                openCount: openVal,
                              })
                            }
                            className="w-10 text-center text-xs font-bold text-slate-900 dark:text-white !bg-transparent !border-0 focus:outline-none tabular-nums"
                          />
                        </div>
                        <div className="flex-1 flex items-center justify-center gap-1 px-2">
                          <span className="text-[10px] font-medium text-slate-400">A:</span>
                          <input
                            type="number"
                            min={0}
                            max={40}
                            aria-label="Açıq sual sayı"
                            value={openVal}
                            onChange={(e) =>
                              handleUpdateSubjectSettings(activeSettingsItem.id, {
                                closedCount: closedVal,
                                openCount: Math.max(0, parseInt(e.target.value) || 0),
                              })
                            }
                            className="w-10 text-center text-xs font-bold text-slate-900 dark:text-white !bg-transparent !border-0 focus:outline-none tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                        Çətinlik
                      </label>
                      <UiSelect
                        size="sm"
                        value={curDifficulty}
                        onChange={(val) =>
                          handleUpdateSubjectSettings(activeSettingsItem.id, {
                            difficulty: val as 'easy' | 'medium' | 'hard' | 'mixed',
                          })
                        }
                        options={[
                          { value: 'mixed', label: 'Qarışıq' },
                          { value: 'easy', label: 'Asan' },
                          { value: 'medium', label: 'Orta' },
                          { value: 'hard', label: 'Çətin' },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                        Diaqram / Şəkil
                      </label>
                      <UiSelect
                        size="sm"
                        value={curVisual}
                        onChange={(val) =>
                          handleUpdateSubjectSettings(activeSettingsItem.id, {
                            visualMode: val as 'standard' | 'mixed' | 'visual_heavy',
                          })
                        }
                        options={[
                          { value: 'standard', label: 'Standart' },
                          { value: 'mixed', label: 'Qarışıq (50%)' },
                          { value: 'visual_heavy', label: 'Tam 3D / Şəkilli' },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                        Sual növləri
                      </label>
                      <MultiSelectDropdown
                        size="sm"
                        searchable={false}
                        unitLabel="növ"
                        placeholder="Hamısı"
                        options={['Nəzəri', 'Hesablama', 'Situasiya', 'Məntiqi', 'Analitik', 'Qrafik/Diaqram', 'Şəkil', 'Müqayisə']}
                        selected={curTypes}
                        onToggle={(qType) => {
                          const nextTypes = curTypes.includes(qType)
                            ? curTypes.filter((t) => t !== qType)
                            : [...curTypes, qType];
                          handleUpdateSubjectSettings(activeSettingsItem.id, {
                            questionTypes: nextTypes,
                          });
                        }}
                        onToggleAll={() => {
                          const allTypes = ['Nəzəri', 'Hesablama', 'Situasiya', 'Məntiqi', 'Analitik', 'Qrafik/Diaqram', 'Şəkil', 'Müqayisə'];
                          handleUpdateSubjectSettings(activeSettingsItem.id, {
                            questionTypes: curTypes.length === allTypes.length ? [] : allTypes,
                          });
                        }}
                        ariaLabel="Sual növləri"
                      />
                    </div>
                  </div>

                  {/* Xarici dil dinləmə seçimi (yalnız xarici dil fənləri üçün) */}
                  {showListening && (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                        <Headphones className="w-3.5 h-3.5 text-[#155EEF]" />
                        <span>Xarici dil formatı</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSubjectSettings(activeSettingsItem.id, { testFormat: 'standard' })
                            }
                            className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                              (activeSettingsItem.testFormat || 'standard') === 'standard'
                                ? 'bg-[#155EEF] text-white font-semibold'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Standart
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSubjectSettings(activeSettingsItem.id, { testFormat: 'listening' })
                            }
                            className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                              activeSettingsItem.testFormat === 'listening'
                                ? 'bg-[#155EEF] text-white font-semibold'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Dinləmə (Listening)
                          </button>
                        </div>
                        {activeSettingsItem.testFormat === 'listening' && (
                          <div className="w-24">
                            <UiSelect
                              size="sm"
                              value={activeSettingsItem.listeningLevel || 'B1'}
                              onChange={(val) =>
                                handleUpdateSubjectSettings(activeSettingsItem.id, {
                                  listeningLevel: val as 'A1' | 'A2' | 'B1' | 'B2',
                                })
                              }
                              options={['A1', 'A2', 'B1', 'B2']}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Fənn üzrə AI-yə tapşırıq sahəsi */}
                <div className="p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      AI-yə tapşırıq sahəsi ({activeSettingsItem.subject})
                    </span>
                    {curPrompt.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSubjectSettings(activeSettingsItem.id, { customPrompt: '' })
                        }
                        className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Təmizlə
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={3}
                    value={curPrompt}
                    onChange={(e) =>
                      handleUpdateSubjectSettings(activeSettingsItem.id, {
                        customPrompt: e.target.value,
                      })
                    }
                    placeholder={`${activeSettingsItem.subject} sualları üçün üslub, çətinlik və ya xüsusi tələbləri yazın...`}
                    className="w-full p-3 bg-[#F4F8FE]/80 dark:bg-slate-800/50 border border-[#DCEBFF] dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1677FF] focus:bg-white dark:focus:bg-slate-900 resize-y"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mr-1">
                      Şablonlar:
                    </span>
                    {[
                      {
                        label: 'DİM məntiqi & situasiya',
                        text: 'DİM qəbul formatında məntiqi və situasiya sualları üstünlük təşkil etsin.',
                      },
                      {
                        label: 'Praktiki hesablama',
                        text: 'Hesablama və praktiki məsələlərə üstünlük ver, variantlar bir-birinə yaxın olsun.',
                      },
                      {
                        label: 'Asandan çətinə diaqnostik',
                        text: 'Diaqnostik yoxlama testi hazırla, çətinlik asandan çətinə doğru getsin.',
                      },
                    ].map((tpl, i) => (
                      <button
                        key={i}
                        type="button"
                        title={tpl.text}
                        onClick={() =>
                          handleUpdateSubjectSettings(activeSettingsItem.id, {
                            customPrompt: curPrompt ? `${curPrompt}\n${tpl.text}` : tpl.text,
                          })
                        }
                        className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[#F4F8FE] dark:bg-slate-800/80 border border-[#DCEBFF] dark:border-slate-700 hover:border-[#1677FF] hover:bg-[#EAF3FF] dark:hover:bg-slate-800 text-[11.5px] font-medium text-slate-700 dark:text-slate-200 hover:text-[#1677FF] dark:hover:text-[#60A9FF] transition-colors cursor-pointer"
                      >
                        <span className="text-[#1677FF] dark:text-[#60A9FF] font-bold">+</span>
                        <span>{tpl.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3.5 bg-[#F7FAFF] dark:bg-slate-950/70 border-t border-[#EEF4FC] dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <strong className="text-slate-900 dark:text-white">{activeSettingsItem.questionCount} sual</strong> ({closedVal} qapalı, {openVal} açıq) · {curModel.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSettingsSubjectId(null)}
                  className="h-9 px-5 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-xs font-bold shadow-[0_4px_14px_-4px_rgba(22,119,255,0.45)] cursor-pointer transition-colors"
                >
                  Yadda saxla və bağla
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
