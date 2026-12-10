// src/components/lesson-plan/LessonPlanPreview.tsx
// ATROQ Education — Rəsmi A4 Dərs İcmalı Önizləmə və Çap Görünüşü

import React from 'react';
import {
  FileDown,
  Printer,
  FileText,
  ArrowLeft,
  Save,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import type { LessonPlanData } from '../../types/lessonPlan';
import { MATERIAL_TYPE_DEFINITIONS, STAGE_DEFINITIONS } from '../../lib/lessonPlanConstants';

interface LessonPlanPreviewProps {
  plan: LessonPlanData;
  isExportingPdf?: boolean;
  isSaving?: boolean;
  fullPrintMode?: boolean;
  onExportPdf: () => void;
  onExportWord: () => void;
  onPrint: () => void;
  onSave?: () => void;
  onClosePrintMode?: () => void;
}

export const LessonPlanPreview: React.FC<LessonPlanPreviewProps> = ({
  plan,
  isExportingPdf = false,
  isSaving = false,
  fullPrintMode = false,
  onExportPdf,
  onExportWord,
  onPrint,
  onSave,
  onClosePrintMode,
}) => {
  const { meta, standards } = plan;
  const hiddenSet = new Set(plan.hiddenStages || []);
  const activeStages = STAGE_DEFINITIONS.filter((s) => !hiddenSet.has(s.key));
  const totalMinutes = activeStages.reduce(
    (sum, def) => sum + (Number(plan.stages[def.key]?.minutes) || 0),
    0
  );
  const includedMaterials = (plan.materials || []).filter(
    (m) => m.includeInPdf !== false && m.content.trim()
  );

  const hasStandards = Boolean(
    standards.contentStandard ||
      standards.subStandard ||
      standards.learningObjective ||
      standards.learningOutcomes ||
      standards.keyCompetencies ||
      standards.interdisciplinary ||
      standards.skills
  );

  const renderMultiline = (text: string) => {
    if (!text || !text.trim()) return <span className="text-slate-400">—</span>;
    return (
      <div className="whitespace-pre-line leading-relaxed text-[13px] text-slate-800">
        {text}
      </div>
    );
  };

  return (
    <div
      className={
        fullPrintMode
          ? 'fixed inset-0 z-[100] bg-slate-100 dark:bg-slate-950 overflow-y-auto p-3 sm:p-6 lesson-plan-print-overlay'
          : 'space-y-4'
      }
    >
      {/* Toolbar — never printed */}
      <div className="no-print max-w-[210mm] mx-auto flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white/85 dark:bg-[#0F1B33]/85 backdrop-blur-md border border-slate-300/60 dark:border-slate-700/60 shadow-sm">
        <div className="flex items-center gap-2">
          {fullPrintMode && onClosePrintMode && (
            <button
              type="button"
              onClick={onClosePrintMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Redaktora qayıt
            </button>
          )}
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Rəsmi A4 Sənəd Önizləməsi ({totalMinutes} dəq.)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Yadda saxla
            </button>
          )}
          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#1677FF] hover:bg-[#0958D9] text-white shadow-xs disabled:opacity-60 cursor-pointer"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            PDF ixrac et
          </button>
          <button
            type="button"
            onClick={onExportWord}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Word (.doc)
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-900 dark:bg-slate-200 dark:hover:bg-white dark:text-slate-900 text-white shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Çap et
          </button>
        </div>
      </div>

      {/* A4 Printable Sheet */}
      <article
        id="lesson-plan-print-sheet"
        className="print-clean-area lesson-plan-a4-sheet max-w-[210mm] mx-auto bg-white text-slate-900 rounded-2xl sm:rounded-xl shadow-lg border border-slate-200 p-6 sm:p-10 print:shadow-none print:border-0 print:rounded-none print:p-0"
      >
        {/* Official Header */}
        <header className="text-center border-b-2 border-[#1677FF] pb-3 mb-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            {meta.schoolName || 'Ümumtəhsil Məktəbi'}
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
            GÜNDƏLİK DƏRS İCMALI
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {meta.academicYear || '2026-2027'} tədris ili • ATROQ Education
          </p>
        </header>

        {/* Meta Info Table */}
        <table className="w-full border-collapse text-xs mb-4">
          <tbody>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5 w-[18%]">Məktəb</td>
              <td className="border border-slate-300 px-2.5 py-1.5 w-[32%]">{meta.schoolName || '—'}</td>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5 w-[20%]">Tədris ili</td>
              <td className="border border-slate-300 px-2.5 py-1.5 w-[30%]">{meta.academicYear || '—'}</td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5">Müəllim</td>
              <td className="border border-slate-300 px-2.5 py-1.5">{meta.teacherName || '—'}</td>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5">Dərsin tarixi</td>
              <td className="border border-slate-300 px-2.5 py-1.5">{meta.lessonDate || '—'}</td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5">Sinif / Fənn</td>
              <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                {meta.grade || '—'} — {meta.subject || '—'}
              </td>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5">Dərs № / Müddət</td>
              <td className="border border-slate-300 px-2.5 py-1.5">
                № {meta.lessonNumber || '1'} / {meta.durationMinutes || 45} dəqiqə
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5">Dərsin tipi</td>
              <td className="border border-slate-300 px-2.5 py-1.5">{meta.lessonType || '—'}</td>
              <td className="border border-slate-300 bg-slate-50 font-bold px-2.5 py-1.5">Forma / Dil / Say</td>
              <td className="border border-slate-300 px-2.5 py-1.5">
                {meta.lessonForm || '—'} • {meta.language || 'Azərbaycan dili'} • {meta.studentCount || 0} şagird
              </td>
            </tr>
          </tbody>
        </table>

        {/* Topic Banner */}
        <div className="rounded-lg bg-slate-100 border border-slate-300 px-3.5 py-2.5 mb-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Mövzu:</span>
          <div className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
            {meta.topic || 'Mövzu daxil edilməyib'}
          </div>
        </div>

        {/* 1. Standards */}
        {hasStandards && (
          <section className="mb-5 break-inside-avoid-page">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-2.5">
              Dərsin Tədris Standartları
            </h2>
            {standards.isAiSuggested && (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-[11.5px] text-amber-900 mb-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Bu standartlar süni intellekt təklifidir və rəsmi təsdiqlənmiş dövlət standartı kimi təqdim edilmir. İstifadədən əvvəl rəsmi fənn kurikulumu ilə yoxlayın.
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-2 text-xs">
              {standards.contentStandard && (
                <div>
                  <span className="font-bold text-slate-700">Məzmun standartı: </span>
                  <span>{standards.contentStandard}</span>
                </div>
              )}
              {standards.subStandard && (
                <div>
                  <span className="font-bold text-slate-700">Alt standart: </span>
                  <span>{standards.subStandard}</span>
                </div>
              )}
              {standards.learningObjective && (
                <div>
                  <span className="font-bold text-slate-700">Təlim məqsədi: </span>
                  <span>{standards.learningObjective}</span>
                </div>
              )}
              {standards.learningOutcomes && (
                <div>
                  <div className="font-bold text-slate-700">Təlim nəticələri:</div>
                  {renderMultiline(standards.learningOutcomes)}
                </div>
              )}
              {standards.keyCompetencies && (
                <div>
                  <div className="font-bold text-slate-700">Əsas kompetensiyalar:</div>
                  {renderMultiline(standards.keyCompetencies)}
                </div>
              )}
              {standards.interdisciplinary && (
                <div>
                  <span className="font-bold text-slate-700">Fənlərarası inteqrasiya: </span>
                  <span>{standards.interdisciplinary}</span>
                </div>
              )}
              {standards.skills && (
                <div>
                  <div className="font-bold text-slate-700">Şagirdlərdə formalaşdırılacaq bacarıqlar:</div>
                  {renderMultiline(standards.skills)}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 2. Methodological Structure */}
        <section className="mb-5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-2.5">
            Dərsin Metodiki Strukturu
          </h2>

          {plan.concept && (
            <div className="mb-3">
              <div className="text-xs font-bold text-slate-700">Metodiki yanaşma:</div>
              {renderMultiline(plan.concept)}
            </div>
          )}

          <div className="space-y-1.5 mb-3">
            <h3 className="text-xs font-bold text-blue-900">A. Dərsin məqsədi</h3>
            {plan.goals.general && (
              <p className="text-[13px]"><span className="font-semibold">Ümumi məqsəd:</span> {plan.goals.general}</p>
            )}
            {plan.goals.knowledge && (
              <p className="text-[13px]"><span className="font-semibold">Biliklərin mənimsənilməsi:</span> {plan.goals.knowledge}</p>
            )}
            {plan.goals.skills && (
              <p className="text-[13px]"><span className="font-semibold">Bacarıqların inkişafı:</span> {plan.goals.skills}</p>
            )}
            {plan.goals.practical && (
              <p className="text-[13px]"><span className="font-semibold">Praktik tətbiq:</span> {plan.goals.practical}</p>
            )}
            {plan.goals.upbringing && (
              <p className="text-[13px]"><span className="font-semibold">Tərbiyəvi məqsəd:</span> {plan.goals.upbringing}</p>
            )}
          </div>

          <div className="space-y-1.5 mb-3">
            <h3 className="text-xs font-bold text-blue-900">B. Gözlənilən təlim nəticələri (Dərsin sonunda şagird)</h3>
            {plan.outcomes.know && (
              <div><span className="text-xs font-semibold text-slate-700">Nəyi bilməlidir:</span>{renderMultiline(plan.outcomes.know)}</div>
            )}
            {plan.outcomes.explain && (
              <div><span className="text-xs font-semibold text-slate-700">Nəyi izah etməlidir:</span>{renderMultiline(plan.outcomes.explain)}</div>
            )}
            {plan.outcomes.perform && (
              <div><span className="text-xs font-semibold text-slate-700">Hansı tapşırıqları yerinə yetirməlidir:</span>{renderMultiline(plan.outcomes.perform)}</div>
            )}
            {plan.outcomes.demonstrate && (
              <div><span className="text-xs font-semibold text-slate-700">Hansı bacarıqları nümayiş etdirməlidir:</span>{renderMultiline(plan.outcomes.demonstrate)}</div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="font-bold text-blue-900 mb-1">C. Təlim metodları</div>
              <div>{plan.methods.length ? plan.methods.join(', ') : '—'}</div>
              {plan.methodsRationale && (
                <p className="text-[11.5px] italic text-slate-600 mt-1">{plan.methodsRationale}</p>
              )}
            </div>
            <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="font-bold text-blue-900 mb-1">D. Resurslar</div>
              <div>{plan.resources.length ? plan.resources.join(', ') : '—'}</div>
              {plan.extraResources && (
                <div className="mt-1 text-[11.5px] whitespace-pre-line text-slate-700">
                  {plan.extraResources}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. Timing Table */}
        <section className="mb-5 break-inside-avoid">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-2.5">
            Dərsin Zaman Bölgüsü
          </h2>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#1677FF] text-white">
                <th className="border border-[#1677FF] px-2.5 py-1.5 text-left w-10">№</th>
                <th className="border border-[#1677FF] px-2.5 py-1.5 text-left">Dərsin mərhələsi</th>
                <th className="border border-[#1677FF] px-2.5 py-1.5 text-right w-24">Müddət</th>
              </tr>
            </thead>
            <tbody>
              {activeStages.map((def, idx) => (
                <tr key={def.key} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                  <td className="border border-slate-300 px-2.5 py-1">{idx + 1}</td>
                  <td className="border border-slate-300 px-2.5 py-1 font-medium">{def.title}</td>
                  <td className="border border-slate-300 px-2.5 py-1 text-right font-semibold">
                    {plan.stages[def.key]?.minutes || 0} dəq.
                  </td>
                </tr>
              ))}
              <tr className="bg-blue-50 font-bold">
                <td className="border border-slate-300 px-2.5 py-1.5" colSpan={2}>
                  Cəmi
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-right text-[#0F3473]">
                  {totalMinutes} dəq.
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 4. Lesson Flow (10 stages) */}
        <section className="mb-5">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-3">
            Dərsin Gedişatı – Əsas Hissə
          </h2>
          <div className="space-y-4">
            {activeStages.map((def, idx) => {
              const st = plan.stages[def.key];
              if (!st) return null;
              return (
                <div key={def.key} className="border border-slate-200 rounded-lg p-3 break-inside-avoid-page">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2">
                    <h3 className="text-[13px] font-bold text-slate-900">
                      {idx + 1}. {def.title}
                    </h3>
                    <span className="text-xs font-bold text-[#1677FF] bg-blue-50 px-2 py-0.5 rounded-full">
                      {st.minutes} dəq.
                    </span>
                  </div>
                  {st.content && <div className="mb-2">{renderMultiline(st.content)}</div>}
                  {(st.teacher || st.student) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
                      {st.teacher && (
                        <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                          <div className="text-[11px] font-bold uppercase text-blue-900 mb-0.5">
                            Müəllimin fəaliyyəti
                          </div>
                          {renderMultiline(st.teacher)}
                        </div>
                      )}
                      {st.student && (
                        <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                          <div className="text-[11px] font-bold uppercase text-emerald-800 mb-0.5">
                            Şagirdlərin fəaliyyəti
                          </div>
                          {renderMultiline(st.student)}
                        </div>
                      )}
                    </div>
                  )}
                  {def.key === 'assessment' && st.rubric && st.rubric.length > 0 && (
                    <div className="mt-2.5">
                      <div className="text-[11px] font-bold text-slate-700 mb-1">
                        Qiymətləndirmə meyarları və nailiyyət səviyyələri:
                      </div>
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-100">
                            <th className="border border-slate-300 px-2 py-1 text-left">Meyar</th>
                            <th className="border border-slate-300 px-2 py-1 text-left">I səviyyə</th>
                            <th className="border border-slate-300 px-2 py-1 text-left">II səviyyə</th>
                            <th className="border border-slate-300 px-2 py-1 text-left">III səviyyə</th>
                            <th className="border border-slate-300 px-2 py-1 text-left">IV səviyyə</th>
                          </tr>
                        </thead>
                        <tbody>
                          {st.rubric.map((row, rIdx) => (
                            <tr key={rIdx}>
                              <td className="border border-slate-300 px-2 py-1 font-semibold">{row.criterion}</td>
                              <td className="border border-slate-300 px-2 py-1">{row.levels[0]}</td>
                              <td className="border border-slate-300 px-2 py-1">{row.levels[1]}</td>
                              <td className="border border-slate-300 px-2 py-1">{row.levels[2]}</td>
                              <td className="border border-slate-300 px-2 py-1">{row.levels[3]}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Differentiation */}
        {(plan.differentiation.support || plan.differentiation.core || plan.differentiation.advanced) && (
          <section className="mb-5 break-inside-avoid-page">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-2.5">
              Diferensiallaşdırma və Fərqli Səviyyəli Tapşırıqlar
            </h2>
            <div className="grid grid-cols-1 gap-2.5">
              {plan.differentiation.support && (
                <div className="p-2.5 rounded-lg border border-amber-200 bg-amber-50/40">
                  <div className="text-xs font-bold text-amber-900 mb-0.5">
                    Dəstəyə ehtiyacı olan şagirdlər üçün:
                  </div>
                  {renderMultiline(plan.differentiation.support)}
                </div>
              )}
              {plan.differentiation.core && (
                <div className="p-2.5 rounded-lg border border-blue-200 bg-blue-50/40">
                  <div className="text-xs font-bold text-blue-900 mb-0.5">
                    Orta səviyyəli şagirdlər üçün:
                  </div>
                  {renderMultiline(plan.differentiation.core)}
                </div>
              )}
              {plan.differentiation.advanced && (
                <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/40">
                  <div className="text-xs font-bold text-emerald-900 mb-0.5">
                    Yüksək nailiyyətli şagirdlər üçün yaradıcı tapşırıqlar:
                  </div>
                  {renderMultiline(plan.differentiation.advanced)}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 6. Custom Sections */}
        {plan.customSections && plan.customSections.length > 0 && (
          <section className="mb-5 space-y-3">
            {plan.customSections.map((cs) => (
              <div key={cs.id} className="break-inside-avoid-page">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-2">
                  {cs.title || 'Əlavə bölmə'}
                </h2>
                {renderMultiline(cs.content)}
              </div>
            ))}
          </section>
        )}

        {/* 7. Supplementary Materials */}
        {includedMaterials.length > 0 && (
          <section className="mb-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#0F3473] bg-[#EEF5FF] border-l-4 border-[#1677FF] px-3 py-1.5 mb-2.5">
              Müəllim üçün Əlavə Materiallar
            </h2>
            <div className="space-y-3">
              {includedMaterials.map((mat) => {
                const def = MATERIAL_TYPE_DEFINITIONS.find((d) => d.key === mat.type);
                return (
                  <div key={mat.id} className="border border-slate-200 rounded-lg p-3 break-inside-avoid-page">
                    <div className="text-xs font-bold text-blue-900 mb-1">
                      {mat.title || def?.label}
                    </div>
                    {renderMultiline(mat.content)}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 8. Teacher Notes & Signature */}
        <footer className="mt-6 pt-4 border-t-2 border-slate-200 break-inside-avoid">
          <div className="mb-4">
            <div className="text-xs font-bold text-slate-700 mb-1">Müəllimin qeydləri:</div>
            {plan.teacherNotes && plan.teacherNotes.trim() ? (
              renderMultiline(plan.teacherNotes)
            ) : (
              <div className="space-y-4 mt-3">
                <div className="border-b border-slate-300" />
                <div className="border-b border-slate-300" />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs pt-3">
            <div>
              <div className="font-bold text-slate-800">
                Müəllim: {meta.teacherName || '_______________________'}
              </div>
              <div className="text-slate-600 mt-2">
                Tarix: {meta.lessonDate || '____.____.20____'}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-slate-800">İmza: _____________________</div>
              <div className="text-slate-600 mt-2">
                Təsdiq (Direktor müavini): _____________________
              </div>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
};
