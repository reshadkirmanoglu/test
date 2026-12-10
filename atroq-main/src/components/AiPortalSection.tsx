// src/components/AiPortalSection.tsx
import React, { useEffect, useState } from 'react';
import { BookOpen, Download, Film, Layers, Send, ShieldCheck, Sparkles, Trash2, Video } from 'lucide-react';

interface AiPortalSectionProps {
  role: 'teacher' | 'student' | 'admin';
  userId: string;
  userName: string;
}

type PortalTab = 'navigator' | 'studio' | 'video_studio' | 'library' | 'assignments' | 'multi_ai' | 'admin';

export const AiPortalSection: React.FC<AiPortalSectionProps> = ({ role, userId, userName }) => {
  const isTeacher = role === 'teacher' || role === 'admin';
  const [tab, setTab] = useState<PortalTab>('navigator');

  const [curriculum, setCurriculum] = useState<any[]>([]);
  const [selectedGrade, setSelectedGrade] = useState('I');
  const [lessons, setLessons] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [adminOverview, setAdminOverview] = useState<any>(null);
  const [providers, setProviders] = useState<any[]>([]);
  const [apiKeyInputs, setApiKeyInputs] = useState<Record<string, string>>({});
  const [pipelinePlan, setPipelinePlan] = useState<any>(null);

  // Studio form
  const [lessonForm, setLessonForm] = useState({ grade: 'I', subject: 'Riyaziyyat', unit: '', topic: '' });
  // Video studio form
  const [videoForm, setVideoForm] = useState({ title: '', grade: 'I', subject: 'Riyaziyyat', durationSeconds: 10 });
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [videoRenderError, setVideoRenderError] = useState('');
  // Assignment form
  const [assignForm, setAssignForm] = useState({ lessonId: '', grade: 'I', subject: 'Riyaziyyat', dueDate: '2026-12-20' });

  const loadAll = async () => {
    try {
      const [cRes, lRes, vRes, aRes, pRes, planRes] = await Promise.all([
        fetch('/api/ai-portal/curriculum').then((r) => r.json()),
        fetch('/api/ai-portal/lessons').then((r) => r.json()),
        fetch('/api/ai-portal/videos').then((r) => r.json()),
        fetch('/api/ai-portal/assignments').then((r) => r.json()),
        fetch('/api/multi-ai/providers').then((r) => r.json()),
        fetch('/api/multi-ai/pipeline/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: 'az-AZ', allowPaid: false }),
        }).then((r) => r.json()),
      ]);
      setCurriculum(cRes.grades || []);
      setLessons(Array.isArray(lRes) ? lRes : []);
      setVideos(Array.isArray(vRes) ? vRes : []);
      setAssignments(Array.isArray(aRes) ? aRes : []);
      setProviders(pRes.providers || []);
      setPipelinePlan(planRes);
      if (role === 'admin') {
        const ov = await fetch('/api/ai-portal/admin/overview').then((r) => r.json());
        setAdminOverview(ov);
      }
    } catch {
      // Ignore network errors
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleGenerateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonForm.topic.trim()) return;
    await fetch('/api/ai-portal/lessons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...lessonForm, teacherId: userId }),
    });
    setLessonForm((p) => ({ ...p, topic: '' }));
    loadAll();
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoForm.title.trim() || isRenderingVideo) return;
    setIsRenderingVideo(true);
    setVideoRenderError('');
    try {
      const r = await fetch('/api/ai-portal/videos/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...videoForm, createdBy: userId }),
      });
      const data = await r.json();
      if (!r.ok || data.error) {
        setVideoRenderError(data.error || 'Video hazırlanarkən xəta baş verdi');
      } else {
        setVideoForm((p) => ({ ...p, title: '' }));
        await loadAll();
        setTab('library');
      }
    } catch (err: any) {
      setVideoRenderError(err?.message || 'Şəbəkə xətası');
    } finally {
      setIsRenderingVideo(false);
    }
  };

  const handleDeleteVideo = async (id: string) => {
    await fetch(`/api/ai-portal/videos/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleAssignLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.lessonId) return;
    await fetch('/api/ai-portal/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...assignForm, teacherId: userId, teacherName: userName }),
    });
    loadAll();
  };

  const glassCard =
    'rounded-2xl bg-white/75 dark:bg-[#0F1B33]/75 backdrop-blur-md border border-slate-500/20 dark:border-slate-500/30 p-4';

  const currentGradeData = curriculum.find((g) => g.grade === selectedGrade);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'navigator', label: '1–4 Sinif Naviqatoru', icon: Layers },
          ...(isTeacher ? [{ id: 'studio', label: 'AI Dərs Studiyası', icon: Sparkles }] : []),
          ...(isTeacher ? [{ id: 'video_studio', label: 'AI Video Studiyası', icon: Film }] : []),
          { id: 'library', label: 'Video Kitabxanası', icon: Video },
          { id: 'assignments', label: 'Təqdim Edilən Dərslər', icon: BookOpen },
          ...(isTeacher ? [{ id: 'multi_ai', label: 'Multi-AI Engine', icon: ShieldCheck }] : []),
          ...(role === 'admin' ? [{ id: 'admin', label: 'Admin İdarəetmə', icon: ShieldCheck }] : []),
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as PortalTab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tab === t.id
                  ? 'bg-[#1677FF] text-white'
                  : 'bg-white/70 dark:bg-[#0F1B33]/70 text-slate-700 dark:text-slate-200 border border-slate-500/20'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. 1-4 Sinif Naviqatoru */}
      {tab === 'navigator' && (
        <div className={`${glassCard} space-y-3`}>
          <div className="flex items-center gap-2">
            {['I', 'II', 'III', 'IV'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  selectedGrade === g ? 'bg-[#1677FF] text-white' : 'bg-slate-500/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                {g} sinif
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(currentGradeData?.subjects || []).map((subj: any, idx: number) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-500/5 border border-slate-500/15 space-y-2">
                <div className="text-xs font-bold text-[#1677FF] dark:text-[#69B1FF]">{subj.subject}</div>
                {subj.units.map((u: any, ui: number) => (
                  <div key={ui} className="space-y-1">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{u.unit}</div>
                    <div className="flex flex-wrap gap-1">
                      {u.topics.map((tp: string, ti: number) => (
                        <button
                          key={ti}
                          type="button"
                          onClick={() => {
                            if (isTeacher) {
                              setLessonForm({ grade: selectedGrade, subject: subj.subject, unit: u.unit, topic: tp });
                              setTab('studio');
                            }
                          }}
                          className="px-2 py-0.5 rounded-md text-[11px] bg-white/80 dark:bg-slate-900/80 border border-slate-500/20 text-slate-700 dark:text-slate-200 hover:border-[#1677FF] cursor-pointer"
                        >
                          {tp}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. AI Dərs Studiyası */}
      {tab === 'studio' && isTeacher && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleGenerateLesson} className={`${glassCard} space-y-3`}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Dərs Studiyası</h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={lessonForm.grade}
                onChange={(e) => setLessonForm({ ...lessonForm, grade: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].map((g) => (
                  <option key={g} value={g}>{g} sinif</option>
                ))}
              </select>
              <input
                value={lessonForm.subject}
                onChange={(e) => setLessonForm({ ...lessonForm, subject: e.target.value })}
                placeholder="Fənn"
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <input
              required
              value={lessonForm.topic}
              onChange={(e) => setLessonForm({ ...lessonForm, topic: e.target.value })}
              placeholder="Mövzu (məs: Səslər və hərflər)"
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[#1677FF] text-white cursor-pointer">
              AI ilə Dərs Yarat
            </button>
          </form>

          <div className="space-y-2.5">
            {lessons.map((l) => (
              <div key={l.id} className={`${glassCard} space-y-1.5`}>
                <div className="text-[11px] font-bold text-[#1677FF] dark:text-[#69B1FF]">
                  {l.grade} sinif • {l.subject}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{l.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{l.content?.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. AI Video Studiyası */}
      {tab === 'video_studio' && isTeacher && (
        <form onSubmit={handleCreateVideo} className={`${glassCard} space-y-3 max-w-xl`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Video Studiyası (Real FFmpeg MP4)</h3>
          <input
            required
            value={videoForm.title}
            onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
            placeholder="Video dərsin mövzusu"
            className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={videoForm.grade}
              onChange={(e) => setVideoForm({ ...videoForm, grade: e.target.value })}
              className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].map((g) => (
                <option key={g} value={g}>{g} sinif</option>
              ))}
            </select>
            <input
              value={videoForm.subject}
              onChange={(e) => setVideoForm({ ...videoForm, subject: e.target.value })}
              placeholder="Fənn"
              className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <select
              value={videoForm.durationSeconds}
              onChange={(e) => setVideoForm({ ...videoForm, durationSeconds: Number(e.target.value) })}
              className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value={8}>8 saniyə</option>
              <option value={15}>15 saniyə</option>
              <option value={30}>30 saniyə</option>
            </select>
          </div>
          {videoRenderError && <p className="text-xs text-rose-500 font-semibold">{videoRenderError}</p>}
          <button
            type="submit"
            disabled={isRenderingVideo}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1677FF] text-white disabled:opacity-50 cursor-pointer"
          >
            {isRenderingVideo ? 'FFmpeg ilə MP4 hazırlanır...' : 'Real MP4 Video Yarat'}
          </button>
        </form>
      )}

      {/* 4. Video Kitabxanası */}
      {tab === 'library' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {videos.length === 0 ? (
            <div className={`${glassCard} text-xs text-slate-500 dark:text-slate-300`}>Hələ video dərs yaradılmayıb.</div>
          ) : (
            videos.map((v) => (
              <div key={v.id} className={`${glassCard} space-y-2.5`}>
                <div className="flex justify-between items-center text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
                  <span>{v.grade} sinif • {v.subject}</span>
                  <span>{v.duration_seconds}s • {v.status}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{v.title}</div>
                {v.video_url ? (
                  <video
                    src={v.video_url}
                    controls
                    className="w-full rounded-xl bg-black aspect-video"
                  />
                ) : (
                  <div className="text-xs text-amber-500">MP4 faylı mövcud deyil (köhnə qeyd).</div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1">
                  {v.video_url ? (
                    <a
                      href={v.video_url}
                      download={`${v.title.replace(/\s+/g, '-')}.mp4`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white"
                    >
                      <Download className="w-3.5 h-3.5" /> MP4 Yüklə
                    </a>
                  ) : (
                    <span />
                  )}
                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => handleDeleteVideo(v.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Sil
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 5. Təqdim Edilən Dərslər */}
      {tab === 'assignments' && (
        <div className="space-y-3">
          {isTeacher && (
            <form onSubmit={handleAssignLesson} className={`${glassCard} flex flex-wrap items-center gap-2`}>
              <select
                required
                value={assignForm.lessonId}
                onChange={(e) => setAssignForm({ ...assignForm, lessonId: e.target.value })}
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="">Dərs seçin...</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>{l.title} ({l.grade} sinif)</option>
                ))}
              </select>
              <input
                type="date"
                value={assignForm.dueDate}
                onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                className="px-3 py-1.5 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF] text-white cursor-pointer">
                <Send className="w-3.5 h-3.5" /> Şagirdə göndər
              </button>
            </form>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assignments.map((a) => (
              <div key={a.id} className={`${glassCard} space-y-1`}>
                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  {a.grade} sinif • {a.subject}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{a.lesson_title || a.lesson_id}</div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Müəllim: {a.teacher_name} • Son tarix: {a.due_date || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Multi-AI Engine */}
      {tab === 'multi_ai' && isTeacher && (
        <div className="space-y-3">
          {pipelinePlan && (
            <div className={`${glassCard} space-y-2`}>
              <div className="text-xs font-bold text-[#1677FF] dark:text-[#69B1FF]">
                Aktiv AI Boru Xətti (Dil: {pipelinePlan.language})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {(['script', 'image', 'voice', 'video', 'montage'] as const).map((stage) => {
                  const p = pipelinePlan[stage];
                  return (
                    <div key={stage} className="p-2 rounded-xl bg-slate-500/10 border border-slate-500/15">
                      <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">{stage}</div>
                      <div className="font-bold text-slate-900 dark:text-white truncate">{p?.name || 'Yoxdur'}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-300 truncate">{p?.selectedReason}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {providers.map((p) => (
              <div key={p.id} className={`${glassCard} space-y-2`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{p.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-300">
                      {p.category.toUpperCase()} • {p.is_free_tier ? 'Pulsuz limit' : 'Ödənişli'} ({p.free_limit})
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.connected
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {p.connected ? 'Qoşuludur' : 'Açar yoxdur'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    placeholder="API açarını daxil et..."
                    value={apiKeyInputs[p.id] || ''}
                    onChange={(e) => setApiKeyInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    className="flex-1 px-2.5 py-1.5 rounded-xl text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/multi-ai/providers/${p.id}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ apiKey: apiKeyInputs[p.id] || '' }),
                      });
                      setApiKeyInputs((prev) => ({ ...prev, [p.id]: '' }));
                      loadAll();
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF] text-white cursor-pointer"
                  >
                    Saxla
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(`/api/multi-ai/providers/${p.id}/test`, { method: 'POST' });
                      const data = await res.json();
                      alert(data.message || (data.ok ? 'Uğurlu' : 'Xəta'));
                      loadAll();
                    }}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-cyan-600 text-white cursor-pointer"
                  >
                    Test et
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/multi-ai/providers/${p.id}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ enabled: !p.enabled }),
                      });
                      loadAll();
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      p.enabled ? 'bg-emerald-600 text-white' : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {p.enabled ? 'Aktiv' : 'Deaktiv'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Admin İdarəetmə */}
      {tab === 'admin' && role === 'admin' && adminOverview && (
        <div className={`${glassCard} grid grid-cols-2 sm:grid-cols-4 gap-3 text-center`}>
          <div>
            <div className="text-lg font-bold text-[#1677FF]">{adminOverview.lessonsCount}</div>
            <div className="text-xs text-slate-500">AI Dərslər</div>
          </div>
          <div>
            <div className="text-lg font-bold text-cyan-500">{adminOverview.videosCount}</div>
            <div className="text-xs text-slate-500">Video Ssenarilər</div>
          </div>
          <div>
            <div className="text-lg font-bold text-emerald-500">{adminOverview.assignmentsCount}</div>
            <div className="text-xs text-slate-500">Təqdimatlar</div>
          </div>
          <div>
            <div className="text-lg font-bold text-amber-500">{adminOverview.ffmpegAvailable ? 'Aktiv' : 'Yoxdur'}</div>
            <div className="text-xs text-slate-500">FFmpeg MP4</div>
          </div>
        </div>
      )}
    </div>
  );
};
