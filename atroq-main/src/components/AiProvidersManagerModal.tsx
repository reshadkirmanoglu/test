// src/components/AiProvidersManagerModal.tsx
// EDUNEX - Central Multi-Provider AI Management Modal
// Supports: OpenAI, Google Gemini, Anthropic Claude, DeepSeek
// Secure Backend Vault, Real Connection Testing, Latency & Cost Metrics

import React, { useState, useEffect } from 'react';
import {
  fetchAiProviders,
  testAiProvider,
  saveAiProviderKey,
  deleteAiProviderKey,
  setAiProviderDefaultModel,
  AiProviderInfo,
  AiTestKeyResult
} from '../lib/aiGatewayClient';
import {
  X,
  Key,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Zap,
  Trash2,
  Cpu,
  Clock,
  Sparkles
} from 'lucide-react';

interface AiProvidersManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProvidersUpdated?: () => void;
}

export const AiProvidersManagerModal: React.FC<AiProvidersManagerModalProps> = ({
  isOpen,
  onClose,
  onProvidersUpdated
}) => {
  const [providers, setProviders] = useState<AiProviderInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'openai' | 'gemini' | 'claude' | 'deepseek'>('gemini');

  // Per-provider input states
  const [inputKeys, setInputKeys] = useState<Record<string, string>>({});
  const [testResults, setTestResults] = useState<Record<string, AiTestKeyResult | null>>({});
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [savingProvider, setSavingProvider] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProviders = async () => {
    setLoading(true);
    const data = await fetchAiProviders();
    setProviders(data);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      loadProviders();
      setActionMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentProvider = providers.find(p => p.id === activeTab) || providers[0];

  const handleTestKey = async (providerId: string) => {
    setTestingProvider(providerId);
    setActionMessage(null);
    const customKey = inputKeys[providerId];
    const result = await testAiProvider(providerId, customKey);
    setTestResults(prev => ({ ...prev, [providerId]: result }));
    setTestingProvider(null);

    if (result.isReachable) {
      setActionMessage({
        type: 'success',
        text: `Bağlantı uğurludur! Aktiv model: ${result.activeModel || 'standart'} (${result.latencyMs} ms)`
      });
    } else {
      setActionMessage({
        type: 'error',
        text: result.error || 'Bağlantı xətası baş verdi.'
      });
    }
  };

  const handleSelectModel = async (providerId: string, modelName: string) => {
    const providerInfo = providers.find(p => p.id === providerId);
    if (!providerInfo?.isConfigured) return;
    setActionMessage(null);
    const res = await setAiProviderDefaultModel(providerId, modelName);
    if (res.success) {
      setActionMessage({ type: 'success', text: `Əsas model «${modelName}» olaraq seçildi.` });
      await loadProviders();
      if (onProvidersUpdated) onProvidersUpdated();
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Model seçilə bilmədi.' });
    }
  };

  const handleSaveKey = async (providerId: string) => {
    const key = inputKeys[providerId];
    if (!key || !key.trim()) {
      setActionMessage({ type: 'error', text: 'Zəhmət olmasa API açarını daxil edin.' });
      return;
    }

    setSavingProvider(providerId);
    setActionMessage(null);
    const result = await saveAiProviderKey(providerId, key.trim());
    setSavingProvider(null);

    if (result.success) {
      setActionMessage({ type: 'success', text: 'API açarı serverdə təhlükəsiz saxlanıldı!' });
      setInputKeys(prev => ({ ...prev, [providerId]: '' }));
      await loadProviders();
      if (onProvidersUpdated) onProvidersUpdated();
    } else {
      setActionMessage({ type: 'error', text: result.error || 'Açar yadda saxlanıla bilmədi.' });
    }
  };

  const handleDeleteKey = async (providerId: string) => {
    if (!window.confirm(`${providerId.toUpperCase()} API açarını silmək istədiyinizdən əminsiniz?`)) {
      return;
    }

    setActionMessage(null);
    const result = await deleteAiProviderKey(providerId);
    if (result.success) {
      setActionMessage({ type: 'success', text: 'API açarı uğurla silindi.' });
      setTestResults(prev => ({ ...prev, [providerId]: null }));
      await loadProviders();
      if (onProvidersUpdated) onProvidersUpdated();
    } else {
      setActionMessage({ type: 'error', text: result.error || 'Açar silinə bilmədi.' });
    }
  };

  const configuredCount = providers.filter(p => p.isConfigured).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-850">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Bilora AI Gateway — Mərkəzi Provayderlər
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  {configuredCount} / {providers.length || 4} Aktiv
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aparıcı süni intellekt modelləri, server-tərəfli açar idarəetməsi və avtomatik ehtiyat (failover) sistemi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Notifications */}
        {actionMessage && (
          <div
            className={`px-5 py-2.5 text-xs font-bold flex items-center gap-2 border-b ${
              actionMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
            }`}
          >
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
        )}

        {/* Provider Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-850 px-3 pt-2 gap-1.5 overflow-x-auto">
          {providers.map(p => {
            const isActive = activeTab === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActiveTab(p.id);
                  setActionMessage(null);
                }}
                className={`px-4 py-2 text-xs font-black rounded-t-xl transition-all cursor-pointer flex items-center gap-2 border-t border-x ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border-slate-200 dark:border-slate-800 -mb-px z-10 shadow-xs'
                    : 'bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <span>{p.name}</span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    p.isConfigured ? 'bg-emerald-500 shadow-xs shadow-emerald-500/50' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                  title={p.isConfigured ? 'Aktivdir' : 'Qoşulmayıb'}
                />
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
            <span className="text-xs font-bold">Provayder məlumatları yüklənir...</span>
          </div>
        ) : currentProvider ? (
          <div className="p-5 flex-1 overflow-y-auto space-y-4 text-xs">
            
            {/* Provider Overview Card */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    {currentProvider.name} ({currentProvider.company})
                  </h4>
                  {currentProvider.isConfigured ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Qoşulub
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200 text-slate-700 dark:bg-slate-750 dark:text-slate-400">
                      Qoşulmayıb
                    </span>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {currentProvider.description}
                </p>
              </div>

              <div className="shrink-0 flex sm:flex-col items-end gap-1">
                <a
                  href={currentProvider.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] flex items-center gap-1 transition-colors"
                >
                  <span>API Açarı Al</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Models & Pricing Badge Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">
                  Dəstəklənən Modellər
                </span>
                <div className="flex flex-wrap gap-1">
                  {currentProvider.availableModels.map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSelectModel(currentProvider.id, m)}
                      disabled={!currentProvider.isConfigured}
                      title={currentProvider.isConfigured ? `«${m}» modelini əsas et` : 'Model seçmək üçün əvvəlcə API açarını saxlayın'}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-colors ${
                        currentProvider.isConfigured ? 'cursor-pointer' : 'cursor-default'
                      } ${
                        m === currentProvider.defaultModel
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/60'
                      }`}
                    >
                      {m} {m === currentProvider.defaultModel && '(Əsas)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1.5">
                  Xərc və Cavab Müddəti
                </span>
                <div className="flex items-center gap-3">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Son Gecikmə:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-500" />
                      {currentProvider.metrics.latencyMs ? `${currentProvider.metrics.latencyMs} ms` : 'Yoxlanılmayıb'}
                    </span>
                  </div>
                  <div className="border-l border-slate-200 dark:border-slate-700 pl-3">
                    <span className="text-slate-400 text-[10px] block">Ümumi Sərfiyyat:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      ${currentProvider.metrics.totalCostUsd.toFixed(4)} USD
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* API Key Management Box */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{currentProvider.name} API Açarı:</span>
                </label>
                {currentProvider.isConfigured && currentProvider.maskedKey && (
                  <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    Aktiv: {currentProvider.maskedKey}
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="password"
                  value={inputKeys[currentProvider.id] || ''}
                  onChange={(e) => setInputKeys({ ...inputKeys, [currentProvider.id]: e.target.value })}
                  placeholder={
                    currentProvider.isConfigured
                      ? 'Yeni açar daxil etmək istəyirsinizsə yazın...'
                      : `${currentProvider.name} API açarını bura daxil edin...`
                  }
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600"
                />

                <button
                  type="button"
                  onClick={() => handleSaveKey(currentProvider.id)}
                  disabled={savingProvider === currentProvider.id || !inputKeys[currentProvider.id]}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                >
                  {savingProvider === currentProvider.id ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>Yadda Saxla</span>
                </button>
              </div>

              {/* Action Buttons: Test Connection & Delete Key */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleTestKey(currentProvider.id)}
                  disabled={testingProvider === currentProvider.id || (!currentProvider.isConfigured && !inputKeys[currentProvider.id])}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 disabled:opacity-40 text-slate-700 dark:text-slate-200 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {testingProvider === currentProvider.id ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                      <span>Bağlantı yoxlanılır...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>Bağlantını Yoxla (Test)</span>
                    </>
                  )}
                </button>

                {currentProvider.isConfigured && (
                  <button
                    type="button"
                    onClick={() => handleDeleteKey(currentProvider.id)}
                    className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Açarı Sil</span>
                  </button>
                )}
              </div>
            </div>

            {/* Test Result Feedback Box */}
            {testResults[currentProvider.id] && (
              <div
                className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                  testResults[currentProvider.id]?.isReachable
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                }`}
              >
                {testResults[currentProvider.id]?.isReachable ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-black">
                    {testResults[currentProvider.id]?.isReachable
                      ? `Bağlantı uğurludur (${testResults[currentProvider.id]?.latencyMs} ms)`
                      : 'Bağlantı xətası'}
                  </div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    {testResults[currentProvider.id]?.isReachable
                      ? `Model «${testResults[currentProvider.id]?.activeModel}» sorğu qəbul etməyə tam hazırdır.`
                      : testResults[currentProvider.id]?.error}
                  </div>
                </div>
              </div>
            )}

            {/* Security Guarantee Note */}
            <div className="p-3 bg-slate-50 dark:bg-slate-850/80 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                <strong>Təhlükəsizlik Zəmanəti:</strong> API açarları heç vaxt brauzerə və ya istifadəçi koduna göndərilmir. Açarlar yalnız EDUNEX serverinin daxili SQLite KeyVault-da qorunur və sorğular server üzərindən icra edilir.
              </span>
            </div>

          </div>
        ) : null}

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span>Avtomatik ehtiyat: Əgər əsas provayderdə xəta baş verərsə, sistem digər aktiv provayderlərə keçir.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-xl font-bold transition-colors cursor-pointer text-xs"
          >
            Bağla
          </button>
        </div>

      </div>
    </div>
  );
};
