// src/components/MultiSubjectSelector.tsx
// EDUNEX Çoxfənli Test Seçimi Komponenti - Genişləndirilmiş və Yığcam Dizayn
import React, { useState, useMemo } from 'react';
import { ALL_SCHOOL_SUBJECTS, SubjectCategory } from '../lib/curriculumData';
import {
  Layers,
  CheckCircle2,
  Search,
  X,
  Plus,
  Minus,
  ArrowRight,
  BookOpen,
  Check
} from 'lucide-react';

export interface SubjectConfig {
  subject: string;
  questionCount: number;
}

interface MultiSubjectSelectorProps {
  selectedSubjects: SubjectConfig[];
  onChange: (subjects: SubjectConfig[]) => void;
  allowedSubjects?: string[];
  onConfirm?: () => void;
  compact?: boolean;
  className?: string;
  currentQuestionsCount?: number;
  rightPanel?: React.ReactNode;
  presetBarActions?: React.ReactNode;
  headerCenterSlot?: React.ReactNode;
}

export const MultiSubjectSelector: React.FC<MultiSubjectSelectorProps> = ({
  selectedSubjects,
  onChange,
  allowedSubjects,
  onConfirm,
  compact = false,
  className = '',
  currentQuestionsCount,
  rightPanel,
  presetBarActions,
  headerCenterSlot,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [draftCounts, setDraftCounts] = useState<Record<string, string>>({});
  const [selectedCat, setSelectedCat] = useState<SubjectCategory | 'all'>('all');
  const [activePreset, setActivePreset] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('atroq_multi_subject_active_preset') || null;
    } catch {
      return null;
    }
  });

  const detectedPreset = useMemo(() => {
    if (activePreset) return activePreset;
    const names = new Set(selectedSubjects.map((s) => s.subject));
    if (names.size === 3 && names.has('Azərbaycan dili') && names.has('Riyaziyyat') && names.has('İngilis dili')) return 'buraxilis';
    if (names.size === 3 && names.has('Riyaziyyat') && names.has('Fizika') && names.has('İnformatika')) return 'blok-1-ri';
    if (names.size === 3 && names.has('Riyaziyyat') && names.has('Fizika') && names.has('Kimya')) return 'blok-1-rk';
    if (names.size === 3 && names.has('Riyaziyyat') && names.has('Coğrafiya') && names.has('Tarix')) return 'blok-2';
    if (names.size === 3 && names.has('Azərbaycan dili') && names.has('Tarix') && names.has('Ədəbiyyat')) return 'blok-3-dt';
    if (names.size === 3 && names.has('Azərbaycan dili') && names.has('Tarix') && names.has('Coğrafiya')) return 'blok-3-tc';
    if (names.size === 3 && names.has('Biologiya') && names.has('Kimya') && names.has('Fizika')) return 'blok-4';
    return null;
  }, [activePreset, selectedSubjects]);

  // Total questions count calculation
  const totalQuestions = useMemo(() => {
    return selectedSubjects.reduce((sum, item) => sum + (item.questionCount || 0), 0);
  }, [selectedSubjects]);

  // Check if a subject is currently selected
  const isSubjectSelected = (subjectName: string) => {
    return selectedSubjects.some((s) => s.subject === subjectName);
  };

  const getSubjectCount = (subjectName: string): number => {
    const found = selectedSubjects.find((s) => s.subject === subjectName);
    return found ? found.questionCount : 15;
  };

  // Toggle subject selection
  const handleToggleSubject = (subjectName: string) => {
    if (isSubjectSelected(subjectName)) {
      onChange(selectedSubjects.filter((s) => s.subject !== subjectName));
    } else {
      onChange([...selectedSubjects, { subject: subjectName, questionCount: 15 }]);
    }
  };

  // Update question count for a specific subject
  const handleUpdateCount = (subjectName: string, count: number) => {
    const validCount = Math.max(1, Math.min(100, count));
    onChange(
      selectedSubjects.map((s) => (s.subject === subjectName ? { ...s, questionCount: validCount } : s))
    );
  };

  // Preset quick selections
  const applyPreset = (presetName: string) => {
    switch (presetName) {
      case 'buraxilis':
        onChange([
          { subject: 'Azərbaycan dili', questionCount: 30 },
          { subject: 'Riyaziyyat', questionCount: 25 },
          { subject: 'İngilis dili', questionCount: 30 }
        ]);
        break;
      case 'blok-1-ri':
        onChange([
          { subject: 'Riyaziyyat', questionCount: 30 },
          { subject: 'Fizika', questionCount: 30 },
          { subject: 'İnformatika', questionCount: 30 }
        ]);
        break;
      case 'blok-1-rk':
        onChange([
          { subject: 'Riyaziyyat', questionCount: 30 },
          { subject: 'Fizika', questionCount: 30 },
          { subject: 'Kimya', questionCount: 30 }
        ]);
        break;
      case 'blok-2':
        onChange([
          { subject: 'Riyaziyyat', questionCount: 30 },
          { subject: 'Coğrafiya', questionCount: 30 },
          { subject: 'Tarix', questionCount: 30 }
        ]);
        break;
      case 'blok-3-dt':
        onChange([
          { subject: 'Azərbaycan dili', questionCount: 30 },
          { subject: 'Tarix', questionCount: 30 },
          { subject: 'Ədəbiyyat', questionCount: 30 }
        ]);
        break;
      case 'blok-3-tc':
        onChange([
          { subject: 'Azərbaycan dili', questionCount: 30 },
          { subject: 'Tarix', questionCount: 30 },
          { subject: 'Coğrafiya', questionCount: 30 }
        ]);
        break;
      case 'blok-4':
        onChange([
          { subject: 'Biologiya', questionCount: 30 },
          { subject: 'Kimya', questionCount: 30 },
          { subject: 'Fizika', questionCount: 30 }
        ]);
        break;
      case 'clear':
        onChange([]);
        setActivePreset(null);
        try { window.localStorage.removeItem('atroq_multi_subject_active_preset'); } catch {}
        return;
      default:
        break;
    }
    setActivePreset(presetName);
    try { window.localStorage.setItem('atroq_multi_subject_active_preset', presetName); } catch {}
  };

  const filteredSubjects = useMemo(() => {
    const baseList = ALL_SCHOOL_SUBJECTS.some(s => s.name === 'Tarix')
      ? ALL_SCHOOL_SUBJECTS
      : [
          ...ALL_SCHOOL_SUBJECTS,
          {
            id: 'tarix',
            name: 'Tarix',
            category: 'social' as SubjectCategory,
            iconName: 'Landmark',
            grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
            description: 'Azərbaycan və Ümumi tarix (DİM Blok proqramı)'
          }
        ];

    const list = baseList.filter((sub) => {
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        return sub.name.toLowerCase().includes(q);
      }
      if (detectedPreset !== null) {
        return selectedSubjects.some((s) => s.subject === sub.name);
      }
      if (allowedSubjects && allowedSubjects.length > 0 && !allowedSubjects.includes(sub.name)) {
        return false;
      }
      const matchCat = selectedCat === 'all' || sub.category === selectedCat;
      return matchCat;
    });

    if (allowedSubjects && allowedSubjects.length > 0) {
      return [...list].sort((a, b) => allowedSubjects.indexOf(a.name) - allowedSubjects.indexOf(b.name));
    }
    return list;
  }, [selectedCat, searchQuery, allowedSubjects, detectedPreset, selectedSubjects]);

  return (
    <div className={`atroq-card rounded-[24px] p-5 text-slate-900 dark:text-slate-100 flex flex-col gap-4 ${className}`}>
      {/* 1. Üst Başlıq / Alt Başlıq və Ümumi Göstəricilər */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E6EFFA] dark:border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#EEF5FF] dark:bg-[#1677FF]/15 border border-[#CFE3FF] dark:border-[#1677FF]/30 text-[#1677FF] dark:text-[#60A9FF] font-extrabold text-xs flex items-center justify-center shrink-0">
            02
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
              Çoxfənli Struktur və Şablonlar
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Hazır DİM qrup şablonu seçin və ya fənləri fərdi qaydada tənzimləyin
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <span className="h-7 px-2.5 inline-flex items-center rounded-full bg-[#EEF5FF] dark:bg-[#1677FF]/15 border border-[#CFE3FF] dark:border-[#1677FF]/30 text-[#1677FF] dark:text-[#60A9FF] text-[11px] font-bold">
            {selectedSubjects.length} fənn
          </span>
          <span className="h-7 px-2.5 inline-flex items-center rounded-full bg-[#F6FAFF] dark:bg-white/[0.04] border border-[#DCE8F8] dark:border-white/10 text-slate-700 dark:text-slate-200 text-[11px] font-bold font-mono">
            Cəmi {totalQuestions} sual
          </span>
          {presetBarActions && (
            <div className="flex flex-wrap items-center gap-1.5">
              {presetBarActions}
            </div>
          )}
        </div>
      </div>

      {headerCenterSlot && (
        <div className="w-full">
          {headerCenterSlot}
        </div>
      )}

      {/* 2. DİM Qrupları Şablonları (Səliqəli flex-wrap zolağı — kəsilmə yoxdur) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Hazır İmtahan Şablonları
          </span>
          {selectedSubjects.length > 0 && (
            <button
              type="button"
              onClick={() => applyPreset('clear')}
              className="px-2.5 py-0.5 text-[11px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg font-semibold border border-rose-200 dark:border-rose-500/30 transition-colors cursor-pointer"
            >
              Sıfırla
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'buraxilis', label: 'Buraxılış (85)', title: 'Buraxılış (3 fənn / 85 sual)' },
            { id: 'blok-1-ri', label: 'I Qrup Rİ (90)', title: 'I Qrup Rİ (90 sual)' },
            { id: 'blok-1-rk', label: 'I Qrup RK (90)', title: 'I Qrup RK (90 sual)' },
            { id: 'blok-2', label: 'II Qrup (90)', title: 'II Qrup (90 sual)' },
            { id: 'blok-3-dt', label: 'III Qrup DT (90)', title: 'III Qrup DT: Azərbaycan dili, Tarix, Ədəbiyyat (90 sual)' },
            { id: 'blok-3-tc', label: 'III Qrup TC (90)', title: 'III Qrup TC: Azərbaycan dili, Tarix, Coğrafiya (90 sual)' },
            { id: 'blok-4', label: 'IV Qrup (90)', title: 'IV Qrup (90 sual)' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id as any)}
              className={`atroq-preset-btn px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0 border ${
                detectedPreset === p.id
                  ? 'is-active font-bold'
                  : 'border-[#DCE8F8] dark:border-white/10 bg-[#F8FBFF] dark:bg-white/[0.04] text-slate-700 dark:text-slate-200'
              }`}
              title={p.title}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. SOLDA: FƏNLƏR SİYAHISI | SAĞDA: XÜSUSİ PANEL (SUAL XƏRİTƏSİ) */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch">
        {/* SOL SÜTUN: Fənlər */}
        <div className="w-full md:w-[270px] shrink-0 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Fənlər siyahısı
            </span>
          </div>
          {activePreset === null && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Fənn axtar..."
                className="w-full h-9 pl-8.5 pr-8 bg-[#F8FBFF] dark:bg-white/[0.04] border border-[#DCE8F8] dark:border-white/10 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-[#141F36] focus:outline-none focus:border-[#1677FF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* SİDEBAR MENYU ÜSLUBUNDA KOMPAKT FƏNLƏR SİYAHISI */}
          <div className="max-h-60 overflow-y-auto flex flex-col gap-1 p-1.5 rounded-2xl bg-[#F6FAFF] dark:bg-white/[0.03] border border-[#E6EFFA] dark:border-white/10 scrollbar-thin">
        {filteredSubjects.map((sub) => {
          const selected = isSubjectSelected(sub.name);
          const count = getSubjectCount(sub.name);

          return (
            <div
              key={sub.name}
              className={`w-full px-3 py-2 rounded-xl transition-all flex items-center justify-between gap-2 select-none ${
                selected
                  ? 'bg-[#1677FF] text-white shadow-xs shadow-[#1677FF]/25'
                  : 'hover:bg-white dark:hover:bg-white/5 text-slate-700 dark:text-slate-200'
              }`}
            >
              {/* Menyu Elementi (Sol ikon + Fənn Adı) */}
              <div
                onClick={() => handleToggleSubject(sub.name)}
                className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer"
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? 'bg-white border-white'
                      : 'border-slate-300 dark:border-white/25 bg-white dark:bg-white/10'
                  }`}
                >
                  {selected && <div className="w-1.5 h-1.5 rounded-full bg-[#1677FF]" />}
                </div>
                <span className={`text-xs truncate ${selected ? 'font-bold text-white' : 'font-semibold'}`}>
                  {sub.name}
                </span>
              </div>

              {/* Sual Sayı Seçicisi (+ / - Mini Stepper) */}
              {selected && (
                <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-white/25">
                  <button
                    type="button"
                    onClick={() => handleUpdateCount(sub.name, count - 5)}
                    className="w-5 h-5 bg-white/20 hover:bg-white/30 rounded-md text-white flex items-center justify-center cursor-pointer transition-colors"
                    title="-5 sual"
                  >
                    <Minus className="w-2.5 h-2.5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftCounts[sub.name] !== undefined ? draftCounts[sub.name] : String(count)}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setDraftCounts((prev) => ({ ...prev, [sub.name]: raw }));
                      if (raw !== '') {
                        const val = parseInt(raw, 10);
                        if (!isNaN(val) && val > 0) {
                          handleUpdateCount(sub.name, val);
                        }
                      }
                    }}
                    onBlur={() => {
                      const raw = draftCounts[sub.name];
                      if (raw !== undefined) {
                        const val = parseInt(raw, 10);
                        handleUpdateCount(sub.name, isNaN(val) || val < 1 ? 1 : val);
                        setDraftCounts((prev) => {
                          const next = { ...prev };
                          delete next[sub.name];
                          return next;
                        });
                      }
                    }}
                    className="w-8 h-5 bg-white text-[#1677FF] rounded-md text-[11px] font-extrabold text-center focus:outline-none p-0"
                    title="Bu fənn üzrə sual sayı"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateCount(sub.name, count + 5)}
                    className="w-5 h-5 bg-white/20 hover:bg-white/30 rounded-md text-white flex items-center justify-center cursor-pointer transition-colors"
                    title="+5 sual"
                  >
                    <Plus className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
          </div>
        </div>

        {/* SAĞ SÜTUN: XÜSUSİ PANEL (SUAL XƏRİTƏSİ) */}
        {rightPanel && <div className="flex-1 min-w-0">{rightPanel}</div>}
      </div>

      {/* 5. Seçilmiş Fənlər Zolağı və Təsdiq Düyməsi */}
      {selectedSubjects.length > 0 && (
        <div className="flex flex-col gap-2.5 pt-3 border-t border-[#E6EFFA] dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">
              Seçilmiş Fənlər:
            </span>
            {selectedSubjects.map((s) => (
              <span
                key={s.subject}
                className="px-2.5 py-1 rounded-full bg-[#EEF5FF] dark:bg-[#1677FF]/15 border border-[#CFE3FF] dark:border-[#1677FF]/30 text-[#1677FF] dark:text-[#60A9FF] text-[11px] font-semibold flex items-center gap-1.5"
              >
                <span>{s.subject}:</span>
                <strong className="font-mono font-extrabold">{s.questionCount}</strong>
                <button
                  type="button"
                  onClick={() => handleToggleSubject(s.subject)}
                  className="hover:text-rose-600 ml-0.5 cursor-pointer"
                  title="Sil"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          {onConfirm && (
            <button
              type="button"
              onClick={onConfirm}
              className="w-full py-2.5 px-4 bg-[#1677FF] hover:bg-[#0E63E6] text-white rounded-xl text-xs font-bold shadow-sm shadow-[#1677FF]/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>Fənləri Təsdiqlə və Cavab Kartına Keç ({totalQuestions} sual)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
