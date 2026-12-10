import React, { useState, useEffect, useMemo } from 'react';
import { Award, CheckCircle2, Clock, Play, Plus, ShieldCheck, Trash2, Trophy } from 'lucide-react';

export const RFO_SUBJECTS = [
  'Riyaziyyat',
  'Fizika',
  'Kimya',
  'Biologiya',
  'İnformatika',
  'Azərbaycan dili və ədəbiyyatı',
  'Tarix',
  'Coğrafiya',
] as const;

export interface RfoTest {
  id: string;
  title: string;
  subject: string;
  grade: string;
  stage: string;
  question_count: number;
  duration_minutes: number;
  open_at?: string | null;
  close_at?: string | null;
  is_active: number;
  is_approved: number;
  created_at: string;
}

export interface RfoResult {
  id: string;
  rfo_test_id: string;
  student_id: string;
  student_name: string;
  subject: string;
  grade: string;
  score: number;
  correct_count: number;
  wrong_count: number;
  total_questions: number;
  percentage: number;
  submitted_at: string;
}

interface RfoOlympiadSectionProps {
  role: 'student' | 'admin';
  userId: string;
  userName: string;
  userGrade?: string;
}

export const RfoOlympiadSection: React.FC<RfoOlympiadSectionProps> = ({
  role,
  userId,
  userName,
  userGrade,
}) => {
  const [tests, setTests] = useState<RfoTest[]>([]);
  const [results, setResults] = useState<RfoResult[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [msg, setMsg] = useState<string>('');

  // Admin create form
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>(RFO_SUBJECTS[0]);
  const [grade, setGrade] = useState<string>('9-cu sinif');
  const [stage, setStage] = useState<string>('Rayon/Şəhər mərhələsi');
  const [questionCount, setQuestionCount] = useState<number>(25);
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [openAt, setOpenAt] = useState<string>('');
  const [closeAt, setCloseAt] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, rRes] = await Promise.all([
        fetch(`/api/rfo/tests?role=${role}`),
        fetch(role === 'student' ? `/api/rfo/results?student_id=${encodeURIComponent(userId)}` : '/api/rfo/results'),
      ]);
      if (tRes.ok) setTests(await tRes.json());
      if (rRes.ok) setResults(await rRes.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [role, userId]);

  const filteredTests = useMemo(() => {
    return tests.filter((t) => selectedSubject === 'all' || t.subject === selectedSubject);
  }, [tests, selectedSubject]);

  const handleCreateRfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch('/api/rfo/tests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        subject,
        grade,
        stage,
        question_count: questionCount,
        duration_minutes: durationMinutes,
        open_at: openAt || null,
        close_at: closeAt || null,
        is_active: 1,
        is_approved: 0,
        created_by: userId,
      }),
    });
    if (res.ok) {
      setTitle('');
      setMsg('RFO testi yaradıldı. Yayımlamaq üçün "Təsdiqlə" düyməsini sıxın.');
      loadData();
    }
  };

  const handleToggleApprove = async (t: RfoTest) => {
    await fetch(`/api/rfo/tests/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_approved: t.is_approved ? 0 : 1 }),
    });
    loadData();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/rfo/tests/${id}`, { method: 'DELETE' });
    loadData();
  };

  const handleParticipate = async (t: RfoTest) => {
    const already = results.some((r) => r.rfo_test_id === t.id);
    if (already) {
      setMsg('Bu RFO testində artıq iştirak etmisiniz.');
      return;
    }
    const res = await fetch('/api/rfo/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rfo_test_id: t.id,
        student_id: userId,
        student_name: userName,
        subject: t.subject,
        grade: t.grade,
        score: 0,
        correct_count: 0,
        wrong_count: 0,
        total_questions: t.question_count,
        percentage: 0,
      }),
    });
    if (res.ok) {
      setMsg(`"${t.title}" RFO olimpiadasında iştirakınız qeydə alındı.`);
      loadData();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || 'İştirak zamanı xəta baş verdi.');
    }
  };

  return (
    <div className="p-3 sm:p-5 w-full flex flex-col gap-4">
      <div className="atroq-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0877BD] to-[#0A59F7] text-white flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              RFO – Fənn Olimpiadaları
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {role === 'admin'
                ? 'RFO testlərinin yaradılması, təsdiqlənməsi və nəticələrin idarə edilməsi'
                : 'Respublika Fənn Olimpiadaları üzrə aktiv imtahanlar və nəticələriniz'}
            </p>
          </div>
        </div>
      </div>

      {msg && (
        <div className="px-3.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs font-semibold text-sky-800 dark:text-sky-200">
          {msg}
        </div>
      )}

      {/* 8 RFO Fənni */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedSubject('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
            selectedSubject === 'all'
              ? 'bg-[#0877BD] text-white border-[#0877BD]'
              : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          Bütün fənlər
        </button>
        {RFO_SUBJECTS.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSelectedSubject(sub)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
              selectedSubject === sub
                ? 'bg-[#0877BD] text-white border-[#0877BD]'
                : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {sub}
          </button>
        ))}
      </div>

      {/* Admin: Yeni RFO Testi Yarat */}
      {role === 'admin' && (
        <form onSubmit={handleCreateRfo} className="atroq-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="RFO Testinin adı..."
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            required
          />
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            {RFO_SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            {['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'].map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input
            type="text"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            placeholder="Olimpiada mərhələsi"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          />
          <input
            type="number"
            min={1}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value) || 25)}
            placeholder="Sual sayı"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          />
          <input
            type="number"
            min={5}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 90)}
            placeholder="Müddət (dəq)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          />
          <input
            type="datetime-local"
            value={openAt}
            onChange={(e) => setOpenAt(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            title="Açılma tarixi"
          />
          <div className="flex gap-2">
            <input
              type="datetime-local"
              value={closeAt}
              onChange={(e) => setCloseAt(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
              title="Bağlanma tarixi"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0877BD] hover:bg-[#073B70] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yarat</span>
            </button>
          </div>
        </form>
      )}

      {/* RFO Test Kartları */}
      {loading ? (
        <div className="atroq-card p-8 text-center text-xs text-slate-400">Yüklənir...</div>
      ) : filteredTests.length === 0 ? (
        <div className="atroq-card p-8 text-center text-xs text-slate-400">
          Bu fənn üzrə aktiv RFO olimpiada testi tapılmadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredTests.map((t) => {
            const now = Date.now();
            const notOpened = t.open_at ? new Date(t.open_at).getTime() > now : false;
            const expired = t.close_at ? new Date(t.close_at).getTime() < now : false;
            const alreadyDone = results.some((r) => r.rfo_test_id === t.id);
            const gradeMismatch = role === 'student' && userGrade && t.grade && userGrade !== t.grade;
            const canParticipate = !notOpened && !expired && !alreadyDone && !gradeMismatch;

            return (
              <div key={t.id} className="atroq-card p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-[#0877BD]/12 text-[#0877BD] dark:text-sky-300 text-[10.5px] font-bold">
                    {t.subject}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10.5px] font-semibold">
                    {t.grade}
                  </span>
                </div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">{t.title}</h3>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Mərhələ: <span className="text-slate-700 dark:text-slate-200 font-semibold">{t.stage}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                  <span>{t.question_count} sual</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {t.duration_minutes} dəq</span>
                </div>

                {role === 'admin' ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => handleToggleApprove(t)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        t.is_approved
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{t.is_approved ? 'Yayımlanıb' : 'Təsdiqlə & Yayımla'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id)}
                      className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canParticipate}
                    onClick={() => handleParticipate(t)}
                    className={`mt-1 w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      canParticipate
                        ? 'bg-[#0877BD] hover:bg-[#073B70] text-white cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {alreadyDone ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>İştirak edilib</span>
                      </>
                    ) : notOpened ? (
                      <span>Vaxtı çatmayıb</span>
                    ) : expired ? (
                      <span>Müddəti bitib</span>
                    ) : gradeMismatch ? (
                      <span>Yalnız {t.grade} üçün</span>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>İştirak et</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* RFO Nəticələri */}
      {results.length > 0 && (
        <div className="atroq-card p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
            <Award className="w-4 h-4 text-amber-500" />
            <span>{role === 'admin' ? 'RFO İştirakçıları və Nəticələr' : 'Mənim RFO Nəticələrim'}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  {role === 'admin' && <th className="py-2 pr-3">Şagird</th>}
                  <th className="py-2 pr-3">Fənn</th>
                  <th className="py-2 pr-3">Sinif</th>
                  <th className="py-2 pr-3">Düzgün / Səhv</th>
                  <th className="py-2 pr-3">Bal</th>
                  <th className="py-2">Faiz</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 dark:border-white/5">
                    {role === 'admin' && <td className="py-2 pr-3 font-semibold">{r.student_name}</td>}
                    <td className="py-2 pr-3">{r.subject}</td>
                    <td className="py-2 pr-3">{r.grade}</td>
                    <td className="py-2 pr-3">{r.correct_count} / {r.wrong_count}</td>
                    <td className="py-2 pr-3 font-bold text-[#0877BD]">{r.score}</td>
                    <td className="py-2 font-bold">{r.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
