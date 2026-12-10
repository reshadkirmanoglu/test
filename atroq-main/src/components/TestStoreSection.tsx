import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  CheckCircle2,
  Lock,
  Play,
  Tag,
  Search,
  Sparkles,
  BookOpen,
  GraduationCap,
  Trophy,
  Layers,
  Clock,
  FileText,
  ScanLine,
  Award,
} from 'lucide-react';
import { TestCardThumbnail } from './ui/TestCardThumbnail';

const STORE_CATEGORIES = [
  { id: 'Hamısı', desc: 'Mağazada yayımlanmış bütün rəsmi pulsuz və ödənişli testlər', icon: Sparkles, color: 'from-[#0877BD] to-[#0A59F7]' },
  { id: 'Fənlər', desc: 'İstənilən məktəb fənni üzrə hazırlanmış testlərin ümumi siyahısı', icon: BookOpen, color: 'from-sky-500 to-cyan-600' },
  { id: 'Buraxılış imtahanları', desc: '9 və 11-ci sinif buraxılış imtahanı formatında rəsmi sınaqlar', icon: GraduationCap, color: 'from-indigo-500 to-violet-600' },
  { id: 'Blok imtahanları', desc: 'I, II, III və IV ixtisas qrupları üzrə qəbul imtahanı testləri', icon: Layers, color: 'from-blue-600 to-indigo-700' },
  { id: 'RFO – Fənn olimpiadaları', desc: 'Respublika Fənn Olimpiadaları səviyyəsində seçmə tapşırıqlar', icon: Trophy, color: 'from-amber-500 to-orange-600' },
  { id: 'Mövzu testləri', desc: 'Ayrı-ayrı mövzular və bölmələr üzrə tədris qiymətləndirməsi', icon: FileText, color: 'from-teal-500 to-emerald-600' },
  { id: 'İnteraktiv testlər', desc: 'Onlayn rejimdə dərhal yoxlanılan interaktiv test tapşırıqları', icon: Play, color: 'from-cyan-500 to-blue-600' },
  { id: 'OMR testlər', desc: 'PDF sual kitabçası və 3 sütunlu A–E optik cavab kartı testləri', icon: ScanLine, color: 'from-emerald-500 to-green-600' },
  { id: 'AI testlər', desc: 'Süni intellekt dəstəyi ilə hazırlanmış izahlı test komplektləri', icon: Award, color: 'from-purple-500 to-fuchsia-600' },
  { id: 'Sınaq imtahanları', desc: 'Ümumi bilik səviyyəsini ölçən kompleks sınaq imtahanları', icon: ShoppingBag, color: 'from-rose-500 to-pink-600' },
];

interface TestStoreSectionProps {
  userId: string;
  userName: string;
  onOpenTest?: (testId: string) => void;
}

