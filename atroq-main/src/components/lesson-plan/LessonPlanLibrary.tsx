// src/components/lesson-plan/LessonPlanLibrary.tsx
// ATROQ Education — Dərs İcmalları Kitabxanası (İcmallarım, Qaralamalar, Hazır, Şablonlar, Son)

import React, { useMemo, useState } from 'react';
import {
  Search,
  FolderOpen,
  Edit3,
  Copy,
  FileDown,
  Printer,
  Trash2,
  Clock,
  CheckCircle2,
  FileText,
  Sparkles,
  Plus,
  LayoutTemplate,
} from 'lucide-react';
import type { LessonPlanMenuSection, LessonPlanRecord } from '../../types/lessonPlan';
import { BUILT_IN_TEMPLATES, type BuiltInTemplate } from '../../lib/lessonPlanConstants';

interface LessonPlanLibraryProps {
  section: Exclude<LessonPlanMenuSection, 'new'>;
  plans: LessonPlanRecord[];
  loading: boolean;
  onCreateNew: () => void;
  onUseBuiltInTemplate: (tpl: BuiltInTemplate) => void;
  onOpenPlan: (id: string) => void;
  onDuplicatePlan: (id: string) => void;
  onExportPdfPlan: (id: string) => void;
  onPrintPlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
}

const glassCard =
  'rounded-2xl bg-white/78 dark:bg-[#0F1B33]/78 backdrop-blur-md border border-slate-500/20 dark:border-slate-500/30 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)]';

