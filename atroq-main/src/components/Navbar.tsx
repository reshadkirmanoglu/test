// src/components/Navbar.tsx
// EDUNEX - Premium Minimalist SaaS Header (Top Navigation)
// Sol: 1. Mobildə Menyu (Hamburger), 2. Səhifə Başlığı / Breadcrumb, 3. Sürətli İdarəetmə Paneli Menyu düyməsi
// Sağ: 1. Dil seçimi, 2. Qaranlıq/İşıqlı rejim düyməsi, 3. Rol Keçidi, 4. PRO status və Profil

import React, { useState, useRef, useEffect } from 'react';
import { User, UserRole } from '../types';
import {
  ArrowLeft,
  Crown,
  Shield,
  GraduationCap,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Sun,
  Moon,
  Globe,
  Sparkles,
  Settings,
  User as UserIcon,
  Menu,
  ChevronRight
} from 'lucide-react';
import { NavigationMegaMenu } from './NavigationMegaMenu';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { getUserAvatar } from '../lib/avatarUtils';
import { getTabTitle, UI_TRANSLATIONS } from '../lib/navTranslations';
import { getTeacherParentCategory, isTeacherCategoryHubTab } from '../lib/teacherCategories';

interface NavbarProps {
  currentUser: User;
  activeTab?: string;
  isSidebarCollapsed?: boolean;
  onToggleSidebarCollapse?: () => void;
  onSwitchRole: (role: UserRole) => void;
  onOpenProModal: () => void;
  onOpenAdminAuth: () => void;
  onOpenAuthModal?: () => void;
  onToggleSidebar?: () => void;
  onLogout: () => void;
  onSelectCategory?: (categoryId: string, itemId: string) => void;
  onNavigateTab?: (tab: string) => void;
}

