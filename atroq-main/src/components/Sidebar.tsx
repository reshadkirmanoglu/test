// src/components/Sidebar.tsx
// ATROQ EDUNEX - Lingora-Inspired Clean SaaS Navigation Sidebar
// Bütün ikonlar həm açıq (252px), həm bağlı (72px) rejimdə eyni x=36px mərkəz xəttinə sabit bağlanıb.

import React from 'react';
import { UserRole } from '../types';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { getTabTitle, UI_TRANSLATIONS, type SupportedLang } from '../lib/navTranslations';
import { TEACHER_CATEGORIES, getTeacherParentCategory } from '../lib/teacherCategories';
import {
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
  | 'lesson_plans'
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
        className={`w-full h-8.5 flex items-center justify-between px-1.5 rounded-xl text-[12.5px] antialiased harmony-glass-item group relative overflow-hidden ${
          isDisabled
            ? 'opacity-55 cursor-not-allowed text-slate-500 dark:text-slate-400 font-medium'
            : isActive
              ? 'harmony-glass-item-active text-[#0050B3] dark:text-[#7CC0FF] font-bold cursor-pointer'
              : 'text-slate-800 dark:text-slate-100 hover:text-slate-950 dark:hover:text-white font-medium cursor-pointer'
        }`}
        title={isDisabled ? `${itemLabel} — ${badgeText}` : itemLabel}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 flex items-center justify-center shrink-0 transition-colors duration-200 ${
              isDisabled
                ? 'text-amber-500/80 dark:text-amber-400/75'
                : isActive
                  ? 'text-[#1677FF] dark:text-[#69B1FF]'
                  : 'text-[#1677FF]/75 dark:text-[#60A9FF]/80 group-hover:text-[#1677FF] dark:group-hover:text-[#69B1FF]'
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
        className={`w-full h-8.5 flex items-center justify-between px-1.5 rounded-xl text-[12.5px] antialiased harmony-glass-item group relative overflow-hidden ${
          isDisabled
            ? 'opacity-55 cursor-not-allowed text-slate-500 dark:text-slate-400 font-medium'
            : isActive
              ? 'harmony-glass-item-active text-[#0050B3] dark:text-[#7CC0FF] font-bold cursor-pointer'
              : 'text-slate-800 dark:text-slate-100 hover:text-slate-950 dark:hover:text-white font-medium cursor-pointer'
        }`}
        title={isDisabled ? `${itemLabel} — ${badgeText}` : itemLabel}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 flex items-center justify-center shrink-0 transition-colors duration-200 ${
              isDisabled
                ? 'text-amber-500/80 dark:text-amber-400/75'
                : isActive
                  ? 'text-[#1677FF] dark:text-[#69B1FF]'
                  : 'text-[#1677FF]/75 dark:text-[#60A9FF]/80 group-hover:text-[#1677FF] dark:group-hover:text-[#69B1FF]'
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

  const footerUtils =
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
      className={`relative bg-white/40 dark:bg-[#0B1426]/55 backdrop-blur-xl border-r border-[#0B1938]/55 dark:border-[#172E66]/80 shadow-[4px_0_24px_-8px_rgba(15,23,42,0.08)] dark:shadow-[4px_0_28px_-8px_rgba(0,0,0,0.45)] flex flex-col justify-between select-none overflow-x-hidden transition-[width] duration-200 ease-out z-30 ${
        isCollapsed ? 'w-[66px]' : 'w-[224px]'
      } ${className}`}
    >
      {/* ============================================================== */}
      {/* 1. EDUNEX LOQOSU                                               */}
      {/* ============================================================== */}
      <div className="relative h-16 shrink-0 px-[18px] border-b border-white/45 dark:border-white/10 flex items-center overflow-hidden">
        <div
          onClick={() => onSelectTab(homeTarget)}
          className="flex items-center gap-2.5 cursor-pointer group min-w-0"
          title="ATROQ EDUNEX - Ana Səhifə"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1677FF] via-[#2B8CFF] to-[#5B8DEF] text-white flex items-center justify-center shadow-md shadow-[#1677FF]/25 group-hover:scale-105 transition-transform duration-200 shrink-0">
            <Sparkle className="w-4.5 h-4.5 fill-white/95 text-white" />
          </div>
          <div
            className={`min-w-0 flex flex-col whitespace-nowrap transition-opacity duration-150 ${
              isCollapsed ? 'opacity-0 w-0 overflow-hidden pointer-events-none' : 'opacity-100'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[15px] tracking-tight text-slate-900 dark:text-white group-hover:text-[#155EEF] dark:group-hover:text-blue-400 transition-colors">
                ATROQ
              </span>
              <span className="text-[12px] font-semibold tracking-tight text-[#155EEF] dark:text-blue-400">
                Edunex
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal truncate">
              Təhsil platforması
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. MENYU ELEMENTLƏRİ — HARMONYOS FROSTED GLASS QRUPLAR          */}
      {/* ============================================================== */}
      <div className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 py-1.5 scrollbar-thin flex flex-col gap-1">
        {role === 'teacher' ? (
          <>
            <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
              {!isCollapsed && (
                <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
                  {lang === 'en' ? 'Main' : lang === 'ru' ? 'Основное' : 'Əsas'}
                </div>
              )}
              {['dashboard', 'cat_test_engineering', 'reels']
                .map((id) => TEACHER_CATEGORIES.find((c) => c.id === id))
                .filter((c): c is (typeof TEACHER_CATEGORIES)[number] => Boolean(c))
                .map(renderTeacherItem)}
            </div>

            <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
              {!isCollapsed && (
                <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
                  {lang === 'en' ? 'Tests & Teaching' : lang === 'ru' ? 'Тесты и обучение' : 'Test və Tədris'}
                </div>
              )}
              {[
                ...TEACHER_CATEGORIES.filter((c) => c.id === 'lesson_plans'),
                ...TEACHER_CATEGORIES.filter((c) => c.id === 'teacher_lessons'),
                ...TEACHER_CATEGORIES.filter(
                  (c) => !['dashboard', 'lesson_plans', 'teacher_lessons', 'reels', 'cat_test_engineering'].includes(c.id)
                ),
              ].map(renderTeacherItem)}
            </div>
          </>
        ) : role === 'student' ? (
          <>
            <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
              {!isCollapsed && (
                <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
                  {lang === 'en' ? 'Main' : lang === 'ru' ? 'Основное' : 'Əsas'}
                </div>
              )}
              {studentItems.slice(0, 3).map(renderFlatItem)}
            </div>

            <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
              {!isCollapsed && (
                <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
                  {lang === 'en' ? 'Tests & Results' : lang === 'ru' ? 'Тесты и результаты' : 'Testlər və Nəticələr'}
                </div>
              )}
              {studentItems.slice(3).map(renderFlatItem)}
            </div>
          </>
        ) : (
          <>
            <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
              {!isCollapsed && (
                <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
                  {lang === 'en' ? 'Management' : lang === 'ru' ? 'Управление' : 'İdarəetmə'}
                </div>
              )}
              {adminItems.slice(0, 4).map(renderFlatItem)}
            </div>

            <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
              {!isCollapsed && (
                <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
                  {lang === 'en' ? 'Store & Finance' : lang === 'ru' ? 'Магазин и финансы' : 'Mağaza və Maliyyə'}
                </div>
              )}
              {adminItems.slice(4).map(renderFlatItem)}
            </div>
          </>
        )}
      </div>

      {/* ============================================================== */}
      {/* 4. SIDEBAR FOOTER — AYRICA HARMONYOS GLASS QRUPU               */}
      {/* ============================================================== */}
      <div className="relative px-2 py-1.5 border-t border-white/45 dark:border-white/10 flex flex-col gap-1 shrink-0 overflow-hidden">
        <div className="harmony-glass-group p-1 flex flex-col gap-0 rounded-2xl bg-white/75 dark:bg-[#0F1B33]/72 backdrop-blur-md border border-slate-500/25 dark:border-slate-500/30 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
          {!isCollapsed && (
            <div className="px-2 pt-0.5 pb-0 text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300/90">
              {lang === 'en' ? 'System' : lang === 'ru' ? 'Система' : 'Sistem'}
            </div>
          )}
          {footerUtils.map((util) => {
            const UtilIcon = util.icon;
            const isUtilActive = activeTab === util.id;
            return (
              <button
                key={util.id}
                type="button"
                onClick={() => onSelectTab(util.id)}
                className={`w-full h-8 flex items-center gap-2.5 px-1.5 rounded-xl text-[12px] font-semibold harmony-glass-item cursor-pointer overflow-hidden group ${
                  isUtilActive
                    ? 'harmony-glass-item-active text-[#0050B3] dark:text-[#7CC0FF] font-bold'
                    : 'text-slate-800 dark:text-slate-100 hover:text-slate-950 dark:hover:text-white'
                }`}
                title={util.label}
              >
                <div
                  className={`w-8 h-8 flex items-center justify-center shrink-0 transition-colors duration-200 ${
                    isUtilActive
                      ? 'text-[#1677FF] dark:text-[#69B1FF]'
                      : 'text-[#1677FF]/75 dark:text-[#60A9FF]/80 group-hover:text-[#1677FF] dark:group-hover:text-[#69B1FF]'
                  }`}
                >
                  <UtilIcon className="w-[18px] h-[18px]" />
                </div>
                <span
                  className={`truncate whitespace-nowrap transition-opacity duration-150 ${
                    isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'
                  }`}
                >
                  {util.label}
                </span>
              </button>
            );
          })}

          {onToggleCollapse && (
            <div
              className={`pt-1.5 mt-1 border-t border-slate-200/70 dark:border-white/10 px-1.5 flex items-center ${
                isCollapsed ? 'justify-center' : 'justify-between'
              }`}
            >
              {!isCollapsed && (
                <div
                  className="w-2 h-2 rounded-full bg-emerald-500 ml-1.5"
                  title={UI_TRANSLATIONS.systemActive[lang] || 'Sistem aktivdir'}
                />
              )}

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