function formatDateAz(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('az-AZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export const LessonPlanLibrary: React.FC<LessonPlanLibraryProps> = ({
  section,
  plans,
  loading,
  onCreateNew,
  onUseBuiltInTemplate,
  onOpenPlan,
  onDuplicatePlan,
  onExportPdfPlan,
  onPrintPlan,
  onDeletePlan,
}) => {
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');

  const availableGrades = useMemo(
    () => Array.from(new Set(plans.map((p) => p.grade).filter(Boolean))),
    [plans]
  );
  const availableSubjects = useMemo(
    () => Array.from(new Set(plans.map((p) => p.subject).filter(Boolean))),
    [plans]
  );

  const filteredPlans = useMemo(() => {
    let list = [...plans];
    if (section === 'drafts') {
      list = list.filter((p) => p.status === 'draft' && !p.is_template);
    } else if (section === 'ready') {
      list = list.filter((p) => p.status === 'ready' && !p.is_template);
    } else if (section === 'templates') {
      list = list.filter((p) => p.is_template);
    } else if (section === 'recent') {
      list = list
        .filter((p) => !p.is_template)
        .sort((a, b) => (b.last_opened_at || b.updated_at).localeCompare(a.last_opened_at || a.updated_at))
        .slice(0, 12);
    } else {
      list = list.filter((p) => !p.is_template);
    }

    if (gradeFilter) list = list.filter((p) => p.grade === gradeFilter);
    if (subjectFilter) list = list.filter((p) => p.subject === subjectFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.topic.toLowerCase().includes(q) ||
          p.subject.toLowerCase().includes(q) ||
          p.grade.toLowerCase().includes(q)
      );
    }
    return list;
  }, [plans, section, gradeFilter, subjectFilter, search]);

  const sectionMeta: Record<Exclude<LessonPlanMenuSection, 'new'>, { title: string; subtitle: string }> = {
    my_plans: {
      title: 'İcmallarım',
      subtitle: 'Hazırladığınız bütün dərs icmallarını idarə edin, PDF ixrac edin və çap edin.',
    },
    drafts: {
      title: 'Qaralamalar',
      subtitle: 'Üzərində işlədiyiniz və avtomatik saxlanılmış qaralama icmallar.',
    },
    ready: {
      title: 'Hazır icmallar',
      subtitle: 'Tamamlanmış və dərsdə istifadəyə hazır olan dərs icmallarınız.',
    },
    templates: {
      title: 'Şablonlar',
      subtitle: 'Hazır metodiki şablonlardan başlayın və ya öz saxladığınız şablonları tətbiq edin.',
    },
    recent: {
      title: 'Son istifadə edilənlər',
      subtitle: 'Ən son açdığınız və redaktə etdiyiniz dərs icmalları.',
    },
  };

  return (
    <div className="space-y-4">
      {/* Built-in Templates grid when in templates section */}
      {section === 'templates' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-[#1677FF]" />
              Hazır Metodiki Şablonlar
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BUILT_IN_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className={`${glassCard} p-4 flex flex-col justify-between gap-3 hover:border-[#1677FF]/50 transition-colors`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{tpl.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1677FF]/12 text-[#1677FF] dark:text-[#69B1FF]">
                      {tpl.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tpl.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    <span className="px-2 py-0.5 rounded-md text-[10.5px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {tpl.durationMinutes} dəq.
                    </span>
                    {tpl.methods.slice(0, 3).map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded-md text-[10.5px] bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUseBuiltInTemplate(tpl)}
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-[#1677FF] hover:bg-[#0958D9] text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Bu şablonla yeni icmal başlat
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className={`${glassCard} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {section === 'templates' ? 'Mənim Şablonlarım' : sectionMeta[section].title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {sectionMeta[section].subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="İcmal və ya mövzu axtar..."
              className="pl-8 pr-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-300/70 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#1677FF] w-48 sm:w-56"
            />
          </div>

          {availableGrades.length > 0 && (
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-300/70 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <option value="">Bütün siniflər</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          )}

          {availableSubjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-300/70 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <option value="">Bütün fənlər</option>
              {availableSubjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1677FF] hover:bg-[#0958D9] text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni icmal
          </button>
        </div>
      </div>

      {/* Plans List */}
      {loading ? (
        <div className={`${glassCard} p-10 text-center text-xs text-slate-500 dark:text-slate-400`}>
          İcmallar yüklənir...
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className={`${glassCard} p-10 text-center space-y-2.5`}>
          <FolderOpen className="w-10 h-10 mx-auto text-slate-400" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Bu bölmədə hələ dərs icmalı yoxdur
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Yeni dərs icmalı yaradın və AI köməyi ilə peşəkar, PDF formatında ixrac edilə bilən dərs planı hazırlayın.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#1677FF] hover:bg-[#0958D9] text-white cursor-pointer mt-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Yeni dərs icmalı hazırla
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filteredPlans.map((plan) => (
            <div
              key={plan.id}
              className={`${glassCard} p-4 flex flex-col justify-between gap-3 hover:border-[#1677FF]/45 transition-colors`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPlan(plan.id)}
                    className="text-left text-sm font-bold text-slate-900 dark:text-white hover:text-[#1677FF] dark:hover:text-[#69B1FF] cursor-pointer line-clamp-2"
                  >
                    {plan.title || plan.topic || 'Adsız icmal'}
                  </button>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                      plan.status === 'ready'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {plan.status === 'ready' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Hazır
                      </>
                    ) : (
                      <>
                        <FileText className="w-3 h-3" /> Qaralama
                      </>
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {plan.grade && (
                    <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 font-semibold">
                      {plan.grade}
                    </span>
                  )}
                  {plan.subject && (
                    <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold">
                      {plan.subject}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-md bg-slate-500/10 text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {plan.duration_minutes || 45} dəq.
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-1">
                  <div>Müəllif: <span className="text-slate-700 dark:text-slate-200 font-medium">{plan.teacher_name || '—'}</span></div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>Yaradılıb: {formatDateAz(plan.created_at)}</span>
                    <span>Redaktə: {formatDateAz(plan.updated_at)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={() => onOpenPlan(plan.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-[#1677FF]/10 hover:bg-[#1677FF]/20 text-[#1677FF] dark:text-[#69B1FF] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Aç / Redaktə
                </button>
                <button
                  type="button"
                  onClick={() => onExportPdfPlan(plan.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" /> PDF
                </button>
                <button
                  type="button"
                  onClick={() => onPrintPlan(plan.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Çap
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicatePlan(plan.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Kopyala"
                >
                  <Copy className="w-3.5 h-3.5" /> Kopyala
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePlan(plan.id)}
                  className="ml-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 cursor-pointer"
                  title="Sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
