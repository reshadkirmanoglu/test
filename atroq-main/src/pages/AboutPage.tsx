import React, { useState, useMemo } from 'react';
import {
  Search,
  Home,
  BookOpen,
  UserCheck,
  X,
  Info,
  CheckCircle2,
  Sparkles,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { ABOUT_GUIDE_TOPICS, GuideTopic } from '../data/aboutGuideData';

interface AboutPageProps {
  onBack?: () => void;
  onGoHome?: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onGoHome }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(ABOUT_GUIDE_TOPICS[0]?.id || 'about-atroq');

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ABOUT_GUIDE_TOPICS;
    return ABOUT_GUIDE_TOPICS.filter((topic) => {
      const haystack = [
        topic.title,
        topic.summary,
        topic.purpose,
        topic.startGuide,
        ...topic.steps,
        ...topic.buttonsInfo,
        topic.savingInfo,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery]);

  const activeTopic: GuideTopic | undefined = useMemo(() => {
    return filteredTopics.find((t) => t.id === selectedTopicId) || filteredTopics[0];
  }, [filteredTopics, selectedTopicId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 space-y-6">
      {/* Top Hero Banner */}
      <div className="atroq-card p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ATROQ EDUCATION • BƏLƏDÇİ MƏRKƏZİ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Platforma Haqqında və İstifadəçi Təlimatı
            </h1>
            <p className="text-sm opacity-75 max-w-2xl">
              Bütün modullar üzrə addım-addım təlimatlar, qısa izahlar və sürətli axtarış.
            </p>
          </div>
          {onGoHome && (
            <button
              onClick={onGoHome}
              className="self-start md:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
            >
              <Home className="w-4 h-4" />
              <span>Əsas Panel</span>
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="mt-5 relative max-w-xl">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Mövzu və ya açar söz axtar (məs. OMR, AI, şagird, Excel)..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300/60 dark:border-white/10 bg-white/60 dark:bg-slate-900/60 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2-Column Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation List */}
        <div className="lg:col-span-4 atroq-card p-3 space-y-1 max-h-[65vh] overflow-y-auto">
          <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider opacity-60 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Bölmələr ({filteredTopics.length})</span>
          </div>
          {filteredTopics.length === 0 ? (
            <div className="p-4 text-sm opacity-70 text-center">Axtarışa uyğun bölmə tapılmadı.</div>
          ) : (
            filteredTopics.map((topic, index) => {
              const isSelected = activeTopic?.id === topic.id;
              return (
                <button
                  key={topic.id}
                  onClick={() => setSelectedTopicId(topic.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'hover:bg-blue-500/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="truncate">
                    {index + 1}. {topic.title}
                  </span>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'opacity-100' : 'opacity-40'}`} />
                </button>
              );
            })
          )}
        </div>

        {/* Right Reading Pane */}
        <div className="lg:col-span-8">
          {activeTopic ? (
            <div className="atroq-card p-6 sm:p-7 space-y-6">
              <div className="border-b border-slate-200/50 dark:border-white/10 pb-4">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-500 uppercase tracking-wider">
                  <Info className="w-4 h-4" />
                  <span>Seçilmiş Bölmə</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold mt-1">{activeTopic.title}</h2>
                <p className="text-sm opacity-80 mt-1.5">{activeTopic.summary}</p>
              </div>

              {/* Bento Info Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-blue-600 dark:text-blue-400">
                    <BookOpen className="w-4 h-4" />
                    <span>Modulun təyinatı</span>
                  </div>
                  <p className="text-sm opacity-85 leading-relaxed">{activeTopic.purpose}</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    <UserCheck className="w-4 h-4" />
                    <span>İşə başlama qaydası</span>
                  </div>
                  <p className="text-sm opacity-85 leading-relaxed">{activeTopic.startGuide}</p>
                </div>
              </div>

              {/* Step-by-Step Guide */}
              {activeTopic.steps.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider opacity-75">
                    Addım-addım istifadə təlimatı
                  </h3>
                  <div className="space-y-2">
                    {activeTopic.steps.map((step, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 p-3 rounded-xl bg-slate-100/70 dark:bg-white/5"
                      >
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <p className="text-sm opacity-90">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Saving / Extra Info */}
              {activeTopic.savingInfo && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-amber-600 dark:text-amber-400">Yadda saxlama və qeyd</strong>
                    <span className="opacity-85">{activeTopic.savingInfo}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="atroq-card p-8 text-center opacity-70 text-sm">
              Oxumaq üçün soldan bir bölmə seçin.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
