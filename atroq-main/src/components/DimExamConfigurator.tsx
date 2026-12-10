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
  ArrowRight
} from 'lucide-react';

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
          1. İMTAHAN İSTİQAMƏTİ SEÇİMİ (3 Əsas İmtahan Modeli)
          ============================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                İmtahan İstiqaməti və Formatı
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                DİM Qəbul, Buraxılış və ya Fərdi çoxfənli test modelini seçin
              </p>
            </div>
          </div>

          {/* Real-time Total Count */}
          <div className="flex items-center gap-2 self-start sm:self-auto bg-gradient-to-r from-indigo-50 to-sky-50 dark:from-indigo-950/70 dark:to-sky-950/70 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 shadow-2xs">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Ümumi Sual Sayı:</span>
            <span className="text-sm font-black text-indigo-700 dark:text-indigo-400 font-mono">
              {totalQuestions} sual
            </span>
          </div>
        </div>

        {/* 3 Kompakt Seçim Düyməsi */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* A. Sərbəst Fərdi Test */}
          <button
            type="button"
            onClick={() => handleSelectTrack('custom')}
            className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
              examTrack === 'custom'
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-indigo-300 text-slate-800 dark:text-slate-200'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">Sərbəst Çoxfənli</span>
              <span className={`text-[10px] block truncate ${examTrack === 'custom' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                İstənilən fənn və sual sayı
              </span>
            </div>
            <BookOpen className="w-4 h-4 shrink-0 opacity-80" />
          </button>

          {/* B. DİM Qəbul İmtahanı (I-IV Qruplar) */}
          <button
            type="button"
            onClick={() => handleSelectTrack('dim_admission')}
            className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
              examTrack === 'dim_admission'
                ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white border-rose-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-rose-300 text-slate-800 dark:text-slate-200'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">DİM Qəbul (Blok)</span>
              <span className={`text-[10px] block truncate ${examTrack === 'dim_admission' ? 'text-rose-100' : 'text-slate-500 dark:text-slate-400'}`}>
                I–IV ixtisas qrupları
              </span>
            </div>
            <GraduationCap className="w-4 h-4 shrink-0 opacity-80" />
          </button>

          {/* C. Buraxılış İmtahanı (4, 9, 11) */}
          <button
            type="button"
            onClick={() => handleSelectTrack('buraxilis_9')}
            className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
              examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11'
                ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white border-sky-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-sky-300 text-slate-800 dark:text-slate-200'
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs font-black block truncate">Buraxılış (4 / 9 / 11)</span>
              <span className={`text-[10px] block truncate ${examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11' ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                4, 9 və 11-ci sinif modelleri
              </span>
            </div>
            <Award className="w-4 h-4 shrink-0 opacity-80" />
          </button>
        </div>

        {/* 1.1. DİM Qrup Seçimi (Əgər dim_admission seçilibsə) */}
        {examTrack === 'dim_admission' && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              İxtisas Qrupunu Seçin:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {DIM_ADMISSION_GROUPS.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleSelectGroup(grp.id)}
                  className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    selectedDimGroup === grp.id
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200 font-black shadow-xs ring-2 ring-rose-400/30'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-300'
                  }`}
                >
                  <span className="text-xs font-black">{grp.shortName}</span>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {grp.subjects.map(s => s.subject).join(', ')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 1.2. Buraxılış Sinif Seçimi (4, 9, 11) */}
        {(examTrack === 'buraxilis_4' || examTrack === 'buraxilis_9' || examTrack === 'buraxilis_11') && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black text-slate-700 dark:text-slate-300">
              Buraxılış Sinfi:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectTrack('buraxilis_4')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition-all cursor-pointer ${
                  examTrack === 'buraxilis_4'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-sky-50'
                }`}
              >
                4-cü Sinif (1–4 proqramı)
              </button>
              <button
                type="button"
                onClick={() => handleSelectTrack('buraxilis_9')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition-all cursor-pointer ${
                  examTrack === 'buraxilis_9'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-sky-50'
                }`}
              >
                9-cu Sinif (5–9 proqramı)
              </button>
              <button
                type="button"
                onClick={() => handleSelectTrack('buraxilis_11')}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition-all cursor-pointer ${
                  examTrack === 'buraxilis_11'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-sky-50'
                }`}
              >
                11-ci Sinif (5–11 proqramı)
              </button>
            </div>
          </div>
        )}

        {/* 1.3. Sərbəst Çoxfənli Test üçün Sinif Seçimi (1-ci sinifdən 11-ci sinfə qədər) */}
        {examTrack === 'custom' && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Sinif Seçimi (1-ci sinifdən 11-ci sinfə qədər):
              </span>
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-200 dark:border-indigo-800">
                {customGrade === 'all' ? 'Bütün Siniflər (DİM Proqramı)' : customGrade}
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {[
                { id: 'all', label: 'Bütün Siniflər' },
                { id: '1-ci sinif', label: '1-ci' },
                { id: '2-ci sinif', label: '2-ci' },
                { id: '3-cü sinif', label: '3-cü' },
                { id: '4-cü sinif', label: '4-cü' },
                { id: '5-ci sinif', label: '5-ci' },
                { id: '6-cı sinif', label: '6-cı' },
                { id: '7-ci sinif', label: '7-ci' },
                { id: '8-ci sinif', label: '8-ci' },
                { id: '9-cu sinif', label: '9-cu' },
                { id: '10-cu sinif', label: '10-cu' },
                { id: '11-ci sinif', label: '11-ci' }
              ].map((g) => (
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
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                    customGrade === g.id
                      ? 'bg-indigo-600 text-white shadow-2xs ring-2 ring-indigo-400/40'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ==============================================================
          2. SEÇİLMİŞ FƏNLƏR, SUAL SAYLARI VƏ TAM MÖVZU PROQRAMI
          ============================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                Fənlər və Sual Sayları Cədvəli
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                  {subjectsList.length} fənn
                </span>
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Hər fənn üçün ayrıca sual sayı daxil edin və tam DİM mövzularını seçin
              </p>
            </div>
          </div>

          {/* Fənn Əlavə Et Düyməsi */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddSubjectDropdown(prev => !prev)}
              className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Fənn Əlavə Et</span>
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </button>

            {/* Fənn Seçim Açılan Pəncərəsi */}
            {showAddSubjectDropdown && (
              <div className="absolute right-0 top-full mt-1.5 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-30 p-2.5 flex flex-col gap-2 animate-fadeIn">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={addSubjectSearch}
                    onChange={(e) => setAddSubjectSearch(e.target.value)}
                    placeholder="Fənn axtar..."
                    className="w-full pl-8 pr-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                    autoFocus
                  />
                </div>
                <div className="max-h-48 overflow-y-auto flex flex-col gap-1 pr-1 scrollbar-thin">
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
                        className={`px-2.5 py-1.5 text-xs text-left rounded-lg font-bold flex items-center justify-between transition-colors ${
                          alreadyAdded
                            ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-900 text-slate-400'
                            : 'hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer'
                        }`}
                      >
                        <span>{s.name}</span>
                        {alreadyAdded && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FƏNLƏR VƏ SUAL SAYLARI CƏDVƏLİ */}
        {subjectsList.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            Heç bir fənn seçilməyib. Yuxarıdakı DİM/Buraxılış şablonlarından birini seçin və ya «Yeni Fənn Əlavə Et» düyməsinə klikləyin.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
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

              return (
                <div
                  key={item.id}
                  className="p-3 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs transition-all hover:border-indigo-300"
                >
                  {/* Fənn Adı və Mövzu Göstəricisi */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                        {item.subject}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                        <span>Tam Proqram: {scopeData.totalTopicsCount} mövzu</span>
                        <span>•</span>
                        <span className={hasCustomTopics ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-bold'}>
                          {hasCustomTopics ? `${selectedCount} mövzu seçilib` : 'Bütün DİM Proqramı Aktivdir'}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Sağ: Sual Sayı Dəyişməsi, Mövzuları Seç və Sil */}
                  <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0">
                    {/* Sual Sayı İdarəetməsi */}
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                      <span className="text-[10px] font-bold text-slate-400 pl-1.5 pr-1">Sual:</span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQuestionCount(item.id, item.questionCount - 5)}
                        className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center cursor-pointer"
                        title="5 sual azalt"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={item.questionCount}
                        onChange={(e) => handleUpdateQuestionCount(item.id, parseInt(e.target.value) || 1)}
                        className="w-12 text-center font-mono font-black text-xs text-indigo-700 dark:text-indigo-400 bg-transparent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateQuestionCount(item.id, item.questionCount + 5)}
                        className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center cursor-pointer"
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
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-indigo-600 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                      title="Bu fənn üçün tam mövzu proqramından seçim et"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Mövzular</span>
                    </button>

                    {/* Sil Düyməsi */}
                    <button
                      type="button"
                      onClick={() => handleRemoveSubject(item.id)}
                      className="w-7 h-7 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                      title="Fənni sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200 font-bold'
                          : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="leading-relaxed">{item.topic}</span>
                      <div className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                        isChecked
                          ? 'bg-indigo-600 border-indigo-600 text-white'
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
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Seçilmiş: {activeSubjectItem?.selectedTopics.length === 0 ? 'Bütün Proqram (Avtomatik)' : `${activeSubjectItem?.selectedTopics.length} mövzu`}
              </span>
              <button
                type="button"
                onClick={() => setActiveTopicModalSubject(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                Təsdiq Et və Bağla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
