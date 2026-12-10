// src/pages/QuestionBankPage.tsx
import React, { useState, useEffect } from 'react';
import { User, Question, QuestionOption, ExamModel } from '../types';
import { api } from '../lib/api';
import { ALL_SCHOOL_SUBJECTS } from '../lib/curriculumData';
import { MathRenderer } from '../components/MathRenderer';
import { GraphLaboratory } from '../components/GraphLaboratory';
import {
  Database,
  Plus,
  Send,
  Search,
  Filter,
  Trash2,
  Edit2,
  Copy,
  ChevronUp,
  ChevronDown,
  CheckCircle,
  Compass,
  Layers,
  ArrowRight
} from 'lucide-react';

interface QuestionBankPageProps {
  user: User;
  onSendToTest: (targetMode: 'interactive' | 'answered', questionIds: string[]) => void;
}

export const QuestionBankPage: React.FC<QuestionBankPageProps> = ({
  user,
  onSendToTest,
}) => {
  const [bankQuestions, setBankQuestions] = useState<Question[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [showSendModal, setShowSendModal] = useState<boolean>(false);

  // New Question Form state
  const [newQuestionText, setNewQuestionText] = useState<string>('');
  const [newSubject, setNewSubject] = useState<string>('Riyaziyyat');
  const [newTopic, setNewTopic] = useState<string>('');
  const [newGrade, setNewGrade] = useState<number>(9);
  const [newPoints, setNewPoints] = useState<number>(4);
  const [newExplanation, setNewExplanation] = useState<string>('');
  const [newCorrectAnswer, setNewCorrectAnswer] = useState<string>('A');
  const [newOptions, setNewOptions] = useState<QuestionOption[]>([
    { id: 'A', text: '', is_correct: true },
    { id: 'B', text: '', is_correct: false },
    { id: 'C', text: '', is_correct: false },
    { id: 'D', text: '', is_correct: false },
    { id: 'E', text: '', is_correct: false },
  ]);
  const [graphData, setGraphData] = useState<any>(null);

  // Modals for graph
  const [showGraphLab, setShowGraphLab] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(30);

  const loadQuestions = async () => {
    try {
      setLoading(true);
      const data = await api.getQuestions({ teacher_id: user.id });
      setBankQuestions(data || []);
      // Default select all
      setSelectedIds((data || []).map(q => q.id));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [user.id]);

  // Add Question to bank list (Step 1, 2, 3 per prompt)
  const handleAddQuestionToBank = async () => {
    if (!newQuestionText.trim()) {
      alert('Sual mətni daxil edilməlidir');
      return;
    }

    try {
      await api.createQuestion({
        teacher_id: user.id,
        subject: newSubject,
        topic: newTopic.trim(),
        grade: newGrade,
        question_text: newQuestionText.trim(),
        question_type: 'single_choice',
        options: newOptions,
        correct_answer: newCorrectAnswer,
        points: newPoints,
        explanation: newExplanation.trim(),
        graph_data: graphData
      });

      // Reset form for next question
      setNewQuestionText('');
      setNewExplanation('');
      setGraphData(null);
      setNewOptions([
        { id: 'A', text: '', is_correct: true },
        { id: 'B', text: '', is_correct: false },
        { id: 'C', text: '', is_correct: false },
        { id: 'D', text: '', is_correct: false },
        { id: 'E', text: '', is_correct: false },
      ]);
      setNewCorrectAnswer('A');

      loadQuestions();
    } catch (err: any) {
      alert(err.message || 'Sual əlavə edilərkən xəta');
    }
  };

  // Delete question from bank
  const handleDeleteQuestion = async (id: string) => {
    if (!window.confirm('Bu sualı bankdan silmək istəyirsiniz?')) return;
    try {
      await api.deleteQuestion(id);
      loadQuestions();
    } catch {
      alert('Xəta baş verdi');
    }
  };

  // Toggle selection
  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredQuestions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredQuestions.map(q => q.id));
    }
  };

  const allSubjectsList = Array.from(
    new Set([
      ...ALL_SCHOOL_SUBJECTS.map((s) => s.name),
      'Tarix',
      'Məntiq',
    ])
  );

  const filteredQuestions = bankQuestions.filter(q => {
    const matchesSubject = filterSubject === 'all' || q.subject === filterSubject;
    const matchesGrade = filterGrade === 'all' || String(q.grade) === filterGrade;
    const matchesSearch = q.question_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.topic && q.topic.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubject && matchesGrade && matchesSearch;
  });

  return (
    <div className="p-3 sm:p-5 w-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#EAF3FF] dark:bg-[#1677FF]/20 text-[#1677FF] dark:text-[#60A9FF] rounded-2xl border border-[#CFE3FC] dark:border-blue-500/30">
            <Database className="size-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white text-balance">İnteraktiv Sual Bankı</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-pretty">
              Daimi sual kitabxanası: İstədiyiniz sayda sual yaradın, toplayın və bir kliklə İnteraktiv və ya OMR Testə göndərin
            </p>
          </div>
        </div>

        {/* Send to Test button (Section IX requirement) */}
        <button
          onClick={() => setShowSendModal(true)}
          disabled={selectedIds.length === 0}
          className="atroq-btn-primary disabled:opacity-50 text-xs"
        >
          <Send className="w-4 h-4" />
          Testi Formalaşdır və Göndər ({selectedIds.length})
        </button>
      </div>

      {/* Grid: Create Question on Left, Bank List on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Add New Question to Bank */}
        <div className="lg:col-span-5 atroq-card p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#EEF4FC] dark:border-white/10">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
              <Plus className="size-4 text-[#1677FF] dark:text-[#60A9FF]" /> Sual Bankına Yeni Sual Əlavə Et
            </h3>
            <span className="text-[10.5px] font-bold text-[#1677FF] dark:text-[#60A9FF] bg-[#EEF5FF] dark:bg-blue-950/80 px-2.5 py-0.5 rounded-full border border-[#DCEBFF] dark:border-blue-800">
              Kitabxana
            </span>
          </div>

          {/* Subject, Grade, Topic */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Fənn:</label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-semibold text-slate-900 dark:text-white"
              >
                {allSubjectsList.map((subName) => (
                  <option key={subName} value={subName}>{subName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Sinif:</label>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(parseInt(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-semibold text-slate-900 dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(g => (
                  <option key={g} value={g}>{g}-ci sinif</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Mövzu:</label>
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Mövzu başlığı (məsələn: Həndəsə, Tənliklər)..."
              className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          {/* Question Text */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Sualın Mətni:</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGraphLab(prev => !prev)}
                  className="px-2 py-0.5 text-[10px] font-bold rounded bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800 flex items-center gap-1 cursor-pointer"
                >
                  <Compass className="w-3 h-3" /> Qrafik
                </button>
              </div>
            </div>

            {/* Vertically compact, horizontally wide per prompt */}
            <textarea
              rows={2}
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="Sualı yazın. Düsturlar üçün $ istifadə edin..."
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-white resize-y min-h-[50px]"
            />

            {newQuestionText && (
              <div className="mt-1 p-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white">
                <MathRenderer content={newQuestionText} />
              </div>
            )}
          </div>

          {/* Graph preview if attached */}
          {graphData?.imageDataUrl && (
            <div className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-between bg-slate-50 dark:bg-slate-850">
              <img src={graphData.imageDataUrl} alt="Qrafik" className="max-h-20 rounded" />
              <button
                type="button"
                onClick={() => setGraphData(null)}
                className="text-rose-600 hover:text-rose-800 text-xs font-bold cursor-pointer"
              >
                Sil
              </button>
            </div>
          )}

          {/* Graph Lab Modal */}
          {showGraphLab && (
            <GraphLaboratory
              initialData={graphData}
              onSaveToQuestion={(gData) => {
                setGraphData(gData);
                setShowGraphLab(false);
              }}
              onClose={() => setShowGraphLab(false)}
            />
          )}

          {/* Options A-E */}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Cavab Variantları:</label>
            <div className="flex flex-col gap-1.5">
              {newOptions.map((opt) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCorrectAnswer(opt.id);
                      setNewOptions(newOptions.map(o => ({ ...o, is_correct: o.id === opt.id })));
                    }}
                    className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center shrink-0 cursor-pointer ${newCorrectAnswer === opt.id ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    {opt.id}
                  </button>
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) => {
                      const updated = newOptions.map(o => o.id === opt.id ? { ...o, text: e.target.value } : o);
                      setNewOptions(updated);
                    }}
                    placeholder={`${opt.id} variantı...`}
                    className="flex-1 px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  {newCorrectAnswer === opt.id && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Düzgün</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Explanation */}
          <div>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Sualın İzahı:</label>
            <textarea
              rows={1}
              value={newExplanation}
              onChange={(e) => setNewExplanation(e.target.value)}
              placeholder="Düzgün cavabın həll qaydası..."
              className="w-full px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg min-h-[36px] text-slate-900 dark:text-white"
            />
          </div>

          {/* Siyahıya əlavə et düyməsi (Section IX Step 2) */}
          <button
            type="button"
            onClick={handleAddQuestionToBank}
            className="atroq-btn-primary w-full py-2.5 text-xs"
          >
            <Plus className="w-4 h-4" />
            Siyahıya Əlavə Et
          </button>
        </div>

        {/* RIGHT COLUMN: Question Bank List (Section IX) */}
        <div className="lg:col-span-7 atroq-card p-5 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                Sual Bankı Siyahısı (<span className="text-cyan-600 dark:text-cyan-400">{filteredQuestions.length}</span> sual)
              </h3>
              <p className="text-[11px] text-slate-400">İmtahana əlavə etmək üçün istədiyiniz sualları seçin</p>
            </div>

            <button
              onClick={handleSelectAll}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              {selectedIds.length === filteredQuestions.length ? 'Seçimi ləğv et' : 'Hamısını seç'}
            </button>
          </div>

          {/* Search, Subject & Grade Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Bankda sual mətni axtar..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
              />
            </div>

            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-semibold text-slate-900 dark:text-white"
            >
              <option value="all">Bütün fənlər</option>
              {allSubjectsList.map((subName) => (
                <option key={subName} value={subName}>{subName}</option>
              ))}
            </select>

            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl font-semibold text-slate-900 dark:text-white"
            >
              <option value="all">Bütün siniflər</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(g => (
                <option key={g} value={String(g)}>{g}-ci sinif</option>
              ))}
            </select>
          </div>

          {/* Questions Stream */}
          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400">Suallar yüklənir...</div>
          ) : filteredQuestions.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">Bankda bu filtr üzrə sual tapılmadı.</div>
          ) : (
            <div className="flex flex-col gap-3 max-h-[580px] overflow-y-auto pr-1">
              {filteredQuestions.slice(0, visibleCount).map((q, idx) => {
                const isSelected = selectedIds.includes(q.id);
                return (
                  <div
                    key={q.id}
                    className={`p-3.5 rounded-xl border transition-[transform,background-color,border-color,box-shadow,color] text-xs ${isSelected
                        ? 'bg-indigo-50/30 border-indigo-300 shadow-2xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(q.id)}
                          className="mt-0.5 rounded text-indigo-600 focus:ring-0 w-4 h-4 cursor-pointer"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold text-slate-400">№{idx + 1}</span>
                            <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-slate-100 text-slate-700">
                              {q.subject}
                            </span>
                            {q.topic && (
                              <span className="text-[10px] text-slate-500 font-medium">
                                • {q.topic}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-800 leading-relaxed font-medium">
                            <MathRenderer content={q.question_text} />
                          </div>

                          {/* Options preview */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mt-2">
                            {q.options.map(opt => (
                              <div
                                key={opt.id}
                                className={`text-[11px] p-1 rounded border flex items-center gap-1.5 ${q.correct_answer === opt.id
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                  }`}
                              >
                                <span className="font-bold">{opt.id}:</span>
                                <span className="truncate"><MathRenderer content={opt.text} /></span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredQuestions.length > visibleCount && (
                <button
                  onClick={() => setVisibleCount((prev) => prev + 30)}
                  className="w-full py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs border border-sky-200 transition-colors cursor-pointer"
                >
                  Daha çox göstər ({filteredQuestions.length - visibleCount} sual qalıb)
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: "Testi formalaşdır və göndər" (Section IX) */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <h3 className="font-bold text-slate-900 text-base mb-1">
              Testi Formalaşdır və Göndər
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Seçilmiş <strong>{selectedIds.length}</strong> sualı hansı test proqramına yönləndirmək istəyirsiniz?
            </p>

            <div className="grid grid-cols-1 gap-3 mb-6">
              <button
                onClick={() => {
                  setShowSendModal(false);
                  onSendToTest('interactive', selectedIds);
                }}
                className="p-4 rounded-xl border-2 border-indigo-600 hover:bg-indigo-50 text-left transition-[transform,background-color,border-color,box-shadow,color] group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm text-indigo-950">İnteraktiv Testə Göndər</span>
                  <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                    Canlı Sınaq
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Şagirdlər üçün taymerli, avtomatik yadda saxlamalı və dərhal nəticə hesablamalı imtahan rejimi.
                </p>
              </button>

              <button
                onClick={() => {
                  setShowSendModal(false);
                  onSendToTest('answered', selectedIds);
                }}
                className="p-4 rounded-xl border-2 border-amber-500 hover:bg-amber-50 text-left transition-[transform,background-color,border-color,box-shadow,color] group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm text-amber-950">OMR Testə Göndər</span>
                  <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                    A4 & OMR Kartı
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Düzgün cavabların, həll izahlarının göstərildiyi və A4 çap/PDF formatına uyğun modul.
                </p>
              </button>
            </div>

            <button
              onClick={() => setShowSendModal(false)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
            >
              Bağla
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
