// src/components/ReviewAllQuestionsModal.tsx
// ATROQ Education - Bütün Sualları Yoxla və Redaktə Et Modalı
import React from 'react';
import { Question } from '../types';
import { MathRenderer } from './MathRenderer';
import { MatchingQuestionEditor } from './MatchingQuestionEditor';
import {
  X,
  ChevronUp,
  ChevronDown,
  Trash2,
  Plus,
  Save,
  Send,
  CheckCircle2,
  ListChecks
} from 'lucide-react';

interface ReviewAllQuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  testTitle: string;
  onTitleChange?: (val: string) => void;
  errorMsg?: string;
  questions: Question[];
  onUpdateQuestion: (index: number, updated: Question) => void;
  onDeleteQuestion: (index: number) => void;
  onMoveQuestion: (fromIndex: number, toIndex: number) => void;
  onAddQuestion: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  isSaving?: boolean;
}

export const ReviewAllQuestionsModal: React.FC<ReviewAllQuestionsModalProps> = ({
  isOpen,
  onClose,
  testTitle,
  onTitleChange,
  errorMsg,
  questions,
  onUpdateQuestion,
  onDeleteQuestion,
  onMoveQuestion,
  onAddQuestion,
  onSaveDraft,
  onPublish,
  isSaving = false
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-hidden"
    >
      <div className="atroq-card w-full max-w-5xl max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden bg-white/90 dark:bg-slate-900/95 border border-white/80 dark:border-slate-700">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <ListChecks className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                Bütün Sualların Yekun Yoxlanması ({questions.length} sual)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {testTitle || 'Adsız test'} — Dərc etməzdən əvvəl bütün sualları, variantları və izahları yoxlayın
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-rose-500 hover:text-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="Bağla"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Questions List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4 scrollbar-thin">
          {onTitleChange && (
            <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Testin adı:
              </label>
              <input
                type="text"
                value={testTitle}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="Testin adını daxil edin..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          {questions.map((q, idx) => {
            const isClosed = q.question_type === 'single_choice';
            return (
              <div
                key={q.id || idx}
                className="p-4 rounded-2xl bg-white/75 dark:bg-slate-800/75 border border-slate-200/90 dark:border-slate-700 shadow-xs flex flex-col gap-3"
              >
                {/* Question Header & Reorder/Delete */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700/70">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-black">
                      Sual №{idx + 1}
                    </span>
                    {q.subject && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                        {q.subject}
                      </span>
                    )}
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {q.points || 1} bal
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveQuestion(idx, idx - 1)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                      title="Yuxarı qaldır"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx >= questions.length - 1}
                      onClick={() => onMoveQuestion(idx, idx + 1)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                      title="Aşağı endir"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={questions.length <= 1}
                      onClick={() => onDeleteQuestion(idx)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-35 cursor-pointer"
                      title="Sualı sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Question Text + Formula Preview */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Sualın mətni:
                  </label>
                  <textarea
                    rows={2}
                    value={q.question_text}
                    onChange={(e) =>
                      onUpdateQuestion(idx, { ...q, question_text: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white"
                  />
                  {q.question_text.includes('$') && (
                    <div className="px-3 py-1.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 text-xs text-slate-800 dark:text-slate-100">
                      <MathRenderer content={q.question_text} />
                    </div>
                  )}
                </div>

                {/* Question Image Preview if exists */}
                {(q.image_url || q.graph_data?.imageDataUrl) && (
                  <div>
                    <img
                      src={q.graph_data?.imageDataUrl || q.image_url}
                      alt={`Sual ${idx + 1} şəkli`}
                      className="max-h-40 rounded-xl border border-slate-200 dark:border-slate-700 object-contain bg-white p-1"
                    />
                  </div>
                )}

                {/* Options (A-E), Matching, or Open Answer */}
                {q.question_type === 'matching' ? (
                  <MatchingQuestionEditor
                    question={q}
                    onChange={(updated) => onUpdateQuestion(idx, updated)}
                  />
                ) : isClosed && Array.isArray(q.options) && q.options.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Cavab variantları (düzgün cavabı seçin):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <div key={opt.id || oIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuestion(idx, {
                                ...q,
                                correct_answer: opt.id,
                                options: q.options.map((o) => ({
                                  ...o,
                                  is_correct: o.id === opt.id
                                }))
                              })
                            }
                            className={`w-7 h-7 rounded-lg font-black text-xs shrink-0 cursor-pointer transition-colors ${
                              opt.is_correct
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                            title="Düzgün cavab kimi seç"
                          >
                            {opt.id}
                          </button>
                          <input
                            type="text"
                            value={opt.text}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateQuestion(idx, {
                                ...q,
                                options: q.options.map((o) =>
                                  o.id === opt.id ? { ...o, text: val } : o
                                )
                              });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                      Düzgün cavab / Qiymətləndirmə cavabı:
                    </label>
                    <input
                      type="text"
                      value={q.correct_answer || ''}
                      onChange={(e) =>
                        onUpdateQuestion(idx, { ...q, correct_answer: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                {/* Explanation */}
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Sualın izahı:
                  </label>
                  <textarea
                    rows={1}
                    value={q.explanation || ''}
                    onChange={(e) =>
                      onUpdateQuestion(idx, { ...q, explanation: e.target.value })
                    }
                    placeholder="İzah əlavə edin..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            );
          })}

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onAddQuestion}
              className="px-5 py-2.5 rounded-xl border-2 border-dashed border-indigo-400 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 text-xs font-black flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Sual Əlavə Et</span>
            </button>
          </div>
        </div>

        {/* Footer: Yekun Təsdiq (Testi yadda saxla / Testi dərc et) */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50/80 dark:bg-slate-900/90">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            Redaktora Qayıt
          </button>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveDraft}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-600 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Testi yadda saxla</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={onPublish}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <Send className="w-3.5 h-3.5" />
              <span>Testi dərc et</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
