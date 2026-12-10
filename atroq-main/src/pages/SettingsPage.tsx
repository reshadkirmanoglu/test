// src/pages/SettingsPage.tsx
// Hesab parametrləri: profil, təhlükəsizlik (cari şifrə ilə dəyişmə), görünüş və hesab məlumatı.
import React, { useMemo, useRef, useState } from 'react';
import { User, UserRole } from '../types';
import { api } from '../lib/api';
import { getUserAvatar, saveUserAvatar, getDefaultAvatarForRole } from '../lib/avatarUtils';
import { useThemeLanguage, type Theme } from '../context/ThemeLanguageContext';
import type { Language } from '../lib/i18n';
import {
  User as UserIcon,
  Shield,
  GraduationCap,
  BookOpen,
  Check,
  Camera,
  KeyRound,
  Eye,
  EyeOff,
  Palette,
  BadgeCheck,
  Sun,
  Moon,
  Monitor,
  Trash2,
  AlertCircle,
  Loader2,
  Crown,
  Circle,
} from 'lucide-react';

interface SettingsPageProps {
  user: User;
  onOpenProModal?: () => void;
  onUserUpdate?: (updatedUser: User) => void;
  onUpdateUser?: (updatedUser: User) => void;
  onSwitchRole?: (role: UserRole) => void;
}

type Section = 'profile' | 'security' | 'appearance' | 'account';

const CARD =
  'bg-white dark:bg-[#111B2E] border border-[#E6EFFA] dark:border-[rgba(148,184,238,0.14)] rounded-[24px] shadow-[0_10px_30px_-16px_rgba(62,123,250,0.18)]';
const INPUT =
  'w-full h-11 px-4 text-sm bg-[#F7F8FD] dark:bg-[#0D1526] border border-[#E7E9F6] dark:border-[rgba(148,184,238,0.16)] rounded-2xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#3E7BFA] focus:bg-white dark:focus:bg-[#0D1526] focus:ring-4 focus:ring-[#3E7BFA]/10 transition-[border-color,box-shadow,background-color] duration-150';
const LABEL = 'text-[13px] font-medium text-slate-600 dark:text-slate-400';
const PRIMARY =
  'h-11 px-6 rounded-full brand-grad text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[.975] transition-transform duration-150';
const GHOST =
  'h-10 px-4 rounded-full bg-[#F3F4FB] dark:bg-white/5 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-[#ECEEFB] dark:hover:bg-white/10 active:scale-[.975] transition-[transform,background-color] duration-150';
const ACCENT = 'text-[#2F6BEA] dark:text-[#8DB6FF]';

const ROLE_LABEL: Record<string, string> = { teacher: 'Müəllim', student: 'Şagird', admin: 'Admin' };
const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  active: { text: 'Aktiv', cls: 'bg-[#E8F8EE] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-300' },
  pending: { text: 'Təsdiq gözləyir', cls: 'bg-[#FFF4E5] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-300' },
  inactive: { text: 'Deaktiv', cls: 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400' },
  suspended: { text: 'Dayandırılıb', cls: 'bg-[#FFEDEE] text-[#E5484D] dark:bg-rose-500/15 dark:text-rose-300' },
};