const TAB_TITLES: Record<string, string> = {
  dashboard: 'Ana Səhifə',
  teacher_lessons: 'Dərslər',
  student_home: 'Ana Səhifə',
  student_learn: 'Öyrən',
  reels: 'Video',
  teacher_profile: 'Müəllim Profili',
  cat_test_engineering: 'Test Mühəndisliyi',
  cat_exams: 'Sınaqlar',
  cat_teaching: 'Tədris və Məktəb',
  create_test: 'İnteraktiv Test Yarat',
  visual_math: 'Word Equation Redaktoru',
  ai_test: 'AI ilə Test Yarat',
  omr_test: 'OMR / PDF Test Çapı',
  video_studio_new: 'AI Video Dərs Studio – Yeni Video Dərs',
  video_studio_library: 'AI Video Dərs Studio – Hazırladığım Videolar',
  video_studio_drafts: 'AI Video Dərs Studio – Saxlanılmış Layihələr',
  exams_hub: 'Sınaq Portalı',
  my_tests: 'Bütün Testlərim',
  question_bank: 'Sual Bankı',
  student_database: 'Şagird Bazası (UTİS)',
  classes: 'Sinif və Şagirdlər',
  results: 'Nəticələr və Jurnal',
  statistics: 'Akademik Statistika',
  ministry_exams: 'Nazirlik Monitorinqləri (9-cu Sinif)',
  regional_stats: 'Regional Reytinq & Analitika',
  ratings_hub: 'Bütün Reytinqlər Portalı',
  rating_schools: 'Məktəblər Üzrə Reytinq',
  rating_students_general: 'Ümumi Şagird Reytinqi',
  rating_students_exams: 'İmtahan Nəticələrinə Görə Şagird Reytinqi',
  rating_students_monitoring: 'Monitorinq Nəticələrinə Görə Şagird Reytinqi',
  rating_students_grades: 'Siniflər Üzrə Şagird Reytinqi',
  rating_students_subjects: 'Fənlər Üzrə Şagird Reytinqi',
  rating_districts: 'Rayonlar Üzrə Reytinq',
  rating_cities: 'Şəhərlər Üzrə Reytinq',
  rating_exams: 'İmtahanlar Üzrə Reytinq',
  rating_monitorings: 'Monitorinqlər Üzrə Reytinq',
  rating_monitoring_detail: 'Fərdi Monitorinq Reytinq Səhifəsi',
  rating_other: 'Digər Reytinqlər (Olimpiada və Lisey)',
  rating_adm_11_he: '11 İllik: Ali Məktəbə Qəbul Reytinqi',
  rating_adm_11_college: '11 İllik: Kollecə Qəbul Reytinqi',
  rating_adm_11_total: '11 İllik: Ali Məktəb + Kollec Ümumi Unikal Qəbul',
  rating_adm_9_college: '9 İllik: Kollecə Qəbul Reytinqi',
  enter_test: 'Testə Daxil Ol',
  active_tests: 'Aktiv Sınaqlar',
  completed_tests: 'Tamamlanmış Sınaqlar',
  about: 'Platforma Haqqında',
  archive: 'Arxiv',
  settings: 'Parametrlər',
  shared_tests: 'Paylaşılan testlər',
  users: 'İstifadəçilər',
  activation_codes: 'Aktivasiya Kodları',
  packages: 'Paketlər və Qiymətlər',
  subscriptions: 'Abunəliklər',
  stats: 'İstifadə Statistikası',
  audit: 'Audit Jurnalı',
  profile: 'Şəxsi Məlumatlar'
};

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab = 'dashboard',
  onSwitchRole,
  onOpenProModal,
  onOpenAdminAuth,
  onOpenAuthModal,
  onToggleSidebar,
  onLogout,
  onNavigateTab,
}) => {
  const { language, setLanguage, t, theme, setTheme } = useThemeLanguage();

  const [showProfileMenu, setShowProfileMenu] = useState<boolean>(false);
  const [showLangMenu, setShowLangMenu] = useState<boolean>(false);
  const [, setAvatarTick] = useState<number>(0);

  useEffect(() => {
    const onAvatar = () => setAvatarTick((n) => n + 1);
    window.addEventListener('edunex-avatar-updated', onAvatar);
    return () => window.removeEventListener('edunex-avatar-updated', onAvatar);
  }, []);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  // Close menus on outside click or escape
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (langMenuRef.current && !langMenuRef.current.contains(target)) {
        setShowLangMenu(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setShowProfileMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLangMenu(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentTabLabel = getTabTitle(activeTab, language) || 'Bilora Platforması';
  const isDarkMode =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <header className="app-navbar h-[76px] shrink-0 sticky top-0 z-40 px-3.5 sm:px-6 flex items-center justify-between gap-3 select-none text-slate-900 dark:text-white">
      {/* ================================================================= */}
      {/* SOL TƏRƏF: Mobildə Menyu Açılışı                                  */}
      {/* ================================================================= */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        {/* Mobildə Menyu Açma Düyməsi */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="md:hidden w-10 h-10 grid place-items-center rounded-full bg-white/85 dark:bg-[#111B2E]/90 border border-white dark:border-[rgba(148,184,238,0.14)] text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            title="Menyunu Aç"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {activeTab && activeTab !== 'dashboard' && activeTab !== 'student_home' && (
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (currentUser.role === 'teacher' && onNavigateTab) {
                  const parentCat = getTeacherParentCategory(activeTab);
                  if (parentCat) {
                    onNavigateTab(parentCat);
                    return;
                  }
                  if (isTeacherCategoryHubTab(activeTab) || activeTab === 'reels' || activeTab === 'settings' || activeTab === 'about') {
                    onNavigateTab('dashboard');
                    return;
                  }
                }
                if (currentUser.role === 'student' && onNavigateTab) {
                  onNavigateTab('student_home');
                  return;
                }
                if (window.history.length > 1) {
                  window.history.back();
                } else if (onNavigateTab) {
                  onNavigateTab(currentUser.role === 'student' ? 'student_home' : currentUser.role === 'admin' ? 'users' : 'dashboard');
                }
              }}
              className="glass-card !rounded-full w-11 h-11 grid place-items-center text-slate-700 dark:text-slate-200 hover:text-[#2F6BEA] dark:hover:text-[#8DB6FF] active:scale-[.95] transition-[color,transform] cursor-pointer shrink-0"
              title="Əvvəlki səhifəyə qayıt"
              aria-label="Geri"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {currentUser.role === 'teacher' && onNavigateTab && (() => {
              const parentCat = getTeacherParentCategory(activeTab);
              const dashboardLabel = getTabTitle('dashboard', language) || 'İdarəetmə Paneli';
              return (
                <nav
                  aria-label="Breadcrumb"
                  className="hidden sm:flex flex-wrap items-center gap-x-1 text-[11.5px] font-medium text-slate-500 dark:text-slate-400 min-w-0 max-w-[520px]"
                >
                  <button
                    type="button"
                    onClick={() => onNavigateTab('dashboard')}
                    className="hover:text-[#2F6BEA] dark:hover:text-[#8DB6FF] transition-colors cursor-pointer truncate max-w-[140px]"
                  >
                    {dashboardLabel}
                  </button>
                  {parentCat && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <button
                        type="button"
                        onClick={() => onNavigateTab(parentCat)}
                        className="hover:text-[#2F6BEA] dark:hover:text-[#8DB6FF] transition-colors cursor-pointer truncate max-w-[160px]"
                      >
                        {getTabTitle(parentCat, language)}
                      </button>
                    </>
                  )}
                  <span className="basis-full text-[16px] leading-tight font-bold tracking-tight text-slate-900 dark:text-white truncate">
                    {currentTabLabel}
                  </span>
                </nav>
              );
            })()}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* SAĞ TƏRƏF: Tema, Dil, Rol Keçidi və Profil                        */}
      {/* ================================================================= */}
      <div className="glass-card !rounded-full flex items-center gap-0.5 p-1 shrink-0">
        {/* 0. İKON İLƏ İŞIQLI / QARANLIQ REJİM KEÇİDİ */}
        <button
          type="button"
          onClick={() => setTheme(isDarkMode ? 'light' : 'dark')}
          className="w-9 h-9 rounded-full hover:bg-[#EAF2FF] dark:hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          title={isDarkMode ? 'İşıqlı rejim' : 'Qaranlıq rejim'}
          aria-label={isDarkMode ? 'İşıqlı rejim' : 'Qaranlıq rejim'}
        >
          {isDarkMode ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* 1. DİL SEÇİMİ (AZ / EN / RU) */}
        <div className="relative" ref={langMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowLangMenu((prev) => !prev);
              setShowProfileMenu(false);
            }}
            aria-expanded={showLangMenu}
            aria-haspopup="menu"
            className="w-9 h-9 rounded-full hover:bg-[#EAF2FF] dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center justify-center shrink-0"
            title="Dili dəyiş"
            aria-label="Language"
          >
            <Globe className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </button>

          {showLangMenu && (
            <div className="animate-popover origin-top-right absolute right-0 top-full mt-1.5 w-40 py-1.5 bg-white dark:bg-[#131d31] rounded-xl shadow-xl border border-slate-200 dark:border-white/10 z-50">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 mb-1">
                {language === 'az' ? 'Dil seçimi' : language === 'en' ? 'Select language' : 'Выбор языка'}
              </div>
              <button
                type="button"
                onClick={() => {
                  setLanguage('az');
                  setShowLangMenu(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between font-semibold transition-colors ${language === 'az'
                    ? 'bg-[#EAF2FF] dark:bg-white/10 text-[#2F6BEA] dark:text-[#8DB6FF] font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
              >
                <span>Azərbaycan</span>
                {language === 'az' && <span className="w-1.5 h-1.5 rounded-full bg-[#3E7BFA] dark:bg-[#8DB6FF]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLanguage('en');
                  setShowLangMenu(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between font-semibold transition-colors ${language === 'en'
                    ? 'bg-[#EAF2FF] dark:bg-white/10 text-[#2F6BEA] dark:text-[#8DB6FF] font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
              >
                <span>English</span>
                {language === 'en' && <span className="w-1.5 h-1.5 rounded-full bg-[#3E7BFA] dark:bg-[#8DB6FF]" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLanguage('ru');
                  setShowLangMenu(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between font-semibold transition-colors ${language === 'ru'
                    ? 'bg-[#EAF2FF] dark:bg-white/10 text-[#2F6BEA] dark:text-[#8DB6FF] font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
              >
                <span>Русский</span>
                {language === 'ru' && <span className="w-1.5 h-1.5 rounded-full bg-[#3E7BFA] dark:bg-[#8DB6FF]" />}
              </button>
            </div>
          )}
        </div>

        {/* 4. İSTİFADƏÇİ PROFİLİ VƏ AÇILAN MENYU */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu(prev => !prev);
              setShowLangMenu(false);
            }}
            aria-expanded={showProfileMenu}
            aria-haspopup="menu"
            className="flex items-center gap-2 pl-1 pr-2.5 py-1 ml-0.5 rounded-full bg-[#F1F5FD] dark:bg-white/5 hover:bg-[#EAF2FF] dark:hover:bg-white/10 transition-colors cursor-pointer group focus:outline-none"
          >
            <img
              src={getUserAvatar(currentUser)}
              alt={currentUser.full_name || 'İstifadəçi'}
              className="w-8 h-8 rounded-full object-cover bg-white dark:bg-slate-800 ring-2 ring-white dark:ring-white/10 shrink-0"
            />
            <div className="hidden md:block text-left leading-none">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block transition-colors max-w-[140px] truncate">
                {currentUser.full_name || 'İstifadəçi'}
              </span>
              {(() => {
                const roleLabel = currentUser.role === 'admin' ? t.roleAdmin : currentUser.role === 'teacher' ? t.roleTeacher : t.roleStudent;
                const sub = (currentUser.full_name || '').trim() === roleLabel ? currentUser.school || '' : roleLabel;
                return sub ? (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-1 max-w-[140px] truncate">{sub}</span>
                ) : null;
              })()}
            </div>
            <ChevronDown className={`hidden md:block size-3.5 text-slate-400 transition-transform duration-150 ${showProfileMenu ? 'rotate-180' : ''}`} />
          </button>

          {/* Profil Dropdown Menyusu */}
          {showProfileMenu && (
            <div className="animate-popover origin-top-right absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-50 text-slate-700 dark:text-slate-200">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl mb-2 flex items-center gap-3">
                <img
                  src={getUserAvatar(currentUser)}
                  alt={currentUser.full_name || 'İstifadəçi'}
                  className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white block truncate">
                    {currentUser.full_name}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {currentUser.email || currentUser.phone || 'istifadeci@edunex.edu.az'}
                  </span>
                  <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 rounded-md border border-slate-200 dark:border-slate-700">
                    {currentUser.role === 'admin'
                      ? t.roleAdmin
                      : currentUser.role === 'teacher'
                        ? t.roleTeacher
                        : t.roleStudent}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5">
                {currentUser.role === 'teacher' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      if (onNavigateTab) onNavigateTab('classes');
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer font-medium transition-colors"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t.classesTitle}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    if (onNavigateTab) onNavigateTab('settings');
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer font-medium transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t.settingsTitle} (Hesab dəyiş)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false);
                    onLogout();
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg flex items-center gap-2 cursor-pointer font-bold border-t border-slate-100 dark:border-slate-800 mt-1 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>{t.logout}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
