// src/pages/SettingsPage.tsx
import React, { useState, useRef } from 'react';
import { User, UserRole } from '../types';
import { api } from '../lib/api';
import { getUserAvatar, saveUserAvatar } from '../lib/avatarUtils';
import {
  User as UserIcon,
  Shield,
  GraduationCap,
  BookOpen,
  Save,
  Check,
  Camera,
  Key,
} from 'lucide-react';

interface SettingsPageProps {
  user: User;
  onOpenProModal?: () => void;
  onUserUpdate?: (updatedUser: User) => void;
  onUpdateUser?: (updatedUser: User) => void;
  onSwitchRole?: (role: UserRole) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  onUserUpdate,
  onUpdateUser,
  onSwitchRole,
}) => {
  const [fullName, setFullName] = useState<string>(user.full_name || '');
  const [phone, setPhone] = useState<string>(user.phone || '');
  const [school, setSchool] = useState<string>(user.school || '');
  const [newPassword, setNewPassword] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>(() => getUserAvatar(user));
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      saveUserAvatar(user, dataUrl);
      setAvatarUrl(dataUrl);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      try {
        await api.updateUser(user.id, {
          full_name: fullName.trim(),
          phone: phone.trim(),
          role: user.role,
          school: school.trim(),
          status: user.status,
          is_pro: user.is_pro,
          pro_expires_at: user.pro_expires_at,
          password: newPassword.trim() || undefined,
        });
      } catch {
        // Offline / local fallback still updates local session cleanly
      }
      const updated: User = {
        ...user,
        full_name: fullName.trim() || user.full_name,
        phone: phone.trim(),
        school: school.trim(),
      };
      try {
        localStorage.setItem('edunex_user', JSON.stringify(updated));
      } catch {}
      onUserUpdate?.(updated);
      onUpdateUser?.(updated);
      setNewPassword('');
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setLoading(false);
    }
  };

  const roleCards: { id: UserRole; title: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
    {
      id: 'teacher',
      title: 'Müəllim',
      desc: 'Testlər, siniflər, dərs izahları və şagird qiymətləndirməsi',
      icon: GraduationCap,
    },
    {
      id: 'student',
      title: 'Şagird',
      desc: 'Sınaq imtahanları, videolar və şəxsi nəticə təhlili',
      icon: BookOpen,
    },
    {
      id: 'admin',
      title: 'Admin',
      desc: 'İstifadəçilər, mağaza və sistem idarəetməsi',
      icon: Shield,
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto w-full flex flex-col gap-5">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
          Hesab parametrləri
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Profil şəkli, şəxsi məlumatlar və hesab rejimi keçidi
        </p>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center gap-2 font-medium">
          <Check className="w-4 h-4 shrink-0" />
          <span>Dəyişikliklər yadda saxlanıldı</span>
        </div>
      )}

      {/* 1. Hesab Rejimi / Rol Keçidi */}
      {onSwitchRole && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              Hesab rejimi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Müəllim, şagird və ya admin panelinə istədiyiniz zaman keçid edin
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {roleCards.map((rc) => {
              const Icon = rc.icon;
              const isActive = user.role === rc.id;
              return (
                <button
                  key={rc.id}
                  type="button"
                  onClick={() => onSwitchRole(rc.id)}
                  className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF5FF] dark:bg-[#155EEF]/15 border-[#155EEF] text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        isActive
                          ? 'bg-[#155EEF] text-white'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {isActive && (
                      <span className="px-2 py-0.5 rounded-md bg-[#155EEF] text-white text-[11px] font-medium">
                        Aktiv
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{rc.title}</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {rc.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Profil Şəkli və Şəxsi Məlumatlar */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col gap-5"
      >
        {/* Profil Şəkli */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <img
              src={avatarUrl}
              alt={fullName || user.full_name}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 bg-slate-100"
            />
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                {fullName || user.full_name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {user.email} · {user.role === 'teacher' ? 'Müəllim' : user.role === 'student' ? 'Şagird' : 'Admin'}
              </p>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-slate-500" />
              <span>Şəkli dəyiş</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Ad və soyad
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 text-xs sm:text-[13px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Email ünvanı
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full h-10 px-3 text-xs sm:text-[13px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Əlaqə telefonu
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+994 50 000 00 00"
              className="w-full h-10 px-3 text-xs sm:text-[13px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Məktəb / Müəssisə
            </label>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="Məktəb adı"
              className="w-full h-10 px-3 text-xs sm:text-[13px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
            />
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-400" />
              <span>Yeni şifrə (istəyə bağlı)</span>
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Dəyişmək istəmirsinizsə boş buraxın"
              className="w-full h-10 px-3 text-xs sm:text-[13px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#155EEF]"
            />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="submit"
            disabled={loading}
            className="h-9 px-4 bg-[#155EEF] hover:bg-[#1249C4] text-white font-medium text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{loading ? 'Yadda saxlanılır...' : 'Yadda saxla'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
