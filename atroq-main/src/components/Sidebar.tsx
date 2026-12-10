// src/components/Sidebar.tsx
// ATROQ EDUNEX - Lingora-Inspired Clean SaaS Navigation Sidebar
// Bütün ikonlar həm açıq (252px), həm bağlı (72px) rejimdə eyni x=36px mərkəz xəttinə sabit bağlanıb.

import { BiloraMark } from './BiloraMark';
import React from 'react';
import { UserRole } from '../types';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { getTabTitle, UI_TRANSLATIONS, type SupportedLang } from '../lib/navTranslations';
import { TEACHER_CATEGORIES, getTeacherParentCategory } from '../lib/teacherCategories';
import {
  X,
  Home,
  Info,
  ShoppingBag,
  PlusCircle,
  Users2,
  GraduationCap,
  BarChart3,
  TrendingUp,
  Settings,
  Shield,
  Key,
  CreditCard,
  History,
  BookOpen,
  CheckCircle2,
  UserCheck,
  Layers,
  Sparkles,
  PanelLeftClose,
  PanelLeft,
  Sparkle,
  Trophy,
  ChevronRight,
  CirclePlay,
} from 'lucide-react';

export type TeacherTab =
  | 'dashboard'
  | 'teacher_lessons'
  | 'reels'
  | 'cat_test_engineering'
  | 'cat_exams'
  | 'cat_teaching'
  | 'create_test'
  | 'visual_math'
  | 'ai_test'
  | 'omr_test'
  | 'exams_hub'
  | 'exams_subjects'
  | 'exams_grades'
  | 'my_tests'
  | 'question_bank'
  | 'student_database'
  | 'classes'
  | 'results'
  | 'statistics'
  | 'ratings_hub'
  | 'rating_schools'
  | 'rating_students_general'
  | 'rating_students_exams'
  | 'rating_students_monitoring'
  | 'rating_students_grades'
  | 'rating_students_subjects'
  | 'rating_teachers'
  | 'rating_districts'
  | 'rating_cities'
  | 'rating_exams'
  | 'rating_monitorings'
  | 'rating_monitoring_detail'
  | 'rating_other'
  | 'rating_adm_11_he'
  | 'rating_adm_11_college'
  | 'rating_adm_11_total'
  | 'rating_adm_9_college'
  | 'admin_statistical_upload'
  | 'statistical_district'
  | 'statistical_district_comparison'
  | 'statistical_higher_education'
  | 'regional_stats'
  | 'ministry_exams'
  | 'archive'
  | 'settings';

export type AdminTab =
  | 'users'
  | 'student_database'
  | 'activation_codes'
  | 'packages'
  | 'subscriptions'
  | 'stats'
  | 'ratings_hub'
  | 'rating_schools'
  | 'rating_students_general'
  | 'rating_students_exams'
  | 'rating_students_monitoring'
  | 'rating_students_grades'
  | 'rating_students_subjects'
  | 'rating_teachers'
  | 'rating_districts'
  | 'rating_cities'
  | 'rating_exams'
  | 'rating_monitorings'
  | 'rating_monitoring_detail'
  | 'rating_other'
  | 'rating_adm_11_he'
  | 'rating_adm_11_college'
  | 'rating_adm_11_total'
  | 'rating_adm_9_college'
  | 'admin_statistical_upload'
  | 'statistical_district'
  | 'statistical_district_comparison'
  | 'statistical_higher_education'
  | 'regional_stats'
  | 'ministry_exams'
  | 'settings'
  | 'audit';

export type StudentTab =
  | 'student_home'
  | 'student_learn'
  | 'reels'
  | 'enter_test'
  | 'student_free_tests'
  | 'student_paid_tests'
  | 'student_purchased_tests'
  | 'visual_math'
  | 'active_tests'
  | 'completed_tests'
  | 'results'
  | 'ratings_hub'
  | 'rating_schools'
  | 'rating_students_general'
  | 'rating_students_exams'
  | 'rating_students_monitoring'
  | 'rating_students_grades'
  | 'rating_students_subjects'
  | 'rating_teachers'
  | 'rating_districts'
  | 'rating_cities'
  | 'rating_exams'
  | 'rating_monitorings'
  | 'rating_monitoring_detail'
  | 'rating_other'
  | 'rating_adm_11_he'
  | 'rating_adm_11_college'
  | 'rating_adm_11_total'
  | 'rating_adm_9_college'
  | 'regional_stats'
  | 'ministry_exams'
  | 'profile';

interface SidebarProps {
  role: UserRole;
  activeTab: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onSelectTab: (tab: any) => void;
  onSwitchRole?: (role: UserRole) => void;
  className?: string;
}

