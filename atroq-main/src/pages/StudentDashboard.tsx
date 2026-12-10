// src/pages/StudentDashboard.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { User, TestSession } from '../types';
import { api } from '../lib/api';
import { getUserAvatar } from '../lib/avatarUtils';
import { TestCardThumbnail } from '../components/ui/TestCardThumbnail';
import {
  Key,
  GraduationCap,
  Clock,
  ArrowRight,
  Sparkles,
  Lock,
  CreditCard,
  CheckCircle2,
  X,
  AlertCircle,
  BookOpen,
  Layers,
  ChevronRight,
  Play,
  BarChart3,
  Hand,
} from 'lucide-react';
import { formatDuration } from '../lib/export-utils';

interface StudentDashboardProps {
  user: User;
  initialTab?: string;
  onNavigate?: (tab: string) => void;
  onEnterTestCode: (code: string) => void;
  onTakeTest: (testId: string) => void;
}

type StudentViewTab =
  | 'student_home'
  | 'enter_test'
  | 'student_free_tests'
  | 'student_paid_tests'
  | 'student_purchased_tests'
  | 'results';

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  initialTab,
  onNavigate,
  onEnterTestCode,
  onTakeTest,
}) => {
  const mapTab = (t?: string): StudentViewTab => {
    if (
      t === 'student_home' ||
      t === 'student_free_tests' ||
      t === 'student_paid_tests' ||
      t === 'student_purchased_tests' ||
      t === 'results' ||
      t === 'enter_test'
    ) {
      return t;
    }
    return 'student_home';
  };

  const [activeTab, setActiveTab] = useState<StudentViewTab>(() => mapTab(initialTab));
  const [testPin, setTestPin] = useState<string>('');
  const [freeTests, setFreeTests] = useState<any[]>([]);
  const [paidTests, setPaidTests] = useState<any[]>([]);
  const [purchasedTests, setPurchasedTests] = useState<any[]>([]);
  const [myResults, setMyResults] = useState<TestSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Checkout Modal State
  const [checkoutTest, setCheckoutTest] = useState<any | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>('card');
  const [checkoutLoading, setCheckoutLoading] = useState<boolean>(false);
  const [checkoutResponse, setCheckoutResponse] = useState<any | null>(null);
  const [checkoutError, setCheckoutError] = useState<string>('');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(mapTab(initialTab));
    }
  }, [initialTab]);

  const switchTab = (tab: StudentViewTab) => {
    setActiveTab(tab);
    onNavigate?.(tab);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [catalog, resultsData] = await Promise.all([
        api.getStudentTestsCatalog(),
        api.getResults(),
      ]);
      setFreeTests(catalog.free_tests || []);
      setPaidTests(catalog.paid_tests || []);
      setPurchasedTests(catalog.purchased_tests || []);
      setMyResults(resultsData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user.id]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPin.trim()) return;
    onEnterTestCode(testPin.trim().toUpperCase());
  };

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutTest) return;
    try {
      setCheckoutLoading(true);
      setCheckoutError('');
      setCheckoutResponse(null);
      const res = await api.checkoutPaidTest(checkoutTest.id, paymentMethod);
      setCheckoutResponse(res);
      if (res.already_purchased || res.status === 'paid') {
        await loadData();
      }
    } catch (err: any) {
      setCheckoutError(err.message || 'Ödəniş sorğusu zamanı xəta baş verdi');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const avgScoreNum = useMemo(
    () =>
      myResults.length > 0
        ? Math.min(100, Math.max(0, myResults.reduce((acc, r) => acc + r.percentage, 0) / myResults.length))
        : 0,
    [myResults]
  );

  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - avgScoreNum / 100);
  const featuredFreeTest = freeTests[0];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full flex flex-col gap-6 select-none">
      {/* ================================================================== */}
      {/* TAB: ŞAGİRD ANA SƏHİFƏSİ (Lingora Bento Üslubunda)                 */}
      {/* ================================================================== */}
      {activeTab === 'student_home' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Sol sütun */}
          <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
            {/* Hero Banner */}
            <section className="rounded-[28px] p-6 sm:p-7 relative overflow-hidden bg-gradient-to-br from-[#CBE5FF] via-[#E1F0FF] to-[#F0F7FF] dark:from-[#152D54] dark:via-[#122444] dark:to-[#101C36] border border-[#BBD9FA]/80 dark:border-sky-400/20 shadow-[0_14px_34px_-14px_rgba(22,119,255,0.22)]">
              <div className="pointer-events-none absolute -right-10 -bottom-10 w-52 h-52 rounded-full bg-white/35 dark:bg-sky-400/10 blur-2xl" />

              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/75 dark:bg-white/10 text-[#1155B8] dark:text-sky-200 text-[11px] font-bold mb-3">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>ATROQ EDUNEX Şagird Portalı</span>
                  </span>

                  <div className="flex items-center gap-3.5">
                    <img
                      src={getUserAvatar(user)}
                      alt={user.full_name}
                      className="w-12 h-12 rounded-2xl object-cover border-2 border-white dark:border-slate-700 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white truncate">
                        {user.full_name}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5 max-w-xl leading-relaxed">
                        Şagird portalı · Nümunə testlər, imtahan kodu və şəxsi nəticələr
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => switchTab('student_free_tests')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#1677FF]/30 hover:-translate-y-0.5 transition-all cursor-pointer"
                    >
                      <span>Testə Başla</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="hidden sm:flex flex-col gap-2.5 shrink-0">
                  <div className="px-4 py-3 rounded-2xl bg-white/85 dark:bg-[#192D52]/90 border border-white/80 dark:border-white/10 shadow-sm flex items-center gap-3 min-w-[164px]">
                    <div className="w-9 h-9 rounded-xl bg-[#22B55A] text-white flex items-center justify-center shrink-0">
                      <Layers className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <span className="text-base font-black text-slate-900 dark:text-white block leading-none tabular-nums">
                        {freeTests.length}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 block mt-0.5">
                        Nümunə test
                      </span>
                    </div>
                  </div>

                  <div className="px-4 py-3 rounded-2xl bg-white/85 dark:bg-[#192D52]/90 border border-white/80 dark:border-white/10 shadow-sm flex items-center gap-3 min-w-[164px]">
                    <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center shrink-0">
                      <BarChart3 className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <span className="text-base font-black text-slate-900 dark:text-white block leading-none tabular-nums">
                        {myResults.length}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 block mt-0.5">
                        Nəticələrim
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Tövsiyə olunan test / Sürətli giriş */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Davam et
                </h2>
                <button
                  type="button"
                  onClick={() => switchTab('student_free_tests')}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer"
                >
                  <span>Hamısı</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {featuredFreeTest ? (
                <div className="rounded-[24px] p-4 sm:p-5 bg-[#E9F3FF] dark:bg-[#172847] border border-[#CFE3FC] dark:border-sky-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1A84FF] to-[#4DA3FF] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#1677FF]/25">
                      <Layers className="w-7 h-7" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {featuredFreeTest.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {featuredFreeTest.subject} • {featuredFreeTest.total_questions} sual • {featuredFreeTest.duration_minutes} dəq
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTakeTest(featuredFreeTest.share_code || featuredFreeTest.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-xs font-bold shadow-md shadow-[#1677FF]/25 cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Başla</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-[24px] p-5 bg-[#E9F3FF] dark:bg-[#172847] border border-[#CFE3FC] dark:border-sky-500/20 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      İmtahan Kodu ilə Daxil Ol
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Müəlliminizin göndərdiyi PIN kodu yazaraq dərhal imtahana başlayın.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('enter_test')}
                    className="px-5 py-2.5 rounded-full bg-[#1677FF] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Kod yaz
                  </button>
                </div>
              )}
            </section>

            {/* 4 Pastel Şagird Modulu (Öyrən deaktiv daxil olmaqla) */}
            <section className="flex flex-col gap-3">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white px-1">
                Bölmələr
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="rounded-[22px] p-4 border bg-[#FFF6E5] dark:bg-amber-500/10 border-[#FCE6BD] dark:border-amber-400/20 text-left flex items-center gap-3 opacity-70 cursor-not-allowed"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 text-[#F59E0B] dark:text-amber-300 flex items-center justify-center shrink-0">
                    <BookOpen className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-extrabold text-slate-900 dark:text-white block">
                      Öyrən
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
                      <Lock className="w-3 h-3" />
                      <span>Tezliklə</span>
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('student_free_tests')}
                  className="rounded-[22px] p-4 border bg-[#EBFBF0] dark:bg-emerald-500/12 border-[#D0F4DC] dark:border-emerald-400/20 text-left flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 text-[#22B55A] dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Layers className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[13px] font-extrabold text-slate-900 dark:text-white block truncate">
                        Nümunə testlər
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5">
                        {freeTests.length} pulsuz test
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('student_paid_tests')}
                  className="rounded-[22px] p-4 border bg-[#F2EEFF] dark:bg-violet-500/12 border-[#E3DBFF] dark:border-violet-400/20 text-left flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 text-[#7C5CFC] dark:text-violet-300 flex items-center justify-center shrink-0">
                      <Sparkles className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[13px] font-extrabold text-slate-900 dark:text-white block truncate">
                        Ödənişli testlər
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5">
                        {paidTests.length} test
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('enter_test')}
                  className="rounded-[22px] p-4 border bg-[#FFF0EC] dark:bg-rose-500/12 border-[#FFE0D7] dark:border-rose-400/20 text-left flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 text-[#F15B4C] dark:text-rose-300 flex items-center justify-center shrink-0">
                      <Key className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[13px] font-extrabold text-slate-900 dark:text-white block truncate">
                        Kod ilə Giriş
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mt-0.5">
                        PIN ilə başla
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </section>
          </div>

          {/* Sağ sütun */}
          <div className="lg:col-span-4 flex flex-col gap-5 min-w-0">
            <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Orta Müvəffəqiyyət
                </h3>
                <button
                  type="button"
                  onClick={() => switchTab('results')}
                  className="text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer"
                >
                  Nəticələr ›
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                    <circle
                      cx="44"
                      cy="44"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="8"
                      className="text-[#E7F2FF] dark:text-white/10"
                    />
                    <circle
                      cx="44"
                      cy="44"
                      r={ringRadius}
                      fill="none"
                      stroke="#1677FF"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute text-base font-black text-slate-900 dark:text-white tabular-nums">
                    {avgScoreNum.toFixed(1)}%
                  </span>
                </div>

                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {myResults.length} tamamlanmış test
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1">
                    {purchasedTests.length} alınmış test hesabınızda aktivdir.
                  </p>
                </div>
              </div>
            </section>

            <section className="atroq-card rounded-[26px] p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Son Nəticələrim
                </h3>
                <button
                  type="button"
                  onClick={() => switchTab('results')}
                  className="text-xs font-bold text-[#1677FF] dark:text-[#60A9FF] hover:underline cursor-pointer"
                >
                  Hamısı ›
                </button>
              </div>

              {myResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Hələ tamamlanmış nəticəniz yoxdur.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {myResults.slice(0, 4).map((r) => (
                    <div
                      key={r.id}
                      className="px-3 py-2.5 rounded-2xl bg-[#F6FAFF] dark:bg-white/[0.04] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                          {r.test_title || 'Sınaq'}
                        </span>
                        <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
                          {r.correct_count} düz • {r.incorrect_count} səhv
                        </span>
                      </div>
                      <span className="text-xs font-black text-[#1677FF] dark:text-[#60A9FF] shrink-0">
                        {r.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* DİGƏR TABLAR ÜÇÜN YIĞCAM BAŞLIQ VƏ KOD İLƏ GİRİŞ DÜYMƏSİ           */}
      {/* ================================================================== */}
      {activeTab !== 'student_home' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                {activeTab === 'student_free_tests'
                  ? 'Nümunə testlər'
                  : activeTab === 'student_paid_tests'
                    ? 'Ödənişli testlər'
                    : activeTab === 'student_purchased_tests'
                      ? 'Aldığım testlər'
                      : activeTab === 'enter_test'
                        ? 'İmtahan kodu ilə giriş'
                        : 'Test nəticələrim'}
              </h2>
              <span className="h-5 px-2 inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                {activeTab === 'student_free_tests'
                  ? freeTests.length
                  : activeTab === 'student_paid_tests'
                    ? paidTests.length
                    : activeTab === 'student_purchased_tests'
                      ? purchasedTests.length
                      : activeTab === 'results'
                        ? myResults.length
                        : 'PIN'}
              </span>
            </div>

            {activeTab !== 'enter_test' && (
              <button
                type="button"
                onClick={() => switchTab('enter_test')}
                className="h-8 px-3 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Kod ilə imtahana giriş</span>
              </button>
            )}
          </div>

          {/* TAB: Nümunə testlər (Pulsuz) */}
          {activeTab === 'student_free_tests' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                <div className="col-span-full py-10 text-center text-xs text-slate-400">Yüklənir...</div>
              ) : freeTests.length === 0 ? (
                <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                  Hazırda pulsuz nümunə test yoxdur.
                </div>
              ) : (
                freeTests.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#155EEF]/40 rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="flex flex-col gap-2.5">
                      <TestCardThumbnail
                        title={t.title}
                        subject={t.subject}
                        grade={t.grade_group || 'Ümumi'}
                        badge="Pulsuz"
                        badgeTone="free"
                      />

                      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">{t.exam_model || 'Sınaq testi'}</span>
                        <span className="shrink-0 tabular-nums">
                          {t.total_questions} sual · {t.duration_minutes} dəq
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTakeTest(t.share_code || t.id)}
                      className="w-full h-9 rounded-xl bg-[#155EEF] hover:bg-[#1249C4] text-white font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Testə başla</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: Ödənişli testlər (5 AZN) */}
          {activeTab === 'student_paid_tests' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paidTests.length === 0 ? (
                  <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                    Hazırda satışda ödənişli test yoxdur.
                  </div>
                ) : (
                  paidTests.map((t) => (
                    <div
                      key={t.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400/60 rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="flex flex-col gap-2.5">
                        <TestCardThumbnail
                          title={t.title}
                          subject={t.subject}
                          grade={t.grade_group || 'Ümumi'}
                          badge={t.is_purchased ? 'Alınıb' : '5 AZN'}
                          badgeTone={t.is_purchased ? 'owned' : 'paid'}
                        />

                        {t.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 px-0.5 break-words">
                            {t.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="truncate">{t.exam_model || 'Premium sınaq'}</span>
                          <span className="shrink-0 tabular-nums">
                            {t.total_questions} sual · {t.duration_minutes} dəq
                          </span>
                        </div>
                      </div>

                      {t.is_purchased ? (
                        <button
                          type="button"
                          onClick={() => onTakeTest(t.share_code || t.id)}
                          className="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Alınıb — Testə başla</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutTest(t);
                            setCheckoutResponse(null);
                            setCheckoutError('');
                          }}
                          className="w-full h-9 rounded-xl bg-[#155EEF] hover:bg-[#1249C4] text-white font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Testi al – 5 AZN</span>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: Aldığım testlər */}
          {activeTab === 'student_purchased_tests' && (
            <div className="atroq-card overflow-hidden">
              {purchasedTests.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  Hələ heç bir ödənişli test satın almamısınız.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-500/[0.06] dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Testin adı</th>
                        <th className="py-3 px-4">Fənn</th>
                        <th className="py-3 px-4">Sinif</th>
                        <th className="py-3 px-4">Alınma tarixi</th>
                        <th className="py-3 px-4">Məbləğ</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Əməliyyat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {purchasedTests.map((p) => (
                        <tr key={p.purchase_id}>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{p.test_title}</td>
                          <td className="py-3 px-4">{p.subject || '—'}</td>
                          <td className="py-3 px-4">{p.grade_group || '—'}</td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {p.purchased_at ? new Date(p.purchased_at).toLocaleDateString('az-AZ') : '—'}
                          </td>
                          <td className="py-3 px-4 font-bold text-amber-700 dark:text-amber-400">{p.amount_azn} AZN</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                              Ödənilib (Aktiv)
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => onTakeTest(p.share_code || p.test_id)}
                              className="px-3 py-1.5 rounded-full bg-[#1677FF] text-white font-bold text-xs cursor-pointer"
                            >
                              Testə başla
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB: Enter PIN */}
          {activeTab === 'enter_test' && (
            <div className="atroq-card p-6 sm:p-10 shadow-xs max-w-lg mx-auto w-full text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#E7F2FF] dark:bg-[#1A84FF]/20 text-[#1677FF] dark:text-[#60A9FF] flex items-center justify-center mx-auto mb-4">
                <Key className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white mb-1">
                İmtahan Kodu ilə Giriş
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                Müəlliminizin təqdim etdiyi unikal test kodunu (məsələn: <strong>EDX-DEMO-2026</strong>) daxil edin.
              </p>

              <form onSubmit={handlePinSubmit} className="flex flex-col gap-3">
                <input
                  type="text"
                  required
                  value={testPin}
                  onChange={(e) => setTestPin(e.target.value.toUpperCase())}
                  placeholder="EDX-XXXX-XXXX"
                  className="atroq-input text-center font-mono font-black text-base tracking-widest uppercase py-3"
                />

                <button type="submit" className="w-full py-3 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer">
                  <span>İmtahana Keç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* TAB: Results */}
          {activeTab === 'results' && (
            <div className="atroq-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-500/[0.06] dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">İmtahan</th>
                      <th className="py-3 px-4 text-center">Düzgün</th>
                      <th className="py-3 px-4 text-center">Səhv</th>
                      <th className="py-3 px-4 text-center">Toplanan Bal</th>
                      <th className="py-3 px-4 text-center">Müvəffəqiyyət</th>
                      <th className="py-3 px-4">Müddət</th>
                      <th className="py-3 px-4">Tarix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {myResults.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">Hələ tamamlanmış imtahan nəticəniz yoxdur.</td>
                      </tr>
                    ) : (
                      myResults.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-500/[0.04] transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{r.test_title || 'Sınaq'}</td>
                          <td className="py-3 px-4 text-center text-emerald-600 dark:text-emerald-400 font-bold">{r.correct_count}</td>
                          <td className="py-3 px-4 text-center text-rose-600 dark:text-rose-400 font-bold">{r.incorrect_count}</td>
                          <td className="py-3 px-4 text-center font-black text-slate-900 dark:text-white">{r.score}</td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                              {r.percentage}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px]">{formatDuration(r.duration_seconds)}</td>
                          <td className="py-3 px-4 text-slate-400 dark:text-slate-500 text-[11px]">
                            {r.completed_at ? new Date(r.completed_at).toLocaleDateString('az-AZ') : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Checkout Modal for Paid Test (5 AZN) */}
      {checkoutTest && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#141F36] border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-500" />
                <h3 className="font-black text-slate-900 dark:text-white text-base">Testin Alınması (Ödəniş)</h3>
              </div>
              <button onClick={() => setCheckoutTest(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-500/[0.06] dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Test:</span>
                <strong className="text-slate-900 dark:text-white">{checkoutTest.title}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Şagird:</span>
                <strong className="text-slate-800 dark:text-slate-200">{user.full_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">E-poçt / UTİS:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{user.utis_code || user.email}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                <span className="font-bold text-slate-700 dark:text-slate-200">Ödəniləcək məbləğ:</span>
                <strong className="text-base font-black text-amber-600 dark:text-amber-400">5 AZN</strong>
              </div>
            </div>

            <form onSubmit={handleConfirmCheckout} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Ödəniş üsulu</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="atroq-input text-xs"
                >
                  <option value="card">Bank Kartı (Visa / Mastercard)</option>
                  <option value="epoint">Epoint Onlayn Ödəniş</option>
                  <option value="kapital">Kapital Bank / Birbank</option>
                </select>
              </div>

              {checkoutError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {checkoutResponse && (
                <div className={`p-3 rounded-xl border text-xs flex flex-col gap-1.5 ${
                  checkoutResponse.status === 'paid'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-200'
                }`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>Əməliyyat ID:</span>
                    <span className="font-mono">{checkoutResponse.transaction_id}</span>
                  </div>
                  <p>{checkoutResponse.error || checkoutResponse.message}</p>
                  {checkoutResponse.required_env_vars && (
                    <p className="text-[10px] font-mono opacity-80">
                      Tələb olunan server açarları: {checkoutResponse.required_env_vars.join(', ')}
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={checkoutLoading}
                className="w-full py-2.5 rounded-full bg-[#1677FF] text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{checkoutLoading ? 'Yoxlanılır...' : 'Ödənişi təsdiqlə (5 AZN)'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
