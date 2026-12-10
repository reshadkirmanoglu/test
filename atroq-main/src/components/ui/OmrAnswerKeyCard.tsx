import React, { useState, useEffect } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, KeyRound } from 'lucide-react';
import { parseAnswerKeyString, formatAnswerKeyMap } from '../../lib/documentQuestionParser';

export interface OmrAnswerKeyItem {
  number: number;
  correctAnswer: string;
  isClosed?: boolean;
}

interface OmrAnswerKeyCardProps {
  items: OmrAnswerKeyItem[];
  onSelectAnswer: (questionNumber: number, letter: string) => void;
  onApplyBulkAnswers: (answerMap: Map<number, string>) => void;
  defaultExpanded?: boolean;
  title?: string;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export const OmrAnswerKeyCard: React.FC<OmrAnswerKeyCardProps> = ({
  items,
  onSelectAnswer,
  onApplyBulkAnswers,
  defaultExpanded = false,
  title = 'Cavab açarı',
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [keyInput, setKeyInput] = useState('');
  const [appliedMsg, setAppliedMsg] = useState('');

  const closedItems = items.filter((it) => it.isClosed !== false);
  const answeredCount = closedItems.filter((it) => Boolean(it.correctAnswer)).length;

  useEffect(() => {
    const map = new Map<number, string>();
    closedItems.forEach((it) => {
      if (it.correctAnswer && /^[A-E]$/i.test(it.correctAnswer)) {
        map.set(it.number, it.correctAnswer.toUpperCase());
      }
    });
    if (map.size > 0 && !keyInput) {
      setKeyInput(formatAnswerKeyMap(map));
    }
  }, [items.length]);

  const handleApply = () => {
    const parsed = parseAnswerKeyString(keyInput);
    if (parsed.size === 0) {
      setAppliedMsg('Format nümunəsi: 1-D 2-C 3-A');
      setTimeout(() => setAppliedMsg(''), 3000);
      return;
    }
    onApplyBulkAnswers(parsed);
    setKeyInput(formatAnswerKeyMap(parsed));
    setAppliedMsg(`${parsed.size} cavab tətbiq olundu`);
    setTimeout(() => setAppliedMsg(''), 3000);
  };

  // Split closed items into 3 balanced vertical columns (like standard OMR sheet)
  const colSize = Math.max(1, Math.ceil(closedItems.length / 3));
  const columns = [
    closedItems.slice(0, colSize),
    closedItems.slice(colSize, colSize * 2),
    closedItems.slice(colSize * 2),
  ].filter((col) => col.length > 0);

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
      {/* Üst sətir: Cavab açarı input + Tətbiq et + OMR kartı aç/bağla */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-[#155EEF] cursor-pointer shrink-0"
        >
          <KeyRound className="w-4 h-4 text-[#155EEF] dark:text-blue-400" />
          <span>{title}</span>
          <span className="h-5 px-2 inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
            {answeredCount}/{closedItems.length}
          </span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>

        <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
          <input
            type="text"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApply();
              }
            }}
            placeholder="Cavab açarı: 1-D 2-C 3-A..."
            className="flex-1 h-8 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/15"
          />
          <button
            type="button"
            onClick={handleApply}
            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
          >
            Tətbiq et
          </button>
        </div>

        {appliedMsg && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{appliedMsg}</span>
          </span>
        )}
      </div>

      {/* 3 Sütunlu Standart A–E OMR Cavab Kartı */}
      {expanded && closedItems.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wide">
              Qapalı suallar (1 - {closedItems.length})
            </span>
            <span className="text-slate-400 dark:text-slate-500">
              3 sütunlu standart A–E
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {columns.map((col, cIdx) => (
              <div
                key={cIdx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-2 flex flex-col gap-1"
              >
                {col.map((row) => (
                  <div
                    key={row.number}
                    className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border text-xs transition-colors ${
                      row.correctAnswer
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/50'
                        : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400 w-6 tabular-nums">
                      {String(row.number).padStart(2, '0')}.
                    </span>
                    <div className="flex items-center gap-1">
                      {LETTERS.map((letter) => {
                        const selected = row.correctAnswer?.toUpperCase() === letter;
                        return (
                          <button
                            key={letter}
                            type="button"
                            onClick={() => onSelectAnswer(row.number, letter)}
                            className={`w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                              selected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {letter}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
