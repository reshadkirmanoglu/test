// src/pages/TeacherProfilePage.tsx
import React, { useEffect, useState, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CirclePlay,
  Clock,
  FileText,
  GraduationCap,
  Heart,
  Play,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import type { User } from '../types';
import { api } from '../lib/api';
import { STARTER_MEDIA, type MediaFeedItem } from './ReelsPage';

interface TeacherProfilePageProps {
  currentUser: User;
  teacherId?: string;
  teacherName?: string;
  onBack: () => void;
  onStartTest?: (shareCodeOrId: string) => void;
  onOpenReels?: () => void;
}

type ProfileTab = 'tests' | 'videos' | 'materials';

export const TeacherProfilePage: React.FC<TeacherProfilePageProps> = ({
  currentUser,
  teacherId,
  teacherName,
  onBack,
  onStartTest,
  onOpenReels,
}) => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ProfileTab>('tests');
  const [profileData, setProfileData] = useState<{
    teacher: { id: string; full_name: string; role: string };
    tests: any[];
    videos: MediaFeedItem[];
    materials: MediaFeedItem[];
  }>({
    teacher: { id: teacherId || '', full_name: teacherName || 'Müəllim', role: 'teacher' },
    tests: [],
    videos: [],
    materials: [],
  });
  const [selectedMedia, setSelectedMedia] = useState<MediaFeedItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getTeacherProfile({ teacherId, teacherName })
      .then((res) => {
        if (!active) return;
        const resolvedName = res.teacher?.full_name || teacherName || 'Müəllim';
        const starterMatches = STARTER_MEDIA.filter(
          (item) => item.teacher_name.toLowerCase() === resolvedName.toLowerCase()
        );

        const existingIds = new Set((res.videos || []).map((v: any) => v.id));
        const mergedVideos: MediaFeedItem[] = [
          ...(res.videos || []),
          ...starterMatches.filter((s) => !existingIds.has(s.id)),
        ];

        const materialIds = new Set((res.materials || []).map((m: any) => m.id));
        const mergedMaterials: MediaFeedItem[] = [
          ...(res.materials || []),
          ...starterMatches.filter(
            (s) => s.content_type === 'quiz_explanation' && !materialIds.has(s.id)
          ),
        ];

        setProfileData({
          teacher: res.teacher || { id: teacherId || '', full_name: resolvedName, role: 'teacher' },
          tests: res.tests || [],
          videos: mergedVideos,
          materials: mergedMaterials,
        });

        // Default to whichever tab has content first
        if ((res.tests || []).length > 0) {
          setActiveTab('tests');
        } else if (mergedVideos.length > 0) {
          setActiveTab('videos');
        } else {
          setActiveTab('materials');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [teacherId, teacherName]);

  const subjectsList = useMemo(() => {
    const set = new Set<string>();
    profileData.tests.forEach((t) => t.subject && set.add(t.subject));
    profileData.videos.forEach((v) => v.subject && set.add(v.subject));
    profileData.materials.forEach((m) => m.subject && set.add(m.subject));
    return Array.from(set).slice(0, 4);
  }, [profileData]);

  const totalLikes = useMemo(
    () => profileData.videos.reduce((acc, v) => acc + (Number(v.likes_count) || 0), 0),
    [profileData.videos]
  );

  const initials = (profileData.teacher.full_name || 'M')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const isOwnProfile =
    Boolean(currentUser.id && profileData.teacher.id === currentUser.id) ||
    currentUser.full_name?.toLowerCase() === profileData.teacher.full_name?.toLowerCase();

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full flex flex-col gap-5">
      {/* Üst Geri Qayıtma Sətri */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Geri qayıt</span>
        </button>

        {isOwnProfile && (
          <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300">
            Şəxsi müəllim profiliniz
          </span>
        )}
      </div>

      {/* Müəllim Profil Başlığı */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-xl bg-[#155EEF] text-white font-semibold text-lg flex items-center justify-center shrink-0">
            {initials || 'M'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
                {profileData.teacher.full_name}
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium inline-flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" />
                Müəllim
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {subjectsList.length > 0
                ? `${subjectsList.join(', ')} üzrə testlər, video dərslər və izahlı materiallar`
                : 'Müəllimin paylaşdığı testlər, video dərslər və dərs materialları'}
            </p>
          </div>
        </div>

        {/* Statistik Göstəricilər — Vahid Format */}
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
              {profileData.tests.length.toLocaleString('az-AZ')}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Test</div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
              {profileData.videos.length.toLocaleString('az-AZ')}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Video</div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center">
            <div className="text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
              {totalLikes.toLocaleString('az-AZ')}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Bəyənmə</div>
          </div>
        </div>
      </section>

      {/* Bölmə Tabları */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'tests' as ProfileTab, label: 'Testlər', count: profileData.tests.length, icon: FileText },
          { id: 'videos' as ProfileTab, label: 'Videolar və Reels', count: profileData.videos.length, icon: CirclePlay },
          { id: 'materials' as ProfileTab, label: 'Materiallar və izahlar', count: profileData.materials.length, icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer -mb-px ${
                active
                  ? 'border-[#155EEF] text-[#155EEF] dark:text-blue-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                {tab.count.toLocaleString('az-AZ')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Məzmun Sahəsi */}
      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          Profil məlumatları yüklənir...
        </div>
      ) : activeTab === 'tests' ? (
        profileData.tests.length === 0 ? (
          <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2">
            <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Bu müəllimin hələ yayımlanmış testi yoxdur
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Videolar və materiallar bölmələrinə baxa bilərsiniz
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profileData.tests.map((test) => (
              <div
                key={test.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                      {test.subject || 'Ümumi'}
                    </span>
                    {test.grade_group && <span>{test.grade_group}</span>}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {test.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" />
                      {Number(test.question_count || 0).toLocaleString('az-AZ')} sual
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {Number(test.duration_minutes || 45).toLocaleString('az-AZ')} dəq
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartTest?.(test.share_code || test.id)}
                  className="h-9 w-full rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{currentUser.role === 'student' ? 'Testə başla' : 'Testi aç'}</span>
                </button>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'videos' ? (
        profileData.videos.length === 0 ? (
          <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2">
            <CirclePlay className="w-8 h-8 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Bu müəllimin hələ video paylaşımı yoxdur
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profileData.videos.map((vid) => (
              <div
                key={vid.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                      {vid.format === 'long_video' ? 'Video dərs' : 'Reels'}
                    </span>
                    <span className="tabular-nums">{vid.duration_label}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {vid.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {vid.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 tabular-nums">
                    <Heart className="w-3.5 h-3.5" />
                    {Number(vid.likes_count || 0).toLocaleString('az-AZ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMedia(vid)}
                    className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CirclePlay className="w-3.5 h-3.5 text-[#155EEF] dark:text-blue-400" />
                    <span>İzlə</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : profileData.materials.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2">
          <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Hələ izahlı dərs materialı əlavə edilməyib
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profileData.materials.map((mat) => (
            <div
              key={mat.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                  {mat.subject}
                </span>
                <span>{mat.grade}</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{mat.title}</h3>
              {mat.slides?.length > 0 && (
                <div className="flex flex-col gap-2">
                  {mat.slides.slice(0, 2).map((sl, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                        {sl.title}
                      </div>
                      {sl.formula && (
                        <div className="font-mono text-[#155EEF] dark:text-blue-400 mb-1">
                          {sl.formula}
                        </div>
                      )}
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{sl.body}</p>
                    </div>
                  ))}
                </div>
              )}
              {mat.linked_share_code && onStartTest && (
                <button
                  type="button"
                  onClick={() => onStartTest(mat.linked_share_code!)}
                  className="self-start h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Bağlı testə keç</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Seçilmiş Video / Material Önizləmə Modalı */}
      {selectedMedia && (
        <div
          onClick={() => setSelectedMedia(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-5 flex flex-col gap-4 max-h-[88vh] overflow-y-auto shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedMedia.subject} · {selectedMedia.grade}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                  {selectedMedia.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMedia(null)}
                className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                Bağla
              </button>
            </div>

            {selectedMedia.video_url ? (
              <video
                src={selectedMedia.video_url}
                controls
                playsInline
                className="w-full max-h-[420px] rounded-xl bg-slate-950"
              />
            ) : (
              <div className="flex flex-col gap-3">
                {(selectedMedia.slides || []).map((slide, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="text-xs font-semibold text-[#155EEF] dark:text-blue-400 mb-1">
                      {idx + 1}. {slide.title}
                    </div>
                    {slide.formula && (
                      <div className="text-sm font-mono font-medium text-slate-900 dark:text-white mb-1.5">
                        {slide.formula}
                      </div>
                    )}
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {slide.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {selectedMedia.teacher_name}
              </span>
              {onOpenReels && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMedia(null);
                    onOpenReels();
                  }}
                  className="h-8 px-3 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium cursor-pointer"
                >
                  Video lentinə keç
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
