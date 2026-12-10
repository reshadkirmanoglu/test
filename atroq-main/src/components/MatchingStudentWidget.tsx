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
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <MousePointerClick className="w-4 h-4 shrink-0" />
          Cavabı sürüşdür və ya əvvəl sola, sonra sağa toxun.
        </span>
        <span className="font-semibold text-[#1677FF] dark:text-[#60A9FF] tabular-nums shrink-0">
          {matchedCount} / {leftItems.length} birləşdirilib
        </span>
      </div>

      {/* Two-Column Interactive Matching Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* LEFT COLUMN: Concepts + Drop / Tap Targets */}
        <div className="flex flex-col gap-2.5">
          <div className="text-[13px] font-semibold text-slate-500 dark:text-slate-400 px-1">
            Anlayışlar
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
                className={`p-3.5 rounded-2xl border transition-[background-color,border-color,box-shadow] cursor-pointer select-none flex flex-col gap-2 ${
                  isDragOver || isSelected
                    ? 'bg-[#EAF3FF] dark:bg-[#1677FF]/15 border-[#1677FF] ring-4 ring-[#1677FF]/10'
                    : assignedInfo
                      ? 'bg-[#F8FBFF] dark:bg-white/5 border-[#1677FF]/40'
                      : 'bg-white dark:bg-transparent border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] hover:border-[#1677FF]/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`w-7 h-7 rounded-full text-[13px] font-bold flex items-center justify-center shrink-0 ${
                      assignedInfo || isSelected
                        ? 'bg-[#1677FF] text-white'
                        : 'bg-[#F3F7FD] dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug pt-0.5">
                    <MathRenderer content={left.text || `Anlayış ${idx + 1}`} />
                  </div>
                </div>

                {/* Assigned Answer Slot */}
                {assignedInfo ? (
                  <div className="flex items-center justify-between gap-2 ml-9 pl-2 pr-1.5 py-1.5 rounded-xl bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-[#1677FF] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {assignedInfo.displayLetter}
                      </span>
                      <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 truncate">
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
                  <div className="pl-9">
                    <div
                      className={`px-2.5 py-1.5 rounded-xl border border-dashed text-xs font-medium flex items-center gap-1.5 ${
                        isSelected
                          ? 'border-[#1677FF] text-[#1677FF] dark:text-[#60A9FF]'
                          : 'border-[#D5E3F5] dark:border-white/15 text-slate-400'
                      }`}
                    >
                      <Link2 className="w-3 h-3 shrink-0" />
                      <span>
                        {isSelected
                          ? 'İndi cavaba toxun'
                          : 'Cavabı bura sürüşdür'}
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
          <div className="text-[13px] font-semibold text-slate-500 dark:text-slate-400 px-1">
            Cavablar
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
                className={`p-3.5 rounded-2xl border transition-[background-color,border-color,opacity] cursor-grab active:cursor-grabbing select-none flex items-center gap-2.5 ${
                  isUsed
                    ? 'bg-[#F3F7FD] dark:bg-white/5 border-transparent opacity-60'
                    : selectedLeftId
                      ? 'bg-white dark:bg-transparent border-[#1677FF]/60 hover:bg-[#EAF3FF] dark:hover:bg-white/5'
                      : 'bg-white dark:bg-transparent border-[#E6EFFA] dark:border-[rgba(148,184,238,0.16)] hover:border-[#1677FF]/50'
                }`}
              >
                <GripVertical className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
                <span
                  className={`w-7 h-7 rounded-full text-[13px] font-bold flex items-center justify-center shrink-0 ${
                    isUsed
                      ? 'bg-[#1677FF] text-white'
                      : 'bg-[#F3F7FD] dark:bg-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {letter}
                </span>
                <div className="flex-1 text-[15px] font-medium text-slate-900 dark:text-slate-100 leading-snug">
                  <MathRenderer content={right.text || `Cavab ${letter}`} />
                </div>
                {isUsed && (
                  <CheckCircle2 className="w-4 h-4 text-[#1677FF] dark:text-[#60A9FF] shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