export const TestStoreSection: React.FC<TestStoreSectionProps> = ({
  userId,
  userName,
  onOpenTest,
}) => {
  const [tests, setTests] = useState<any[]>([]);
  const [purchasedIds, setPurchasedIds] = useState<Set<string>>(new Set());
  const [selectedCat, setSelectedCat] = useState<string>('Hamısı');
  const [selectedSubject, setSelectedSubject] = useState<string>('Hamısı');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [msg, setMsg] = useState<string>('');

  const loadStore = async () => {
    setLoading(true);
    try {
      const [tRes, pRes] = await Promise.all([
        fetch('/api/store/tests'),
        fetch(`/api/store/purchases?user_id=${encodeURIComponent(userId)}`),
      ]);
      if (tRes.ok) setTests(await tRes.json());
      if (pRes.ok) {
        const pur = await pRes.json();
        setPurchasedIds(new Set(pur.map((x: any) => x.test_id)));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStore();
  }, [userId]);

  const availableSubjects = useMemo(() => {
    const subs = Array.from(new Set(tests.map((t) => t.subject).filter(Boolean)));
    return ['Hamısı', ...subs];
  }, [tests]);

  const filteredTests = useMemo(() => {
    let list = tests;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          String(t.title || '').toLowerCase().includes(q) ||
          String(t.subject || '').toLowerCase().includes(q) ||
          String(t.grade_group || '').toLowerCase().includes(q)
      );
    }
    if (selectedCat === 'Fənlər') {
      if (selectedSubject !== 'Hamısı') {
        list = list.filter((t) => t.subject === selectedSubject);
      }
      return list;
    }
    if (selectedCat === 'Hamısı') return list;
    return list.filter((t) => {
      const model = String(t.exam_model || '').toLowerCase();
      const mode = String(t.test_mode || '').toLowerCase();
      const cat = selectedCat.toLowerCase();
      if (cat.includes('omr')) return mode === 'answered' || model.includes('omr');
      if (cat.includes('ai')) return Boolean(t.is_ai) || model.includes('ai');
      if (cat.includes('interaktiv')) return mode !== 'answered';
      return model.includes(cat.split(' ')[0]);
    });
  }, [tests, selectedCat, selectedSubject, searchQuery]);

  const handlePurchase = async (t: any) => {
    const res = await fetch('/api/store/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        test_id: t.id,
        user_id: userId,
        user_name: userName,
        amount: Number(t.price_azn ?? t.price) || 5,
      }),
    });
    if (res.ok) {
      setMsg(`"${t.title}" uğurla satın alındı!`);
      loadStore();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || 'Satınalma zamanı xəta baş verdi.');
    }
  };

  return (
    <div className="p-3 sm:p-6 w-full flex flex-col gap-5">
      {/* Modern Quiz Portal Hero */}
      <div className="atroq-card p-5 sm:p-6 bg-gradient-to-r from-[#0877BD]/10 via-sky-500/5 to-indigo-500/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0877BD] to-[#0A59F7] text-white flex items-center justify-center shrink-0 shadow-md">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#0877BD]/15 text-[#0877BD] dark:text-sky-300 text-[10px] font-black uppercase tracking-wider">
                QuizTech Portal
              </span>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {tests.length} rəsmi test
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">
              Test Store
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Buraxılış, Blok, RFO və fənn testlərini seçin, dərhal həll edin və ya əldə edin
            </p>
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Test adı, fənn və ya sinif axtar..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0877BD]"
          />
        </div>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
          {msg}
        </div>
      )}

      {/* Kateqoriya Qutuları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {STORE_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`atroq-card atroq-card-hover p-3.5 text-left flex flex-col gap-2 cursor-pointer transition-all ${
                isSelected
                  ? 'ring-2 ring-[#0877BD] bg-[#0877BD]/10 dark:bg-[#0877BD]/20'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${cat.color} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                  <Icon className="w-4 h-4" />
                </div>
                {isSelected && (
                  <span className="px-2 py-0.5 rounded-full bg-[#0877BD] text-white text-[9.5px] font-bold">
                    Seçili
                  </span>
                )}
              </div>
              <div>
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white block truncate">
                  {cat.id}
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                  {cat.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Fənlər Filtri */}
      {selectedCat === 'Fənlər' && availableSubjects.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {availableSubjects.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubject(sub)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                selectedSubject === sub
                  ? 'bg-[#0877BD] text-white border-[#0877BD]'
                  : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* Test Kartları */}
      {loading ? (
        <div className="atroq-card p-10 text-center text-xs text-slate-400">Yüklənir...</div>
      ) : filteredTests.length === 0 ? (
        <div className="atroq-card p-10 text-center text-xs text-slate-400">
          Bu kateqoriya üzrə hələ test yayımlanmayıb.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredTests.map((t) => {
            const isPaid = Boolean(t.is_paid);
            const isOwned = !isPaid || purchasedIds.has(t.id);
            const price = Number(t.price_azn ?? t.price) || 5;

            return (
              <div
                key={t.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#155EEF]/40 rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="flex flex-col gap-2.5">
                  <TestCardThumbnail
                    title={t.title}
                    subject={t.subject || 'Ümumi'}
                    grade={t.grade_group || 'Bütün siniflər'}
                    badge={isPaid ? `${price} AZN` : 'Pulsuz'}
                    badgeTone={isPaid ? (isOwned ? 'owned' : 'paid') : 'free'}
                  />

                  <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{t.exam_model || 'Standart'}</span>
                    <span className="flex items-center gap-1 shrink-0 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {t.duration_minutes || 45} dəq
                    </span>
                  </div>
                </div>

                {isOwned ? (
                  <button
                    type="button"
                    onClick={() => onOpenTest?.(t.id)}
                    className="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPaid ? 'Alınıb — Testi aç' : 'Pulsuz — Testi aç'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePurchase(t)}
                    className="w-full h-9 rounded-xl bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Testi satın al ({price} AZN)</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
