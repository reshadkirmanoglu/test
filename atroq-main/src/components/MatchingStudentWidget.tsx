// src/components/MatchingStudentWidget.tsx
import React, { useMemo, useState } from 'react';
import { Question } from '../types';
import {
  parseMatchingData,
  parseStudentMatchingAnswer,
  deterministicShuffle,
} from '../lib/matchingUtils';
import { MathRenderer } from './MathRenderer';
import { Link2, X, GripVertical, CheckCircle2, MousePointerClick } from 'lucide-react';

interface MatchingStudentWidgetProps {
  question: Question;
  value: string; // JSON string of { [leftId]: rightId }
  onChange: (nextJson: string) => void;
  shuffleSeed?: string;
}

export const MatchingStudentWidget: React.FC<MatchingStudentWidgetProps> = ({
  question,
  value,
  onChange,
  shuffleSeed = 'student',
}) => {
  const { leftItems, rightItems } = useMemo(() => parseMatchingData(question), [question]);

  const shuffledRightItems = useMemo(
    () => deterministicShuffle(rightItems, `${question.id}:${shuffleSeed}`),
    [rightItems, question.id, shuffleSeed]
  );

  const studentMap = useMemo(() => parseStudentMatchingAnswer(value), [value]);

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [draggedRightId, setDraggedRightId] = useState<string | null>(null);
  const [dragOverLeftId, setDragOverLeftId] = useState<string | null>(null);

  const rightLookup = useMemo(() => {
    const map = new Map<string, { text: string; displayLetter: string }>();
    shuffledRightItems.forEach((item, idx) => {
      map.set(item.id, {
        text: item.text,
        displayLetter: String.fromCharCode(65 + idx),
      });
    });
    return map;
  }, [shuffledRightItems]);

  const pairedRightIds = useMemo(
    () => new Set(Object.values(studentMap).filter(Boolean)),
    [studentMap]
  );

  const assignPair = (leftId: string, rightId: string) => {
    const next = { ...studentMap };
    // If this rightId is already assigned to another leftId, reassign cleanly
    Object.keys(next).forEach((k) => {
      if (next[k] === rightId) delete next[k];
    });
    next[leftId] = rightId;
    onChange(JSON.stringify(next));
    setSelectedLeftId(null);
  };

  const clearPair = (leftId: string) => {
    const next = { ...studentMap };
    delete next[leftId];
    onChange(JSON.stringify(next));
  };

  const handleTapLeft = (leftId: string) => {
    setSelectedLeftId((prev) => (prev === leftId ? null : leftId));
  };

  const handleTapRight = (rightId: string) => {
    if (selectedLeftId) {
      assignPair(selectedLeftId, rightId);
      return;
    }
    // Auto-select first unpaired left item if user taps right first on mobile
    const firstUnpaired = leftItems.find((l) => !studentMap[l.id]);
    if (firstUnpaired) {
      assignPair(firstUnpaired.id, rightId);
    }
  };

  const matchedCount = leftItems.filter((l) => Boolean(studentMap[l.id])).length;

  return (
    <div className="flex flex-col gap-3 pt-1">
      {/* Instruction Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/70">
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
          <MousePointerClick className="w-4 h-4 text-[#007AFF] dark:text-sky-400 shrink-0" />
          <span>
            Kompüterdə sağdakı cavabı sol tərəfə <strong>sürüşdürün</strong>, telefonda isə əvvəl sol anlayışa, sonra sağ cavaba <strong>toxunun</strong>.
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-[11px] font-extrabold text-[#007AFF] dark:text-sky-300 shrink-0">
          {matchedCount} / {leftItems.length} birləşdirilib
        </span>
      </div>

      {/* Two-Column Interactive Matching Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* LEFT COLUMN: Concepts + Drop / Tap Targets */}
        <div className="flex flex-col gap-2.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            Sol Sütun — Anlayışlar
          </div>
          {leftItems.map((left, idx) => {
            const assignedRightId = studentMap[left.id];
            const assignedInfo = assignedRightId ? rightLookup.get(assignedRightId) : null;
            const isSelected = selectedLeftId === left.id;
            const isDragOver = dragOverLeftId === left.id;

            return (
              <div
                key={left.id}
                onClick={() => handleTapLeft(left.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverLeftId !== left.id) setDragOverLeftId(left.id);
                }}
                onDragLeave={() => {
                  if (dragOverLeftId === left.id) setDragOverLeftId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverLeftId(null);
                  const rId = e.dataTransfer.getData('text/plain') || draggedRightId;
                  if (rId) {
                    assignPair(left.id, rId);
                  }
                  setDraggedRightId(null);
                }}
                className={`p-3 rounded-2xl border transition-all cursor-pointer select-none flex flex-col gap-2 ${
                  isDragOver
                    ? 'bg-sky-50 dark:bg-sky-950/60 border-[#007AFF] ring-2 ring-[#007AFF]/30 scale-[1.01]'
                    : isSelected
                      ? 'bg-sky-50/90 dark:bg-sky-950/50 border-[#007AFF] ring-2 ring-[#007AFF]/30 shadow-xs'
                      : assignedInfo
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500/70 dark:border-emerald-600'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700 hover:border-[#007AFF]/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                      assignedInfo
                        ? 'bg-emerald-600 text-white'
                        : isSelected
                          ? 'bg-[#007AFF] text-white'
                          : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    <MathRenderer content={left.text || `Anlayış ${idx + 1}`} />
                  </div>
                </div>

                {/* Assigned Answer Slot */}
                {assignedInfo ? (
                  <div className="flex items-center justify-between gap-2 pl-8 pr-2 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                        {assignedInfo.displayLetter}
                      </span>
                      <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 truncate">
                        <MathRenderer content={assignedInfo.text || 'Cavab'} />
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clearPair(left.id);
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                      title="Uyğunluğu sil"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="pl-8">
                    <div
                      className={`px-2.5 py-1.5 rounded-xl border border-dashed text-[11px] font-semibold flex items-center gap-1.5 ${
                        isSelected
                          ? 'border-[#007AFF] text-[#007AFF] bg-white/80 dark:bg-slate-900/60'
                          : 'border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <Link2 className="w-3 h-3 shrink-0" />
                      <span>
                        {isSelected
                          ? 'İndi sağ sütundan cavaba toxunun...'
                          : 'Cavabı buraya sürüşdürün və ya toxunun'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* RIGHT COLUMN: Shuffled Answers (Draggable & Tappable) */}
        <div className="flex flex-col gap-2.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            Sağ Sütun — Cavablar (Qarışıq)
          </div>
          {shuffledRightItems.map((right, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isUsed = pairedRightIds.has(right.id);

            return (
              <div
                key={right.id}
                draggable
                onDragStart={(e) => {
                  setDraggedRightId(right.id);
                  e.dataTransfer.setData('text/plain', right.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragEnd={() => {
                  setDraggedRightId(null);
                  setDragOverLeftId(null);
                }}
                onClick={() => handleTapRight(right.id)}
                className={`p-3 rounded-2xl border transition-all cursor-grab active:cursor-grabbing select-none flex items-center gap-2.5 ${
                  isUsed
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 opacity-85'
                    : selectedLeftId
                      ? 'bg-white dark:bg-slate-800 border-[#007AFF]/60 hover:bg-sky-50 dark:hover:bg-sky-950/40 shadow-xs'
                      : 'bg-white dark:bg-slate-800/90 border-slate-200/90 dark:border-slate-700 hover:border-[#007AFF]/50 shadow-2xs'
                }`}
              >
                <GripVertical className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
                <span
                  className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                    isUsed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {letter}
                </span>
                <div className="flex-1 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                  <MathRenderer content={right.text || `Cavab ${letter}`} />
                </div>
                {isUsed && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
