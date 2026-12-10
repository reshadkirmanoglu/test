import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { ShoppingBag, Edit3, Trash2, Globe, EyeOff, Plus, CheckCircle2 } from 'lucide-react';

interface AdminStoreManagerProps {
  onCreateTest: (mode: 'create_test' | 'omr_test' | 'ai_test') => void;
  onEditTest: (testId: string) => void;
}

export const AdminStoreManager: React.FC<AdminStoreManagerProps> = ({
  onCreateTest,
  onEditTest,
}) => {
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadTests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/store/admin-tests', { headers: api.getAuthHeaders() as HeadersInit });
      if (res.ok) setTests(await res.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTests();
  }, []);

  const updateTest = async (id: string, patch: Record<string, any>) => {
    const res = await fetch(`/api/store/tests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(api.getAuthHeaders() as Record<string, string>) },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setMsg('Dəyişiklik yadda saxlanıldı.');
      loadTests();
    }
  };

  const deleteTest = async (id: string) => {
    if (!window.confirm('Bu testi silmək istədiyinizə əminsiniz?')) return;
    const res = await fetch(`/api/tests/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setMsg('Test silindi.');
      loadTests();
    }
  };

  return (
    <div className="p-3 sm:p-5 w-full flex flex-col gap-4">
      <div className="atroq-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0877BD] to-[#0A59F7] text-white flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              Test Mağazasının İdarə Edilməsi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hazırladığınız testləri mağazada yayımlayın, qiymət təyin edin və ya satışdan çıxarın
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCreateTest('create_test')}
            className="px-3 py-1.5 rounded-xl bg-[#0877BD] hover:bg-[#073B70] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>İnteraktiv Test</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateTest('omr_test')}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>OMR Test</span>
          </button>
          <button
            type="button"
            onClick={() => onCreateTest('ai_test')}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>AI Test</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      <div className="atroq-card p-4 flex flex-col gap-3">
        <h3 className="text-sm font-black text-slate-900 dark:text-white">
          Hazırladığım testlər ({tests.length})
        </h3>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400">Yüklənir...</div>
        ) : tests.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Hələ Admin tərəfindən test hazırlanmayıb. Yuxarıdakı düymələrlə yeni test yarada bilərsiniz.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {tests.map((t) => {
              const isPublished = t.status === 'published';
              const isPaid = Boolean(t.is_paid);
              return (
                <div
                  key={t.id}
                  className="p-3 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                        {t.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPublished
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {isPublished ? 'Mağazada yayımlanıb' : 'Qaralama / Satışda deyil'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.subject || 'Fənn yoxdur'} • {t.grade_group || 'Sinif yoxdur'} • {t.exam_model || 'Standart'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Pulsuz / Ödənişli */}
                    <select
                      value={isPaid ? 'paid' : 'free'}
                      onChange={(e) => updateTest(t.id, { is_paid: e.target.value === 'paid' })}
                      className="h-8 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                    >
                      <option value="free">Pulsuz</option>
                      <option value="paid">Ödənişli</option>
                    </select>

                    {/* Qiymət */}
                    {isPaid && (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          defaultValue={Number(t.price) || 5}
                          onBlur={(e) => updateTest(t.id, { price: Number(e.target.value) || 5 })}
                          className="w-16 h-8 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-center"
                          title="Qiymət (AZN)"
                        />
                        <span className="text-xs font-bold text-slate-500">AZN</span>
                      </div>
                    )}

                    {/* Mağazada yayımla / Satışdan çıxar */}
                    <button
                      type="button"
                      onClick={() => updateTest(t.id, { status: isPublished ? 'draft' : 'published' })}
                      className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        isPublished
                          ? 'bg-amber-500 hover:bg-amber-600 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                      <span>{isPublished ? 'Satışdan çıxar' : 'Mağazada yayımla'}</span>
                    </button>

                    {/* Redaktə et */}
                    <button
                      type="button"
                      onClick={() => onEditTest(t.id)}
                      className="h-8 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                      title="Redaktə et"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Redaktə</span>
                    </button>

                    {/* Sil */}
                    <button
                      type="button"
                      onClick={() => deleteTest(t.id)}
                      className="h-8 px-2.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
