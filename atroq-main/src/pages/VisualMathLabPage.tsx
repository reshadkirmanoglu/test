// src/pages/VisualMathLabPage.tsx
import React from 'react';
import { WordEquationEditor } from '../components/WordEquationEditor';
import { Calculator, ArrowLeft } from 'lucide-react';
import { User } from '../types';

interface VisualMathLabPageProps {
  user: User;
  onBack?: () => void;
}

export const VisualMathLabPage: React.FC<VisualMathLabPageProps> = ({ user: _user, onBack }) => {
  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-500">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Word Equation – Riyazi Redaktor & Sınaq</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                Word Equation • MathLive • LaTeX-siz
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Microsoft Word Equation kimi işləyən vahid riyazi redaktor: kəsrlər, köklər, qüvvətlər, loqarifmlər, matrislər və tənliklər
            </p>
          </div>
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Geri</span>
          </button>
        )}
      </div>

      {/* Main Word Equation Editor & Interactive Practice */}
      <WordEquationEditor showTestMode={true} title="Microsoft Word Equation Riyazi Laboratoriyası" />
    </div>
  );
};
