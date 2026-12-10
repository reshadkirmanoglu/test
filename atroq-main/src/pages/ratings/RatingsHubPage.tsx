// src/pages/ratings/RatingsHubPage.tsx
// EDUNEX Bütün Reytinqlər və Monitorinq Sistemi – Əsas İdarəetmə Paneli (Tələb 3)

import React from 'react';
import {
  School,
  Award,
  Users2,
  MapPin,
  Building2,
  FileCheck2,
  LineChart,
  Trophy,
  GraduationCap,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { User } from '../../types';

interface RatingsHubPageProps {
  user: User;
  onNavigateTab: (tab: string, params?: Record<string, string>) => void;
}

export const RatingsHubPage: React.FC<RatingsHubPageProps> = ({
  user: _user,
  onNavigateTab
}) => {
  const categories = [
    {
      id: 'schools',
      number: '1',
      title: 'Məktəblər üzrə reytinqlər',
      icon: School,
      color: 'from-blue-600 to-indigo-600',
      badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      description: 'Naxçıvan MR-in 195 tam orta, əsas orta məktəbləri və liseylərinin akademik göstəriciləri, bal və faiz sıralaması.',
      links: [
        { label: 'Ümumi Məktəblərarası Reytinq', tab: 'rating_schools' },
        { label: 'Lisey və Gimnaziyaların Reytinqi', tab: 'rating_schools', params: { type: 'lisey' } },
        { label: 'Rayon Məktəbləri Reytinqi', tab: 'rating_schools', params: { type: 'rayon' } }
      ]
    },
    {
      id: 'students',
      number: '2',
      title: 'Şagirdlər üzrə reytinqlər',
      icon: Award,
      color: 'from-amber-500 to-orange-600',
      badgeColor: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      description: 'Şagirdlərin imtahan və monitorinq nəticələrinə, sinif və fənn nailiyyətlərinə görə fərdi reytinq cədvəlləri.',
      links: [
        { label: 'Ümumi Şagird Reytinqi', tab: 'rating_students_general' },
        { label: 'İmtahan Nəticələrinə Görə Reytinq', tab: 'rating_students_exams' },
        { label: 'Monitorinq Nəticələrinə Görə Reytinq', tab: 'rating_students_monitoring' },
        { label: 'Siniflər Üzrə Şagird Reytinqi', tab: 'rating_students_grades' },
        { label: 'Fənlər Üzrə Şagird Reytinqi', tab: 'rating_students_subjects' }
      ]
    },
    {
      id: 'districts',
      number: '3',
      title: 'Rayonlar üzrə reytinqlər',
      icon: MapPin,
      color: 'from-purple-600 to-indigo-700',
      badgeColor: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800',
      description: 'Naxçıvanın 7 inzibati rayonunun (Babək, Şərur, Ordubad, Culfa, Kəngərli, Şahbuz, Sədərək) akademik müqayisəsi.',
      links: [
        { label: 'Rayonlararası Reytinq Cədvəli', tab: 'rating_districts' },
        { label: 'Rayonlararası Statistik Müqayisə & Diaqram', tab: 'statistical_district_comparison' },
        { label: 'Rayon Statistikası & Məktəb Diaqramı', tab: 'statistical_district', params: { district: 'Naxçıvan şəhəri' } }
      ]
    },
    {
      id: 'cities',
      number: '4',
      title: 'Şəhərlər üzrə reytinqlər',
      icon: Building2,
      color: 'from-cyan-600 to-blue-600',
      badgeColor: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
      description: 'Naxçıvan şəhəri və rayon mərkəzi şəhərlərinin təhsil müəssisələrinin göstəriciləri və sıralaması.',
      links: [
        { label: 'Şəhərlər Üzrə Reytinq Cədvəli', tab: 'rating_cities' }
      ]
    },
    {
      id: 'exams',
      number: '5',
      title: 'İmtahanlar üzrə reytinqlər',
      icon: FileCheck2,
      color: 'from-rose-600 to-pink-600',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      description: 'Platformada keçirilmiş bütün DİM sınaqları və buraxılış imtahanlarının fərdi nəticələri və sıralaması.',
      links: [
        { label: 'Bütün İmtahanların Reytinqləri', tab: 'rating_exams' }
      ]
    },
    {
      id: 'monitorings',
      number: '6',
      title: 'Monitorinqlər üzrə reytinqlər',
      icon: LineChart,
      color: 'from-violet-600 to-purple-600',
      badgeColor: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800',
      description: 'Rəsmi dövlət qiymətləndirmə monitorinqləri. Hər monitorinqin özünəməxsus ayrıca nəticə və reytinq səhifəsi.',
      links: [
        { label: 'Bütün Monitorinqlərin Reytinqləri', tab: 'rating_monitorings' },
        { label: '9-cu Sinif Monitorinqi (Excel Nəticələr)', tab: 'rating_monitoring_detail', params: { id: 'excel-mon-9-9-sinif-monitorig-neticeler' } },
        { label: 'XI Sinif Buraxılış Monitorinqi-3 (2026-02-21)', tab: 'rating_monitoring_detail', params: { id: '22' } }
      ]
    },
    {
      id: 'other',
      number: '7',
      title: 'Hərbi və xüsusi liseylərə qəbul',
      icon: Trophy,
      color: 'from-amber-500 to-orange-600',
      badgeColor: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      description: 'Heydər Əliyev adına Hərbi Liseyə və digər xüsusi təmayüllü liseylərə qəbul statistikası və sıralamalar.',
      links: [
        { label: 'Heydər Əliyev Hərbi Liseyinə Qəbul Reytinqi', tab: 'rating_other', params: { category: 'lyceum' } }
      ]
    },
    {
      id: 'admissions',
      number: '8',
      title: 'Qəbul statistikası və reytinqləri',
      icon: GraduationCap,
      color: 'from-teal-600 to-emerald-700',
      badgeColor: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800',
      description: '11 və 9 illik təhsil bazasında məzunların Ali Məktəb və Kolleclərə unikal qəbul faizləri və məktəb reytinqi.',
      links: [
        { label: '11 illik: Ali Məktəbə Qəbul Reytinqi', tab: 'rating_adm_11_he' },
        { label: '11 illik: Kollecə Qəbul Reytinqi', tab: 'rating_adm_11_college' },
        { label: '11 illik: Ali Məktəb + Kollec Ümumi Unikal Qəbul', tab: 'rating_adm_11_total' },
        { label: '9 illik: Kollec Qəbul Reytinqi', tab: 'rating_adm_9_college' },
        { label: 'Ali Təhsil Müəssisələri və Kolleclər Reytinqi', tab: 'statistical_higher_education' },
        { label: 'Statistik Məlumatların Excel İdxalı (Admin)', tab: 'admin_statistical_upload' }
      ]
    }
  ];

  return (
    <div className="w-full min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-800 dark:text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-sky-50 dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 border border-indigo-100 dark:border-slate-800 rounded-3xl p-6 sm:p-8 text-slate-900 dark:text-white shadow-xl relative overflow-hidden transition-colors">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-indigo-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-400/30 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-3 backdrop-blur-sm shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>Bilora Mərkəzi Reytinq Portalı</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white mb-2">
            Bütün Reytinq və Monitorinq Sistemi
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            Platformada mövcud olan bütün məktəb, şagird, müəllim, rayon, şəhər, imtahan, monitorinq və ali məktəb qəbulu göstəricilərinin müstəqil səhifələri.
          </p>
        </div>

        {/* Quick Summary Badges */}
        <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-white/80 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xs dark:shadow-none">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Ümumi Məktəb</div>
            <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">195 Məktəb</div>
          </div>
          <div className="p-3 bg-white/80 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xs dark:shadow-none">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Rayon və Şəhər</div>
            <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">8 İnzibati Ərazi</div>
          </div>
          <div className="p-3 bg-white/80 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xs dark:shadow-none">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">İştirakçı Nəticələri</div>
            <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">5,975+ Qeyd</div>
          </div>
          <div className="p-3 bg-white/80 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xs dark:shadow-none">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Reytinq Kateqoriyası</div>
            <div className="text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">9 Kateqoriya</div>
          </div>
        </div>
      </div>

      {/* 9 Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <div
              key={cat.id}
              className="atroq-card atroq-card-hover p-5 sm:p-6 shadow-xs flex flex-col justify-between group"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-white shadow-md shadow-cyan-500/10`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${cat.badgeColor}`}>
                    #{cat.number} Bölmə
                  </span>
                </div>

                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                  {cat.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {cat.description}
                </p>

                {/* Sub-links */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  {cat.links.map((link, lIdx) => (
                    <button
                      key={lIdx}
                      onClick={() => onNavigateTab(link.tab, link.params)}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span>{link.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Primary action */}
              <div className="mt-4 pt-3">
                <button
                  onClick={() => onNavigateTab(cat.links[0].tab, cat.links[0].params)}
                  className="atroq-btn-primary w-full py-2.5 px-4 text-xs"
                >
                  <span>Səhifəni Aç</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