/** Şəkli kvadrat kəsib 256px JPEG data URL qaytarır (localStorage dolmasın). */
function downscaleImage(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fayl oxunmadı'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Şəkil açılmadı'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Şəkil emal olunmadı'));
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const Notice: React.FC<{ tone: 'ok' | 'err'; children: React.ReactNode }> = ({ tone, children }) => (
  <p
    role={tone === 'err' ? 'alert' : 'status'}
    className={`flex items-center gap-2 text-sm font-medium ${tone === 'ok' ? 'text-[#16A34A]' : 'text-[#E5484D]'}`}
  >
    {tone === 'ok' ? <Check className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
    {children}
  </p>
);

const PasswordField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  invalid?: boolean;
}> = ({ label, value, onChange, autoComplete, invalid }) => {
  const [show, setShow] = useState(false);
  return (
    <label className="flex flex-col gap-1.5">
      <span className={LABEL}>{label}</span>
      <span className="relative">
        <input
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={invalid || undefined}
          className={`${INPUT} pr-12 tracking-wider ${invalid ? '!border-[#E5484D]' : ''}`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
          className="absolute right-2 top-1/2 -translate-y-1/2 size-8 rounded-full grid place-items-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </span>
    </label>
  );
};

export const SettingsPage: React.FC<SettingsPageProps> = ({ user, onOpenProModal, onUserUpdate, onUpdateUser, onSwitchRole }) => {
  const { theme, setTheme, language, setLanguage } = useThemeLanguage();
  const [section, setSection] = useState<Section>('profile');

  // Profil
  const [fullName, setFullName] = useState(user.full_name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [school, setSchool] = useState(user.school || '');
  const [district, setDistrict] = useState(user.district || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(() => getUserAvatar(user));
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [avatarMsg, setAvatarMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasCustomAvatar = avatarUrl !== getDefaultAvatarForRole(user.role);

  const profileDirty =
    fullName.trim() !== (user.full_name || '') ||
    phone.trim() !== (user.phone || '') ||
    school.trim() !== (user.school || '') ||
    district.trim() !== (user.district || '');

  // Təhlükəsizlik
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const rules = useMemo(
    () => [
      { ok: newPw.length > 0 && /^\d+$/.test(newPw), text: 'Yalnız rəqəmlər' },
      { ok: newPw.length >= 6, text: 'Ən azı 6 rəqəm' },
      { ok: newPw.length > 0 && newPw !== currentPw, text: 'Cari şifrədən fərqli' },
      { ok: confirmPw.length > 0 && confirmPw === newPw, text: 'Təkrar eynidir' },
    ],
    [newPw, confirmPw, currentPw]
  );
  const pwReady = currentPw.length > 0 && rules.every((r) => r.ok);

  const commitUser = (updated: User) => {
    try {
      localStorage.setItem('edunex_user', JSON.stringify(updated));
    } catch {}
    onUserUpdate?.(updated);
    onUpdateUser?.(updated);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setAvatarMsg({ tone: 'err', text: 'Yalnız şəkil faylı seçin' });
    if (file.size > 5 * 1024 * 1024) return setAvatarMsg({ tone: 'err', text: 'Şəkil 5 MB-dan böyük olmamalıdır' });
    try {
      const dataUrl = await downscaleImage(file);
      saveUserAvatar(user, dataUrl);
      setAvatarUrl(dataUrl);
      setAvatarMsg({ tone: 'ok', text: 'Profil şəkli yeniləndi' });
    } catch (err: any) {
      setAvatarMsg({ tone: 'err', text: err?.message || 'Şəkil yüklənmədi' });
    }
  };

  const removeAvatar = () => {
    try {
      localStorage.removeItem(`edunex_avatar_${user.id}`);
      localStorage.removeItem(`edunex_avatar_role_${user.role}`);
      window.dispatchEvent(new CustomEvent('edunex-avatar-updated'));
    } catch {}
    setAvatarUrl(getDefaultAvatarForRole(user.role));
    setAvatarMsg({ tone: 'ok', text: 'Profil şəkli silindi' });
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return setProfileMsg({ tone: 'err', text: 'Ad və soyad boş ola bilməz' });
    setProfileSaving(true);
    setProfileMsg(null);
    const name = fullName.trim().replace(/\s+/g, ' ');
    const [first, ...rest] = name.split(' ');
    try {
      await api.updateUser(user.id, {
        full_name: name,
        first_name: first,
        last_name: rest.join(' '),
        phone: phone.trim(),
        school: school.trim(),
        district: district.trim(),
      });
      commitUser({ ...user, full_name: name, phone: phone.trim(), school: school.trim(), district: district.trim() });
      setFullName(name);
      setProfileMsg({ tone: 'ok', text: 'Profil yadda saxlanıldı' });
    } catch (err: any) {
      setProfileMsg({ tone: 'err', text: err?.message || 'Yadda saxlamaq alınmadı. Bir az sonra yenidən cəhd edin.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const resetProfile = () => {
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setSchool(user.school || '');
    setDistrict(user.district || '');
    setProfileMsg(null);
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwReady) return;
    setPwSaving(true);
    setPwMsg(null);
    try {
      await api.changePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwMsg({ tone: 'ok', text: 'Şifrə dəyişdirildi. Növbəti girişdə yeni şifrəni istifadə edin.' });
    } catch (err: any) {
      setPwMsg({ tone: 'err', text: err?.message || 'Şifrə dəyişdirilə bilmədi' });
    } finally {
      setPwSaving(false);
    }
  };

  const NAV: { id: Section; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profil', hint: 'Ad, əlaqə, məktəb', icon: UserIcon },
    { id: 'security', label: 'Təhlükəsizlik', hint: 'Şifrəni dəyiş', icon: KeyRound },
    { id: 'appearance', label: 'Görünüş', hint: 'Mövzu və dil', icon: Palette },
    { id: 'account', label: 'Hesab', hint: 'Status və abunəlik', icon: BadgeCheck },
  ];

  const status = STATUS_LABEL[user.status] || STATUS_LABEL.active;
  const proUntil = user.pro_expires_at ? new Date(user.pro_expires_at) : null;
  const choice = (on: boolean) =>
    `h-14 px-4 rounded-2xl border flex items-center gap-3 cursor-pointer transition-[border-color,background-color] duration-150 ${
      on ? 'brand-soft border-[#3E7BFA]/35 dark:border-[#8DB6FF]/35' : 'bg-[#F7F8FD] dark:bg-[#0D1526] border-transparent hover:border-[#DDE0F6] dark:hover:border-white/10'
    }`;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto w-full">
      <h1 className="sr-only">Hesab parametrləri</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-5 items-start">
        {/* Sol: kimlik + bölmələr */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-2">
          <div className={`${CARD} p-4 flex items-center gap-3`}>
            <img src={avatarUrl} alt="" className="size-12 rounded-2xl object-cover bg-[#EEF0FB] dark:bg-[#0D1526]" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user.full_name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            </div>
          </div>

          <nav aria-label="Parametr bölmələri" className={`${CARD} p-2 flex lg:flex-col gap-1 overflow-x-auto`}>
            {NAV.map((n) => {
              const Icon = n.icon;
              const active = section === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSection(n.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 lg:w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left cursor-pointer transition-colors duration-150 ${
                    active ? 'brand-soft' : 'hover:bg-[#F3F4FB] dark:hover:bg-white/5'
                  }`}
                >
                  <span
                    className={`size-9 rounded-xl grid place-items-center shrink-0 ${
                      active ? 'brand-grad text-white' : 'bg-[#F3F4FB] dark:bg-white/5 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-semibold ${active ? ACCENT : 'text-slate-800 dark:text-slate-200'}`}>{n.label}</span>
                    <span className="hidden lg:block text-xs text-slate-500 dark:text-slate-400">{n.hint}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Sağ: bölmə məzmunu */}
        <div className="flex flex-col gap-5 min-w-0">
          {section === 'profile' && (
            <>
              <section className={`${CARD} p-6`}>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Profil şəkli</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">JPG, PNG və ya WEBP, 5 MB-a qədər. Şəkil bu cihazda saxlanılır.</p>
                <div className="mt-5 flex flex-wrap items-center gap-5">
                  <img
                    src={avatarUrl}
                    alt="Profil şəkli"
                    className="size-24 rounded-[28px] object-cover bg-[#EEF0FB] dark:bg-[#0D1526] shadow-[0_18px_36px_-18px_rgba(62,123,250,0.55)]"
                  />
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
                      <button type="button" onClick={() => fileInputRef.current?.click()} className={GHOST}>
                        <Camera className={`size-4 ${ACCENT}`} /> Şəkil yüklə
                      </button>
                      {hasCustomAvatar && (
                        <button type="button" onClick={removeAvatar} className={`${GHOST} !text-[#E5484D]`}>
                          <Trash2 className="size-4" /> Sil
                        </button>
                      )}
                    </div>
                    {avatarMsg && <Notice tone={avatarMsg.tone}>{avatarMsg.text}</Notice>}
                  </div>
                </div>
              </section>

              <form onSubmit={saveProfile} className={`${CARD} p-6`}>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Şəxsi məlumatlar</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Bu məlumatlar şagirdlərin nəticə və reytinq səhifələrində görünür.</p>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className={LABEL}>Ad və soyad</span>
                    <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required className={INPUT} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={LABEL}>Email ünvanı</span>
                    <input value={user.email} disabled className={`${INPUT} text-slate-500 dark:text-slate-400 cursor-not-allowed`} />
                    <span className="text-xs text-slate-400">Email giriş üçün istifadə olunur və dəyişdirilmir.</span>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={LABEL}>Telefon</span>
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+994 50 000 00 00" autoComplete="tel" className={INPUT} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={LABEL}>Məktəb / müəssisə</span>
                    <input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="Məs: 158 nömrəli tam orta məktəb" autoComplete="organization" className={INPUT} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={LABEL}>Rayon / şəhər</span>
                    <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Məs: Nəsimi" autoComplete="address-level2" className={INPUT} />
                  </label>
                </div>
                <div className="mt-6 pt-5 border-t border-[#EEF0F8] dark:border-white/5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-h-5">{profileMsg && <Notice tone={profileMsg.tone}>{profileMsg.text}</Notice>}</div>
                  <div className="flex items-center gap-2">
                    {profileDirty && (
                      <button type="button" onClick={resetProfile} className={GHOST}>
                        Ləğv et
                      </button>
                    )}
                    <button type="submit" disabled={!profileDirty || profileSaving} className={PRIMARY}>
                      {profileSaving && <Loader2 className="size-4 animate-spin" />}
                      {profileSaving ? 'Saxlanılır…' : 'Dəyişiklikləri saxla'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}

          {section === 'security' && (
            <form onSubmit={changePassword} className={`${CARD} p-6`}>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Şifrəni dəyiş</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Təhlükəsizlik üçün əvvəlcə cari şifrənizi təsdiqləyin.</p>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_240px] gap-6">
                <div className="flex flex-col gap-4 max-w-md">
                  <PasswordField label="Cari şifrə" value={currentPw} onChange={setCurrentPw} autoComplete="current-password" />
                  <PasswordField label="Yeni şifrə" value={newPw} onChange={setNewPw} autoComplete="new-password" />
                  <PasswordField
                    label="Yeni şifrəni təkrarlayın"
                    value={confirmPw}
                    onChange={setConfirmPw}
                    autoComplete="new-password"
                    invalid={confirmPw.length > 0 && confirmPw !== newPw}
                  />
                </div>
                <div className="rounded-[20px] bg-[#F7F8FD] dark:bg-[#0D1526] p-4 self-start">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Şifrə tələbləri</p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {rules.map((r) => (
                      <li key={r.text} className={`flex items-center gap-2 text-sm ${r.ok ? 'text-[#16A34A]' : 'text-slate-500 dark:text-slate-400'}`}>
                        {r.ok ? <Check className="size-4" /> : <Circle className="size-4 text-slate-300 dark:text-slate-600" />}
                        {r.text}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#EEF0F8] dark:border-white/5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-h-5">
                  {pwMsg ? (
                    <Notice tone={pwMsg.tone}>{pwMsg.text}</Notice>
                  ) : (
                    <p className="text-xs text-slate-400">Cari şifrəni unutmusunuzsa, çıxış edib giriş pəncərəsində “Şifrəni unutdum” seçin.</p>
                  )}
                </div>
                <button type="submit" disabled={!pwReady || pwSaving} className={PRIMARY}>
                  {pwSaving && <Loader2 className="size-4 animate-spin" />}
                  {pwSaving ? 'Dəyişdirilir…' : 'Şifrəni yenilə'}
                </button>
              </div>
            </form>
          )}

          {section === 'appearance' && (
            <section className={`${CARD} p-6`}>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Görünüş</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Dəyişiklik dərhal tətbiq olunur və bu cihazda yadda qalır.</p>

              <p className={`${LABEL} mt-6 mb-2`}>Mövzu</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Mövzu">
                {([
                  { id: 'light', label: 'İşıqlı', icon: Sun },
                  { id: 'dark', label: 'Qaranlıq', icon: Moon },
                  { id: 'system', label: 'Sistemə uyğun', icon: Monitor },
                ] as { id: Theme; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((o) => {
                  const Icon = o.icon;
                  const on = theme === o.id;
                  return (
                    <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => setTheme(o.id)} className={choice(on)}>
                      <Icon className={`size-5 ${on ? ACCENT : 'text-slate-500'}`} />
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{o.label}</span>
                      {on && <Check className={`size-4 ml-auto ${ACCENT}`} />}
                    </button>
                  );
                })}
              </div>

              <p className={`${LABEL} mt-6 mb-2`}>İnterfeys dili</p>
              <div className="inline-flex p-1 rounded-full bg-[#F3F4FB] dark:bg-white/5" role="radiogroup" aria-label="İnterfeys dili">
                {([
                  { id: 'az', label: 'Azərbaycan' },
                  { id: 'en', label: 'English' },
                  { id: 'ru', label: 'Русский' },
                ] as { id: Language; label: string }[]).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={language === l.id}
                    onClick={() => setLanguage(l.id)}
                    className={`h-9 px-4 rounded-full text-sm font-semibold cursor-pointer transition-colors duration-150 ${
                      language === l.id ? `bg-white dark:bg-[#111B2E] ${ACCENT} shadow-sm` : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </section>
          )}

          {section === 'account' && (
            <>
              <section className={`${CARD} p-6`}>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Hesab məlumatı</h2>
                <dl className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#F7F8FD] dark:bg-[#0D1526] p-4">
                    <dt className="text-xs text-slate-500">Rol</dt>
                    <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{ROLE_LABEL[user.role] || user.role}</dd>
                  </div>
                  <div className="rounded-2xl bg-[#F7F8FD] dark:bg-[#0D1526] p-4">
                    <dt className="text-xs text-slate-500">Status</dt>
                    <dd className="mt-1">
                      <span className={`inline-flex h-6 px-2.5 items-center rounded-full text-xs font-semibold ${status.cls}`}>{status.text}</span>
                    </dd>
                  </div>
                  <div className="rounded-2xl bg-[#F7F8FD] dark:bg-[#0D1526] p-4 min-w-0">
                    <dt className="text-xs text-slate-500">Hesab ID</dt>
                    <dd className="mt-1 text-sm font-mono text-slate-700 dark:text-slate-300 truncate">{user.id}</dd>
                  </div>
                </dl>
              </section>

              <section className={`${CARD} p-6 flex flex-wrap items-center justify-between gap-4`}>
                <div className="flex items-center gap-4">
                  <span className={`size-12 rounded-2xl grid place-items-center ${user.is_pro ? 'brand-grad text-white' : 'bg-[#F3F4FB] dark:bg-white/5 text-slate-500'}`}>
                    <Crown className="size-5" />
                  </span>
                  <div>
                    <p className="text-base font-bold text-slate-900 dark:text-white">{user.is_pro ? 'Pro abunəlik aktivdir' : 'Pulsuz plan'}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {user.is_pro
                        ? proUntil
                          ? `Bitmə tarixi: ${proUntil.toLocaleDateString('az-AZ', { day: 'numeric', month: 'long', year: 'numeric' })}`
                          : 'Müddətsiz'
                        : 'AI generatoru və geniş limitlər Pro planda açılır.'}
                    </p>
                  </div>
                </div>
                {onOpenProModal && (
                  <button type="button" onClick={onOpenProModal} className={user.is_pro ? GHOST : PRIMARY}>
                    {user.is_pro ? 'Abunəliyi idarə et' : 'Pro-ya keç'}
                  </button>
                )}
              </section>

              {onSwitchRole && (
                <section className={`${CARD} p-6`}>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Panel rejimi</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Hesabınıza açıq olan panellər arasında keçin.</p>
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Panel rejimi">
                    {([
                      { id: 'teacher', title: 'Müəllim', icon: GraduationCap },
                      { id: 'student', title: 'Şagird', icon: BookOpen },
                      { id: 'admin', title: 'Admin', icon: Shield },
                    ] as { id: UserRole; title: string; icon: React.ComponentType<{ className?: string }> }[]).map((rc) => {
                      const Icon = rc.icon;
                      const on = user.role === rc.id;
                      return (
                        <button key={rc.id} type="button" role="radio" aria-checked={on} onClick={() => onSwitchRole(rc.id)} className={choice(on)}>
                          <Icon className={`size-5 ${on ? ACCENT : 'text-slate-500'}`} />
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{rc.title}</span>
                          {on && <Check className={`size-4 ml-auto ${ACCENT}`} />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
