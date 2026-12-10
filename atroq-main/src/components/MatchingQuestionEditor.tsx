// src/components/MatchingQuestionEditor.tsx
import React from 'react';
import { Question } from '../types';
import {
  parseMatchingData,
  serializeMatchingData,
  MatchingItem,
} from '../lib/matchingUtils';
import { MathRenderer } from './MathRenderer';
import { Plus, Trash2, Link2, CheckCircle2, ArrowRight } from 'lucide-react';

interface MatchingQuestionEditorProps {
  question: Question;
  onChange: (updated: Question) => void;
}

export const MatchingQuestionEditor: React.FC<MatchingQuestionEditorProps> = ({
  question,
  onChange,
}) => {
  const { leftItems, rightItems, correctMap } = parseMatchingData(question);

  const commit = (
    nextLeft: MatchingItem[],
    nextRight: MatchingItem[],
    nextMap: Record<string, string>
  ) => {
    const { options, correct_answer } = serializeMatchingData(nextLeft, nextRight, nextMap);
    onChange({
      ...question,
      options,
      correct_answer,
    });
  };

  const handleLeftTextChange = (id: string, text: string) => {
    const nextLeft = leftItems.map((item) => (item.id === id ? { ...item, text } : item));
    commit(nextLeft, rightItems, correctMap);
  };

  const handleRightTextChange = (id: string, text: string) => {
    const nextRight = rightItems.map((item) => (item.id === id ? { ...item, text } : item));
    commit(leftItems, nextRight, correctMap);
  };

  const handleMatchChange = (leftId: string, rightId: string) => {
    const nextMap = { ...correctMap };
    if (rightId) {
      nextMap[leftId] = rightId;
    } else {
      delete nextMap[leftId];
    }
    commit(leftItems, rightItems, nextMap);
  };

  const handleAddLeft = () => {
    const nextNum =
      leftItems.reduce((max, item) => {
        const n = parseInt(item.id.replace(/\D/g, ''), 10);
        return !isNaN(n) && n > max ? n : max;
      }, 0) + 1;
    const newLeftId = `L${nextNum}`;
    const nextLeft = [...leftItems, { id: newLeftId, text: '' }];
    commit(nextLeft, rightItems, correctMap);
  };

  const handleAddRight = () => {
    const nextNum =
      rightItems.reduce((max, item) => {
        const n = parseInt(item.id.replace(/\D/g, ''), 10);
        return !isNaN(n) && n > max ? n : max;
      }, 0) + 1;
    const newRightId = `R${nextNum}`;
    const nextRight = [...rightItems, { id: newRightId, text: '' }];
    commit(leftItems, nextRight, correctMap);
  };

  const handleDeleteLeft = (id: string) => {
    if (leftItems.length <= 1) return;
    const nextLeft = leftItems.filter((item) => item.id !== id);
    const nextMap = { ...correctMap };
    delete nextMap[id];
    commit(nextLeft, rightItems, nextMap);
  };

  const handleDeleteRight = (id: string) => {
    if (rightItems.length <= 1) return;
    const nextRight = rightItems.filter((item) => item.id !== id);
    const nextMap = { ...correctMap };
    Object.keys(nextMap).forEach((k) => {
      if (nextMap[k] === id) delete nextMap[k];
    });
    commit(leftItems, nextRight, nextMap);
  };

  const handleApplyPresetCount = (targetCount: number) => {
    const nextLeft: MatchingItem[] = Array.from({ length: targetCount }, (_, i) => ({
      id: `L${i + 1}`,
      text: leftItems[i]?.text || '',
    }));
    const nextRight: MatchingItem[] = Array.from({ length: targetCount }, (_, i) => ({
      id: `R${i + 1}`,
      text: rightItems[i]?.text || '',
    }));
    const nextMap: Record<string, string> = {};
    nextLeft.forEach((l, i) => {
      const existing = correctMap[l.id];
      if (existing && nextRight.some((r) => r.id === existing)) {
        nextMap[l.id] = existing;
      } else {
        nextMap[l.id] = nextRight[i].id;
      }
    });
    commit(nextLeft, nextRight, nextMap);
  };

  const matchedCount = leftItems.filter((l) => Boolean(correctMap[l.id])).length;

  return (
    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-3">
      {/* Header info */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/70 rounded-xl px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#007AFF] dark:text-sky-400 shrink-0" />
          <div>
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              Uyğunlaşdırma Redaktoru (2 Sütun)
            </span>
            <p className="text-[10.5px] text-slate-600 dark:text-slate-400">
              Sol sütuna anlayışları, sağ sütuna cavabları (və əlavə çaşdırıcı cavabları) daxil edib uyğunluğu seçin. Sağ sütun şagird üçün avtomatik qarışdırılacaq.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800">
            {[3, 5, 10].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => handleApplyPresetCount(cnt)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  leftItems.length === cnt
                    ? 'bg-[#155EEF] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cnt} sual
              </button>
            ))}
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-[11px] font-bold text-[#007AFF] dark:text-sky-300">
            {matchedCount} / {leftItems.length} uyğunluq
          </span>
        </div>
      </div>

      {/* Two-Column Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT COLUMN: Concepts + Correct Match Selector */}
        <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 flex flex-col gap-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              1. Sol Sütun (Anlayışlar / Sual tərəfi)
            </span>
            <button
              type="button"
              onClick={handleAddLeft}
              className="px-2.5 py-1 rounded-lg bg-[#007AFF] hover:bg-[#0066D6] text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Anlayış əlavə et</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {leftItems.map((item, idx) => {
              const assignedRightId = correctMap[item.id] || '';
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 flex flex-col gap-2 shadow-2xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => handleLeftTextChange(item.id, e.target.value)}
                      placeholder={`${idx + 1}-ci anlayışı yazın...`}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 text-slate-900 dark:text-white font-medium"
                    />
                    <button
                      type="button"
                      disabled={leftItems.length <= 1}
                      onClick={() => handleDeleteLeft(item.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer"
                      title="Anlayışı sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.text.includes('$') && (
                    <div className="px-2.5 py-1 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 text-xs text-slate-800 dark:text-slate-200">
                      <MathRenderer content={item.text} />
                    </div>
                  )}

                  {/* Match assignment selector */}
                  <div className="flex items-center gap-2 pl-8">
                    <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0">
                      <ArrowRight className="w-3 h-3 text-emerald-600" />
                      Düzgün cavab:
                    </span>
                    <select
                      value={assignedRightId}
                      onChange={(e) => handleMatchChange(item.id, e.target.value)}
                      className={`flex-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border focus:outline-none cursor-pointer ${
                        assignedRightId
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      <option value="">— Cavab seçin —</option>
                      {rightItems.map((r, rIdx) => {
                        const letter = String.fromCharCode(65 + rIdx);
                        const preview = r.text?.trim()
                          ? r.text.trim().slice(0, 40)
                          : '(Boş cavab)';
                        return (
                          <option key={r.id} value={r.id}>
                            {letter}) {preview}
                          </option>
                        );
                      })}
                    </select>
                    {assignedRightId && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Answers & Distractors */}
        <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 flex flex-col gap-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/80 dark:border-slate-700">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              2. Sağ Sütun (Cavablar və Çaşdırıcılar)
            </span>
            <button
              type="button"
              onClick={handleAddRight}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cavab / Çaşdırıcı əlavə et</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {rightItems.map((item, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isUsedAsCorrect = Object.values(correctMap).includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xl bg-white dark:bg-slate-900 border flex flex-col gap-1.5 shadow-2xs ${
                    isUsedAsCorrect
                      ? 'border-emerald-300 dark:border-emerald-700'
                      : 'border-slate-200/90 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                        isUsedAsCorrect
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {letter}
                    </span>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => handleRightTextChange(item.id, e.target.value)}
                      placeholder={`${letter} cavabını (və ya çaşdırıcı cavabı) yazın...`}
                      className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white font-medium"
                    />
                    {!isUsedAsCorrect && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[9.5px] font-bold shrink-0">
                        Çaşdırıcı
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={rightItems.length <= 1}
                      onClick={() => handleDeleteRight(item.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer"
                      title="Cavabı sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.text.includes('$') && (
                    <div className="px-2.5 py-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 text-xs text-slate-800 dark:text-slate-200">
                      <MathRenderer content={item.text} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