interface FlatNavItem {
  id: string;
  label: string;
  icon: any;
  badge?: string;
  disabled?: boolean;
  comingSoonBadge?: Record<SupportedLang, string>;
  hasChevron?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  activeTab,
  isCollapsed = false,
  onToggleCollapse,
  onSelectTab,
  onSwitchRole,
  className = '',
}) => {
  const { language, t } = useThemeLanguage();
  const lang: SupportedLang = language === 'en' || language === 'ru' ? language : 'az';
  const parentCategory = role === 'teacher' ? getTeacherParentCategory(activeTab) : null;
  const [promoHidden, setPromoHidden] = React.useState(() => {
    try {
      return localStorage.getItem('bilora_sidebar_promo_hidden') === '1';
    } catch {
      return false;
    }
  });
  const hidePromo = () => {
    setPromoHidden(true);
    try {
      localStorage.setItem('bilora_sidebar_promo_hidden', '1');
    } catch {}
  };

  const soonLabel: Record<SupportedLang, string> = {
    az: 'Tezliklə',
    en: 'Soon',
    ru: 'Скоро',
  };

  // Student flat Lingora menu
  const studentItems: FlatNavItem[] = [
    { id: 'student_home', label: getTabTitle('student_home', lang), icon: Home },
    {
      id: 'student_learn',
      label: getTabTitle('student_learn', lang),
      icon: BookOpen,
      disabled: true,
      comingSoonBadge: soonLabel,
    },
    { id: 'reels', label: 'Video', icon: CirclePlay },
    { id: 'enter_test', label: getTabTitle('enter_test', lang) || 'Testə Daxil Ol', icon: PlusCircle },
    { id: 'student_free_tests', label: 'Nümunə testlər', icon: Layers, badge: 'Pulsuz' },
    { id: 'student_paid_tests', label: 'Ödənişli testlər', icon: Sparkles, badge: '5 AZN' },
    { id: 'student_purchased_tests', label: 'Aldığım testlər', icon: CheckCircle2 },
    { id: 'results', label: 'Test nəticələrim', icon: BarChart3 },
  ];

  // Admin flat Lingora menu
  const adminItems: FlatNavItem[] = [
    { id: 'stats', label: 'Ümumi göstəricilər', icon: TrendingUp },
    { id: 'users', label: 'İstifadəçi hesabları', icon: Users2 },
    { id: 'activation_codes', label: 'Aktivasiya kodları', icon: Key },
    { id: 'district_schools', label: 'Rayonlar və məktəblər', icon: GraduationCap },
    { id: 'admin_store', label: 'Test Mağazası', icon: ShoppingBag },
    { id: 'subscriptions', label: 'Ödənişlər və Abunəlik', icon: Shield },
    { id: 'rfo_olympiads', label: 'RFO Olimpiadaları', icon: Trophy },
    { id: 'packages', label: 'Paketlər və Tariflər', icon: CreditCard },
    { id: 'audit', label: 'Əməliyyat tarixçəsi', icon: History },
  ];

  const homeTarget = role === 'student' ? 'student_home' : role === 'admin' ? 'users' : 'dashboard';

  const activeRoleIcon =
    role === 'admin' ? Shield : role === 'student' ? BookOpen : GraduationCap;
  const ActiveRoleIcon = activeRoleIcon;

  const renderTeacherItem = (cat: (typeof TEACHER_CATEGORIES)[number]) => {
    const Icon = cat.icon;
    const isDisabled = Boolean(cat.disabled);
    const isActive = !isDisabled && (activeTab === cat.id || parentCategory === cat.id);
    const itemLabel = cat.title[lang];
    const hasSub = cat.subItems.length > 0;
    const badgeText = isDisabled ? (cat.comingSoonBadge?.[lang] || soonLabel[lang]) : undefined;

    return (
      <button
        key={cat.id}
        type="button"
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        onClick={() => {
          if (!isDisabled) onSelectTab(cat.id);
        }}
        className={`w-full h-11 flex items-center justify-between px-1.5 rounded-2xl text-[13px] antialiased transition-colors duration-150 group relative overflow-hidden ${
          isDisabled
            ? 'opacity-55 cursor-not-allowed text-slate-500 dark:text-slate-400 font-medium'
            : isActive
              ? 'brand-soft text-[#1677FF] font-bold dark:text-[#9FC8FF] cursor-pointer'
              : 'text-slate-600 dark:text-slate-300 hover:bg-[#F1F4FE] dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white font-medium cursor-pointer'
        }`}
        title={isDisabled ? `${itemLabel} — ${badgeText}` : itemLabel}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 transition-colors duration-150 ${
              isDisabled
                ? 'text-amber-500/80 dark:text-amber-400/75'
                : isActive
                  ? 'brand-grad text-white shadow-[0_6px_14px_-6px_rgba(111,125,255,0.9)]'
                  : 'text-slate-400 dark:text-slate-400 group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF]'
            }`}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <span
            className={`truncate whitespace-nowrap transition-opacity duration-150 ${
              isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
            }`}
          >
            {itemLabel}
          </span>
        </div>

        {!isCollapsed && isDisabled && badgeText && (
          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 shrink-0 mr-1">
            {badgeText}
          </span>
        )}

        {!isCollapsed && !isDisabled && hasSub && (
          <ChevronRight
            className={`w-3.5 h-3.5 shrink-0 mr-1 transition-transform duration-200 group-hover:translate-x-0.5 ${
              isActive ? 'text-[#1677FF] dark:text-[#60A9FF]' : 'text-slate-400 dark:text-slate-500'
            }`}
          />
        )}
      </button>
    );
  };

  const renderFlatItem = (item: FlatNavItem) => {
    const Icon = item.icon;
    const isDisabled = Boolean(item.disabled);
    const isActive = !isDisabled && activeTab === item.id;
    const rawTitle = getTabTitle(item.id, lang);
    const itemLabel = rawTitle && rawTitle !== item.id ? rawTitle : item.label;
    const badgeText = isDisabled ? (item.comingSoonBadge?.[lang] || soonLabel[lang]) : item.badge;

    return (
      <button
        key={item.id}
        type="button"
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        onClick={() => {
          if (!isDisabled) onSelectTab(item.id);
        }}
        className={`w-full h-11 flex items-center justify-between px-1.5 rounded-2xl text-[13px] antialiased transition-colors duration-150 group relative overflow-hidden ${
          isDisabled
            ? 'opacity-55 cursor-not-allowed text-slate-500 dark:text-slate-400 font-medium'
            : isActive
              ? 'brand-soft text-[#1677FF] font-bold dark:text-[#9FC8FF] cursor-pointer'
              : 'text-slate-600 dark:text-slate-300 hover:bg-[#F1F4FE] dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white font-medium cursor-pointer'
        }`}
        title={isDisabled ? `${itemLabel} — ${badgeText}` : itemLabel}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 transition-colors duration-150 ${
              isDisabled
                ? 'text-amber-500/80 dark:text-amber-400/75'
                : isActive
                  ? 'brand-grad text-white shadow-[0_6px_14px_-6px_rgba(111,125,255,0.9)]'
                  : 'text-slate-400 dark:text-slate-400 group-hover:text-[#1677FF] dark:group-hover:text-[#60A9FF]'
            }`}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <span
            className={`truncate whitespace-nowrap transition-opacity duration-150 ${
              isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
            }`}
          >
            {itemLabel}
          </span>
        </div>

        {!isCollapsed && badgeText && (
          <span
            className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 mr-1 ${
              isDisabled
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                : badgeText === 'Pulsuz' || badgeText === 'Yeni'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : badgeText === 'PRO'
                    ? 'bg-[#1677FF]/12 text-[#1677FF] dark:text-[#60A9FF]'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {badgeText}
          </span>
        )}
      </button>
    );
  };

  const footerUtils: FlatNavItem[] =
    role === 'student'
      ? [
          { id: 'profile', label: getTabTitle('profile', lang) || 'Şəxsi Məlumatlar', icon: UserCheck },
          { id: 'settings', label: getTabTitle('settings', lang) || 'Parametrlər', icon: Settings },
          { id: 'about', label: getTabTitle('about', lang) || 'Haqqında', icon: Info },
        ]
      : [
          { id: 'settings', label: getTabTitle('settings', lang) || 'Parametrlər', icon: Settings },
          { id: 'about', label: getTabTitle('about', lang) || 'Haqqında', icon: Info },
        ];

  return (
    <aside
      className={`app-sidebar relative m-3 mr-0 h-[calc(100%-24px)] rounded-[24px] bg-white/85 dark:bg-[#111B2E]/90 backdrop-blur-xl border border-white dark:border-[rgba(148,184,238,0.14)] shadow-[0_24px_48px_-32px_rgba(22,119,255,0.55)] flex flex-col justify-between select-none overflow-hidden transition-[width] duration-200 ease-out z-30 ${
        isCollapsed ? 'w-[72px]' : 'w-[252px]'
      } ${className}`}
    >
      {/* ============================================================== */}
      {/* 1. EDUNEX LOQOSU                                               */}
      {/* ============================================================== */}
      <div className="relative shrink-0 px-[18px] pt-4 pb-1 flex items-center">
        <button
          type="button"
          onClick={() => onSelectTab(homeTarget)}
          className="flex items-center gap-2.5 cursor-pointer group min-w-0 text-left"
          title="Bilora - Ana Səhifə"
        >
          <BiloraMark className="size-9 shrink-0 drop-shadow-[0_4px_8px_rgba(47,99,232,0.22)] group-hover:scale-105 transition-transform duration-200" />
          <div
            className={`min-w-0 flex flex-col whitespace-nowrap transition-opacity duration-150 ${
              isCollapsed ? 'opacity-0 w-0 overflow-hidden pointer-events-none' : 'opacity-100'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[16px] tracking-tight text-slate-900 dark:text-white">
                Bilora
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal truncate">
              Təhsil platforması
            </span>
          </div>
        </button>
      </div>

      {/* ============================================================== */}
      {/* 2. MENYU ELEMENTLƏRİ — LİNGORA TEMİZ DÜZ SİYAHI                */}
      {/* ============================================================== */}
      <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 pt-1 pb-2.5 scrollbar-thin flex flex-col justify-between gap-3">
        <div className="p-1 flex flex-col gap-0.5">
          {role === 'teacher'
            ? TEACHER_CATEGORIES.map(renderTeacherItem)
            : role === 'student'
              ? studentItems.map(renderFlatItem)
              : adminItems.map(renderFlatItem)}
          {/* Parametrlər və Haqqında — eyni siyahının davamı, ayrıca blok yoxdur */}
          {footerUtils.map((util) => renderFlatItem(util))}
        </div>

        {/* Sürətli Lingora aksiyası — scroll sahəsinin içində, menyunu sıxmır */}
        {!isCollapsed && !promoHidden && (role === 'teacher' || role === 'student') && (
          <div className="px-1 pb-1">
            <div className="relative overflow-hidden rounded-[20px] p-3.5 border border-white dark:border-[rgba(148,184,238,0.14)] flex flex-col items-start text-left gap-2 bg-[radial-gradient(90%_70%_at_0%_0%,rgba(235,169,192,0.35)_0%,transparent_60%),radial-gradient(90%_70%_at_100%_0%,rgba(159,211,242,0.45)_0%,transparent_62%),linear-gradient(180deg,#F3F5FC_0%,#FFFFFF_100%)] dark:bg-[radial-gradient(90%_70%_at_0%_0%,rgba(139,124,255,0.25)_0%,transparent_60%),linear-gradient(180deg,#14213A_0%,#111B2E_100%)]">
              <button
                type="button"
                onClick={hidePromo}
                aria-label="Bağla"
                title="Bağla"
                className="absolute top-2.5 right-2.5 size-6 rounded-full grid place-items-center text-slate-400 hover:text-slate-700 hover:bg-white/70 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
              <div className="flex items-center gap-2 pr-6">
                <div className="size-7 rounded-[10px] brand-grad text-white flex items-center justify-center shrink-0">
                  <Sparkles className="size-3.5" />
                </div>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {role === 'teacher' ? 'AI Test Studio' : 'Sınaq Portalı'}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug">
                {role === 'teacher'
                  ? 'Saniyələr içində DİM və ARTİ formatlı test yarat'
                  : 'Yeni sınaqlarla biliklərini yoxla və irəlilə'}
              </p>
              <button
                type="button"
                onClick={() => onSelectTab(role === 'teacher' ? 'ai_test' : 'enter_test')}
                className="w-full h-9 px-3 rounded-full bg-[#1677FF] text-white text-xs font-bold active:scale-[.975] transition-transform cursor-pointer"
              >
                {role === 'teacher' ? 'AI ilə Yarat' : 'İmtahana Başla'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 4. SIDEBAR FOOTER — YALNIZ İKON İLƏ YIĞCAMLAŞDIRMA              */}
      {/* ============================================================== */}
      <div className="relative px-2 py-2 flex flex-col shrink-0 overflow-hidden">
        <div className="px-1.5 flex flex-col">
          {onToggleCollapse && (
            <div
              className={`px-1.5 flex items-center ${
                isCollapsed ? 'justify-center' : 'justify-end'
              }`}
            >

              <button
                type="button"
                onClick={onToggleCollapse}
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-slate-400 hover:text-[#155EEF] hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:hover:text-blue-400 transition-colors cursor-pointer"
                title={
                  isCollapsed
                    ? UI_TRANSLATIONS.expandPanel[lang] || 'Genişləndir'
                    : UI_TRANSLATIONS.collapsePanel[lang] || 'Paneli yığcamlaşdır'
                }
                aria-label={
                  isCollapsed
                    ? UI_TRANSLATIONS.expandPanel[lang] || 'Genişləndir'
                    : UI_TRANSLATIONS.collapsePanel[lang] || 'Paneli yığcamlaşdır'
                }
              >
                {isCollapsed ? (
                  <PanelLeft className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
