// src/pages/StatisticsPage.tsx
import React, { useState, useEffect } from 'react';
import { User, Test } from '../types';
import { api } from '../lib/api';
import { getPerformancePalette } from '../lib/semanticColors';
import {
  TrendingUp,
  Award,
  AlertTriangle,
  Users,
  CheckCircle,
  BarChart3,
  ArrowUpRight,
  HelpCircle
} from 'lucide-react';

interface StatisticsPageProps {
  user: User;
}

export const StatisticsPage: React.FC<StatisticsPageProps> = ({ user }) => {
  const [tests, setTests] = useState<Test[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadTests() {
      try {
        setLoading(true);
        const data = await api.getTests(user.id);
        setTests(data || []);
        if (data && data.length > 0) {
          setSelectedTestId(data[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadTests();
  }, [user.id]);

  useEffect(() => {
    if (!selectedTestId) return;
    async function loadAnalytics() {
      try {
        setLoading(true);
        const data = await api.getTestAnalytics(selectedTestId);
        setAnalytics(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, [selectedTestId]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
      {/* Header & Test Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">Statistika və Təhsil Analitikası</h1>
          <p className="text-xs text-slate-500">
            Sinif üzrə orta göstəricilər, ən çox səhv edilən suallar və sual üzrə mənimsəmə faizi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-600">İmtahan seçin:</label>
          <select
            value={selectedTestId}
            onChange={(e) => setSelectedTestId(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl font-bold text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {tests.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
        </div>
      </div>

      {loading || !analytics ? (
        <div className="p-12 text-center text-xs text-slate-400">Analitika məlumatları hesablanır...</div>
      ) : analytics.total_participants === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl">
          <p className="text-slate-600 font-bold text-sm mb-1">Bu test üçün hələ iştirakçı qeydə alınmayıb.</p>
          <p className="text-slate-400 text-xs">Şagirdlər imtahanı tamamladıqdan sonra bütün qrafik və göstəricilər burada formalaşacaq.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Key Metrics Cards (Section XII) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-gradient-to-br from-blue-50/90 via-white to-indigo-50/60 dark:from-blue-950/40 dark:via-slate-900 dark:to-indigo-950/30 border border-blue-200/80 dark:border-blue-800/60 rounded-2xl shadow-xs">
              <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">İştirakçı Sayı</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block tabular-nums">{analytics.total_participants} nəfər</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">İmtahanı tamamlayanlar</span>
            </div>

            {(() => {
              const avgPal = getPerformancePalette(Number(analytics.avg_percentage || 0));
              return (
                <div className={`p-5 border rounded-2xl shadow-xs ${avgPal.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${avgPal.text}`}>Sinif üzrə Orta Nəticə</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${avgPal.badge}`}>{avgPal.label}</span>
                  </div>
                  <span className={`text-2xl font-black mt-1 block tabular-nums ${avgPal.text}`}>{analytics.avg_score} bal</span>
                  <span className={`text-[11px] font-semibold mt-0.5 block tabular-nums ${avgPal.text}`}>Orta faiz: {analytics.avg_percentage}%</span>
                </div>
              );
            })()}

            <div className="p-5 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 dark:from-emerald-950/45 dark:via-slate-900 dark:to-teal-950/30 border border-emerald-200/80 dark:border-emerald-800/60 rounded-2xl shadow-xs">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">Ən Yüksək Nəticə</span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block tabular-nums">{analytics.max_score} bal</span>
              <span className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 font-semibold mt-0.5 block">Maksimum toplanan</span>
            </div>

            <div className="p-5 bg-gradient-to-br from-rose-50/90 via-white to-red-50/60 dark:from-rose-950/45 dark:via-slate-900 dark:to-red-950/30 border border-rose-200/80 dark:border-rose-800/60 rounded-2xl shadow-xs">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider block">Ən Aşağı Nəticə</span>
              <span className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 block tabular-nums">{analytics.min_score} bal</span>
              <span className="text-[11px] text-rose-700/80 dark:text-rose-300/80 font-semibold mt-0.5 block">Minimum toplanan</span>
            </div>
          </div>

          {/* Score Distribution Bars & Most Missed Questions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Score Distribution Histogram */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                  <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Bal Paylanması Histogramı</h3>
                </div>

                <div className="flex flex-col gap-3">
                  {Object.entries(analytics.score_distribution).map(([bracket, count]: [string, any]) => {
                    const pct = analytics.total_participants > 0 ? (count / analytics.total_participants) * 100 : 0;
                    const nums = bracket.match(/\d+/g)?.map(Number) || [0];
                    const bracketMid = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0];
                    const barPal = getPerformancePalette(bracketMid);
                    return (
                      <div key={bracket} className="text-xs">
                        <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-200 mb-1">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: barPal.hex }} />
                            {bracket}% bal aralığı
                          </span>
                          <span className={`font-bold tabular-nums ${barPal.text}`}>{count} şagird ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barPal.bar}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                Yaşıl: 75%+ (Yüksək) · Narıncı: 50–74% (Orta) · Qırmızı: &lt;50% (Zəif)
              </div>
            </div>

            {/* Right: Most Failed Questions (Section XII) */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                  <AlertTriangle className="w-5 h-5 text-rose-500" />
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Ən Çox Səhv Edilən Suallar</h3>
                </div>

                <div className="flex flex-col gap-2.5">
                  {analytics.most_failed_questions.map((q: any) => {
                    const qPal = getPerformancePalette(Number(q.accuracy_percentage || 0));
                    return (
                      <div
                        key={q.question_id}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs ${qPal.card}`}
                      >
                        <div className="truncate pr-2">
                          <span className="font-bold text-slate-900 dark:text-white block">Sual №{q.order_index}</span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">{q.text_preview}</span>
                        </div>

                        <div className="text-right shrink-0">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-black border tabular-nums ${qPal.badge}`}>
                            {q.accuracy_percentage}% düzgün
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">{q.correct_count} / {q.total_attempts} nəfər</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                Tövsiyə: Aşağı mənimsəmə faizi olan mövzular üzrə təkrar dərs təşkil edin.
              </div>
            </div>
          </div>

          {/* Question by Question Accuracy Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
            <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-4">
              Bütün Suallar Üzrə Düzgün Cavablandırma Göstəricisi:
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {analytics.question_accuracy.map((q: any) => {
                const qPal = getPerformancePalette(Number(q.accuracy_percentage || 0));
                return (
                  <div
                    key={q.question_id}
                    className={`p-3 rounded-xl border text-center ${qPal.card}`}
                  >
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-0.5">Sual {q.order_index}</span>
                    <strong className={`text-base font-black tabular-nums ${qPal.text}`}>
                      {q.accuracy_percentage}%
                    </strong>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">{q.correct_count} düzgün</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
