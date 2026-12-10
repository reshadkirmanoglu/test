// src/pages/AboutMePage.tsx
import React, { useState, useEffect, useRef } from 'react';
import { User } from '../types';
import {
  User as UserIcon,
  Edit3,
  Save,
  X,
  Camera,
  Trash2,
  GraduationCap,
  Briefcase,
  Target,
  Phone,
  Info,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface AboutMeProfile {
  photoUrl: string;
  fullName: string;
  shortBio: string;
  educationAndCareer: string;
  projectsAndWork: string;
  platformPurpose: string;
  contactInfo: string;
  updatedAt?: string;
}

const STORAGE_KEY = 'edunex_author_haqqimda_v1';

const EMPTY_PROFILE: AboutMeProfile = {
  photoUrl: '',
  fullName: '',
  shortBio: '',
  educationAndCareer: '',
  projectsAndWork: '',
  platformPurpose: '',
  contactInfo: '',
};

function loadProfile(): AboutMeProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      photoUrl: typeof parsed.photoUrl === 'string' ? parsed.photoUrl : '',
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
      shortBio: typeof parsed.shortBio === 'string' ? parsed.shortBio : '',
      educationAndCareer: typeof parsed.educationAndCareer === 'string' ? parsed.educationAndCareer : '',
      projectsAndWork: typeof parsed.projectsAndWork === 'string' ? parsed.projectsAndWork : '',
      platformPurpose: typeof parsed.platformPurpose === 'string' ? parsed.platformPurpose : '',
      contactInfo: typeof parsed.contactInfo === 'string' ? parsed.contactInfo : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

function resizeImageFile(file: File, maxSize = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => reject(new Error('Şəkil oxuna bilmədi'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Fayl oxuna bilmədi'));
    reader.readAsDataURL(file);
  });
}

interface AboutMePageProps {
  user: User;
}

export const AboutMePage: React.FC<AboutMePageProps> = ({ user }) => {
  const [profile, setProfile] = useState<AboutMeProfile>(() => loadProfile());
  const [draft, setDraft] = useState<AboutMeProfile>(profile);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canEdit = user.role === 'teacher' || user.role === 'admin';

  useEffect(() => {
    if (!savedNotice) return;
    const t = setTimeout(() => setSavedNotice(false), 2500);
    return () => clearTimeout(t);
  }, [savedNotice]);

  const handleStartEdit = () => {
    setDraft(profile);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(profile);
    setIsEditing(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: AboutMeProfile = {
      photoUrl: draft.photoUrl || '',
      fullName: draft.fullName.trim(),
      shortBio: draft.shortBio.trim(),
      educationAndCareer: draft.educationAndCareer.trim(),
      projectsAndWork: draft.projectsAndWork.trim(),
      platformPurpose: draft.platformPurpose.trim(),
      contactInfo: draft.contactInfo.trim(),
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    } catch {}
    setProfile(cleaned);
    setIsEditing(false);
    setSavedNotice(true);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 480);
      setDraft((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch {}
    e.target.value = '';
  };

  const hasAnyContent = Boolean(
    profile.photoUrl ||
      profile.fullName.trim() ||
      profile.shortBio.trim() ||
      profile.educationAndCareer.trim() ||
      profile.projectsAndWork.trim() ||
      profile.platformPurpose.trim() ||
      profile.contactInfo.trim()
  );

  const sections = [
    {
      key: 'shortBio' as const,
      title: 'Müəllif haqqında qısa məlumat',
      value: profile.shortBio,
      icon: Info,
      accent: 'from-[#0A59F7] to-[#007DFF]',
    },
    {
      key: 'educationAndCareer' as const,
      title: 'Təhsil və peşə fəaliyyəti',
      value: profile.educationAndCareer,
      icon: GraduationCap,
      accent: 'from-indigo-500 to-violet-600',
    },
    {
      key: 'projectsAndWork' as const,
      title: 'İstifadə olunan layihələr və görülən işlər',
      value: profile.projectsAndWork,
      icon: Briefcase,
      accent: 'from-emerald-500 to-teal-600',
    },
    {
      key: 'platformPurpose' as const,
      title: 'Edunext platformasının yaradılma məqsədi',
      value: profile.platformPurpose,
      icon: Target,
      accent: 'from-sky-500 to-cyan-600',
    },
    {
      key: 'contactInfo' as const,
      title: 'Əlaqə məlumatları',
      value: profile.contactInfo,
      icon: Phone,
      accent: 'from-amber-500 to-orange-600',
    },
  ].filter((sec) => Boolean(sec.value && sec.value.trim()));

  return (
    <div className="max-w-5xl mx-auto w-full p-4 sm:p-6 lg:p-8 flex flex-col gap-5 select-text">
      {/* Top HarmonyOS Header Card */}
      <div className="atroq-card p-5 sm:p-7 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 sm:gap-5 text-center sm:text-left min-w-0">
          {/* Profile Photo (shown if present, or placeholder in edit/empty state) */}
          {(isEditing ? draft.photoUrl : profile.photoUrl) ? (
            <div className="relative shrink-0">
              <img
                src={isEditing ? draft.photoUrl : profile.photoUrl}
                alt={profile.fullName || 'Profil fotosu'}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-2 border-white/90 dark:border-white/15 shadow-lg"
              />
            </div>
          ) : (
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-[#0A59F7]/15 to-[#007DFF]/25 dark:from-[#0A59F7]/25 dark:to-sky-500/20 border border-white/80 dark:border-white/10 flex items-center justify-center shrink-0 shadow-inner">
              <UserIcon className="w-10 h-10 text-[#0A59F7] dark:text-sky-400" />
            </div>
          )}

          <div className="min-w-0 flex flex-col gap-1.5">
            <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0A59F7] dark:text-sky-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Haqqımda</span>
            </div>

            {profile.fullName.trim() ? (
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white break-words">
                {profile.fullName}
              </h1>
            ) : (
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Müəllif Profili
              </h1>
            )}

            {savedNotice && (
              <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Məlumatlar yadda saxlanıldı</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Button */}
        {canEdit && !isEditing && (
          <button
            type="button"
            onClick={handleStartEdit}
            className="atroq-btn-primary text-xs shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>{hasAnyContent ? 'Redaktə et' : 'Məlumat əlavə et'}</span>
          </button>
        )}
      </div>

      {/* EDIT MODE FORM */}
      {isEditing ? (
        <form onSubmit={handleSave} className="atroq-card p-5 sm:p-7 flex flex-col gap-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/10">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Haqqımda Məlumatlarını Redaktə Et
            </h2>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
              title="Bağla"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Profil fotosu */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              1. Profil fotosu
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="atroq-btn-secondary text-xs cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#0A59F7] dark:text-sky-400" />
                <span>{draft.photoUrl ? 'Fotonu dəyiş' : 'Foto yüklə'}</span>
              </button>
              {draft.photoUrl && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, photoUrl: '' }))}
                  className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Fotonu sil</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Ad və soyad */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              2. Ad və soyad
            </label>
            <input
              type="text"
              value={draft.fullName}
              onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
              placeholder="Ad və soyadınızı daxil edin..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A59F7]/30"
            />
          </div>

          {/* 3. Müəllif haqqında qısa məlumat */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              3. Müəllif haqqında qısa məlumat
            </label>
            <textarea
              rows={3}
              value={draft.shortBio}
              onChange={(e) => setDraft((prev) => ({ ...prev, shortBio: e.target.value }))}
              placeholder="Özünüz haqqında qısa məlumat yazın..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A59F7]/30"
            />
          </div>

          {/* 4. Təhsil və peşə fəaliyyəti */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              4. Təhsil və peşə fəaliyyəti
            </label>
            <textarea
              rows={3}
              value={draft.educationAndCareer}
              onChange={(e) => setDraft((prev) => ({ ...prev, educationAndCareer: e.target.value }))}
              placeholder="Təhsiliniz və peşə təcrübəniz barədə yazın..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A59F7]/30"
            />
          </div>

          {/* 5. İstifadə olunan layihələr və görülən işlər */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              5. İstifadə olunan layihələr və görülən işlər
            </label>
            <textarea
              rows={3}
              value={draft.projectsAndWork}
              onChange={(e) => setDraft((prev) => ({ ...prev, projectsAndWork: e.target.value }))}
              placeholder="Hazırladığınız layihələr və gördüyünüz işlər..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A59F7]/30"
            />
          </div>

          {/* 6. Edunext platformasının yaradılma məqsədi */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              6. Edunext platformasının yaradılma məqsədi
            </label>
            <textarea
              rows={3}
              value={draft.platformPurpose}
              onChange={(e) => setDraft((prev) => ({ ...prev, platformPurpose: e.target.value }))}
              placeholder="Platformanın yaradılma məqsədi və hədəfləri..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A59F7]/30"
            />
          </div>

          {/* 7. Əlaqə məlumatları */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              7. Əlaqə məlumatları
            </label>
            <textarea
              rows={2}
              value={draft.contactInfo}
              onChange={(e) => setDraft((prev) => ({ ...prev, contactInfo: e.target.value }))}
              placeholder="E-poçt, telefon və ya sosial şəbəkə məlumatları..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A59F7]/30"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
            <button
              type="button"
              onClick={handleCancelEdit}
              className="atroq-btn-secondary text-xs cursor-pointer"
            >
              Ləğv et
            </button>
            <button type="submit" className="atroq-btn-primary text-xs cursor-pointer">
              <Save className="w-4 h-4" />
              <span>Yadda saxla</span>
            </button>
          </div>
        </form>
      ) : (
        /* VIEW MODE — Boş məlumat sahələri göstərilmir */
        <>
          {sections.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sections.map((sec) => {
                const Icon = sec.icon;
                return (
                  <div
                    key={sec.key}
                    className={`atroq-card atroq-card-hover p-5 flex flex-col gap-3 ${
                      sec.key === 'platformPurpose' ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-2xl bg-gradient-to-br ${sec.accent} text-white flex items-center justify-center shadow-sm shrink-0`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {sec.title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {sec.value}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            !profile.fullName.trim() && (
              <div className="atroq-card p-8 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0A59F7]/10 dark:bg-sky-500/15 flex items-center justify-center">
                  <Info className="w-6 h-6 text-[#0A59F7] dark:text-sky-400" />
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Hələ məlumat əlavə edilməyib
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                  Müəllif haqqında məlumatları, təhsil, layihələr və əlaqə vasitələrini əlavə etmək üçün «Məlumat əlavə et» düyməsinə klikləyin.
                </p>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
};
