// src/pages/RegionalStatsPage.tsx
// EDUNEX – Naxçıvan Muxtar Respublikası Regional Təhsil Statistikası və Akademik Reytinq Sistemi
// 3 MƏRHƏLƏLİ STATİSTİKA: ŞAGİRD REYTİNQİ, MƏKTƏBLƏRARASI REYTİNQ VƏ RAYONLARARASI MÜQAYİSƏ SİSTEMİ
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { User } from '../types';
import { api } from '../lib/api';
import {
  NAKHCHIVAN_DISTRICTS,
  MONITORING_GRADES,
  ALL_GRADES,
  MONITORING_SUBJECTS,
  MONITORING_PERIODS,
  DistrictRecord,
  SchoolRecord,
  StudentRankingItem,
  NmrOverviewStats,
  SchoolRecordItem,
  getAllSchools,
  saveSchool
} from '../lib/nakhchivanData';
import {
  calculateRegionalAnalytics,
  filterRegionalData,
  filterStudentRankings,
  getSessionMonitoringIndex,
  isMatchingSubject,
  isMatchingSchool
} from '../lib/regionalAnalytics';
import { exportRegionalStatsToExcel } from '../lib/export-utils';
import {
  Award,
  Building2,
  GraduationCap,
  TrendingUp,
  FileSpreadsheet,
  Printer,
  Search,
  Filter,
  BarChart3,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  CheckCircle2,
  Sparkles,
  School,
  Clock,
  Calendar,
  X,
  SlidersHorizontal,
  PlusCircle,
  ShieldCheck,
  Users,
  Target,
  Trophy,
  ExternalLink,
  MoreVertical,
  ArrowRight,
  Check,
  Activity,
  Globe2,
  Sigma,
  PieChart,
  MapPin,
  Star,
  Circle
} from 'lucide-react';

interface RegionalStatsPageProps {
  user: User;
  onNavigateTab?: (tab: string) => void;
}

export type RegionalNavTab =
  | 'stage3_districts'     // 3-cü Mərhələ: Rayonlararası Reytinq və Müqayisə Diaqramı (Tələb 5 & 6)
  | 'stage2_schools'       // 2-ci Mərhələ: Rayonun Məktəbləri Arasında Reytinq (Tələb 4)
  | 'stage1_students'      // 1-ci Mərhələ: Məktəb Daxilində Şagird Reytinqi (Tələb 3)
  | 'district_profile'     // Rayon Statistikası və Analitik Profili (Tələb 1 & 9)
  | 'grade_results'        // Siniflər üzrə monitorinq nəticələri (IV, VI, IX, XI)
  | 'subject_results'      // Fənlər üzrə nəticələr
  | 'monitoring_dynamics'  // Monitorinqlərin müqayisəsi və dinamika
  | 'admin_schools';       // Məktəblərin Mərkəzi Reyestri (Admin)

// Modern Color Schemes for Nakhchivan Districts
export const DISTRICT_THEMES: Record<string, {
  gradient: string;
  badgeBg: string;
  textColor: string;
  glow: string;
  borderColor: string;
  softBg: string;
}> = {
  'Naxçıvan şəhəri': {
    gradient: 'from-indigo-600 via-indigo-500 to-indigo-400',
    badgeBg: 'bg-indigo-600 text-white',
    textColor: 'text-indigo-600 dark:text-indigo-400',
    glow: 'shadow-indigo-500/30',
    borderColor: 'border-indigo-400',
    softBg: 'bg-indigo-50 dark:bg-indigo-950/40'
  },
  'Babək rayonu': {
    gradient: 'from-blue-600 via-sky-500 to-cyan-400',
    badgeBg: 'bg-blue-600 text-white',
    textColor: 'text-blue-600 dark:text-blue-400',
    glow: 'shadow-blue-500/30',
    borderColor: 'border-blue-400',
    softBg: 'bg-blue-50 dark:bg-blue-950/40'
  },
  'Şərur rayonu': {
    gradient: 'from-emerald-600 via-teal-500 to-teal-400',
    badgeBg: 'bg-emerald-600 text-white',
    textColor: 'text-emerald-600 dark:text-emerald-400',
    glow: 'shadow-emerald-500/30',
    borderColor: 'border-emerald-400',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/40'
  },
  'Ordubad rayonu': {
    gradient: 'from-amber-500 via-orange-500 to-rose-400',
    badgeBg: 'bg-amber-500 text-white',
    textColor: 'text-amber-600 dark:text-amber-400',
    glow: 'shadow-amber-500/30',
    borderColor: 'border-amber-400',
    softBg: 'bg-amber-50 dark:bg-amber-950/40'
  },
  'Culfa rayonu': {
    gradient: 'from-purple-600 via-fuchsia-500 to-pink-400',
    badgeBg: 'bg-purple-600 text-white',
    textColor: 'text-purple-600 dark:text-purple-400',
    glow: 'shadow-purple-500/30',
    borderColor: 'border-purple-400',
    softBg: 'bg-purple-50 dark:bg-purple-950/40'
  },
  'Kəngərli rayonu': {
    gradient: 'from-teal-600 via-cyan-500 to-sky-400',
    badgeBg: 'bg-teal-600 text-white',
    textColor: 'text-teal-600 dark:text-teal-400',
    glow: 'shadow-teal-500/30',
    borderColor: 'border-teal-400',
    softBg: 'bg-teal-50 dark:bg-teal-950/40'
  },
  'Şahbuz rayonu': {
    gradient: 'from-rose-600 via-pink-500 to-orange-400',
    badgeBg: 'bg-rose-600 text-white',
    textColor: 'text-rose-600 dark:text-rose-400',
    glow: 'shadow-rose-500/30',
    borderColor: 'border-rose-400',
    softBg: 'bg-rose-50 dark:bg-rose-950/40'
  },
  'Sədərək rayonu': {
    gradient: 'from-violet-600 via-purple-500 to-indigo-400',
    badgeBg: 'bg-violet-600 text-white',
    textColor: 'text-violet-600 dark:text-violet-400',
    glow: 'shadow-violet-500/30',
    borderColor: 'border-violet-400',
    softBg: 'bg-violet-50 dark:bg-violet-950/40'
  }
};

/**
 * Şagird adının formatlaşdırılması:
 * Təkrar soyadları aradan qaldırır və ata adını əlavə edir.
 * Məs: "Nargilə Seyidzadə Müşviq qızı", "Kamal Hüseynov Uğur oğlu"
 */
export function formatStudentDisplayName(st: {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  fatherName?: string;
}): string {
  const first = (st.firstName || '').trim();
  const last = (st.lastName || '').trim();
  const father = (st.fatherName || '').trim();

  if (first && last) {
    let cleanFirst = first;
    if (cleanFirst.toLowerCase().endsWith(last.toLowerCase())) {
      cleanFirst = cleanFirst.slice(0, cleanFirst.length - last.length).trim();
    }
    const parts = [cleanFirst, last];
    if (father) parts.push(father);
    return parts.filter(Boolean).join(' ');
  }

  let name = (st.fullName || '').trim();
  const words = name.split(/\s+/);
  const deduped: string[] = [];
  for (let i = 0; i < words.length; i++) {
    if (i === 0 || words[i].toLowerCase() !== words[i - 1].toLowerCase()) {
      deduped.push(words[i]);
    }
  }
  let result = deduped.join(' ');
  if (father && !result.toLowerCase().includes(father.toLowerCase())) {
    result += ` ${father}`;
  }
  return result;
}

/**
 * Sinif uyğunluğunun yoxlanması (1-dən 11-ə kimi və Bütün siniflər)
 */
export function matchesGrade(gradeStr: any, targetGrade: string): boolean {
  if (!targetGrade || targetGrade === 'Bütün siniflər') return true;
  if (!gradeStr) return false;
  const s = String(gradeStr).trim().toLowerCase();
  const t = targetGrade.toLowerCase().replace(' sinif', '').trim();

  const romanToNum: Record<string, string> = {
    'i': '1', 'ii': '2', 'iii': '3', 'iv': '4', 'v': '5', 'vi': '6',
    'vii': '7', 'viii': '8', 'ix': '9', 'x': '10', 'xi': '11'
  };
  const numToRoman: Record<string, string> = {
    '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v', '6': 'vi',
    '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x', '11': 'xi'
  };

  const num = romanToNum[t] || t;
  const rom = numToRoman[t] || t;

  const tokens = s.replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(Boolean);
  if (tokens.includes(num) || tokens.includes(rom)) return true;
  for (const tok of tokens) {
    if (tok.startsWith(num) && (tok.length === num.length + 1 || tok.startsWith(num + '-'))) {
      return true;
    }
  }
  return false;
}

/**
 * Məktəbin toplanan orta balının hesablanması (Maksimum 300 bal)
 */
export function getSchoolAvgScore(sch: SchoolRecord): number {
  if (sch.totalTestsTaken > 0 && sch.totalScore > 0) {
    return Number((sch.totalScore / sch.totalTestsTaken).toFixed(1));
  }
  if (sch.overallScore > 0) {
    return Number(((sch.overallScore * 300) / 100).toFixed(1));
  }
  return 0;
}

/**
 * Rayonun toplanan orta balının hesablanması (Maksimum 300 bal)
 */
export function getDistrictAvgScore(dist: DistrictRecord): number {
  if (dist.totalTestsTaken > 0 && dist.totalScore > 0) {
    return Number((dist.totalScore / dist.totalTestsTaken).toFixed(1));
  }
  if (dist.overallScore > 0) {
    return Number(((dist.overallScore * 300) / 100).toFixed(1));
  }
  return 0;
}

export const RegionalStatsPage: React.FC<RegionalStatsPageProps> = ({ user, onNavigateTab }) => {
  const { theme, language } = useThemeLanguage();
  const isDark = theme === 'dark';

  // Active navigation tab (Default: 1-ci Mərhələ - Şagird Reytinqi)
  const [activeTab, setActiveTab] = useState<RegionalNavTab>('stage1_students');

  // Filter & Selection states
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>('Babək rayonu');
  const [selectedSchoolName, setSelectedSchoolName] = useState<string>('Cəhri qəsəbə 2 nömrəli tam orta məktəb');
  const [studentGradeFilter, setStudentGradeFilter] = useState<string>('all');
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');

  // TƏLƏB: Cari Məktəbin Monitorinq Sütun Diaqramı Səviyyəsi: 'school' | 'district' | 'nakhchivan'
  const [comparisonLevel, setComparisonLevel] = useState<'school' | 'district' | 'nakhchivan'>('school');

  const [selectedGrade, setSelectedGrade] = useState<string>('Bütün siniflər');
  const [selectedSubject, setSelectedSubject] = useState<string>('Azərbaycan dili');
  const [selectedSubDistrict, setSelectedSubDistrict] = useState<string>('Babək rayonu');
  const [selectedSubSchool, setSelectedSubSchool] = useState<string>('all');
  const [schoolSearchInSub, setSchoolSearchInSub] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [schoolFilterDistrict, setSchoolFilterDistrict] = useState<string>('all');

  // Chart view metric for Stage 3 (Tələb 6: Sütun diaqramında həm faiz, həm orta bal)
  const [chartMetric, setChartMetric] = useState<'both' | 'overall' | 'avgScore' | 'success' | 'students'>('both');

  // Son Müqayisə Diaqramı üçün kateqoriya seçimi: 'students' | 'schools' | 'districts'
  const [comparisonCategory, setComparisonCategory] = useState<'students' | 'schools' | 'districts'>('schools');

  // Səhifələmə (Pagination) - Donma problemini aradan qaldırmaq üçün yaddaş optimallaşdırması
  const [studentPage, setStudentPage] = useState<number>(1);
  const STUDENT_PAGE_SIZE = 15;

  const [schoolPage, setSchoolPage] = useState<number>(1);
  const SCHOOL_PAGE_SIZE = 15;

  // Hovered bar tooltip state for interactive column chart
  const [hoveredChartBar, setHoveredChartBar] = useState<any | null>(null);
  const [subjectStudentPage, setSubjectStudentPage] = useState<number>(1);
  const SUBJECT_STUDENT_PAGE_SIZE = 15;

  // Context menu state for the 8 districts (Tələb 1)
  const [openDistrictMenu, setOpenDistrictMenu] = useState<string | null>(null);
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);
  const districtMenuRef = useRef<HTMLDivElement>(null);

  // Selected school detail modal
  const [modalSchool, setModalSchool] = useState<SchoolRecord | null>(null);

  // Inter-district comparison school selector
  const [comparedSchoolNames, setComparedSchoolNames] = useState<string[]>([
    'Heydər Əliyev adına Hərbi Lisey',
    'Ordubad şəhər 1 nömrəli tam orta məktəb',
    'Cəhri qəsəbə 2 nömrəli tam orta məktəb',
    'Şərur şəhər 1 nömrəli tam orta məktəb'
  ]);

  // Admin Central School Registry state
  const [schoolsList, setSchoolsList] = useState<SchoolRecordItem[]>(() => getAllSchools());
  const [newSchoolName, setNewSchoolName] = useState<string>('');
  const [newSchoolDistrict, setNewSchoolDistrict] = useState<string>('Naxçıvan şəhəri');
  const [newSchoolUtis, setNewSchoolUtis] = useState<string>('');
  const [adminSuccessMsg, setAdminSuccessMsg] = useState<string>('');

  // Pure data from real EDUNEX test sessions (No simulated/fake numbers: Tələb 7)
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState<boolean>(true);

  // Reytinq Mənbə Ayrılığı (Tələb 7 & 8: ATROQ Testləri vs Nazirlik Monitorinqləri)
  const [sourceFilter, setSourceFilter] = useState<'all' | 'atroq' | 'ministry'>('all');
  // Monitorinq Sinif Ayrılığı (Yalnız IV, VI, IX və XI monitorinq sinifləri)
  const [monitoringGradeFilter, setMonitoringGradeFilter] = useState<'all' | '4' | '6' | '9' | '11'>('all');
  // Monitorinq Mərhələsi Ayrılığı: 'all' | '1' | '2' | '3' (I, II və ya III monitorinq)
  const [monitoringPeriodFilter, setMonitoringPeriodFilter] = useState<'all' | '1' | '2' | '3'>('all');
  // Konkret İmtahan Ayrılığı: 'all' və ya konkret imtahanın adı/ID-si
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>('all');

  // Mövcud faktiki imtahanların dinamik siyahısı (Hər imtahanın iştirakçı sayı və monitorinq mərhələsi ilə)
  const availableExams = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number; period: 1 | 2 | 3; grade: string; source: string }>();
    liveSessions.forEach((s) => {
      if (!s.is_component && s.score !== null && !isNaN(Number(s.score))) {
        const rawTitle = (s.test_title || s.exam_title || s.title || 'Sınaq İmtahanı').trim();
        const p = getSessionMonitoringIndex(s);
        const grade = s.grade || '';
        const source = s.source_type || 'atroq';
        const key = `${s.exam_id || ''}___${rawTitle}`;
        if (!map.has(key)) {
          map.set(key, {
            id: s.exam_id ? String(s.exam_id) : rawTitle,
            title: rawTitle,
            count: 1,
            period: p,
            grade,
            source
          });
        } else {
          map.get(key)!.count++;
        }
      }
    });
    return Array.from(map.values());
  }, [liveSessions]);

  // Sync live database sessions from server
  useEffect(() => {
    async function fetchLiveStats() {
      try {
        setLoadingStats(true);
        const live = await api.getRegionalStats();
        if (live && live.sessions) {
          setLiveSessions(live.sessions);
        }
      } catch (e) {
        console.warn('Live regional data fetch fallback:', e);
      } finally {
        setLoadingStats(false);
      }
    }
    fetchLiveStats();
  }, []);

  // Filter sessions according to source, grade, monitoring stage and specific exam
  const filteredSessions = useMemo(() => {
    return liveSessions.filter((s) => {
      // Mənbə filtri (Nazirlik və Excel inteqrasiyası olan bütün nəticələr)
      const isMinistryOrExcel = s.source_type === 'ministry' || s.source_type === 'excel' || String(s.exam_id || '').startsWith('excel-mon');
      if (sourceFilter === 'atroq' && isMinistryOrExcel) return false;
      if (sourceFilter === 'ministry' && !isMinistryOrExcel) return false;

      // Sinif filtri: Yalnız IV, VI, IX və XI monitorinq sinifləri
      if (monitoringGradeFilter === '4') {
        const g = String(s.grade || s.grade_class || '').toLowerCase();
        if (!g.includes('4') && !g.includes('iv')) return false;
      } else if (monitoringGradeFilter === '6') {
        const g = String(s.grade || s.grade_class || '').toLowerCase();
        if ((!g.includes('6') && !g.includes('vi')) || g.includes('vii') || g.includes('viii') || g.includes('xvi')) return false;
      } else if (monitoringGradeFilter === '9') {
        const g = String(s.grade || s.grade_class || '').toLowerCase();
        if (!g.includes('9') && !g.includes('ix')) return false;
      } else if (monitoringGradeFilter === '11') {
        const g = String(s.grade || s.grade_class || '').toLowerCase();
        if (!g.includes('11') && !g.includes('xi')) return false;
      }

      // Monitorinq Mərhələsi filtri (I, II və ya III monitorinq)
      if (monitoringPeriodFilter !== 'all') {
        const p = getSessionMonitoringIndex(s);
        if (p.toString() !== monitoringPeriodFilter) return false;
      }

      // Konkret İmtahan filtri
      if (selectedExamFilter !== 'all') {
        const t = (s.test_title || s.exam_title || s.title || '').trim();
        const eId = s.exam_id ? String(s.exam_id) : '';
        if (selectedExamFilter !== eId && selectedExamFilter !== t) return false;
      }

      // İmtahanda iştirak etməyən və ya balı olmayan şagirdlər reytinqə daxil edilməsin
      if (s.score === undefined || s.score === null || isNaN(Number(s.score))) return false;

      return true;
    });
  }, [liveSessions, sourceFilter, monitoringGradeFilter, monitoringPeriodFilter, selectedExamFilter]);

  // Compute strictly from verified test completions
  const regionalData = useMemo(() => calculateRegionalAnalytics(filteredSessions), [filteredSessions]);
  const districts = regionalData.districts;
  const schools = regionalData.schools;
  const students = regionalData.students;
  const overview = regionalData.overview;

  // Optimallaşdırılmış və Keşlənmiş Fənn Analitikası (Səhifənin donmasının qarşısını alır)
  const subjectAnalytics = useMemo(() => {
    const extractScore = (st: StudentRankingItem, targetSub: string): number | null => {
      if (!st) return null;
      if (st.subjectScores) {
        if (st.subjectScores[targetSub] !== undefined && st.subjectScores[targetSub] !== null) {
          const val = Number(st.subjectScores[targetSub]);
          if (!isNaN(val)) return val;
        }
        for (const [k, v] of Object.entries(st.subjectScores)) {
          if (isMatchingSubject(k, targetSub)) {
            const num = Number(v);
            if (!isNaN(num)) return num;
          }
        }
      }
      if (st.totalScore !== undefined && st.totalScore !== null) {
        const sNum = Number(st.totalScore);
        if (!isNaN(sNum) && isMatchingSubject(selectedSubject, targetSub)) return sNum;
      }
      return null;
    };

    // 1. Addım 1: Sinfi seçin (Yalnız IV, VI, IX, XI və ya Bütün siniflər)
    const gradeStudents = selectedGrade === 'Bütün siniflər'
      ? students.filter((st) => matchesGrade(st.grade, '4') || matchesGrade(st.grade, '6') || matchesGrade(st.grade, '9') || matchesGrade(st.grade, '11'))
      : students.filter((st) => matchesGrade(st.grade, selectedGrade));

    // 2. Addım 2: Fənni seçin
    const subjectStudents = gradeStudents.filter((st) => {
      const s = extractScore(st, selectedSubject);
      return s !== null && !isNaN(s);
    });

    // Hash maps for O(1) lookups
    const distScoresMap = new Map<string, number[]>();
    const schScoresMap = new Map<string, number[]>();

    subjectStudents.forEach((st) => {
      const s = extractScore(st, selectedSubject);
      if (s !== null && !isNaN(s)) {
        if (st.district) {
          const dKey = st.district.trim();
          if (!distScoresMap.has(dKey)) distScoresMap.set(dKey, []);
          distScoresMap.get(dKey)!.push(s);
        }
        if (st.school) {
          const schKey = st.school.trim();
          if (!schScoresMap.has(schKey)) schScoresMap.set(schKey, []);
          schScoresMap.get(schKey)!.push(s);
        }
        if (st.schoolId) {
          const idKey = String(st.schoolId).trim();
          if (!schScoresMap.has(idKey)) schScoresMap.set(idKey, []);
          schScoresMap.get(idKey)!.push(s);
        }
      }
    });

    // 3. Addım 3: Rayonlar üzrə reytinq və müqayisə (Bütün 8 rayon)
    const districtStats = districts.map((d) => {
      const scores = distScoresMap.get(d.name.trim()) || distScoresMap.get(d.name) || [];
      const participantsCount = scores.length;
      let avgScore = 0;
      let maxScore = 0;
      let minScore = 0;
      if (participantsCount > 0) {
        avgScore = Number((scores.reduce((a, b) => a + b, 0) / participantsCount).toFixed(1));
        maxScore = Math.max(...scores);
        minScore = Math.min(...scores);
      } else if (d.subjectScores && d.subjectScores[selectedSubject] !== undefined) {
        avgScore = d.subjectScores[selectedSubject] || 0;
        maxScore = avgScore;
        minScore = avgScore;
      }
      return {
        ...d,
        subjectAvgScore: avgScore,
        participantsCount,
        maxScore,
        minScore,
        hasData: avgScore > 0 || participantsCount > 0
      };
    });

    const sortedDistricts = [...districtStats].sort((a, b) => {
      if (b.subjectAvgScore !== a.subjectAvgScore) {
        return b.subjectAvgScore - a.subjectAvgScore;
      }
      return b.participantsCount - a.participantsCount;
    });

    const topDistrict = sortedDistricts.find((d) => d.subjectAvgScore > 0);

    // 4. Addım 4 & 5: Rayon daxilində məktəblərin reytinqi
    const activeDistrictName = selectedSubDistrict || 'Babək rayonu';
    const districtOnlySchools = schools.filter((sch) => sch.district === activeDistrictName);

    const schoolStatsInDistrict = districtOnlySchools.map((sch) => {
      const scores = schScoresMap.get(sch.name.trim()) || (sch.id ? schScoresMap.get(String(sch.id).trim()) : null) || [];
      const participantsCount = scores.length;
      let avgScore = 0;
      let maxScore = 0;
      let minScore = 0;
      if (participantsCount > 0) {
        avgScore = Number((scores.reduce((a, b) => a + b, 0) / participantsCount).toFixed(1));
        maxScore = Math.max(...scores);
        minScore = Math.min(...scores);
      } else if (sch.subjectScores && sch.subjectScores[selectedSubject] !== undefined) {
        avgScore = sch.subjectScores[selectedSubject] || 0;
        maxScore = avgScore;
        minScore = avgScore;
      }
      return {
        ...sch,
        subjectAvgScore: avgScore,
        participantsCount,
        maxScore,
        minScore,
        hasData: avgScore > 0 || participantsCount > 0
      };
    });

    const sortedSchoolsInDistrict = [...schoolStatsInDistrict].sort((a, b) => {
      if (b.subjectAvgScore !== a.subjectAvgScore) {
        return b.subjectAvgScore - a.subjectAvgScore;
      }
      return b.participantsCount - a.participantsCount;
    });

    const displayedSchools = schoolSearchInSub.trim()
      ? sortedSchoolsInDistrict.filter((s) => s.name.toLowerCase().includes(schoolSearchInSub.toLowerCase()))
      : sortedSchoolsInDistrict;

    const currentSelectedSchool = sortedSchoolsInDistrict.find((s) => s.name === selectedSubSchool)
      || (selectedSubSchool !== 'all' ? sortedSchoolsInDistrict.find((s) => s.hasData) : null);

    // 5. NMR üzrə ümumi məktəblərin reytinqi
    const allSchoolsStats = schools.map((sch) => {
      const scores = schScoresMap.get(sch.name.trim()) || (sch.id ? schScoresMap.get(String(sch.id).trim()) : null) || [];
      const participantsCount = scores.length;
      const avgScore = participantsCount > 0
        ? Number((scores.reduce((a, b) => a + b, 0) / participantsCount).toFixed(1))
        : (sch.subjectScores?.[selectedSubject] || 0);
      return {
        ...sch,
        subjectAvgScore: avgScore,
        participantsCount,
        maxScore: participantsCount > 0 ? Math.max(...scores) : 0,
        minScore: participantsCount > 0 ? Math.min(...scores) : 0
      };
    });
    const topSchoolNMR = [...allSchoolsStats].sort((a, b) => b.subjectAvgScore - a.subjectAvgScore)[0];

    // Naxçıvan MR Orta Nəticəsi
    const allValidScores: number[] = [];
    subjectStudents.forEach((st) => {
      const s = extractScore(st, selectedSubject);
      if (s !== null && s > 0) allValidScores.push(s);
    });
    const mrSubjectAverage = allValidScores.length > 0
      ? Number((allValidScores.reduce((a, b) => a + b, 0) / allValidScores.length).toFixed(1))
      : (overview.subjectAverages[selectedSubject] || 0);

    const maxDistrictScale = Math.max(100, ...sortedDistricts.map(d => d.subjectAvgScore));
    const maxSchoolScale = Math.max(100, ...sortedSchoolsInDistrict.map(s => s.subjectAvgScore));

    return {
      extractScore,
      subjectStudents,
      sortedDistricts,
      topDistrict,
      activeDistrictName,
      sortedSchoolsInDistrict,
      displayedSchools,
      currentSelectedSchool,
      topSchoolNMR,
      mrSubjectAverage,
      maxDistrictScale,
      maxSchoolScale
    };
  }, [students, schools, districts, overview, selectedGrade, selectedSubject, selectedSubDistrict, selectedSubSchool, schoolSearchInSub]);

  // Set default school if user is a teacher and has a school
  useEffect(() => {
    if (user.role === 'teacher' && user.school) {
      setSelectedSchoolName(user.school);
      if (user.district) {
        setSelectedDistrictName(user.district);
      }
    }
  }, [user]);

  // Close context menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (districtMenuRef.current && !districtMenuRef.current.contains(event.target as Node)) {
        setOpenDistrictMenu(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered schools for Tab 2 (Məktəblər)
  const filteredSchools = useMemo(() => {
    return filterRegionalData(schools, {
      district: schoolFilterDistrict,
      searchQuery
    });
  }, [schools, schoolFilterDistrict, searchQuery]);

  // Schools for the currently selected district
  const districtSchools = useMemo(() => {
    return schools.filter((s) => s.district === selectedDistrictName);
  }, [schools, selectedDistrictName]);

  // Avtomatik nizamlanma: Rayon dəyişdikdə və ya cari məktəb seçilmiş rayona aid olmadıqda dərhal uyğun məktəbi seç
  useEffect(() => {
    if (districtSchools.length > 0) {
      const isCurrentInDistrict = districtSchools.some((s) => s.name === selectedSchoolName);
      if (!isCurrentInDistrict) {
        const topSchool = districtSchools.find((s) => s.studentsCount > 0) || districtSchools[0];
        if (topSchool && topSchool.name !== selectedSchoolName) {
          setSelectedSchoolName(topSchool.name);
        }
      }
    }
  }, [selectedDistrictName, districtSchools.length]);

  // Active district record
  const currentDistrictRecord = useMemo(() => {
    return districts.find((d) => d.name === selectedDistrictName) || districts[0];
  }, [districts, selectedDistrictName]);

  // Filtered students for Stage 1 (Şagird Reytinqi)
  const schoolStudents = useMemo(() => {
    return filterStudentRankings(students, {
      school: selectedSchoolName,
      grade: studentGradeFilter,
      searchQuery: studentSearchQuery
    });
  }, [students, selectedSchoolName, studentGradeFilter, studentSearchQuery]);

  // Intra-district schools for Stage 2
  const intraDistrictSchools = useMemo(() => {
    return [...districtSchools].sort((a, b) => b.overallScore - a.overallScore || b.successRate - a.successRate);
  }, [districtSchools]);

  // Reset pagination on filter change
  useEffect(() => {
    setStudentPage(1);
  }, [selectedSchoolName, studentGradeFilter, studentSearchQuery]);

  useEffect(() => {
    setSchoolPage(1);
  }, [selectedDistrictName, searchQuery]);

  // Paginated students for smooth 60fps rendering without UI freezes
  const paginatedStudents = useMemo(() => {
    const start = (studentPage - 1) * STUDENT_PAGE_SIZE;
    return schoolStudents.slice(start, start + STUDENT_PAGE_SIZE);
  }, [schoolStudents, studentPage]);

  const totalStudentPages = Math.ceil(schoolStudents.length / STUDENT_PAGE_SIZE) || 1;

  // Paginated schools for Stage 2
  const paginatedDistrictSchools = useMemo(() => {
    const filtered = intraDistrictSchools.filter((s) => !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const start = (schoolPage - 1) * SCHOOL_PAGE_SIZE;
    return {
      total: filtered.length,
      items: filtered.slice(start, start + SCHOOL_PAGE_SIZE),
      totalPages: Math.ceil(filtered.length / SCHOOL_PAGE_SIZE) || 1
    };
  }, [intraDistrictSchools, searchQuery, schoolPage]);

  // Inter-district compared schools
  const comparedSchools = useMemo(() => {
    return schools.filter((s) => comparedSchoolNames.includes(s.name));
  }, [schools, comparedSchoolNames]);

  // Lider Şagirdlər (Bal və Faiz Göstəricisi ilə)
  const topRankedStudents = useMemo(() => {
    return [...students]
      .filter((s) => (s.totalScore > 0 || s.avgPercentage > 0))
      .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0) || (b.avgPercentage || 0) - (a.avgPercentage || 0))
      .slice(0, 10);
  }, [students]);

  // Lider Məktəblər (Bal və Faiz Göstəricisi ilə)
  const topRankedSchools = useMemo(() => {
    return [...schools]
      .filter((s) => s.studentsCount > 0)
      .sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0) || (b.successRate || 0) - (a.successRate || 0))
      .slice(0, 10);
  }, [schools]);

  // Rayonların Müqayisəsi (Bal və Faiz Göstəricisi ilə)
  const topRankedDistricts = useMemo(() => {
    return [...districts]
      .sort((a, b) => (b.overallScore || 0) - (a.overallScore || 0) || (b.studentsCount || 0) - (a.studentsCount || 0));
  }, [districts]);

  // TƏLƏB: Menyu düyməsinə basıldıqda səhifənin avtomatik həmin bölməyə sürüşməsi (Smooth Auto-scroll)
  const handleSelectTab = (tabId: RegionalNavTab) => {
    setActiveTab(tabId);
    if (tabId === 'stage1_students') setComparisonLevel('school');
    else if (tabId === 'stage2_schools') setComparisonLevel('district');
    else if (tabId === 'stage3_districts') setComparisonLevel('nakhchivan');

    setTimeout(() => {
      let targetId = `section-${tabId}`;
      if (tabId === 'stage3_districts') {
        targetId = 'comparative-3d-diagram';
      }
      const el = document.getElementById(targetId) || document.getElementById(`section-${tabId}`) || document.getElementById('main-content-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  // =========================================================================
  // BEYNƏLXALQ STATİSTİK HESABLAMALAR (OECD / PISA & UNESCO STANDARTLARI)
  // =========================================================================
  const internationalStats = useMemo(() => {
    const validScores = filteredSessions
      .filter((s) => !s.is_component && s.score !== null && !isNaN(Number(s.score)))
      .map((s) => Number(s.score));

    const totalExams = validScores.length;
    if (totalExams === 0) {
      return {
        meanScore: 0,
        meanPercent: 0,
        stdDev: 0,
        equityIndex: 100,
        totalTestedStudents: 0,
        totalCoveredSchools: 0,
        levelAdvanced: { count: 0, percent: 0 },
        levelProficient: { count: 0, percent: 0 },
        levelDeveloping: { count: 0, percent: 0 }
      };
    }

    const sum = validScores.reduce((a, b) => a + b, 0);
    const meanScore = Number((sum / totalExams).toFixed(1));
    const meanPercent = Math.min(100, Number(((meanScore / 300) * 100).toFixed(1)));

    // Standart Meyl (OECD / PISA Standard Deviation sigma)
    const variance = validScores.reduce((acc, score) => acc + Math.pow(score - meanScore, 2), 0) / totalExams;
    const stdDev = Number(Math.sqrt(variance).toFixed(1));

    // Bərabərlik İndeksi (OECD Equity Index)
    const cv = meanScore > 0 ? (stdDev / meanScore) : 0;
    const equityIndex = Math.max(0, Math.min(100, Number((100 - cv * 35).toFixed(0))));

    // OECD / PISA Səviyyələri:
    // Qabaqcıl (Advanced Level 4-5): >= 240 bal (>= 80%)
    // Məqbul (Proficient Level 2-3): >= 150 və < 240 bal (50% - 79.9%)
    // Dəstək / İnkişaf (Developing Level 1): < 150 bal (< 50%)
    const advancedCount = validScores.filter((sc) => sc >= 240).length;
    const proficientCount = validScores.filter((sc) => sc >= 150 && sc < 240).length;
    const developingCount = validScores.filter((sc) => sc < 150).length;

    const uniqueStudents = new Set(filteredSessions.map((s) => s.student_id || s.student_name)).size;
    const uniqueSchools = new Set(filteredSessions.map((s) => s.school || s.school_name)).size;

    return {
      meanScore,
      meanPercent,
      stdDev,
      equityIndex,
      totalTestedStudents: uniqueStudents || overview.totalStudents,
      totalCoveredSchools: uniqueSchools || overview.totalSchools,
      levelAdvanced: {
        count: advancedCount,
        percent: Number(((advancedCount / totalExams) * 100).toFixed(1))
      },
      levelProficient: {
        count: proficientCount,
        percent: Number(((proficientCount / totalExams) * 100).toFixed(1))
      },
      levelDeveloping: {
        count: developingCount,
        percent: Number(((developingCount / totalExams) * 100).toFixed(1))
      }
    };
  }, [filteredSessions, overview]);

  // TƏLƏB: 1-ci, 2-ci və 3-cü Mərhələlər Üzrə Diaqram Sahəsində Sürətli Keçid Menyu Zolağı (Yuxarı qalxıb-düşmədən)


  // =========================================================================
  // CARİ MƏKTƏBİN MONİTORİNQ ULTRA-HD 3D SÜTUN DİAQRAM MÜQAYİSƏSİ
  // Vektor 3D Sütunlar + 100% Aydın və Net HD Mətnlər (Sıfır Bulanlıq)
  // Səviyyələr: Məktəb Müqayisəsi • Rayon Müqayisəsi • Naxçıvan Müqayisəsi
  // =========================================================================
  // =========================================================================
  // MÜQAYİSƏLİ ANALİTİK DİAQRAM VƏ REYTİNQ BÖLGÜSÜ (OPTIMIZED & MEMOIZED)
  // SaaS Dashboard Üslubu: Geniş Şaquli Sütun Diaqramı + Rayonlar Üzrə Paylanma
  // Sıfır Donma: Bütün hesablamalar useMemo ilə keşlənir
  // =========================================================================
  const comparativeChartData = useMemo(() => {
    // 1. Real Naxçıvan MR Ümumi Orta Balı
    const allValidScores = filteredSessions
      .filter((s) => !s.is_component && s.score !== null && !isNaN(Number(s.score)))
      .map((s) => Number(s.score));

    const nmrAvgScore =
      allValidScores.length > 0
        ? Number((allValidScores.reduce((a, b) => a + b, 0) / allValidScores.length).toFixed(1))
        : 0;
    const nmrAvgPercent =
      allValidScores.length > 0
        ? Math.min(100, Number(((nmrAvgScore / 300) * 100).toFixed(1)))
        : 0;

    // 2. Məktəb siyahısı və Cari məktəb göstəriciləri
    const allSchoolsList = getAllSchools();
    const registeredSchool = allSchoolsList.find((s) => s.name === selectedSchoolName);
    const currentSchoolDistrict = registeredSchool?.district || selectedDistrictName || 'Babək rayonu';

    // Rayon daxili sessiyalar və etalon sinif hesablamaları
    const districtSessions = filteredSessions.filter(
      (s) => !s.is_component && s.district === currentSchoolDistrict && s.score !== null && !isNaN(Number(s.score))
    );
    const districtScores = districtSessions.map((s) => Number(s.score));
    const distAvgScore =
      districtScores.length > 0
        ? Number((districtScores.reduce((a, b) => a + b, 0) / districtScores.length).toFixed(1))
        : 0;
    const distAvgPercent =
      districtScores.length > 0
        ? Math.min(100, Number(((distAvgScore / 300) * 100).toFixed(1)))
        : 0;

    // Rayon üzrə sinif etalonları (IV, VI, IX, XI)
    const gradesList = ['IV sinif', 'VI sinif', 'IX sinif', 'XI sinif'];
    const distGradeMap: Record<string, { totalScore: number; count: number }> = {
      'IV sinif': { totalScore: 0, count: 0 },
      'VI sinif': { totalScore: 0, count: 0 },
      'IX sinif': { totalScore: 0, count: 0 },
      'XI sinif': { totalScore: 0, count: 0 },
    };
    districtSessions.forEach((s) => {
      const rawGrade = String(s.grade || s.grade_class || '').trim();
      let matched = '';
      if (rawGrade.includes('IV') || rawGrade === '4') matched = 'IV sinif';
      else if (rawGrade.includes('VI') || rawGrade === '6') matched = 'VI sinif';
      else if (rawGrade.includes('IX') || rawGrade === '9') matched = 'IX sinif';
      else if (rawGrade.includes('XI') || rawGrade === '11') matched = 'XI sinif';
      if (matched) {
        distGradeMap[matched].totalScore += Number(s.score);
        distGradeMap[matched].count++;
      }
    });

    const schoolSessions = filteredSessions.filter(
      (s) =>
        !s.is_component &&
        (s.school || s.school_name) === selectedSchoolName &&
        s.score !== null &&
        !isNaN(Number(s.score))
    );

    const schoolScores = schoolSessions.map((s) => Number(s.score));
    const schoolHasData = schoolScores.length > 0;
    const schoolOverallScore = schoolHasData
      ? Number((schoolScores.reduce((a, b) => a + b, 0) / schoolScores.length).toFixed(1))
      : 0;
    const schoolOverallPercent = schoolHasData
      ? Math.min(100, Number(((schoolOverallScore / 300) * 100).toFixed(1)))
      : 0;
    const schoolTotalStudents = schoolSessions.length;

    // 3. Məktəb daxili siniflər
    const gradeDataMap: Record<string, { totalScore: number; count: number; percentages: number[] }> = {};
    gradesList.forEach((g) => {
      gradeDataMap[g] = { totalScore: 0, count: 0, percentages: [] };
    });

    schoolSessions.forEach((s) => {
      const rawGrade = String(s.grade || s.grade_class || '').trim();
      let matchedGrade = '';
      if (rawGrade.includes('IV') || rawGrade === '4') matchedGrade = 'IV sinif';
      else if (rawGrade.includes('VI') || rawGrade === '6') matchedGrade = 'VI sinif';
      else if (rawGrade.includes('IX') || rawGrade === '9') matchedGrade = 'IX sinif';
      else if (rawGrade.includes('XI') || rawGrade === '11') matchedGrade = 'XI sinif';

      if (matchedGrade) {
        gradeDataMap[matchedGrade].totalScore += Number(s.score);
        gradeDataMap[matchedGrade].count++;
        gradeDataMap[matchedGrade].percentages.push(Number(s.percentage || 0));
      }
    });

    const schoolLevelBars = gradesList.map((g) => {
      const item = gradeDataMap[g];
      const distItem = distGradeMap[g];
      const hasDirectData = item.count > 0;
      const distGradeAvg =
        distItem.count > 0 ? Number((distItem.totalScore / distItem.count).toFixed(1)) : 0;

      const avgScore = hasDirectData
        ? Number((item.totalScore / item.count).toFixed(1))
        : distGradeAvg;
      const avgPercent =
        hasDirectData && item.percentages.length > 0
          ? Number((item.percentages.reduce((a, b) => a + b, 0) / item.percentages.length).toFixed(1))
          : avgScore > 0
          ? Math.min(100, Number(((avgScore / 300) * 100).toFixed(1)))
          : 0;

      return {
        key: g,
        title: hasDirectData ? g : `${g} (Etalon)`,
        fullTitle: hasDirectData ? `${selectedSchoolName} – ${g}` : `${currentSchoolDistrict} üzrə ${g} Etalonu`,
        subtitle: hasDirectData ? `${item.count} şagird` : `Rayon ortası (${distItem.count} şagird)`,
        score: avgScore,
        percentage: avgPercent,
        studentsCount: hasDirectData ? item.count : distItem.count,
        hasData: hasDirectData || distItem.count > 0,
        isCurrent: false,
        isOverall: false,
        isBenchmark: !hasDirectData,
      };
    });

    schoolLevelBars.push({
      key: 'overall',
      title: schoolHasData ? 'Məktəb Ortalaması' : 'Rayon Ortalaması (Etalon)',
      fullTitle: schoolHasData ? `${selectedSchoolName} Ümumi Ortası` : `${currentSchoolDistrict} Ümumi Ortası`,
      subtitle: schoolHasData ? `${schoolTotalStudents} şagird` : `Rayon üzrə ${districtSessions.length} şagird`,
      score: schoolHasData ? schoolOverallScore : distAvgScore,
      percentage: schoolHasData ? schoolOverallPercent : distAvgPercent,
      studentsCount: schoolHasData ? schoolTotalStudents : districtSessions.length,
      hasData: schoolHasData || districtSessions.length > 0,
      isCurrent: true,
      isOverall: true,
      isBenchmark: !schoolHasData,
    });

    // 4. Rayon daxili məktəblər
    const districtRegisteredSchools = allSchoolsList.filter((s) => s.district === currentSchoolDistrict);
    const districtSchoolStats = districtRegisteredSchools.map((sch) => {
      const schSessions = districtSessions.filter((s) => (s.school || s.school_name) === sch.name);
      const schScores = schSessions.map((s) => Number(s.score));
      const hasD = schScores.length > 0;
      const sScore = hasD ? Number((schScores.reduce((a, b) => a + b, 0) / schScores.length).toFixed(1)) : 0;
      const sPercent = hasD ? Math.min(100, Number(((sScore / 300) * 100).toFixed(1))) : 0;

      return {
        name: sch.name,
        score: sScore,
        percentage: sPercent,
        count: schSessions.length,
        hasData: hasD
      };
    });

    districtSchoolStats.sort((a, b) => b.score - a.score);
    const schoolsWithDataInDistrict = districtSchoolStats.filter((s) => s.hasData && s.count > 0);
    const schoolRankInDistrict = schoolsWithDataInDistrict.findIndex((s) => s.name === selectedSchoolName) + 1;
    const topDistrictSchoolsWithData = schoolsWithDataInDistrict.slice(0, 3);
    const diffFromDistrict = schoolHasData ? Number((schoolOverallScore - distAvgScore).toFixed(1)) : 0;

    let displaySchools = districtSchoolStats.slice(0, 6);
    if (!displaySchools.some((s) => s.name === selectedSchoolName)) {
      displaySchools.push({
        name: selectedSchoolName,
        score: schoolOverallScore,
        percentage: schoolOverallPercent,
        count: schoolTotalStudents,
        hasData: schoolHasData
      });
    }

    const districtLevelBars = displaySchools.map((sch) => {
      const isCurrent = sch.name === selectedSchoolName;
      return {
        key: sch.name,
        title: isCurrent ? 'Cari Məktəb' : sch.name.replace(' tam orta məktəb', '').replace(' nömrəli', ' №'),
        fullTitle: sch.name,
        subtitle: sch.hasData ? `${sch.count} şagird` : 'Nəticə yoxdur',
        score: sch.score,
        percentage: sch.percentage,
        studentsCount: sch.count,
        hasData: sch.hasData,
        isCurrent,
        isOverall: false,
        isBenchmark: false,
      };
    });

    districtLevelBars.push({
      key: 'dist_avg',
      title: 'Rayon Ortası',
      fullTitle: `${currentSchoolDistrict} Ümumi Ortalaması`,
      subtitle: districtSessions.length > 0 ? `${districtSessions.length} şagird` : 'Nəticə yoxdur',
      score: distAvgScore,
      percentage: distAvgPercent,
      studentsCount: districtSessions.length,
      hasData: districtSessions.length > 0,
      isCurrent: false,
      isOverall: false,
      isBenchmark: true,
    });

    // 5. Naxçıvan MR Səviyyəsi (8 Rayon)
    const districtBarsNmr = NAKHCHIVAN_DISTRICTS.map((d) => {
      const isCurrentDist = d.name === currentSchoolDistrict;
      const dSess = filteredSessions.filter(
        (s) => !s.is_component && s.district === d.name && s.score !== null && !isNaN(Number(s.score))
      );
      const dScs = dSess.map((s) => Number(s.score));
      const hasD = dScs.length > 0;
      const score = hasD ? Number((dScs.reduce((a, b) => a + b, 0) / dScs.length).toFixed(1)) : 0;
      const percentage = hasD ? Math.min(100, Number(((score / 300) * 100).toFixed(1))) : 0;

      return {
        key: d.name,
        title: d.name.replace(' rayonu', '').replace(' şəhəri', ''),
        fullTitle: d.name,
        subtitle: hasD ? `${dSess.length} şagird` : 'Nəticə yoxdur',
        score,
        percentage,
        studentsCount: dSess.length,
        hasData: hasD,
        isCurrent: isCurrentDist,
        isOverall: false,
        isBenchmark: false,
      };
    });

    const nakhchivanLevelBars = [
      {
        key: 'curr_school',
        title: 'Cari Məktəb',
        fullTitle: selectedSchoolName,
        subtitle: schoolHasData ? `${currentSchoolDistrict} (${schoolTotalStudents} şagird)` : 'Nəticə yoxdur',
        score: schoolOverallScore,
        percentage: schoolOverallPercent,
        studentsCount: schoolTotalStudents,
        hasData: schoolHasData,
        isCurrent: true,
        isOverall: false,
        isBenchmark: false,
      },
      {
        key: 'nmr_avg',
        title: 'Naxçıvan MR',
        fullTitle: 'Naxçıvan MR Faktiki Orta Nəticəsi',
        subtitle: allValidScores.length > 0 ? `${allValidScores.length} şagird` : 'Nəticə yoxdur',
        score: nmrAvgScore,
        percentage: nmrAvgPercent,
        studentsCount: allValidScores.length,
        hasData: allValidScores.length > 0,
        isCurrent: false,
        isOverall: false,
        isBenchmark: true,
      },
      ...districtBarsNmr
    ];

    const activeBars =
      comparisonLevel === 'school'
        ? schoolLevelBars
        : comparisonLevel === 'district'
        ? districtLevelBars
        : nakhchivanLevelBars;

    // Ən yüksək və ən aşağı göstəricilər
    const validBars = activeBars.filter((b) => b.hasData && b.score > 0);
    const maxScore = validBars.length > 0 ? Math.max(...validBars.map((b) => b.score)) : 0;
    const minScore = validBars.length > 0 ? Math.min(...validBars.map((b) => b.score)) : 0;

    // Rayonlar üzrə reytinq və paylanma siyahısı (Sağ panel üçün - Şəkildəki "Revenue by Category")
    const districtRankings = NAKHCHIVAN_DISTRICTS.map((d) => {
      const dSess = filteredSessions.filter(
        (s) => !s.is_component && s.district === d.name && s.score !== null && !isNaN(Number(s.score))
      );
      const dScs = dSess.map((s) => Number(s.score));
      const hasD = dScs.length > 0;
      const score = hasD ? Number((dScs.reduce((a, b) => a + b, 0) / dScs.length).toFixed(1)) : 0;
      const percentage = hasD ? Math.min(100, Number(((score / 300) * 100).toFixed(1))) : 0;

      return {
        id: d.id,
        name: d.name,
        shortName: d.name.replace(' rayonu', '').replace(' şəhəri', ''),
        score,
        percentage,
        studentsCount: dSess.length,
        hasData: hasD
      };
    }).sort((a, b) => b.score - a.score);

    return {
      activeBars,
      allValidScoresCount: allValidScores.length,
      nmrAvgScore,
      schoolOverallScore,
      schoolOverallPercent,
      schoolTotalStudents,
      schoolHasData,
      currentSchoolDistrict,
      allSchoolsList,
      districtRegisteredSchoolsCount: districtRegisteredSchools.length,
      districtSessionsCount: districtSessions.length,
      maxScore,
      minScore,
      districtRankings,
      distAvgScore,
      distAvgPercent,
      schoolRankInDistrict,
      schoolsWithDataInDistrictCount: schoolsWithDataInDistrict.length,
      topDistrictSchoolsWithData,
      diffFromDistrict,
    };
  }, [filteredSessions, comparisonLevel, selectedSchoolName, selectedDistrictName]);

  const renderComparativeLeadershipDiagram = () => {
    const {
      activeBars,
      allValidScoresCount,
      nmrAvgScore,
      schoolOverallScore,
      schoolOverallPercent,
      schoolTotalStudents,
      schoolHasData,
      currentSchoolDistrict,
      allSchoolsList,
      districtRegisteredSchoolsCount,
      districtSessionsCount,
      maxScore,
      minScore,
      districtRankings,
      distAvgScore,
      distAvgPercent,
      schoolRankInDistrict,
      schoolsWithDataInDistrictCount,
      topDistrictSchoolsWithData,
      diffFromDistrict,
    } = comparativeChartData;

    return (
      <div className="bg-white dark:bg-[#0b1329] text-slate-800 dark:text-slate-100 rounded-3xl p-4 sm:p-5 shadow-xl dark:shadow-2xl border border-slate-200 dark:border-slate-800/80 flex flex-col gap-4 mt-2 transition-all">
        {/* Vahid Kompakt İdarəetmə Paneli - Sahədən Maksimum Qənaət */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 flex items-center justify-center shadow-md shadow-cyan-500/20 shrink-0">
              <BarChart3 className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white tracking-tight">
                Regional Nəticələrin Müqayisəli Diaqramı
              </h3>
            </div>
          </div>

          {/* Düymələr və Məktəb Seçicisi Vahid Cərgədə */}
          <div className="flex items-center flex-wrap gap-2">
            {/* 3 Səviyyə Düymələri (Kompakt) */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-[#070d1e] rounded-xl border border-slate-200 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setComparisonLevel('school')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  comparisonLevel === 'school'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <School className="w-3.5 h-3.5 shrink-0" />
                <span>1. Məktəb (Siniflər)</span>
              </button>
              <button
                type="button"
                onClick={() => setComparisonLevel('district')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  comparisonLevel === 'district'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>2. Rayon (Məktəblər)</span>
              </button>
              <button
                type="button"
                onClick={() => setComparisonLevel('nakhchivan')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  comparisonLevel === 'nakhchivan'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>3. Naxçıvan (8 Rayon)</span>
              </button>
            </div>

            {/* Məktəb Açılan Menyu - Düymələrin Qarşısında Yerləşir */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#070d1e] px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700/80">
              <School className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400 shrink-0" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 shrink-0">Məktəb:</span>
              <select
                value={selectedSchoolName}
                onChange={(e) => {
                  setSelectedSchoolName(e.target.value);
                  const sch = allSchoolsList.find((s) => s.name === e.target.value);
                  if (sch) setSelectedDistrictName(sch.district);
                }}
                className="bg-transparent text-[11px] font-black text-slate-900 dark:text-white focus:outline-none max-w-[210px] sm:max-w-[280px] truncate cursor-pointer"
              >
                {allSchoolsList.map((s) => (
                  <option key={s.id} value={s.name} className="bg-white dark:bg-[#0b1329] text-slate-900 dark:text-white">
                    {s.name} ({s.district})
                  </option>
                ))}
              </select>
            </div>

            {/* Legend / İzah (Kompakt) */}
            <div className="hidden xl:flex items-center gap-2.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 ml-auto">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-500 dark:bg-cyan-400 inline-block shadow-xs shadow-cyan-400/50"></span>
                <span className="text-cyan-700 dark:text-cyan-300 font-bold">Orta Nəticə</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 inline-block shadow-xs shadow-emerald-400/50"></span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">Ən Yüksək</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400 inline-block shadow-xs shadow-amber-400/50"></span>
                <span className="text-amber-700 dark:text-amber-300 font-bold">Etalon / Cari</span>
              </span>
            </div>
          </div>
        </div>

        {/* 2-Lİ ƏSAS SAHƏ: SOLDA GENİŞ SÜTUN DİAQRAMI, SAĞDA RAYONLAR ÜZRƏ BÖLGÜ (Şəkildəki Kimi) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Sol Panel: Geniş Şaquli Sütun Diaqramı (lg:col-span-8) */}
          <div className="lg:col-span-8 bg-slate-50/90 dark:bg-[#070d1e] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between shadow-xs dark:shadow-xl relative overflow-hidden">
            {/* Üst Başlıq */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-200 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                  {comparisonLevel === 'school'
                    ? `«${selectedSchoolName}» – Siniflər Üzrə Nəticə`
                    : comparisonLevel === 'district'
                    ? `«${currentSchoolDistrict}» – Məktəblərin Orta Balı`
                    : 'Naxçıvan MR – Rayonlararası Orta Göstəricilər'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">Maksimum şkala: 300 bal (100%)</span>
              </div>
              <span className="text-[11px] font-mono font-bold text-cyan-700 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-950/60 px-2.5 py-1 rounded-lg border border-cyan-300 dark:border-cyan-800/60">
                {activeBars.length} Göstərici
              </span>
            </div>

            {/* Məlumat gözlənilən məktəblər üçün İzah və Cəld Keçid Zolağı */}
            {comparisonLevel === 'school' && !schoolHasData && (
              <div className="mt-3 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                  <span>
                    «{selectedSchoolName}» üzrə cari filtrdə faktiki nəticə daxil edilməyib. Müqayisə üçün <strong>{currentSchoolDistrict}</strong> etalonları göstərilir.
                  </span>
                </div>
                {topDistrictSchoolsWithData.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">Nəticəsi olan məktəblər:</span>
                    {topDistrictSchoolsWithData.slice(0, 2).map((s) => (
                      <button
                        key={s.name}
                        onClick={() => setSelectedSchoolName(s.name)}
                        className="px-2 py-0.5 rounded-md bg-cyan-100 hover:bg-cyan-200 text-cyan-800 dark:bg-cyan-500/20 dark:hover:bg-cyan-500/30 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-500/40 text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        {s.name.replace(' tam orta məktəb', '').replace(' nömrəli', ' №')} ({s.score}b)
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Sütun Diaqram Sahəsi */}
            <div className="relative w-full pt-8 pb-10 min-h-[300px] flex items-end">
              {/* Arxa fon şaquli dərəcələr / tor xətləri */}
              <div className="absolute inset-x-0 top-6 bottom-10 flex flex-col justify-between pointer-events-none opacity-40 dark:opacity-30 z-0">
                <div className="w-full border-b border-dashed border-cyan-500/60 dark:border-cyan-400/60 flex justify-between text-[10px] font-mono text-cyan-700 dark:text-cyan-300">
                  <span>300 bal (100%)</span>
                  <span>100%</span>
                </div>
                <div className="w-full border-b border-dashed border-slate-300 dark:border-slate-600 flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  <span>225 bal (75%)</span>
                  <span>75%</span>
                </div>
                <div className="w-full border-b border-dashed border-slate-300 dark:border-slate-600 flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  <span>150 bal (50%)</span>
                  <span>50%</span>
                </div>
                <div className="w-full border-b border-dashed border-slate-300 dark:border-slate-600 flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  <span>75 bal (25%)</span>
                  <span>25%</span>
                </div>
                <div className="w-full border-b border-slate-300 dark:border-slate-700 flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-500">
                  <span>0 bal (0%)</span>
                  <span>0%</span>
                </div>
              </div>

              {/* Sütunlar cərgəsi */}
              <div className="relative z-10 w-full flex items-end justify-around gap-2 sm:gap-3 px-1">
                {activeBars.map((bar, idx) => {
                  const score = bar.score || 0;
                  const hasData = bar.hasData && score > 0;
                  const heightPercent = hasData ? Math.max(8, Math.min(100, (score / 300) * 100)) : 4;
                  const isHighest = hasData && score === maxScore && maxScore > 0;

                  return (
                    <div
                      key={bar.key || idx}
                      onMouseEnter={() => setHoveredChartBar(bar)}
                      onMouseLeave={() => setHoveredChartBar(null)}
                      className="flex-1 flex flex-col items-center justify-end group min-w-0 h-full max-w-[68px] cursor-pointer"
                    >
                      {/* Üstdə Dəyər və ya Status Nişanı */}
                      <div className="mb-2 transition-transform duration-200 group-hover:-translate-y-1 flex flex-col items-center">
                        {isHighest && (
                          <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/90 border border-emerald-300 dark:border-emerald-500/80 px-1.5 py-0.2 rounded-sm mb-1 shadow-xs">
                            Top #1
                          </span>
                        )}
                        <span
                          className={`font-mono font-black text-[10px] sm:text-xs px-2 py-0.5 rounded-lg whitespace-nowrap shadow-sm select-none border transition-all ${
                            bar.isCurrent
                              ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500'
                              : isHighest
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500'
                              : bar.isBenchmark
                              ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500'
                              : hasData
                              ? 'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/50 group-hover:bg-cyan-200 dark:group-hover:bg-cyan-500/30'
                              : 'bg-slate-200 text-slate-500 border-slate-300 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700'
                          }`}
                        >
                          {hasData ? `${score}` : '0'}
                        </span>
                      </div>

                      {/* Şaquli Sütun (Rounded top cap + Cyan/Teal Glow) */}
                      <div className="w-full h-[200px] flex items-end justify-center">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full max-w-[44px] rounded-t-xl transition-all duration-300 relative group-hover:brightness-110 dark:group-hover:brightness-125 shadow-md ${
                            bar.isCurrent
                              ? 'bg-gradient-to-t from-rose-600 via-rose-500 to-rose-400 dark:from-rose-900 dark:via-rose-600 dark:to-rose-400 shadow-rose-500/30 dark:shadow-rose-900/50 ring-1 ring-rose-400/40'
                              : isHighest
                              ? 'bg-gradient-to-t from-emerald-600 via-teal-500 to-emerald-400 dark:from-emerald-950 dark:via-emerald-600 dark:to-teal-400 shadow-emerald-500/30 dark:shadow-emerald-900/50 ring-1 ring-teal-400/50'
                              : bar.isBenchmark
                              ? 'bg-gradient-to-t from-amber-600 via-amber-500 to-yellow-400 dark:from-amber-950 dark:via-amber-600 dark:to-yellow-400 shadow-amber-500/30 dark:shadow-amber-900/50 ring-1 ring-yellow-400/40'
                              : hasData
                              ? 'bg-gradient-to-t from-cyan-600 via-teal-500 to-cyan-400 dark:from-cyan-950 dark:via-cyan-600 dark:to-teal-400 shadow-cyan-500/30 dark:shadow-cyan-950/60'
                              : 'bg-slate-200/90 border-t border-slate-300 dark:bg-slate-800/80 dark:border-slate-700'
                          }`}
                        >
                          {/* Sütun Daxilində Faiz (Hündürlük çatdıqda) */}
                          {hasData && heightPercent >= 24 && (
                            <span className="absolute inset-x-0 top-2 text-center text-[10px] font-black font-mono text-white dark:text-slate-950 drop-shadow-xs select-none">
                              {bar.percentage}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Sütun Altındakı Mətnlər */}
                      <div className="mt-2 text-center w-full px-0.5">
                        <span
                          className={`inline-flex items-center justify-center gap-1 max-w-full font-bold text-[11px] tracking-tight ${
                            bar.isCurrent
                              ? 'text-rose-600 dark:text-rose-400 font-black'
                              : isHighest
                              ? 'text-emerald-700 dark:text-emerald-300 font-black'
                              : hasData
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                          title={(bar as any).fullTitle || bar.title}
                        >
                          {bar.isCurrent && bar.title === 'Cari Məktəb' && (
                            <Target className="w-3 h-3 shrink-0" />
                          )}
                          {bar.isCurrent && bar.title !== 'Cari Məktəb' && (
                            <MapPin className="w-3 h-3 shrink-0" />
                          )}
                          {bar.isBenchmark && (
                            <Star className="w-3 h-3 shrink-0 text-amber-500" />
                          )}
                          <span className="truncate">{bar.title}</span>
                        </span>
                        <span className="block text-[9.5px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {hasData ? `${bar.percentage}%` : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Hover Tooltip Paneli */}
              {hoveredChartBar && (
                <div className="absolute top-2 right-4 z-30 bg-white dark:bg-[#101b36] border border-slate-200 dark:border-cyan-500/50 rounded-xl p-3 shadow-xl backdrop-blur-md pointer-events-none animate-in fade-in duration-150 max-w-xs text-slate-900 dark:text-white">
                  <span className="text-xs font-black block">
                    {hoveredChartBar.fullTitle || hoveredChartBar.title}
                  </span>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">Orta Bal:</span>
                    <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300 text-right">{hoveredChartBar.score} / 300</span>
                    <span className="text-slate-500 dark:text-slate-400">Faiz Nisbəti:</span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-right">{hoveredChartBar.percentage}%</span>
                    <span className="text-slate-500 dark:text-slate-400">İştirakçı:</span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-200 text-right">{hoveredChartBar.subtitle}</span>
                    {nmrAvgScore > 0 && hoveredChartBar.score > 0 && (
                      <>
                        <span className="text-slate-500 dark:text-slate-400">NMR Fərqi:</span>
                        <span className={`font-mono font-bold text-right ${
                          hoveredChartBar.score >= nmrAvgScore ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {hoveredChartBar.score >= nmrAvgScore ? '+' : ''}{(hoveredChartBar.score - nmrAvgScore).toFixed(1)} bal
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Alt Göstərici Kartları - Sahənin Səmərəli və Dolğun İstifadəsi */}
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-white dark:bg-[#0b1329] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col justify-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  {comparisonLevel === 'school' ? 'Məktəb Balı' : comparisonLevel === 'district' ? 'Rayon Ortası' : 'MR Ortalaması'}
                </span>
                <span className="text-xs sm:text-sm font-black font-mono text-cyan-700 dark:text-cyan-300 mt-0.5">
                  {comparisonLevel === 'school'
                    ? schoolHasData ? `${schoolOverallScore} bal (${schoolOverallPercent}%)` : 'Gözlənilir (0 şagird)'
                    : comparisonLevel === 'district' ? `${distAvgScore} bal (${distAvgPercent}%)` : `${nmrAvgScore} bal`}
                </span>
              </div>

              <div className="bg-white dark:bg-[#0b1329] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col justify-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">İştirakçı Şagird</span>
                <span className="text-xs sm:text-sm font-black font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {comparisonLevel === 'school'
                    ? schoolHasData ? `${schoolTotalStudents} şagird` : `${districtSessionsCount} şagird (Rayon)`
                    : comparisonLevel === 'district' ? `${districtSessionsCount} şagird` : `${allValidScoresCount} şagird`}
                </span>
              </div>

              <div className="bg-white dark:bg-[#0b1329] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col justify-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  {comparisonLevel === 'school' ? 'Rayonda Sırası' : comparisonLevel === 'district' ? 'Məktəb Sayı' : 'Əhatə'}
                </span>
                <span className="text-xs sm:text-sm font-black font-mono text-amber-700 dark:text-amber-300 mt-0.5">
                  {comparisonLevel === 'school'
                    ? schoolRankInDistrict > 0 ? `#${schoolRankInDistrict} / ${schoolsWithDataInDistrictCount} məktəb` : 'Reytinqdən kənar'
                    : comparisonLevel === 'district' ? `${districtRegisteredSchoolsCount} məktəb` : '8 İnzibati Rayon'}
                </span>
              </div>

              <div className="bg-white dark:bg-[#0b1329] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col justify-center">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  {comparisonLevel === 'school' ? 'Rayonla Fərq' : 'Naxçıvanla Fərq'}
                </span>
                <span className={`text-xs sm:text-sm font-black font-mono mt-0.5 ${
                  comparisonLevel === 'school'
                    ? diffFromDistrict >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    : (distAvgScore - nmrAvgScore) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}>
                  {comparisonLevel === 'school'
                    ? schoolHasData
                      ? `${diffFromDistrict >= 0 ? '+' : ''}${diffFromDistrict} bal`
                      : 'Etalon rejimi'
                    : `${(distAvgScore - nmrAvgScore) >= 0 ? '+' : ''}${(distAvgScore - nmrAvgScore).toFixed(1)} bal`}
                </span>
              </div>
            </div>
          </div>

          {/* Sağ Panel: Rayonlar Üzrə Bölgü və Reytinq (Şəkildəki "Revenue by Category" Kartı Kimi) */}
          <div className="lg:col-span-4 bg-slate-50/90 dark:bg-[#070d1e] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between shadow-xs dark:shadow-xl">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-200">
                    Rayonlar Üzrə Paylanma
                  </h4>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">Naxçıvan MR 8 İnzibati Rayonu</span>
                </div>
                <span className="text-[11px] font-mono font-bold text-cyan-700 dark:text-cyan-400">
                  Reytinq
                </span>
              </div>

              {/* Rayonların Üfüqi Zolaqları */}
              <div className="flex flex-col gap-3.5 mt-4">
                {districtRankings.map((dist, idx) => {
                  const isCurrent = dist.name === currentSchoolDistrict;
                  return (
                    <div
                      key={dist.id}
                      onClick={() => setSelectedDistrictName(dist.name)}
                      className={`p-2 rounded-xl transition-all cursor-pointer flex flex-col gap-1.5 border ${
                        isCurrent
                          ? 'bg-cyan-50/80 dark:bg-[#101b36] border-cyan-300 dark:border-cyan-500/50 shadow-xs'
                          : 'hover:bg-slate-100 dark:hover:bg-[#101b36]/60 border-transparent hover:border-slate-200 dark:hover:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[10px] font-black ${
                            idx === 0 ? 'bg-amber-400 text-slate-950 shadow-xs' :
                            idx === 1 ? 'bg-slate-300 text-slate-950' :
                            idx === 2 ? 'bg-amber-700 text-white' :
                            'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400'
                          }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className={`font-bold ${isCurrent ? 'text-cyan-700 dark:text-cyan-300 font-black' : 'text-slate-800 dark:text-slate-200'}`}
                          >
                            {dist.shortName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          <span className="text-xs font-black text-slate-900 dark:text-white">{dist.score > 0 ? `${dist.score}` : '0'}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">({dist.percentage}%)</span>
                        </div>
                      </div>

                      {/* Üfüqi parlaq firuzəyi progress bar */}
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex">
                        <div
                          style={{ width: `${Math.min(100, Math.max(3, (dist.score / 300) * 100))}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCurrent
                              ? 'bg-gradient-to-r from-cyan-500 to-teal-400 shadow-sm shadow-cyan-400/50'
                              : idx === 0
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              : 'bg-gradient-to-r from-cyan-600 to-blue-500'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800/90 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Cəmi Qeydiyyat:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{allValidScoresCount} İmtahan Sessiyası</span>
            </div>
          </div>
        </div>

        {/* Aşağıda 3 Sürətli Xülasə Kartı */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#070d1e] border border-slate-200 dark:border-slate-800 flex items-center gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                {comparisonLevel === 'school' ? 'Lider Sinif' : comparisonLevel === 'district' ? 'Rayon Lideri' : 'NMR Lider Rayonu'}
              </span>
              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white block mt-0.5">
                {districtRankings[0]?.score > 0 ? `${districtRankings[0].shortName} (${districtRankings[0].score} bal)` : 'Nəticə yoxdur'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#070d1e] border border-slate-200 dark:border-slate-800 flex items-center gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">NMR Faktiki Ortası ilə Fərq</span>
              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white block mt-0.5">
                {schoolHasData && nmrAvgScore > 0
                  ? `${Number((schoolOverallScore - nmrAvgScore).toFixed(1)) >= 0 ? '+' : ''}${Number((schoolOverallScore - nmrAvgScore).toFixed(1))} bal`
                  : '0 bal'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#070d1e] border border-slate-200 dark:border-slate-800 flex items-center gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">Muxtar Respublika Əhatəsi</span>
              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white block mt-0.5">
                {allValidScoresCount} faktiki şagird nəticəsi
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Handle Excel Export (Includes Districts, Schools, and Students)
  const handleExportExcel = () => {
    const periodLabel = selectedPeriod === 'all' ? 'Bütün Monitorinqlər' : selectedPeriod === 'mon_1' ? 'I Monitorinq' : selectedPeriod === 'mon_2' ? 'II Monitorinq' : 'III Monitorinq';
    exportRegionalStatsToExcel(districts, schools, periodLabel, students);
  };

  // Handle Print / PDF
  const handlePrint = () => {
    window.print();
  };

  // Admin create school handler
  const handleCreateSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName.trim() || !newSchoolDistrict) {
      alert('Məktəbin adı və rayonu daxil edilməlidir');
      return;
    }
    const cleanUtis = newSchoolUtis.trim() || `700${Math.floor(1000 + Math.random() * 9000)}`;
    const newSch: SchoolRecordItem = {
      id: 'sch-custom-' + Date.now(),
      name: newSchoolName.trim(),
      district: newSchoolDistrict,
      utis_code: cleanUtis,
      type: 'tam_orta',
      status: 'active'
    };
    const updated = saveSchool(newSch);
    setSchoolsList(updated);
    setNewSchoolName('');
    setNewSchoolUtis('');
    setAdminSuccessMsg(`«${newSch.name}» uğurla reyestrə əlavə edildi!`);
    setTimeout(() => setAdminSuccessMsg(''), 4000);
  };

  return (
    <div className="w-full min-h-full flex flex-col bg-slate-50 dark:bg-[#0b0f19] font-sans text-slate-900 dark:text-slate-100">
      {/* ==============================================================
          1. YUXARI STATİSTİKA BAŞLIĞI VƏ ƏSAS İDARƏETMƏ ZOLAĞI
          ============================================================== */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4 shrink-0 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-600 via-indigo-600 to-emerald-600 text-white flex items-center justify-center shadow-md shadow-sky-200 dark:shadow-none shrink-0">
              <Globe2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                  Regional Statistika və Akademik Reytinq
                </h1>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Naxçıvan MR
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                  OECD / PISA Metodologiyası
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  IV • VI • IX • XI Siniflər
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Beynəlxalq təhsil standartları, akademik nailiyyət indeksləri və Naxçıvanın 8 inzibati rayonu üzrə vahid reytinq ekosistemi
              </p>
            </div>
          </div>

          {/* Action buttons: UTİS Portalı (SİMA), Excel Export & PDF Print */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href="https://utis.edu.az"
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-95 text-white text-[11px] font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
              title="Təhsil Şöbəsinin UTİS admini SİMA proqramı ilə daxil olmaq üçün rəsmi portala keçid"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>UTİS Portalı (SİMA Girişi)</span>
            </a>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('ministry_exams')}
                className="px-2.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white text-[11px] font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Nazirliyin monitorinq nəticələrini Excel faylından yüklə və reytinqə daxil et"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
                <span>Excel faylı daxil et</span>
              </button>
            )}
          </div>
        </div>

        {/* ==============================================================
            BEYNƏLXALQ STATİSTİK BENCHMARK ZOLAĞI (OECD / PISA STANDARTLARI)
            ============================================================== */}
        <div className="max-w-7xl mx-auto w-full pt-4 mt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Kart 1: Regional Akademik İndeks */}
            <div className="atroq-card atroq-card-hover p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-cyan-600 dark:text-cyan-400 tracking-wider flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  MR Akademik İndeksi
                </span>
                <span className="atroq-badge-cyan">
                  {internationalStats.meanScore > 0 ? (internationalStats.meanScore >= 200 ? 'Yüksək' : 'Orta') : 'Gözlənilir'}
                </span>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                    {internationalStats.meanScore > 0 ? internationalStats.meanScore : '—'}
                  </span>
                  <span className="text-xs font-bold text-slate-400">/ 300 bal</span>
                  {internationalStats.meanPercent > 0 && (
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 ml-auto font-mono">
                      {internationalStats.meanPercent}%
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  OECD metodologiyası ilə regional ədədi orta nailiyyət
                </p>
              </div>
            </div>

            {/* Kart 2: PISA Bacarıq Səviyyələri */}
            <div className="atroq-card atroq-card-hover p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  PISA Bacarıq Səviyyələri
                </span>
                <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                  {internationalStats.levelAdvanced.count + internationalStats.levelProficient.count + internationalStats.levelDeveloping.count} iştirak
                </span>
              </div>
              <div className="mt-3">
                {/* Segmented mini progress bar */}
                <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex p-0.5 gap-1 border border-slate-200 dark:border-slate-700/80">
                  {internationalStats.levelAdvanced.percent > 0 && (
                    <div
                      style={{ width: `${internationalStats.levelAdvanced.percent}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-500 shadow-xs"
                      title={`Qabaqcıl (≥80%): ${internationalStats.levelAdvanced.percent}%`}
                    />
                  )}
                  {internationalStats.levelProficient.percent > 0 && (
                    <div
                      style={{ width: `${internationalStats.levelProficient.percent}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 transition-all duration-500 shadow-xs"
                      title={`Məqbul (50-79%): ${internationalStats.levelProficient.percent}%`}
                    />
                  )}
                  {internationalStats.levelDeveloping.percent > 0 && (
                    <div
                      style={{ width: `${internationalStats.levelDeveloping.percent}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-500 shadow-xs"
                      title={`İnkişaf edən (<50%): ${internationalStats.levelDeveloping.percent}%`}
                    />
                  )}
                </div>
                {/* Şaquli Göstəricilər Siyahısı */}
                <div className="flex flex-col gap-1.5 mt-2.5 text-[11px] font-bold">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block shrink-0 shadow-2xs" />
                      <span>Qabaqcıl</span>
                    </span>
                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                      {internationalStats.levelAdvanced.percent}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-300">
                      <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block shrink-0 shadow-2xs" />
                      <span>Məqbul</span>
                    </span>
                    <span className="font-mono font-black text-cyan-600 dark:text-cyan-300">
                      {internationalStats.levelProficient.percent}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                      <span className="w-2 h-2 rounded-full bg-amber-400 inline-block shrink-0 shadow-2xs" />
                      <span>İnkişaf</span>
                    </span>
                    <span className="font-mono font-black text-amber-600 dark:text-amber-400">
                      {internationalStats.levelDeveloping.percent}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Kart 3: Təhsil Əhatəliliyi və İştirak */}
            <div className="atroq-card atroq-card-hover p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-teal-600 dark:text-teal-400 tracking-wider flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Regional İştirak Bərabərliyi
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  8 İnzibati Ərazi
                </span>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                    {overview.totalStudents}
                  </span>
                  <span className="text-xs font-bold text-slate-400">şagird</span>
                  <span className="text-xs font-mono font-bold text-slate-400 ml-auto">
                    {overview.totalSchools} məktəb
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  100% rəsmi reyestr və UTİS şagird bazası əhatəsi
                </p>
              </div>
            </div>

            {/* Kart 4: Standart Meyl və Bərabərlik */}
            <div className="atroq-card atroq-card-hover p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-purple-600 dark:text-purple-400 tracking-wider flex items-center gap-1.5">
                  <Sigma className="w-3.5 h-3.5" />
                  Variasiya & Bərabərlik (σ)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  İndeks: {internationalStats.equityIndex}%
                </span>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                    {internationalStats.stdDev > 0 ? `±${internationalStats.stdDev}` : '0.0'}
                  </span>
                  <span className="text-xs font-bold text-slate-400">σ meyillilik</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Rayonlararası nailiyyət fərqinin statistik stabilliyi
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ==============================================================
            VAHİD ƏSAS REYTİNQ NAVİQASİYA MENYUSU (KOMPAKT VƏ TƏK SƏTİRLİ)
            ============================================================== */}
        <div className="max-w-7xl mx-auto w-full pt-2.5 mt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-950/80 border border-slate-200/90 dark:border-slate-800 rounded-xl p-1 shadow-2xs overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap min-w-max">
              {[
                { id: 'stage1_students', badge: '1', label: '1. Şagirdlər', icon: GraduationCap },
                { id: 'stage2_schools', badge: '2', label: '2. Məktəblər', icon: School },
                { id: 'stage3_districts', badge: '3', label: '3. Rayonlar (3D)', icon: Award },
                { id: 'district_profile', label: 'Rayon Statistikası', icon: Building2 },
                { id: 'grade_results', label: 'Siniflər (IV-XI)', icon: BookOpen },
                { id: 'subject_results', label: 'Sinif, Fənn & Məktəb', icon: Target },
                { id: 'monitoring_dynamics', label: 'Dinamika', icon: TrendingUp },
                ...(user.role === 'admin'
                  ? [{ id: 'admin_schools', label: 'Məktəblər Reyestri', icon: ShieldCheck }]
                  : [])
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id as RegionalNavTab)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-tight shrink-0 flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-600 to-sky-600 dark:from-cyan-600 dark:to-sky-700 text-white border-cyan-500 shadow-sm shadow-cyan-500/30 font-black ring-1 ring-white/20'
                        : 'bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:text-cyan-600 dark:hover:text-cyan-300 dark:hover:border-cyan-500/40'
                    }`}
                  >
                    {tab.badge ? (
                      <span className={`w-3.5 h-3.5 rounded-full text-[9px] font-black flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-white text-cyan-700 shadow-xs'
                          : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                      }`}>
                        {tab.badge}
                      </span>
                    ) : (
                      <Icon className={`w-3 h-3 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ==============================================================
            NAXÇIVANIN 8 İNZİBATİ ƏRAZİSİ (SÜZGƏC VƏ MATRİS)
            ============================================================== */}
        <div ref={districtMenuRef} className="max-w-7xl mx-auto w-full pt-3 mt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Naxçıvanın İnzibati Əraziləri:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold hidden sm:inline">
                Seçilmiş Rayon: <strong className="text-slate-700 dark:text-slate-300">{selectedDistrictName}</strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {NAKHCHIVAN_DISTRICTS.map((d) => {
              const dBase = d.name.replace(' rayonu', '').replace(' şəhəri', '').trim();
              const distRec = districts.find((item) => item.name === d.name || item.name.includes(dBase));
              const isSelected = selectedDistrictName === d.name || selectedDistrictName.includes(dBase);

              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setSelectedDistrictName(d.name);
                    const dSchools = schools.filter((s) => s.district === d.name || s.district?.includes(dBase));
                    const fSchool = dSchools.find((s) => s.studentsCount > 0) || dSchools[0];
                    if (fSchool) setSelectedSchoolName(fSchool.name);
                    setSchoolFilterDistrict(d.name);
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group shadow-2xs ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-600 via-teal-600 to-sky-700 dark:from-cyan-600 dark:via-teal-600 dark:to-sky-700 border-cyan-600 text-white shadow-md shadow-cyan-600/25 ring-2 ring-cyan-400/40 scale-[1.02]'
                      : 'bg-white dark:bg-[#111827] hover:bg-cyan-50/40 dark:hover:bg-slate-800/80 border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-cyan-400/50 hover:scale-[1.01]'
                  }`}
                  title={`${d.name} üzrə süzgəc`}
                >
                  {/* Üst Hissə: Rayon Adı və Sıra Nömrəsi */}
                  <div className="flex items-center justify-between w-full">
                    <span className={`font-black text-[11.5px] truncate tracking-wide ${
                      isSelected
                        ? 'text-white drop-shadow-2xs'
                        : 'text-slate-800 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400'
                    }`}>
                      {dBase}
                    </span>
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                      isSelected
                        ? 'bg-white/20 text-white border border-white/30 backdrop-blur-xs'
                        : distRec && distRec.studentsCount > 0
                        ? 'bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}>
                      {distRec && distRec.studentsCount > 0 ? `#${distRec.nmrRank}` : ''}
                    </span>
                  </div>

                  {/* Alt Hissə: Gözə çarpan Bal/Faiz və Şagird sayı */}
                  <div className={`flex items-center justify-between mt-2 pt-1.5 border-t ${
                    isSelected ? 'border-white/20' : 'border-slate-100 dark:border-slate-800/80'
                  }`}>
                    {/* Faiz / Bal göstəricisi */}
                    {distRec && distRec.studentsCount > 0 ? (
                      <span className={`font-mono font-black text-[11px] px-1.5 py-0.5 rounded-md shadow-2xs ${
                        isSelected
                          ? 'bg-amber-400 text-amber-950 border border-amber-300 font-black'
                          : 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                      }`}>
                        {distRec.overallScore}%
                      </span>
                    ) : (
                      <span className={`font-mono font-bold text-[11px] px-1 ${
                        isSelected ? 'text-white/60' : 'text-slate-400 dark:text-slate-500'
                      }`}>
                        —
                      </span>
                    )}

                    {/* Şagird Sayı */}
                    {distRec && distRec.studentsCount > 0 ? (
                      <span className={`font-bold text-[10px] px-1.5 py-0.5 rounded-md shadow-2xs ${
                        isSelected
                          ? 'bg-white/20 text-white border border-white/30 backdrop-blur-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}>
                        {distRec.studentsCount} şagird
                      </span>
                    ) : (
                      <span className={`text-[9.5px] font-semibold ${
                        isSelected ? 'text-white/70' : 'text-slate-400 dark:text-slate-500'
                      }`}>
                        0 şagird
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==============================================================
          3. ƏSAS MƏZMUN SAHƏSİ
          ============================================================== */}
      <div id="main-content-section" className="p-4 sm:p-6 flex flex-col gap-6 max-w-7xl w-full mx-auto flex-1 scroll-mt-6">

        {/* TƏLƏB 7 & 8: REYTİNQ MƏNBƏ, SİNİF VƏ MONİTORİNQ MƏRHƏLƏSİ AYRILIĞI - TƏK SƏTİRLİ KOMPAKT ZOLAQ */}
        <div className="atroq-card p-2 sm:p-2.5 shadow-xs overflow-x-auto no-scrollbar">
          <div className="flex items-center justify-between gap-2 sm:gap-2.5 flex-nowrap min-w-max">
            {/* Reytinq Mənbəyi */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-0.5 flex items-center gap-1">
                <Filter className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                {language === 'en' ? 'Source:' : language === 'ru' ? 'Источник:' : 'Mənbə:'}
              </span>
              <button
                type="button"
                onClick={() => setSourceFilter('all')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  sourceFilter === 'all'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs font-black ring-1 ring-white/20'
                    : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {language === 'en' ? 'All Results' : language === 'ru' ? 'Все результаты' : 'Bütün Nəticələr'}
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter('ministry')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  sourceFilter === 'ministry'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs font-black ring-1 ring-white/20'
                    : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Building2 className="w-3 h-3" />
                <span>{language === 'en' ? 'Ministry Monitoring' : language === 'ru' ? 'Мониторинг министерства' : 'Nazirliyin Monitorinqi'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter('atroq')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  sourceFilter === 'atroq'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs font-black ring-1 ring-white/20'
                    : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <GraduationCap className="w-3 h-3" />
                <span>{language === 'en' ? 'ATROQ Ranking' : language === 'ru' ? 'Рейтинг ATROQ' : 'ATROQ Reytinqi'}</span>
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

            {/* Sinif Seçimi: Yalnız IV, VI, IX və XI */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/90 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
              <span className="text-[9.5px] font-bold text-slate-600 dark:text-slate-400 px-1.5 uppercase">
                {language === 'en' ? 'Grade:' : language === 'ru' ? 'Класс:' : 'Sinif:'}
              </span>
              <button
                type="button"
                onClick={() => setMonitoringGradeFilter('all')}
                className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                  monitoringGradeFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600'
                }`}
              >
                {language === 'en' ? 'All' : language === 'ru' ? 'Все' : 'Bütün'}
              </button>
              {(['4', '6', '9', '11'] as const).map((gr) => {
                const label = gr === '4' ? 'IV' : gr === '6' ? 'VI' : gr === '9' ? 'IX' : 'XI';
                return (
                  <button
                    key={gr}
                    type="button"
                    onClick={() => setMonitoringGradeFilter(gr)}
                    className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                      monitoringGradeFilter === gr
                        ? 'bg-indigo-600 text-white shadow-xs font-black'
                        : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

            {/* Monitorinq Mərhələsi */}
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-0.5 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-indigo-500" />
                Mərhələ:
              </span>
              <button
                type="button"
                onClick={() => setMonitoringPeriodFilter('all')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  monitoringPeriodFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                Bütün
              </button>
              <button
                type="button"
                onClick={() => setMonitoringPeriodFilter('1')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  monitoringPeriodFilter === '1'
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <span>I Mon.</span>
                <span className="px-1 py-0.1 rounded-full text-[8.5px] bg-emerald-500 text-white font-mono font-bold">Aktiv</span>
              </button>
              <button
                type="button"
                onClick={() => setMonitoringPeriodFilter('2')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  monitoringPeriodFilter === '2'
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 opacity-80'
                }`}
              >
                <span>II Mon.</span>
              </button>
              <button
                type="button"
                onClick={() => setMonitoringPeriodFilter('3')}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  monitoringPeriodFilter === '3'
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 opacity-80'
                }`}
              >
                <span>III Mon.</span>
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

            {/* Konkret İmtahan Dropdown & Sıfırla */}
            {availableExams.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">İmtahan:</span>
                <select
                  value={selectedExamFilter}
                  onChange={(e) => setSelectedExamFilter(e.target.value)}
                  className="text-[11px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer max-w-[210px] truncate"
                >
                  <option value="all">Bütün Sınaq və Monitorinqlər ({availableExams.length})</option>
                  {availableExams.map((ex, idx) => (
                    <option key={`${ex.id}_${idx}`} value={ex.id}>
                      {ex.title} ({ex.count} şagird)
                    </option>
                  ))}
                </select>
                {(monitoringPeriodFilter !== 'all' || selectedExamFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMonitoringPeriodFilter('all');
                      setSelectedExamFilter('all');
                    }}
                    className="text-[10px] text-rose-600 dark:text-rose-400 font-bold hover:underline px-1 py-0.5 cursor-pointer"
                    title="Filtrləri sıfırla"
                  >
                    Sıfırla
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Real Data Notice Banner (Tələb 7: Real baza əsasında) */}
        {overview.totalStudents === 0 && (
          <div className="bg-amber-50/90 border border-amber-200/90 p-4 rounded-2xl flex items-start gap-3 text-left animate-in fade-in">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-black uppercase text-amber-900 tracking-wider">
                ATROQ Education Canlı Reytinq Sistemi: Yalnız Faktiki İmtahan Nəticələrinə Əsaslanır
              </h4>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                Bu sistemdə demo və ya uydurma nəticələr göstərilmir. Şagirdlər ATROQ Education platformasında qeydiyyatdan keçərək (Rayon, Məktəb, Sinif və 7 rəqəmli UTİS kodu ilə) test və imtahanlarda iştirak etdikdə, onların topladıqları real ballar əsasında həm şagird, həm məktəblərarası, həm də rayonlararası reytinqlər burada canlı və avtomatik formalaşacaqdır.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'stage3_districts' && (
          <div id="section-stage3_districts" className="flex flex-col gap-6 animate-in fade-in duration-200 scroll-mt-6">
            <div id="comparative-3d-diagram" className="scroll-mt-6"></div>
            {/* ==============================================================
                MƏRHƏLƏ 3: CARİ MƏKTƏBİN VƏ RAYONLARIN 3D SÜTUN DİAQRAM MÜQAYİSƏSİ
                (1. Məktəb Müqayisəsi • 2. Rayon Müqayisəsi • 3. Naxçıvan Müqayisəsi)
                ============================================================== */}
            {renderComparativeLeadershipDiagram()}

            {/* Üst Xülasə Zolağı */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="atroq-card p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">İştirakçı Şagirdlər</span>
                <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">{overview.totalStudents} şagird</span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded font-bold mt-2 inline-block">
                  {overview.totalStudents > 0 ? 'Faktiki test verənlər' : 'Məlumat yoxdur'}
                </span>
              </div>

              <div className="atroq-card p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">İştirakçı Məktəblər</span>
                <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">{overview.totalSchools} məktəb</span>
                <span className="text-[10px] text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 px-2 py-0.5 rounded font-bold mt-2 inline-block">
                  {regionalData.participatingSchoolsCount} iştirakçı məktəb
                </span>
              </div>

              <div className="atroq-card p-4 shadow-2xs border-emerald-200 dark:border-emerald-800/80 bg-gradient-to-br from-white to-emerald-50/40 dark:from-slate-900 dark:to-emerald-950/20">
                <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">Naxçıvan MR Orta Nəticə</span>
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1 block">
                  {overview.totalStudents > 0 ? `${overview.overallAverage}%` : 'Məlumat yoxdur'}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold mt-2 block">
                  Bütün iştirakçıların ədədi ortası
                </span>
              </div>

              <div className="atroq-card p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Lider Rayon (1-ci Yer)</span>
                <span className="text-sm font-black text-slate-900 dark:text-white mt-1 truncate block">
                  {overview.totalStudents > 0 ? `1. ${overview.topDistrict.name} (${overview.topDistrict.score}%)` : 'Məlumat yoxdur'}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold mt-2 block">
                  Faktiki nəticələrə görə
                </span>
              </div>
            </div>

            {/* Rayonlararası Reytinq Cədvəli (Tələb 5) */}
            <div className="atroq-card shadow-xs overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/50">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                    Naxçıvan MR Rayonlarının Ümumi Reytinq Cədvəli (Tələb 5)
                  </h3>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  Orta Nəticə və Müvəffəqiyyət Faizlərinə Əsasən Sıralanır
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-[11px] uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3 text-center w-14">Reytinq</th>
                      <th className="py-3 px-4">Rayon / Şəhər</th>
                      <th className="py-3 px-3 text-center">İştirakçı Məktəb</th>
                      <th className="py-3 px-3 text-center">İştirakçı Şagird</th>
                      <th className="py-3 px-3 text-center">Test Sayı</th>
                      <th className="py-3 px-3 text-center">Ümumi Bal</th>
                      <th className="py-3 px-4 text-center">Orta Nəticə</th>
                      <th className="py-3 px-3 text-center">Müvəffəqiyyət %</th>
                      <th className="py-3 px-4">Lider Məktəb</th>
                      <th className="py-3 px-3 text-center">Əməliyyat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {districts.map((dist) => (
                      <tr key={dist.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs ${dist.studentsCount > 0 && dist.nmrRank === 1 ? 'bg-amber-100 dark:bg-rose-950 text-amber-800 dark:text-rose-300 border border-amber-300 dark:border-rose-700/80 shadow-2xs' :
                            dist.studentsCount > 0 && dist.nmrRank === 2 ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200' :
                              dist.studentsCount > 0 && dist.nmrRank === 3 ? 'bg-amber-50 dark:bg-rose-950/50 text-amber-900 dark:text-rose-300 border border-amber-200 dark:border-rose-800/60' :
                                'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}>
                            {dist.studentsCount > 0 ? dist.nmrRank : '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {dist.name}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400 font-semibold">
                          {dist.participatingSchoolsCount > 0 ? (
                            <span>{dist.participatingSchoolsCount} / {dist.schoolsCount} məktəb</span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">0 / {dist.schoolsCount}</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-700 dark:text-slate-300 font-semibold">
                          {dist.studentsCount > 0 ? `${dist.studentsCount} nəfər` : <span className="text-slate-400 dark:text-slate-500">0</span>}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400">
                          {dist.totalTestsTaken > 0 ? dist.totalTestsTaken : <span className="text-slate-400 dark:text-slate-500">0</span>}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-800 dark:text-slate-200 font-bold">
                          {dist.studentsCount > 0 ? dist.totalScore : <span className="text-slate-400 dark:text-slate-500">—</span>}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`font-black text-sm ${dist.studentsCount > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                            {dist.studentsCount > 0 ? `${dist.overallScore}%` : 'Məlumat yoxdur'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`font-bold ${dist.studentsCount > 0 ? 'text-indigo-700 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}>
                            {dist.studentsCount > 0 ? `${dist.successRate}%` : '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-800 dark:text-slate-200 truncate max-w-[220px]">
                          {dist.studentsCount > 0 ? (
                            <><strong>{dist.topSchool.name}</strong> ({dist.topSchool.score}%)</>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 text-xs font-semibold">Məlumat yoxdur</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDistrictName(dist.name);
                              setActiveTab('stage2_schools');
                            }}
                            className="px-2.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <span>Məktəblər</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Məktəblər Səhifələmə İdarəetməsi */}
              {paginatedDistrictSchools.totalPages > 1 && (
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50">
                  <span className="font-medium">
                    Cəmi <strong className="text-slate-800 dark:text-slate-200">{paginatedDistrictSchools.total}</strong> məktəb (Səhifə {schoolPage} / {paginatedDistrictSchools.totalPages})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={schoolPage <= 1}
                      onClick={() => setSchoolPage(p => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Əvvəlki</span>
                    </button>
                    <span className="px-2 py-1 font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                      {schoolPage}
                    </span>
                    <button
                      type="button"
                      disabled={schoolPage >= paginatedDistrictSchools.totalPages}
                      onClick={() => setSchoolPage(p => Math.min(paginatedDistrictSchools.totalPages, p + 1))}
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                    >
                      <span>Növbəti</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>



            {/* TƏLƏB 6: RAYONLAR ÜZRƏ VİZUAL MÜQAYİSƏ DİAQRAMI (KOMPAKT, MODERN VƏ RƏNGLİ) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                      Rayonlar Üzrə Vizual Müqayisə Diaqramı (Tələb 6)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hər rayon üçün fərdi rəng qradiyenti ilə müqayisəli reytinq göstəriciləri
                    </p>
                  </div>
                </div>

                {/* Diaqram Metrik Seçimi - Kompakt Pill Menyu */}
                <div className="flex flex-wrap items-center gap-1 bg-slate-100/90 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                  <button
                    type="button"
                    onClick={() => setChartMetric('both')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      chartMetric === 'both'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-rose-600 dark:via-red-600 dark:to-rose-700 text-white font-black shadow-2xs dark:shadow-rose-950/50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-rose-300'
                    }`}
                  >
                    Faiz və Orta Bal (Cüt Sütun)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('avgScore')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      chartMetric === 'avgScore'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-rose-600 dark:via-red-600 dark:to-rose-700 text-white font-black shadow-2xs dark:shadow-rose-950/50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-rose-300'
                    }`}
                  >
                    Yalnız Orta Bal
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('overall')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      chartMetric === 'overall'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-rose-600 dark:via-red-600 dark:to-rose-700 text-white font-black shadow-2xs dark:shadow-rose-950/50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-rose-300'
                    }`}
                  >
                    Yalnız Faiz (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('success')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      chartMetric === 'success'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-rose-600 dark:via-red-600 dark:to-rose-700 text-white font-black shadow-2xs dark:shadow-rose-950/50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-rose-300'
                    }`}
                  >
                    Müvəffəqiyyət %
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('students')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      chartMetric === 'students'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-rose-600 dark:via-red-600 dark:to-rose-700 text-white font-black shadow-2xs dark:shadow-rose-950/50'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-rose-300'
                    }`}
                  >
                    Şagird Sayı
                  </button>
                </div>
              </div>

              {/* Tələb: Sütun Diaqramı Qeydləri (Legend) */}
              {chartMetric === 'both' && (
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-gradient-to-t from-emerald-600 to-teal-400 shadow-2xs"></span>
                    <span className="text-slate-700 dark:text-slate-300">Nəticə Faizi (%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-gradient-to-t from-orange-500 to-amber-400 shadow-2xs"></span>
                    <span className="text-slate-700 dark:text-slate-300">Toplanan Orta Bal (maks. 300 bal)</span>
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 ml-auto hidden sm:inline">
                    * Hər rayon üçün yanaşı cüt sütun diaqramı
                  </span>
                </div>
              )}

              {/* Kompakt Modern Diaqram Sahəsi (Arxa fon qrafik xətləri və 8 rəngli sütun) */}
              {(() => {
                const maxStudentVal = Math.max(...districts.map(x => x.studentsCount), 10);
                return (
                  <div className="relative pt-3 pb-1">
                    {/* Arxa fon zərif səviyyə xətləri */}
                    <div className="absolute inset-x-1 sm:inset-x-3 top-7 bottom-12 flex flex-col justify-between pointer-events-none opacity-40">
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">
                          {chartMetric === 'students' ? maxStudentVal : (chartMetric === 'both' || chartMetric === 'avgScore') ? '300 b. / 100%' : '100%'}
                        </span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">
                          {chartMetric === 'students' ? Math.round(maxStudentVal * 0.75) : (chartMetric === 'both' || chartMetric === 'avgScore') ? '225 b. / 75%' : '75%'}
                        </span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">
                          {chartMetric === 'students' ? Math.round(maxStudentVal * 0.5) : (chartMetric === 'both' || chartMetric === 'avgScore') ? '150 b. / 50%' : '50%'}
                        </span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">
                          {chartMetric === 'students' ? Math.round(maxStudentVal * 0.25) : (chartMetric === 'both' || chartMetric === 'avgScore') ? '75 b. / 25%' : '25%'}
                        </span>
                      </div>
                    </div>

                    {/* Sütunlu Diaqram (Diaqramlar bir-birinə yaxın, müasir dizaynla) */}
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2.5 items-end min-h-[190px] sm:min-h-[220px] relative z-10">
                      {districts.map((d) => {
                        const isSelected = d.name === selectedDistrictName;
                        const theme = DISTRICT_THEMES[d.name] || DISTRICT_THEMES['Naxçıvan şəhəri'];
                        const avgBal = getDistrictAvgScore(d);
                        const pct = d.overallScore || 0;

                        if (chartMetric === 'both') {
                          const pctBarHeight = d.studentsCount > 0 ? Math.max(10, Math.min(100, pct)) : 0;
                          const balBarHeight = d.studentsCount > 0 ? Math.max(10, Math.min(100, (avgBal / 300) * 100)) : 0;

                          return (
                            <div
                              key={d.id}
                              onClick={() => setSelectedDistrictName(d.name)}
                              className={`flex flex-col items-center gap-1 h-full justify-end cursor-pointer group select-none p-1 rounded-xl transition-all ${
                                isSelected ? 'bg-slate-100/90 dark:bg-slate-800/90 ring-2 ring-orange-500/50 shadow-md' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }`}
                              title={`${d.name} – Faiz: ${pct}%, Orta Bal: ${avgBal} bal`}
                            >
                              {/* Üst Dəyərlər (Faiz və Bal) */}
                              <div className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1 justify-center w-full">
                                <span className="text-[8.5px] sm:text-[9.5px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 px-1 py-0.2 rounded border border-emerald-200 dark:border-emerald-800 shrink-0">
                                  {d.studentsCount > 0 ? `${pct}%` : '—'}
                                </span>
                                <span className="text-[8.5px] sm:text-[9.5px] font-black text-orange-700 dark:text-rose-300 bg-orange-50 dark:bg-rose-950/80 px-1 py-0.2 rounded border border-orange-200 dark:border-rose-800 shrink-0">
                                  {d.studentsCount > 0 ? `${avgBal}` : '—'}
                                </span>
                              </div>

                              {/* Cüt Sütun Track */}
                              <div className={`w-full max-w-[46px] sm:max-w-[56px] h-24 sm:h-28 bg-slate-100/80 dark:bg-slate-800/60 rounded-t-xl p-0.5 sm:p-1 flex items-end justify-center gap-0.5 sm:gap-1 relative transition-all group-hover:bg-slate-200/60 ${
                                isSelected ? 'bg-slate-200/70 dark:bg-slate-800' : ''
                              }`}>
                                {/* Sütun 1: Faiz (%) */}
                                <div className="flex-1 h-full flex items-end">
                                  <div
                                    className="w-full rounded-t-sm sm:rounded-t-md transition-all duration-500 ease-out relative shadow-xs bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:opacity-100 opacity-90"
                                    style={{ height: `${pctBarHeight}%` }}
                                  >
                                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent rounded-t-sm sm:rounded-t-md pointer-events-none" />
                                  </div>
                                </div>

                                {/* Sütun 2: Orta Bal */}
                                <div className="flex-1 h-full flex items-end">
                                  <div
                                    className="w-full rounded-t-sm sm:rounded-t-md transition-all duration-500 ease-out relative shadow-xs bg-gradient-to-t from-orange-500 to-amber-400 dark:from-rose-600 dark:to-red-500 group-hover:opacity-100 opacity-95"
                                    style={{ height: `${balBarHeight}%` }}
                                  >
                                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent rounded-t-sm sm:rounded-t-md pointer-events-none" />
                                  </div>
                                </div>
                              </div>

                              {/* Alt Rayon Adı və Reytinq */}
                              <div className="flex flex-col items-center gap-0.5 w-full mt-0.5">
                                <span className={`text-[8.5px] font-black px-1 rounded-sm ${
                                  d.nmrRank === 1 && d.studentsCount > 0
                                    ? 'bg-amber-400 text-amber-950 font-black shadow-2xs'
                                    : d.nmrRank === 2 && d.studentsCount > 0
                                    ? 'bg-slate-300 text-slate-800 font-bold'
                                    : d.nmrRank === 3 && d.studentsCount > 0
                                    ? 'bg-amber-200 text-amber-900 font-bold'
                                    : 'text-slate-400'
                                }`}>
                                  {d.studentsCount > 0 ? `#${d.nmrRank}` : '—'}
                                </span>
                                <span className={`text-[9.5px] sm:text-[10.5px] font-bold text-center truncate max-w-full px-0.5 transition-colors ${
                                  isSelected ? 'text-orange-600 dark:text-orange-400 font-black' : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-900'
                                }`}>
                                  {d.name.replace(' rayonu', '').replace(' şəhəri', '')}
                                </span>
                              </div>
                            </div>
                          );
                        }

                        // Yekun Tək Sütun rejimi (avgScore, overall, success, students)
                        let val = 0;
                        let label = '—';

                        if (chartMetric === 'avgScore') {
                          val = d.studentsCount > 0 ? avgBal : 0;
                          label = d.studentsCount > 0 ? `${avgBal} b.` : '—';
                        } else if (chartMetric === 'overall') {
                          val = d.studentsCount > 0 ? d.overallScore : 0;
                          label = d.studentsCount > 0 ? `${d.overallScore}%` : '—';
                        } else if (chartMetric === 'success') {
                          val = d.studentsCount > 0 ? d.successRate : 0;
                          label = d.studentsCount > 0 ? `${d.successRate}%` : '—';
                        } else {
                          val = d.studentsCount;
                          label = `${d.studentsCount}`;
                        }

                        // Bar height percentage inside track
                        const barPct = chartMetric === 'students'
                          ? (val > 0 ? Math.max(12, Math.min(100, (val / maxStudentVal) * 100)) : 0)
                          : chartMetric === 'avgScore'
                          ? (val > 0 ? Math.max(10, Math.min(100, (val / 300) * 100)) : 0)
                          : (val > 0 ? Math.max(10, Math.min(100, val)) : 0);

                        return (
                          <div
                            key={d.id}
                            onClick={() => setSelectedDistrictName(d.name)}
                            className={`flex flex-col items-center gap-1 h-full justify-end cursor-pointer group select-none p-1 rounded-xl transition-all ${
                              isSelected ? 'bg-slate-100/70 dark:bg-slate-800/80 ring-1 ring-blue-500/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            {/* Üst Dəyər Göstəricisi */}
                            <span className={`text-[10px] sm:text-[11px] transition-all ${
                              isSelected
                                ? `font-black px-1.5 py-0.5 rounded-md ${theme.badgeBg} shadow-xs scale-105`
                                : 'font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                            }`}>
                              {label}
                            </span>

                            {/* Sütun Zolağı */}
                            <div className={`w-full max-w-[36px] sm:max-w-[44px] h-24 sm:h-28 bg-slate-100/80 dark:bg-slate-800/60 rounded-t-xl p-0.5 flex items-end justify-center relative transition-all group-hover:bg-slate-200/60 ${
                              isSelected ? 'bg-slate-200/70 dark:bg-slate-800' : ''
                            }`}>
                              <div
                                className={`w-full rounded-t-lg transition-all duration-500 ease-out relative shadow-sm ${
                                  chartMetric === 'avgScore'
                                    ? 'bg-gradient-to-t from-orange-500 to-amber-400 dark:from-rose-600 dark:to-red-500'
                                    : `bg-gradient-to-t ${theme.gradient}`
                                } ${
                                  isSelected
                                    ? `ring-2 ${theme.borderColor} ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-md ${theme.glow} scale-x-105`
                                    : 'opacity-90 group-hover:opacity-100 group-hover:scale-y-[1.02]'
                                }`}
                                style={{ height: `${barPct}%` }}
                              >
                                <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent rounded-t-lg pointer-events-none" />
                              </div>
                            </div>

                            {/* Alt Rayon Adı və Reytinq */}
                            <div className="flex flex-col items-center gap-0.5 w-full mt-0.5">
                              <span className={`text-[8.5px] font-black px-1 rounded-sm ${
                                d.nmrRank === 1 && d.studentsCount > 0
                                  ? 'bg-amber-400 text-amber-950 font-black'
                                  : d.nmrRank === 2 && d.studentsCount > 0
                                  ? 'bg-slate-300 text-slate-800'
                                  : d.nmrRank === 3 && d.studentsCount > 0
                                  ? 'bg-amber-200 text-amber-900'
                                  : 'text-slate-400'
                              }`}>
                                {d.studentsCount > 0 ? `#${d.nmrRank}` : '—'}
                              </span>
                              <span className={`text-[10px] sm:text-[11px] font-bold text-center truncate max-w-full px-0.5 transition-colors ${
                                isSelected ? `${theme.textColor} font-black` : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-900'
                              }`}>
                                {d.name.replace(' rayonu', '').replace(' şəhəri', '')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Seçilmiş Rayonun Göstəricilər Kartı (Modern Kompakt Qradiyentli) */}
              {(() => {
                const activeTheme = DISTRICT_THEMES[currentDistrictRecord.name] || DISTRICT_THEMES['Naxçıvan şəhəri'];
                return (
                  <div className={`mt-1 p-3 sm:p-4 rounded-2xl border transition-all ${activeTheme.softBg} ${activeTheme.borderColor} border-opacity-40 flex flex-wrap items-center justify-between gap-3 shadow-2xs`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br ${activeTheme.gradient} text-white font-black text-xs sm:text-sm flex items-center justify-center shadow-md ${activeTheme.glow}`}>
                        {currentDistrictRecord.studentsCount > 0 ? `#${currentDistrictRecord.nmrRank}` : '—'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">{currentDistrictRecord.name}</h4>
                          <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full ${activeTheme.badgeBg}`}>
                            {currentDistrictRecord.studentsCount > 0 ? `${currentDistrictRecord.nmrRank}-ci Yer` : 'Məlumat gözlənilir'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                          Rayon mərkəzi: {NAKHCHIVAN_DISTRICTS.find(x => x.name === currentDistrictRecord.name)?.center || 'Naxçıvan'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-xs font-bold">
                      <div className="bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800 text-center">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Şagird</span>
                        <span className="text-slate-900 dark:text-white font-black text-xs sm:text-sm">{currentDistrictRecord.studentsCount}</span>
                      </div>
                      <div className="bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800 text-center">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Məktəb</span>
                        <span className="text-slate-900 dark:text-white font-black text-xs sm:text-sm">{currentDistrictRecord.schoolsCount}</span>
                      </div>
                      <div className="bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800 text-center">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Orta Bal</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-black text-xs sm:text-sm">
                          {currentDistrictRecord.studentsCount > 0 ? `${currentDistrictRecord.overallScore}%` : '—'}
                        </span>
                      </div>
                      <div className="bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800 text-center">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Müvəffəqiyyət</span>
                        <span className="text-indigo-700 dark:text-indigo-400 font-black text-xs sm:text-sm">
                          {currentDistrictRecord.studentsCount > 0 ? `${currentDistrictRecord.successRate}%` : '—'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDistrictName(currentDistrictRecord.name);
                        setSchoolFilterDistrict(currentDistrictRecord.name);
                        setActiveTab('stage2_schools');
                      }}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <span>2-ci Mərhələyə Keç (Məktəblər)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Sonda Diaqram: Hansı Məktəb, Rayon və Şagird daha çox nəticə göstərib (həm bal, həm faiz göstəricisi ilə) */}
            
          </div>
        )}

        {/* ==============================================================
            MƏRHƏLƏ 2: RAYONUN MƏKTƏBLƏRİ ARASINDA REYTİNQ (Tələb 4)
            ============================================================== */}
        {activeTab === 'stage2_schools' && (
          <div id="section-stage2_schools" className="flex flex-col gap-5 animate-in fade-in duration-200 scroll-mt-6">
            {/* Rayon Seçici & Axtarış Zolağı */}
            <div className="atroq-card p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <School className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    2-ci Mərhələ: {selectedDistrictName} Məktəblərinin Reytinqi
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Məktəbi seçərək həmin məktəbin şagirdlərinin fərdi reytinqinə (1-ci Mərhələ) daxil olun
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Rayon:</span>
                <select
                  value={selectedDistrictName}
                  onChange={(e) => setSelectedDistrictName(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                >
                  {NAKHCHIVAN_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Məktəb adı ilə axtar..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-indigo-600 w-48"
                  />
                </div>
              </div>
            </div>



            {/* TƏLƏB: MƏKTƏBDƏ BAL SÜTUN DİAQRAMI */}
            {(() => {
              const participatingDistrictSchools = intraDistrictSchools.filter((s) => s.studentsCount > 0);
              if (participatingDistrictSchools.length === 0) {
                return (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col items-center justify-center text-center py-8">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center mb-2">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                      «{selectedDistrictName}» üzrə Hələlik İmtahan Nəticəsi Qeydə Alınmayıb
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mt-1">
                      İmtahan nəticələri sinxronlaşdırıldıqda məktəblərin orta ballarının sütun diaqramı burada avtomatik əks olunacaq.
                    </p>
                  </div>
                );
              }

              return (
                <div className="atroq-card p-4 sm:p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
                        <BarChart3 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          {selectedDistrictName} Məktəblərinin Orta Balı (Sütun Diaqramı)
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Məktəblərin topladıqları orta bal üzrə müqayisəli sütun diaqramı (Maksimum 300 bal)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
                        <Circle className="w-2.5 h-2.5 fill-orange-500 text-orange-500 shrink-0" />
                        <span>Nəticəsi Olan Məktəblər: {participatingDistrictSchools.length}</span>
                      </span>
                    </div>
                  </div>

                  {/* Sütun Diaqramı Sahəsi */}
                  <div className="relative pt-3 pb-1">
                    {/* Arxa fon zərif səviyyə xətləri */}
                    <div className="absolute inset-x-1 sm:inset-x-3 top-7 bottom-12 flex flex-col justify-between pointer-events-none opacity-40">
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">300 bal</span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">225 bal</span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">150 bal</span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">75 bal</span>
                      </div>
                    </div>

                    {/* Məktəb Sütunları */}
                    <div className="flex items-end justify-center sm:justify-start gap-2.5 sm:gap-4 overflow-x-auto min-h-[200px] sm:min-h-[220px] relative z-10 px-2 pb-1">
                      {participatingDistrictSchools.slice(0, 15).map((sch, idx) => {
                        const schAvgScore = getSchoolAvgScore(sch);
                        const barHeight = Math.max(10, Math.min(100, (schAvgScore / 300) * 100));
                        const isSelected = selectedSchoolName === sch.name;

                        return (
                          <div
                            key={sch.id || idx}
                            onClick={() => {
                              setSelectedSchoolName(sch.name);
                              setActiveTab('stage1_students');
                            }}
                            className={`flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group select-none p-1.5 rounded-2xl transition-all min-w-[85px] max-w-[120px] ${
                              isSelected
                                ? 'bg-slate-100/90 dark:bg-slate-800/90 ring-2 ring-orange-500/50 dark:ring-rose-500/50 shadow-md'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                            title={`${sch.name} – Orta Bal: ${schAvgScore} bal (${sch.overallScore}%)`}
                          >
                            {/* Üst Bal Göstəricisi */}
                            <span className="font-mono font-black text-xs text-orange-600 dark:text-rose-400 bg-orange-50 dark:bg-rose-950/70 px-1.5 py-0.5 rounded-md border border-orange-200 dark:border-rose-800 shadow-2xs">
                              {schAvgScore} bal
                            </span>

                            {/* Sütun Track */}
                            <div className="w-full max-w-[44px] sm:max-w-[50px] h-28 sm:h-32 bg-slate-100/80 dark:bg-slate-800/60 rounded-t-xl p-0.5 flex items-end justify-center relative transition-all group-hover:bg-slate-200/60">
                              <div
                                className="w-full rounded-t-lg transition-all duration-500 ease-out relative shadow-sm bg-gradient-to-t from-orange-500 to-amber-400 dark:from-rose-600 dark:to-red-500 group-hover:scale-y-[1.02]"
                                style={{ height: `${barHeight}%` }}
                              >
                                <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent rounded-t-lg pointer-events-none" />
                              </div>
                            </div>

                            {/* Alt Məktəb Adı və Sıra */}
                            <div className="flex flex-col items-center gap-0.5 w-full mt-0.5">
                              <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-sm ${
                                idx === 0 ? 'bg-amber-400 text-amber-950 font-black shadow-2xs' :
                                idx === 1 ? 'bg-slate-300 text-slate-800 font-bold' :
                                idx === 2 ? 'bg-amber-200 text-amber-900 font-bold' :
                                'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}>
                                #{idx + 1}
                              </span>
                              <span className="text-[10px] font-bold text-center truncate max-w-full px-0.5 text-slate-700 dark:text-slate-300 group-hover:text-orange-600 transition-colors">
                                {sch.name.replace(' tam orta məktəb', '').replace(' adına ', ' ')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Məktəblərarası Reytinq Cədvəli (Tələb 4) */}
            <div className="atroq-card shadow-xs overflow-hidden flex flex-col">
              <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
                <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
                  {selectedDistrictName} Məktəbləri ({intraDistrictSchools.length} Məktəb)
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                  Məktəbə klik edərək onun şagird reytinqini aça bilərsiniz
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-[11px] uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3 text-center w-14">Sıra</th>
                      <th className="py-3 px-3.5">Məktəbin Rəsmi Adı</th>
                      <th className="py-3 px-3 text-center">UTİS Kodu</th>
                      <th className="py-3 px-3 text-center">İştirakçı Şagird</th>
                      <th className="py-3 px-3 text-center">Test Sayı</th>
                      <th className="py-3 px-3 text-center">Ümumi Bal</th>
                      <th className="py-3 px-3 text-center">Orta Bal %</th>
                      <th className="py-3 px-3 text-center">Müvəffəqiyyət %</th>
                      <th className="py-3 px-3 text-center">NMR Sırası</th>
                      <th className="py-3 px-3 text-center">Əməliyyat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {paginatedDistrictSchools.items.map((sch, idx) => {
                      const globalIdx = (schoolPage - 1) * SCHOOL_PAGE_SIZE + idx;
                      return (
                        <tr key={sch.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                          <td className="py-3 px-3 text-center">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs ${sch.studentsCount > 0 && sch.districtRank === 1 ? 'bg-amber-100 dark:bg-rose-950 text-amber-800 dark:text-rose-300 border border-amber-300 dark:border-rose-700/80 shadow-2xs' :
                              sch.studentsCount > 0 && sch.districtRank <= 3 ? 'bg-indigo-50 dark:bg-rose-950/50 text-indigo-700 dark:text-rose-300 border border-indigo-200 dark:border-rose-800/60' :
                                'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}>
                              {sch.studentsCount > 0 ? sch.districtRank || (globalIdx + 1) : '—'}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                            {sch.name}
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {sch.utisCode || '700xxxx'}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-700 dark:text-slate-300">
                            {sch.studentsCount > 0 ? `${sch.studentsCount} şagird` : <span className="text-slate-400 dark:text-slate-500 font-semibold">0 şagird</span>}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400">
                            {sch.totalTestsTaken > 0 ? sch.totalTestsTaken : <span className="text-slate-400 dark:text-slate-500">0</span>}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-800 dark:text-slate-200 font-bold">
                            {sch.studentsCount > 0 ? sch.totalScore : <span className="text-slate-400 dark:text-slate-500">—</span>}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`font-black text-sm ${sch.studentsCount > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                              {sch.studentsCount > 0 ? `${sch.overallScore}%` : 'Məlumat yoxdur'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`font-bold ${sch.studentsCount > 0 ? 'text-indigo-700 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}>
                              {sch.studentsCount > 0 ? `${sch.successRate}%` : '—'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400 font-bold">
                            {sch.studentsCount > 0 ? `#${sch.nmrRank}` : '—'}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* 1-ci Mərhələyə Keçid Düyməsi (Tələb 4: Məktəb seçildikdə şagird reytinqi açılsın) */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDistrictName(sch.district);
                                  setSelectedSchoolName(sch.name);
                                  setActiveTab('stage1_students');
                                }}
                                className="px-2.5 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                                title="Bu məktəbin şagird reytinqini aç"
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                                <span>Şagird Reytinqi</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setModalSchool(sch)}
                                className="px-2 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              >
                                Ətraflı
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Məktəblər Səhifələmə İdarəetməsi */}
              {paginatedDistrictSchools.totalPages > 1 && (
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50">
                  <span className="font-medium">
                    Cəmi <strong className="text-slate-800 dark:text-slate-200">{paginatedDistrictSchools.total}</strong> məktəb (Səhifə {schoolPage} / {paginatedDistrictSchools.totalPages})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={schoolPage <= 1}
                      onClick={() => setSchoolPage(p => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Əvvəlki</span>
                    </button>
                    <span className="px-2 py-1 font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                      {schoolPage}
                    </span>
                    <button
                      type="button"
                      disabled={schoolPage >= paginatedDistrictSchools.totalPages}
                      onClick={() => setSchoolPage(p => Math.min(paginatedDistrictSchools.totalPages, p + 1))}
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                    >
                      <span>Növbəti</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sonda Diaqram: Hansı Məktəb, Rayon və Şagird daha çox nəticə göstərib (həm bal, həm faiz göstəricisi ilə) */}
            
          </div>
        )}

        {/* ==============================================================
            MƏRHƏLƏ 1: ÖZ MƏKTƏBİMİZ DAXİLİNDƏ ŞAGİRD REYTİNQİ (Tələb 3)
            ============================================================== */}
        {activeTab === 'stage1_students' && (
          <div id="section-stage1_students" className="flex flex-col gap-5 animate-in fade-in duration-200 scroll-mt-6">
            {/* Naviqasiya & Məktəb Seçici */}
            <div className="atroq-card p-4 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      1-ci Mərhələ: Məktəb Daxilində Şagird Reytinqi (Tələb 3)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedDistrictName} • {selectedSchoolName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setActiveTab('stage2_schools')}
                    className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                  >
                    <span>Məktəblər Cədvəlinə Qayıt</span>
                  </button>
                </div>
              </div>

              {/* Məktəb, Sinif və Axtarış Filtrləri */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Rayon:</label>
                  <select
                    value={selectedDistrictName}
                    onChange={(e) => {
                      const newDist = e.target.value;
                      setSelectedDistrictName(newDist);
                      const dSchools = schools.filter((s) => s.district === newDist);
                      const fSchool = dSchools.find((s) => s.studentsCount > 0) || dSchools[0];
                      if (fSchool) setSelectedSchoolName(fSchool.name);
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    {NAKHCHIVAN_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Məktəb:</label>
                  <select
                    value={selectedSchoolName}
                    onChange={(e) => setSelectedSchoolName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    {districtSchools.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} {s.studentsCount > 0 ? `(${s.studentsCount} şagird)` : '(0 iştirakçı)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Sinif:</label>
                  <select
                    value={studentGradeFilter}
                    onChange={(e) => setStudentGradeFilter(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="all">Bütün Monitorinq Sinifləri (IV, VI, IX, XI)</option>
                    {MONITORING_GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>



            {/* TƏLƏB: 200+ BAL TOPLAYAN LİDER ŞAGİRDİN BAL VƏ FAİZ ÜZRƏ YAN-YANA İKİ SÜTUNLU DİAQRAMI */}
            {schoolStudents.length > 0 && (() => {
              const studentsOver200 = schoolStudents.filter((st) => (st.totalScore || 0) >= 200);

              return (
                <div className="atroq-card p-4 sm:p-5 shadow-2xs flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white flex items-center justify-center shadow-xs">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{selectedSchoolName} – 200+ Bal Toplayan Lider Şagirdlər</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Rəsmi monitorinqdə 200 balı keçən şagirdlərin Bal (maks. 300) və Faiz (maks. 100%) göstəriciləri (Yan-yana müqayisə)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      {/* Leqenda: İki fərqli sütun rəngi */}
                      <div className="flex items-center gap-3 text-[10.5px] font-bold bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-blue-600 dark:text-cyan-400">
                          <span className="w-2.5 h-2.5 rounded bg-gradient-to-t from-blue-600 to-cyan-400 inline-block shadow-2xs" />
                          <span>Topladığı Bal (Maks. 300)</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                          <span className="w-2.5 h-2.5 rounded bg-gradient-to-t from-emerald-600 to-teal-400 inline-block shadow-2xs" />
                          <span>Müvəffəqiyyət Faizi (100%)</span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shadow-2xs">
                        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>200+ Bal: {studentsOver200.length} Şagird</span>
                      </span>
                    </div>
                  </div>

                  {/* Sütun Diaqramı Sahəsi */}
                  <div className="relative pt-4 pb-2">
                    {/* Səviyyə xətləri (300 bal / 100%, 225 bal / 75%, 150 bal / 50%, 75 bal / 25%) */}
                    <div className="absolute inset-x-1 sm:inset-x-3 top-8 bottom-16 flex flex-col justify-between pointer-events-none opacity-40">
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">300 bal / 100%</span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">225 bal / 75%</span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">150 bal / 50%</span>
                      </div>
                      <div className="w-full border-b border-dashed border-slate-200 dark:border-slate-700 flex justify-end">
                        <span className="text-[8px] font-bold text-slate-400 -mt-2 bg-white dark:bg-slate-900 px-1">75 bal / 25%</span>
                      </div>
                    </div>

                    {studentsOver200.length === 0 ? (
                      <div className="p-10 text-center flex flex-col items-center justify-center gap-2">
                        <GraduationCap className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                          Bu məktəbdə 200 baldan yuxarı toplayan şagird tapılmadı
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Məktəb üzrə ən yüksək nəticə: {schoolStudents[0]?.totalScore || 0} bal
                        </span>
                      </div>
                    ) : (
                      /* Şagirdlərin Yan-yana İki Sütunlu Qrupu (Biri Bal, Biri Faiz - bir-birinə yaxın) */
                      <div className="flex items-end justify-center sm:justify-start gap-3 sm:gap-6 overflow-x-auto min-h-[250px] sm:min-h-[270px] relative z-10 px-3 pb-2 scrollbar-thin">
                        {studentsOver200.map((st, idx) => {
                          const bal = st.totalScore || 0;
                          const faiz = st.avgPercentage || 0;
                          const balHeight = Math.max(8, Math.min(100, (bal / 300) * 100));
                          const faizHeight = Math.max(8, Math.min(100, faiz));

                          return (
                            <div
                              key={st.id || idx}
                              className="flex flex-col items-center gap-2 h-full justify-end cursor-pointer group select-none p-2 rounded-2xl transition-all min-w-[110px] max-w-[135px] hover:bg-slate-50 dark:hover:bg-slate-800/40"
                              title={`${formatStudentDisplayName(st)} – Topladığı Bal: ${bal} bal | Müvəffəqiyyət: ${faiz}%`}
                            >
                              {/* Üst Dəyərlər: Bal və Faiz Göstəriciləri */}
                              <div className="flex items-center gap-1 font-mono font-black text-[9.5px] whitespace-nowrap">
                                <span className="text-blue-700 dark:text-cyan-300 bg-blue-50 dark:bg-blue-950/80 px-1.5 py-0.5 rounded border border-blue-200 dark:border-cyan-800 shadow-2xs">
                                  {bal} bal
                                </span>
                                <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                                  {faiz}%
                                </span>
                              </div>

                              {/* Yan-yana İki Sütun Track (Bir-birinə yaxın) */}
                              <div className="w-full h-36 sm:h-44 bg-slate-100/70 dark:bg-slate-800/50 rounded-xl p-1 flex items-end justify-center gap-1.5 border border-slate-200/50 dark:border-slate-700/50 transition-all group-hover:bg-slate-200/50">
                                {/* Sütun 1: Topladığı Bal (Göy/Sian) */}
                                <div className="w-6 sm:w-7 h-full flex items-end justify-center">
                                  <div
                                    className="w-full rounded-t-md transition-all duration-500 ease-out relative shadow-sm bg-gradient-to-t from-blue-600 via-indigo-500 to-cyan-400 group-hover:scale-y-[1.02]"
                                    style={{ height: `${balHeight}%` }}
                                    title={`Topladığı Bal: ${bal} bal (maksimum 300 bal)`}
                                  >
                                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent rounded-t-md pointer-events-none" />
                                  </div>
                                </div>

                                {/* Sütun 2: Müvəffəqiyyət Faizi (Yaşıl/Zümrüd) */}
                                <div className="w-6 sm:w-7 h-full flex items-end justify-center">
                                  <div
                                    className="w-full rounded-t-md transition-all duration-500 ease-out relative shadow-sm bg-gradient-to-t from-emerald-600 via-teal-500 to-emerald-400 group-hover:scale-y-[1.02]"
                                    style={{ height: `${faizHeight}%` }}
                                    title={`Müvəffəqiyyət Faizi: ${faiz}% (maksimum 100%)`}
                                  >
                                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent rounded-t-md pointer-events-none" />
                                  </div>
                                </div>
                              </div>

                              {/* Alt Şagird Məlumatı (Adı və Soyadı) */}
                              <div className="flex flex-col items-center gap-0.5 w-full mt-0.5 text-center">
                                <span className={`text-[8px] font-black px-1.5 py-0.2 rounded-sm ${
                                  idx === 0 ? 'bg-amber-400 text-amber-950 font-black shadow-2xs' :
                                  idx === 1 ? 'bg-slate-300 text-slate-800 font-bold' :
                                  idx === 2 ? 'bg-amber-200 text-amber-900 font-bold' :
                                  'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                }`}>
                                  #{idx + 1} Lider
                                </span>
                                {(() => {
                                  let cleanName = st.firstName || '';
                                  if (st.lastName && cleanName.toLowerCase().endsWith(st.lastName.toLowerCase())) {
                                    cleanName = cleanName.slice(0, cleanName.length - st.lastName.length).trim();
                                  }
                                  return (
                                    <span className="text-[11px] font-bold truncate max-w-full px-0.5 text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                                      {cleanName} {st.lastName}
                                    </span>
                                  );
                                })()}
                                {st.fatherName && (
                                  <span className="text-[9px] text-slate-400 dark:text-slate-500 truncate max-w-full">
                                    {st.fatherName}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Məktəbin Şagird Reytinq Cədvəli (Tələb 3) */}
            <div className="atroq-card shadow-xs overflow-hidden flex flex-col">
              <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/50">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
                    {selectedSchoolName} – Şagirdlərin Akademik Reytinqi ({schoolStudents.length} Şagird)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentSearchQuery}
                      onChange={(e) => setStudentSearchQuery(e.target.value)}
                      placeholder="Şagird adı və ya UTİS ilə axtar..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-indigo-600 w-56"
                    />
                  </div>
                </div>
              </div>

              {schoolStudents.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
                  <GraduationCap className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                  <span className="text-sm font-black text-slate-700 dark:text-slate-300">Məlumat yoxdur</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500 max-w-md">
                    «{selectedSchoolName}» üzrə hələlik ATROQ Education sistemində imtahan nəticəsi qeydə alınmayıb.
                  </span>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-[9px] uppercase tracking-tight border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="py-2.5 px-2 text-center w-10 whitespace-nowrap">Sıra</th>
                          <th className="py-2.5 px-3 text-left whitespace-nowrap">Şagirdin Adı və Soyadı</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">Sinfi</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">UTİS Kodu</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">İştirak Etdiyi Testlər</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">Topladığı Bal</th>
                          <th className="py-2.5 px-1.5 text-center text-cyan-600 dark:text-cyan-400 font-black whitespace-nowrap">Ana dili</th>
                          <th className="py-2.5 px-1.5 text-center text-emerald-600 dark:text-emerald-400 font-black whitespace-nowrap">Riyaziyyat</th>
                          <th className="py-2.5 px-1.5 text-center text-purple-600 dark:text-purple-400 font-black whitespace-nowrap">Xarici dil</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">Orta Nəticə</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">Düzgün Cavab %</th>
                          <th className="py-2.5 px-2 text-center whitespace-nowrap">Reytinq Mövqeyi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                        {paginatedStudents.map((st, idx) => {
                          const globalIdx = (studentPage - 1) * STUDENT_PAGE_SIZE + idx;
                          return (
                            <tr key={st.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                              <td className="py-2 px-2 text-center whitespace-nowrap">
                                <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md font-black text-[10px] ${globalIdx === 0 ? 'bg-amber-100 dark:bg-rose-950 text-amber-800 dark:text-rose-300 border border-amber-300 dark:border-rose-700/80 shadow-2xs' :
                                  globalIdx === 1 ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200' :
                                    globalIdx === 2 ? 'bg-amber-50 dark:bg-rose-950/50 text-amber-900 dark:text-rose-300 border border-amber-200 dark:border-rose-800/60' :
                                      'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                  }`}>
                                  #{globalIdx + 1}
                                </span>
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                <div className="flex items-center gap-1.5 whitespace-nowrap">
                                  <div className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[9px] font-black flex items-center justify-center shrink-0">
                                    {st.firstName.charAt(0) || 'Ş'}
                                  </div>
                                  <span className="text-[11px] whitespace-nowrap">{formatStudentDisplayName(st)}</span>
                                </div>
                              </td>
                              <td className="py-2 px-2 text-center text-slate-700 dark:text-slate-300 font-semibold whitespace-nowrap text-[10.5px]">
                                {st.grade || '—'}
                              </td>
                              <td className="py-2 px-2 text-center font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {st.utisCode || '—'}
                              </td>
                              <td className="py-2 px-2 text-center text-slate-700 dark:text-slate-300 whitespace-nowrap text-[10px]">
                                {st.testsCount} test
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                <span className="font-mono font-black text-[10.5px] px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 shadow-2xs inline-block whitespace-nowrap">
                                  {st.totalScore}
                                </span>
                              </td>
                              <td className="py-2 px-1.5 text-center whitespace-nowrap">
                                {st.subjectScores?.['Azərbaycan dili'] !== undefined ? (
                                  <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-200 border border-cyan-300 dark:border-cyan-600 shadow-2xs inline-block whitespace-nowrap">
                                    {st.subjectScores['Azərbaycan dili']}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 font-semibold text-[10px]">—</span>
                                )}
                              </td>
                              <td className="py-2 px-1.5 text-center whitespace-nowrap">
                                {st.subjectScores?.['Riyaziyyat'] !== undefined ? (
                                  <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-600 shadow-2xs inline-block whitespace-nowrap">
                                    {st.subjectScores['Riyaziyyat']}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 font-semibold text-[10px]">—</span>
                                )}
                              </td>
                              <td className="py-2 px-1.5 text-center whitespace-nowrap">
                                {st.subjectScores?.['Xarici dil'] !== undefined ? (
                                  <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/70 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-600 shadow-2xs inline-block whitespace-nowrap">
                                    {st.subjectScores['Xarici dil']}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 font-semibold text-[10px]">—</span>
                                )}
                              </td>
                              <td className="py-2 px-2 text-center whitespace-nowrap">
                                <span className="font-black text-[11px] text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                  {st.avgPercentage}%
                                </span>
                              </td>
                              <td className="py-2 px-2 text-center whitespace-nowrap">
                                <span className="font-black text-[10.5px] text-indigo-700 dark:text-indigo-400 whitespace-nowrap">
                                  {st.accuracyPercentage}%
                                </span>
                              </td>
                              <td className="py-2 px-2 text-center whitespace-nowrap">
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
                                  Məktəb #{st.schoolRank || (globalIdx + 1)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Şagirdlər Səhifələmə İdarəetməsi */}
                  {totalStudentPages > 1 && (
                    <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50">
                      <span className="font-medium">
                        Cəmi <strong className="text-slate-800 dark:text-slate-200">{schoolStudents.length}</strong> şagird (Səhifə {studentPage} / {totalStudentPages})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={studentPage <= 1}
                          onClick={() => setStudentPage(p => Math.max(1, p - 1))}
                          className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Əvvəlki</span>
                        </button>
                        <span className="px-2 py-1 font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                          {studentPage} / {totalStudentPages}
                        </span>
                        <button
                          type="button"
                          disabled={studentPage >= totalStudentPages}
                          onClick={() => setStudentPage(p => Math.min(totalStudentPages, p + 1))}
                          className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                        >
                          <span>Növbəti</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sonda Diaqram: Hansı Məktəb, Rayon və Şagird daha çox nəticə göstərib (həm bal, həm faiz göstəricisi ilə) */}
            
          </div>
        )}

        {/* ==============================================================
            BÖLMƏ: RAYON STATİSTİKASI VƏ ANALİTİK PROFİLİ
            ============================================================== */}
        {activeTab === 'district_profile' && (
          <div id="section-district_profile" className="flex flex-col gap-5 animate-in fade-in duration-200 scroll-mt-6">
            {/* 8 Rayon Seçim Düymələri */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col gap-2">
              <span className="text-[11px] font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Statistik Təhlil Üçün Rayon Seçin:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-1">
                {NAKHCHIVAN_DISTRICTS.map((d) => {
                  const isSelected = selectedDistrictName === d.name;
                  const distRecord = districts.find(item => item.name === d.name);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDistrictName(d.name)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${isSelected
                        ? 'bg-slate-900 border-slate-900 text-white shadow-sm ring-2 ring-slate-800'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                        }`}
                    >
                      <span className="font-bold text-[11px] truncate">{d.name.replace(' rayonu', '').replace(' şəhəri', '')}</span>
                      <span className={`text-[11px] font-black mt-1 ${isSelected ? 'text-emerald-300' : 'text-emerald-700'}`}>
                        {distRecord && distRecord.studentsCount > 0 ? `${distRecord.overallScore}%` : 'Məlumat yoxdur'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seçilmiş Rayonun Təfərrüatlı Akademik Profili */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-black text-xl flex items-center justify-center shadow-xs">
                    {currentDistrictRecord.studentsCount > 0 ? `#${currentDistrictRecord.nmrRank}` : '—'}
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-900">{currentDistrictRecord.name}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {currentDistrictRecord.studentsCount > 0 ? (
                        <>Naxçıvan MR üzrə reytinq mövqeyi: <strong>8 rayondan {currentDistrictRecord.nmrRank}-ci yer</strong></>
                      ) : (
                        <span className="text-slate-400">Bu rayon üzrə hələlik ATROQ Education imtahan nəticəsi qeydə alınmayıb</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] text-slate-400 font-bold block uppercase">Rayon Üzrə Orta Nəticə</span>
                  <span className="text-3xl font-black text-emerald-700">
                    {currentDistrictRecord.studentsCount > 0 ? `${currentDistrictRecord.overallScore}%` : 'Məlumat yoxdur'}
                  </span>
                </div>
              </div>

              {/* Rayonun 6 Əsas Göstəricisi */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Şagird Sayı</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">{currentDistrictRecord.studentsCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Məktəb Sayı</span>
                  <span className="text-base font-black text-slate-900 mt-0.5 block">{currentDistrictRecord.schoolsCount}</span>
                </div>
                <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200 text-center">
                  <span className="text-[10px] text-rose-700 font-bold block uppercase">Minimum %</span>
                  <span className="text-base font-black text-rose-950 mt-0.5 block">
                    {currentDistrictRecord.studentsCount > 0 ? `${currentDistrictRecord.minScore}%` : '—'}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-center">
                  <span className="text-[10px] text-emerald-700 font-bold block uppercase">Maksimum %</span>
                  <span className="text-base font-black text-emerald-950 mt-0.5 block">
                    {currentDistrictRecord.studentsCount > 0 ? `${currentDistrictRecord.maxScore}%` : '—'}
                  </span>
                </div>
                <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200 col-span-2 text-left">
                  <span className="text-[10px] text-indigo-700 font-bold block uppercase">Lider və Sonuncu Məktəb</span>
                  {currentDistrictRecord.studentsCount > 0 ? (
                    <>
                      <div className="text-xs font-bold text-slate-800 truncate mt-0.5">Top: {currentDistrictRecord.topSchool.name} ({currentDistrictRecord.topSchool.score}%)</div>
                      <div className="text-[10px] text-slate-500 truncate">Son: {currentDistrictRecord.lowestSchool.name} ({currentDistrictRecord.lowestSchool.score}%)</div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-400 font-semibold mt-1">İmtahan iştirakçısı yoxdur</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==============================================================
            BÖLMƏ: SİNİFLƏR ÜZRƏ MONİTORİNQ NƏTİCƏLƏRİ (IV, VI, IX, XI)
            ============================================================== */}
        {activeTab === 'grade_results' && (
          <div id="section-grade_results" className="flex flex-col gap-5 animate-in fade-in duration-200 scroll-mt-6">
            {/* Sinif Seçici Düymələri */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-1.5">
                <GraduationCap className="w-5 h-5 text-indigo-600" />
                Monitorinq Sinfi Seçin:
              </span>
              <div className="flex items-center gap-2">
                {MONITORING_GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${selectedGrade === g
                      ? 'bg-slate-900 text-white shadow-xs ring-2 ring-slate-800 font-black'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Seçilmiş Sinif Üzrə Rayonların Müqayisəsi */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              {/* Sol: Cədvəl */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
                <div className="p-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    {selectedGrade} Üzrə Rayonların Göstəriciləri
                  </h3>
                  <span className="text-xs font-black text-indigo-700">
                    MR Ortası: {overview.totalStudents > 0 ? `${overview.gradeAverages[selectedGrade]}%` : '—'}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] font-black uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Rayon</th>
                        <th className="py-2.5 px-3 text-center">{selectedGrade} Orta %</th>
                        <th className="py-2.5 px-3 text-center">MR Fərqi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-semibold">
                      {districts.map((d) => {
                        const gScore = d.gradeScores[selectedGrade];
                        const diff = Number((gScore - overview.gradeAverages[selectedGrade]).toFixed(1));
                        return (
                          <tr key={d.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 text-slate-900">{d.name}</td>
                            <td className="py-2.5 px-3 text-center font-black text-emerald-700 text-sm">
                              {d.studentsCount > 0 && gScore > 0 ? `${gScore}%` : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              {d.studentsCount > 0 && gScore > 0 ? (
                                <span className={`text-[10px] font-black px-1.5 py-0.2 rounded ${diff >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                  }`}>
                                  {diff >= 0 ? `+${diff}%` : `${diff}%`}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-xs">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Sağ: Bu Sinifdə Ən Yüksək Nəticə Göstərən Lider Məktəblər */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
                <div className="p-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    {selectedGrade} Üzrə Naxçıvanın Lider Məktəbləri
                  </h3>
                  <span className="text-xs text-slate-500 font-bold">Top Məktəblər</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {schools.filter(s => s.studentsCount > 0 && s.gradeScores[selectedGrade] > 0).length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                      {selectedGrade} üzrə hələlik ATROQ Education imtahan nəticəsi qeydə alınmayıb
                    </div>
                  ) : (
                    [...schools]
                      .filter(s => s.studentsCount > 0 && s.gradeScores[selectedGrade] > 0)
                      .sort((a, b) => b.gradeScores[selectedGrade] - a.gradeScores[selectedGrade])
                      .slice(0, 8)
                      .map((s, idx) => (
                        <div key={s.id} className="p-3 flex items-center justify-between hover:bg-slate-50">
                          <div className="flex items-center gap-2.5">
                            <span className={`w-5 h-5 rounded flex items-center justify-center font-black text-[10px] ${idx === 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                              #{idx + 1}
                            </span>
                            <div>
                              <span className="text-xs font-bold text-slate-900 block truncate max-w-[240px]">{s.name}</span>
                              <span className="text-[10px] text-slate-400 font-semibold">{s.district}</span>
                            </div>
                          </div>
                          <span className="text-sm font-black text-emerald-700">{s.gradeScores[selectedGrade]}%</span>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==============================================================
            BÖLMƏ: SİNİF, FƏNN VƏ MƏKTƏB MÜQAYİSƏSİ (ADDIM 1 - ADDIM 6)
            ============================================================== */}
        {activeTab === 'subject_results' && (
          <div id="section-subject_results" className="flex flex-col gap-6 animate-in fade-in duration-200 scroll-mt-6">
            {(() => {
              // Memoizasiya olunmuş sürətli fənn analitikası məlumatları
              const {
                extractScore,
                subjectStudents,
                sortedDistricts,
                topDistrict,
                activeDistrictName,
                sortedSchoolsInDistrict,
                displayedSchools,
                currentSelectedSchool,
                topSchoolNMR,
                mrSubjectAverage,
                maxDistrictScale,
                maxSchoolScale
              } = subjectAnalytics;

              // TƏLƏB 2: Yalnız 3 əsas fənn (İngilis dili -> Xarici dil ilə əvəzləndi, digər fənlər çıxarıldı)
              const availableSubjects = [
                'Azərbaycan dili',
                'Riyaziyyat',
                'Xarici dil'
              ];

              return (
                <>
                  {/* KPI Xülasə Kartları */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">MR Orta Bal</span>
                        <Target className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div className="text-xl sm:text-2xl font-black text-indigo-700 dark:text-indigo-400 mt-1">
                        {mrSubjectAverage > 0 ? `${mrSubjectAverage} bal` : '—'}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{selectedGrade} • {selectedSubject}</span>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Lider Rayon</span>
                        <Award className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-400 mt-1 truncate">
                        {topDistrict ? topDistrict.name : '—'}
                      </div>
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {topDistrict && topDistrict.subjectAvgScore > 0 ? `${topDistrict.subjectAvgScore} bal (#1 Reytinq)` : 'İştirakçı yoxdur'}
                      </span>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">İştirakçı Sayı</span>
                        <Users className="w-4 h-4 text-sky-600" />
                      </div>
                      <div className="text-xl sm:text-2xl font-black text-sky-700 dark:text-sky-400 mt-1">
                        {subjectStudents.length}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Şagird qiymətləndirilib</span>
                    </div>

                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">MR Birinci Məktəb</span>
                        <School className="w-4 h-4 text-amber-500" />
                      </div>
                      <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-1 truncate">
                        {topSchoolNMR && topSchoolNMR.subjectAvgScore > 0 ? topSchoolNMR.name : '—'}
                      </div>
                      <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 mt-0.5">
                        {topSchoolNMR && topSchoolNMR.subjectAvgScore > 0 ? `${topSchoolNMR.subjectAvgScore} bal (Orta)` : 'İştirakçı yoxdur'}
                      </span>
                    </div>
                  </div>

                  {/* ==============================================================
                      ADDIM 1 VƏ ADDIM 2 SEÇİM PANELİ (KOMPAKT VƏ İNTERAKTİV)
                      ============================================================== */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col gap-3">
                    {/* Addım 1: Sinfi Seçin (Yalnız IV, VI, IX və XI Siniflər) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-black shadow-xs">1</span>
                        <span className="text-[11px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
                          Addım 1: Sinfi Seçin:
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGrade('Bütün siniflər');
                            setSubjectStudentPage(1);
                          }}
                          className={`px-3 py-1 rounded-xl text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                            selectedGrade === 'Bütün siniflər'
                              ? 'bg-indigo-600 text-white shadow-xs font-black ring-1 ring-indigo-400'
                              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          Bütün (IV, VI, IX, XI)
                        </button>
                        {MONITORING_GRADES.map((g) => {
                          const isSel = selectedGrade === g;
                          return (
                            <button
                              key={g}
                              type="button"
                              onClick={() => {
                                setSelectedGrade(g);
                                setSubjectStudentPage(1);
                              }}
                              className={`px-3 py-1 rounded-xl text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                isSel
                                  ? 'bg-indigo-600 text-white shadow-xs font-black ring-1 ring-indigo-400'
                                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {g}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Addım 2: Fənni Seçin (Yalnız Azərbaycan dili, Riyaziyyat və Xarici dil) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shadow-xs">2</span>
                        <span className="text-[11px] font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
                          Addım 2: Fənni Seçin:
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                        {availableSubjects.map((sub) => {
                          const isSel = selectedSubject === sub || (sub === 'Xarici dil' && (selectedSubject === 'İngilis dili' || selectedSubject === 'Ingilis dili'));
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => {
                                setSelectedSubject(sub);
                                setSubjectStudentPage(1);
                              }}
                              className={`px-3.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                isSel
                                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs font-black ring-1 ring-slate-400'
                                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {sub}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* ==============================================================
                      ADDIM 3: RAYONLAR ÜZRƏ REYTİNQ VƏ MÜQAYİSƏ (CƏDVƏL VƏ SÜTUN DİAQRAMI)
                      ============================================================== */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col gap-4 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black shadow-xs">3</span>
                        <div>
                          <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                            Addım 3: Rayonlar Üzrə Müqayisə və Reytinq Sıralaması
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {selectedGrade} • {selectedSubject} fənni üzrə bütün rayonların yüksək orta baldan aşağıya doğru sıralaması
                          </p>
                        </div>
                      </div>
                      <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                        8 İnzibati Ərazi Nəticəsi
                      </span>
                    </div>

                    {/* Addım 3: Sütunlu Diaqram Və Vizual Qrafik (Sütunlar bir-birinə yaxın, boş sahədə dinamik trend qrafiki) */}
                    <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-3 sm:p-4 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
                          Rayonların Orta Bal Sütun Diaqramı və Trend Qrafiki ({selectedSubject})
                        </span>
                        <span className="text-[10px] text-slate-400">Rayonun üzərinə klik edərək məktəblərini aça bilərsiniz</span>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                        {/* Sol Hissə: 8 Rayonun Bir-birinə Yaxın Sütunları */}
                        <div className="lg:col-span-7 bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 flex flex-col justify-between">
                          <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              8 İnzibati Rayonun Sütun Nəticələri
                            </span>
                            <span className="text-[9.5px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-2 py-0.5 rounded">
                              Seçilmiş: {activeDistrictName.replace(' rayonu', '').replace(' şəhəri', '')}
                            </span>
                          </div>

                          <div className="flex items-end justify-start gap-1 sm:gap-2 overflow-x-auto min-h-[175px] pt-4 pb-1 px-1">
                            {sortedDistricts.map((d, dIdx) => {
                              const val = d.subjectAvgScore;
                              const barH = val > 0 ? Math.max(12, Math.min(100, (val / maxDistrictScale) * 100)) : 6;
                              const isCurrentActive = activeDistrictName === d.name;

                              return (
                                <div
                                  key={d.id}
                                  onClick={() => {
                                    setSelectedSubDistrict(d.name);
                                    setSelectedSubSchool('all');
                                    setSubjectStudentPage(1);
                                  }}
                                  className={`flex-1 flex flex-col items-center justify-end h-full gap-1 cursor-pointer group select-none min-w-[50px] max-w-[62px] p-1 rounded-xl transition-all ${
                                    isCurrentActive
                                      ? 'bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500 shadow-xs'
                                      : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
                                  }`}
                                  title={`${d.name} – Orta Bal: ${val} bal, İştirakçı: ${d.participantsCount} şagird`}
                                >
                                  <span className={`font-mono font-black text-[10px] px-1 py-0.5 rounded-md ${
                                    val > 0
                                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800'
                                      : 'text-slate-400 bg-slate-100 dark:bg-slate-800'
                                  }`}>
                                    {val > 0 ? `${val}b` : '0'}
                                  </span>

                                  <div className="w-full max-w-[34px] sm:max-w-[40px] h-24 sm:h-28 bg-slate-200/70 dark:bg-slate-800/60 rounded-t-lg flex items-end justify-center p-0.5">
                                    <div
                                      className={`w-full rounded-t-md transition-all duration-300 ${
                                        isCurrentActive
                                          ? 'bg-gradient-to-t from-indigo-600 to-sky-400 shadow-md'
                                          : 'bg-gradient-to-t from-slate-400 to-slate-300 dark:from-slate-700 dark:to-slate-500 group-hover:from-indigo-500 group-hover:to-sky-400'
                                      }`}
                                      style={{ height: `${barH}%` }}
                                    />
                                  </div>

                                  <div className="flex flex-col items-center gap-0.5 w-full">
                                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded ${
                                      dIdx === 0 && val > 0 ? 'bg-amber-400 text-amber-950' :
                                      dIdx === 1 && val > 0 ? 'bg-slate-300 text-slate-800' :
                                      dIdx === 2 && val > 0 ? 'bg-amber-200 text-amber-900' :
                                      'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                    }`}>
                                      #{dIdx + 1}
                                    </span>
                                    <span className="text-[9.5px] font-bold text-center truncate w-full text-slate-700 dark:text-slate-300">
                                      {d.name.replace(' rayonu', '').replace(' şəhəri', '')}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Sağ Hissə: Boş Qalan Sahədə İnteraktiv Trend / Dinamika Qrafiki */}
                        <div className="lg:col-span-5 bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                              <TrendingUp className="w-3.5 h-3.5 text-cyan-500" />
                              Akademik Trend və Paylanma Qrafiki
                            </span>
                            <span className="text-[9px] font-mono font-bold text-slate-400">
                              MR Orta: {mrSubjectAverage} b.
                            </span>
                          </div>

                          {/* SVG Sahəsi */}
                          {(() => {
                            const scores = sortedDistricts.map(d => d.subjectAvgScore);
                            const maxS = Math.max(...scores, 100);
                            const minS = Math.min(...scores.filter(s => s > 0), 50);
                            const range = Math.max(maxS - minS, 20);

                            // Koordinatlar
                            const pts = sortedDistricts.map((d, i) => {
                              const x = 25 + (i * 45);
                              const y = 125 - Math.min(105, Math.max(10, ((d.subjectAvgScore - minS) / range) * 95));
                              return { x, y, ...d };
                            });

                            const pathD = pts.reduce((acc, p, i, a) => {
                              if (i === 0) return `M ${p.x},${p.y}`;
                              const prev = a[i - 1];
                              const cp1x = prev.x + (p.x - prev.x) / 2;
                              const cp2x = cp1x;
                              return `${acc} C ${cp1x},${prev.y} ${cp2x},${p.y} ${p.x},${p.y}`;
                            }, '');

                            const areaD = `${pathD} L ${pts[pts.length - 1].x},135 L ${pts[0].x},135 Z`;

                            return (
                              <div className="relative py-2 flex flex-col items-center justify-center">
                                <svg viewBox="0 0 360 145" className="w-full h-36 overflow-visible">
                                  <defs>
                                    <linearGradient id="trendAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                      <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.35" />
                                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                                    </linearGradient>
                                    <linearGradient id="trendStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                      <stop offset="0%" stopColor="#38bdf8" />
                                      <stop offset="50%" stopColor="#06b6d4" />
                                      <stop offset="100%" stopColor="#6366f1" />
                                    </linearGradient>
                                  </defs>

                                  {/* Qrid Xətləri */}
                                  <line x1="20" y1="30" x2="345" y2="30" stroke="#94a3b8" strokeDasharray="3 3" strokeOpacity="0.25" />
                                  <line x1="20" y1="80" x2="345" y2="80" stroke="#94a3b8" strokeDasharray="3 3" strokeOpacity="0.25" />
                                  <line x1="20" y1="130" x2="345" y2="130" stroke="#94a3b8" strokeDasharray="3 3" strokeOpacity="0.35" />

                                  {/* Ərazi Dolğusu */}
                                  <path d={areaD} fill="url(#trendAreaGrad)" />

                                  {/* Trend Xətti */}
                                  <path d={pathD} fill="none" stroke="url(#trendStrokeGrad)" strokeWidth="2.5" strokeLinecap="round" />

                                  {/* Data Nöqtələri */}
                                  {pts.map((p, pIdx) => {
                                    const isSel = activeDistrictName === p.name;
                                    return (
                                      <g
                                        key={p.id}
                                        className="cursor-pointer transition-all hover:scale-125"
                                        onClick={() => {
                                          setSelectedSubDistrict(p.name);
                                          setSelectedSubSchool('all');
                                          setSubjectStudentPage(1);
                                        }}
                                      >
                                        <circle
                                          cx={p.x}
                                          cy={p.y}
                                          r={isSel ? 5.5 : 4}
                                          fill={isSel ? '#38bdf8' : '#06b6d4'}
                                          stroke="#ffffff"
                                          strokeWidth={isSel ? 2.5 : 1.5}
                                          className="filter drop-shadow-xs"
                                        />
                                        <text
                                          x={p.x}
                                          y={p.y - 8}
                                          textAnchor="middle"
                                          className={`text-[8.5px] font-mono font-bold ${isSel ? 'fill-sky-400 font-black' : 'fill-slate-600 dark:fill-slate-400'}`}
                                        >
                                          {p.subjectAvgScore > 0 ? `${p.subjectAvgScore}` : ''}
                                        </text>
                                        <text
                                          x={p.x}
                                          y={142}
                                          textAnchor="middle"
                                          className="text-[7.5px] font-bold fill-slate-400"
                                        >
                                          #{pIdx + 1}
                                        </text>
                                      </g>
                                    );
                                  })}
                                </svg>
                              </div>
                            );
                          })()}

                          {/* Göstərici İndikatorları */}
                          <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-center">
                            <div className="bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                              <span className="text-[8.5px] font-bold text-slate-400 block uppercase">Lider</span>
                              <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 truncate block">
                                {sortedDistricts[0]?.name.replace(' rayonu', '').replace(' şəhəri', '')} ({sortedDistricts[0]?.subjectAvgScore}b)
                              </span>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                              <span className="text-[8.5px] font-bold text-slate-400 block uppercase">Fərq (Δ)</span>
                              <span className="text-[10px] font-mono font-black text-indigo-600 dark:text-indigo-400 block">
                                ±{((sortedDistricts[0]?.subjectAvgScore || 0) - (sortedDistricts[sortedDistricts.length - 1]?.subjectAvgScore || 0)).toFixed(1)} b.
                              </span>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                              <span className="text-[8.5px] font-bold text-slate-400 block uppercase">Ən Aşağı</span>
                              <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 truncate block">
                                {sortedDistricts[sortedDistricts.length - 1]?.name.replace(' rayonu', '').replace(' şəhəri', '')} ({sortedDistricts[sortedDistricts.length - 1]?.subjectAvgScore}b)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Addım 3: Rayonların Reytinq Cədvəli (Kompakt Sətirlər) */}
                    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-black uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="py-2 px-2.5 text-center w-12">Sıra</th>
                            <th className="py-2 px-3">Rayonun Adı</th>
                            <th className="py-2 px-2.5 text-center">Seçilmiş Fənn Üzrə Orta Bal</th>
                            <th className="py-2 px-2.5 text-center">İştirak Edən Şagird Sayı</th>
                            <th className="py-2 px-2.5 text-center">Maksimum Nəticə</th>
                            <th className="py-2 px-2.5 text-center">Minimum Nəticə</th>
                            <th className="py-2 px-2.5 text-center">Məktəbləri Seç</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                          {sortedDistricts.map((d, idx) => {
                            const isCurrentActive = activeDistrictName === d.name;
                            return (
                              <tr
                                key={d.id}
                                className={`transition-colors ${
                                  isCurrentActive
                                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40 font-bold'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <td className="py-1.5 px-2.5 text-center">
                                  <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[11px] font-black ${
                                    idx === 0 && d.subjectAvgScore > 0 ? 'bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs' :
                                    idx <= 2 && d.subjectAvgScore > 0 ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200' :
                                    'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                  }`}>
                                    {d.subjectAvgScore > 0 ? `#${idx + 1}` : '—'}
                                  </span>
                                </td>
                                <td className="py-1.5 px-3 font-bold text-slate-900 dark:text-white">
                                  <span className="flex items-center gap-1.5">
                                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                    {d.name}
                                  </span>
                                </td>
                                <td className="py-1.5 px-2.5 text-center">
                                  <span className="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                                    {d.subjectAvgScore > 0 ? `${d.subjectAvgScore} bal` : '0 bal'}
                                  </span>
                                </td>
                                <td className="py-1.5 px-2.5 text-center text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                                  {d.participantsCount > 0 ? `${d.participantsCount} şagird` : '0 şagird'}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                                  {d.maxScore > 0 ? `${d.maxScore} bal` : '—'}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                                  {d.minScore > 0 ? `${d.minScore} bal` : '—'}
                                </td>
                                <td className="py-1.5 px-2.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSubDistrict(d.name);
                                      setSelectedSubSchool('all');
                                      setSubjectStudentPage(1);
                                    }}
                                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 mx-auto ${
                                      isCurrentActive
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    <School className="w-3 h-3" />
                                    <span>{isCurrentActive ? 'Seçilib' : 'Məktəblərə Bax'}</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* ==============================================================
                      ADDIM 4 VƏ ADDIM 5: MƏKTƏB SEÇİMİ VƏ RAYON DAXİLİ REYTİNQ
                      ============================================================== */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col gap-4 p-4">
                    {/* Addım 4 Başlıq və Rayon Seçici */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-black shadow-xs">4</span>
                        <div>
                          <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                            Addım 4: Məktəbi Seçin ({activeDistrictName})
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Rayonu seçin, həmin rayona aid məktəblərin siyahısından istədiyiniz məktəbi müqayisə üçün təyin edin
                          </p>
                        </div>
                      </div>

                      {/* Rayon dəyişmə düymələri */}
                      <div className="flex flex-wrap items-center gap-1">
                        {NAKHCHIVAN_DISTRICTS.map((d) => {
                          const isSel = activeDistrictName === d.name;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                setSelectedSubDistrict(d.name);
                                setSelectedSubSchool('all');
                              }}
                              className={`px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
                                isSel
                                  ? 'bg-indigo-600 text-white shadow-xs font-black'
                                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {d.name.replace(' rayonu', '').replace(' şəhəri', '')}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Məktəb Dropdown Seçicisi və Axtarış */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/70 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                      <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">Seçilmiş Məktəb:</span>
                        <select
                          value={selectedSubSchool}
                          onChange={(e) => setSelectedSubSchool(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600 cursor-pointer shadow-2xs"
                        >
                          <option value="all">Bütün Məktəblər (Müqayisəli Cədvəl)</option>
                          {sortedSchoolsInDistrict.map((s, idx) => (
                            <option key={s.id || idx} value={s.name}>
                              #{idx + 1} {s.name} ({s.subjectAvgScore > 0 ? `${s.subjectAvgScore} bal` : 'Nəticə yoxdur'})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={schoolSearchInSub}
                          onChange={(e) => setSchoolSearchInSub(e.target.value)}
                          placeholder={`${activeDistrictName} məktəblərində axtar...`}
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-indigo-600 shadow-2xs"
                        />
                      </div>
                    </div>

                    {/* SEÇİLMİŞ MƏKTƏBİN XÜSUSİ NƏTİCƏ KARTI (Əgər konkret məktəb seçilibsə) */}
                    {currentSelectedSchool && (
                      <div className="bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/80 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 border-2 border-indigo-500/80 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-indigo-100 dark:border-indigo-900/40">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-xs">
                              <School className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                                  {currentSelectedSchool.name}
                                </h4>
                                <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-black uppercase">
                                  Seçilmiş Məktəb
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {activeDistrictName} • UTİS: {currentSelectedSchool.utisCode || '700xxxx'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSchoolName(currentSelectedSchool.name);
                                setSelectedDistrictName(activeDistrictName);
                                setActiveTab('stage1_students');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              <span>Şagirdlərinin Reytinqi</span>
                            </button>
                          </div>
                        </div>

                        {/* Seçilmiş Məktəbin 5 Əsas Göstəricisi */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Fənn Üzrə Orta Bal</span>
                            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5 block">
                              {currentSelectedSchool.subjectAvgScore > 0 ? `${currentSelectedSchool.subjectAvgScore} bal` : '0 bal'}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">İştirakçı Şagird</span>
                            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono mt-0.5 block">
                              {currentSelectedSchool.participantsCount}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Maksimum Nəticə</span>
                            <span className="text-lg font-black text-sky-600 dark:text-sky-400 font-mono mt-0.5 block">
                              {currentSelectedSchool.maxScore > 0 ? `${currentSelectedSchool.maxScore} bal` : '—'}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Minimum Nəticə</span>
                            <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono mt-0.5 block">
                              {currentSelectedSchool.minScore > 0 ? `${currentSelectedSchool.minScore} bal` : '—'}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Rayon Sırası</span>
                            <span className="text-lg font-black text-purple-600 dark:text-purple-400 font-mono mt-0.5 block">
                              #{sortedSchoolsInDistrict.findIndex(s => s.name === currentSelectedSchool.name) + 1} / {sortedSchoolsInDistrict.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ==============================================================
                        ADDIM 6: SÜTUNLU DİAQRAM (RAYONUN MƏKTƏBLƏRİ ARASINDA MÜQAYİSƏ)
                        ============================================================== */}
                    <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-3 sm:p-4 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                            Addım 6: {activeDistrictName} Məktəblərinin Orta Bal Sütun Diaqramı
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-semibold">
                          Seçilmiş məktəb diaqramda parlaq vurğulanır
                        </span>
                      </div>

                      {sortedSchoolsInDistrict.filter(s => s.hasData).length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          «{activeDistrictName}» üzrə seçilmiş sinif ({selectedGrade}) və fənn ({selectedSubject}) üçün hələlik imtahan nəticəsi yoxdur
                        </div>
                      ) : (
                        <div className="flex items-end justify-start gap-2.5 sm:gap-4 overflow-x-auto min-h-[180px] pt-7 pb-2 px-1">
                          {sortedSchoolsInDistrict.filter(s => s.hasData).slice(0, 16).map((sch, sIdx) => {
                            const val = sch.subjectAvgScore;
                            const barH = val > 0 ? Math.max(12, Math.min(100, (val / maxSchoolScale) * 100)) : 6;
                            const isSelected = selectedSubSchool === sch.name;

                            return (
                              <div
                                key={sch.id || sIdx}
                                onClick={() => setSelectedSubSchool(sch.name)}
                                className={`flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer group select-none min-w-[85px] max-w-[120px] p-1.5 rounded-xl transition-all ${
                                  isSelected
                                    ? 'bg-indigo-100/90 dark:bg-indigo-950/80 ring-2 ring-indigo-500 shadow-md'
                                    : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
                                }`}
                                title={`${sch.name} – Orta Bal: ${val} bal`}
                              >
                                <span className={`font-mono font-black text-xs px-1.5 py-0.5 rounded-md ${
                                  isSelected
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800'
                                }`}>
                                  {val} b.
                                </span>

                                <div className="w-full max-w-[42px] sm:max-w-[48px] h-24 sm:h-28 bg-slate-200/70 dark:bg-slate-800/60 rounded-t-lg flex items-end justify-center p-0.5">
                                  <div
                                    className={`w-full rounded-t-md transition-all duration-300 ${
                                      isSelected
                                        ? 'bg-gradient-to-t from-indigo-600 via-indigo-500 to-sky-400 shadow-lg scale-y-105'
                                        : 'bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:from-indigo-500 group-hover:to-sky-400'
                                    }`}
                                    style={{ height: `${barH}%` }}
                                  />
                                </div>

                                <div className="flex flex-col items-center gap-0.5 w-full">
                                  <span className={`text-[9px] font-black px-1.5 py-0.2 rounded ${
                                    sIdx === 0 ? 'bg-amber-400 text-amber-950 font-black' :
                                    sIdx === 1 ? 'bg-slate-300 text-slate-800 font-bold' :
                                    sIdx === 2 ? 'bg-amber-200 text-amber-900 font-bold' :
                                    'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                  }`}>
                                    #{sIdx + 1}
                                  </span>
                                  <span className={`text-[10px] font-bold text-center truncate max-w-full px-0.5 ${
                                    isSelected
                                      ? 'text-indigo-700 dark:text-indigo-300 font-black'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}>
                                    {sch.name.replace(' tam orta məktəb', '').replace(' adına ', ' ')}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* ==============================================================
                        ADDIM 5: RAYON DAXİLİNDƏ MƏKTƏBLƏRİN REYTİNQ CƏDVƏLİ (KOMPAKT)
                        ============================================================== */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-black shadow-xs">5</span>
                        <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                          Addım 5: {activeDistrictName} Məktəblərinin Fənn Reytinq Cədvəli
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">
                        {displayedSchools.length} Məktəb
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 max-h-[460px]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-black uppercase tracking-wider sticky top-0 border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="py-1.5 px-2.5 text-center w-12">Sıra</th>
                            <th className="py-1.5 px-3">Məktəbin Adı</th>
                            <th className="py-1.5 px-2.5 text-center">Fənn Üzrə Orta Bal</th>
                            <th className="py-1.5 px-2.5 text-center">İştirak Edən Şagird</th>
                            <th className="py-1.5 px-2.5 text-center">Maksimum Nəticə</th>
                            <th className="py-1.5 px-2.5 text-center">Minimum Nəticə</th>
                            <th className="py-1.5 px-2.5 text-center">Seç / Müqayisə</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                          {displayedSchools.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-6 text-center text-xs text-slate-400">
                                Bu axtarışa və ya filtrlərə uyğun məktəb tapılmadı
                              </td>
                            </tr>
                          ) : (
                            displayedSchools.map((sch, schIdx) => {
                              const isSelected = selectedSubSchool === sch.name;
                              return (
                                <tr
                                  key={sch.id || schIdx}
                                  className={`transition-colors ${
                                    isSelected
                                      ? 'bg-indigo-50/80 dark:bg-indigo-950/50 font-bold'
                                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                  }`}
                                >
                                  <td className="py-1.5 px-2.5 text-center">
                                    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[11px] font-black ${
                                      schIdx === 0 && sch.subjectAvgScore > 0 ? 'bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs' :
                                      schIdx <= 2 && sch.subjectAvgScore > 0 ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200' :
                                      'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                    }`}>
                                      {sch.subjectAvgScore > 0 ? `#${schIdx + 1}` : '—'}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-3 font-bold text-slate-900 dark:text-white">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        onClick={() => setSelectedSubSchool(sch.name)}
                                        className="cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate max-w-[280px]"
                                      >
                                        {sch.name}
                                      </span>
                                      {isSelected && (
                                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-indigo-600 text-white shrink-0">
                                          Seçilmiş
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-1.5 px-2.5 text-center">
                                    <span className="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                                      {sch.subjectAvgScore > 0 ? `${sch.subjectAvgScore} bal` : '0 bal'}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-2.5 text-center text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                                    {sch.participantsCount > 0 ? `${sch.participantsCount} şagird` : '0 şagird'}
                                  </td>
                                  <td className="py-1.5 px-2.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                                    {sch.maxScore > 0 ? `${sch.maxScore} bal` : '—'}
                                  </td>
                                  <td className="py-1.5 px-2.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                                    {sch.minScore > 0 ? `${sch.minScore} bal` : '—'}
                                  </td>
                                  <td className="py-1.5 px-2.5 text-center">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedSubSchool(sch.name)}
                                      className={`px-2 py-0.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-indigo-600 text-white shadow-xs'
                                          : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                      }`}
                                    >
                                      {isSelected ? 'Seçilib' : 'Seç'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Lider Şagirdlər Cədvəli (Bütün Excel və Canlı İnteqrasiya Olunan Şagirdlər Siyahısı ilə) */}
                  {(() => {
                    const sortedSubjectStudents = [...subjectStudents].sort(
                      (a, b) => (extractScore(b, selectedSubject) || 0) - (extractScore(a, selectedSubject) || 0)
                    );
                    const totalSubStudents = sortedSubjectStudents.length;
                    const totalSubStudentPages = Math.max(1, Math.ceil(totalSubStudents / SUBJECT_STUDENT_PAGE_SIZE));
                    const currentSubStudentPage = Math.min(Math.max(1, subjectStudentPage), totalSubStudentPages);
                    const displayedSubjectStudents = sortedSubjectStudents.slice(
                      (currentSubStudentPage - 1) * SUBJECT_STUDENT_PAGE_SIZE,
                      currentSubStudentPage * SUBJECT_STUDENT_PAGE_SIZE
                    );

                    return (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col p-3.5 sm:p-4">
                        <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800 mb-2.5 gap-2">
                          <div className="flex items-center gap-2">
                            <Trophy className="w-4 h-4 text-amber-500" />
                            <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                              {selectedSubject} Üzrə Bütün Şagirdlərin Reytinq Siyahısı ({selectedGrade})
                            </h4>
                          </div>
                          <span className="text-[10.5px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                            Cəmi: {totalSubStudents} Şagird • Səhifə {currentSubStudentPage} / {totalSubStudentPages}
                          </span>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-black uppercase sticky top-0 border-b border-slate-200 dark:border-slate-700">
                              <tr>
                                <th className="py-1.5 px-2 w-12 text-center">Sıra</th>
                                <th className="py-1.5 px-3">Şagird</th>
                                <th className="py-1.5 px-2.5">Rayon</th>
                                <th className="py-1.5 px-3">Məktəb</th>
                                <th className="py-1.5 px-2 text-center font-mono">UTİS</th>
                                <th className="py-1.5 px-2.5 text-center">Fənn Balı</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                              {displayedSubjectStudents.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="p-6 text-center text-xs text-slate-400">
                                    Bu fənn və sinif üzrə qiymətləndirilən şagird tapılmadı
                                  </td>
                                </tr>
                              ) : (
                                displayedSubjectStudents.map((st, idx) => {
                                  const sc = extractScore(st, selectedSubject);
                                  const globalIdx = (currentSubStudentPage - 1) * SUBJECT_STUDENT_PAGE_SIZE + idx;

                                  return (
                                    <tr key={st.id || `${st.utisCode}_${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                                      <td className="py-1.5 px-2 text-center font-black text-slate-400 text-[10px]">
                                        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md font-black text-[10px] ${
                                          globalIdx === 0 ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                                          globalIdx <= 2 ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200' :
                                          'text-slate-500'
                                        }`}>
                                          #{globalIdx + 1}
                                        </span>
                                      </td>
                                      <td className="py-1.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                        {formatStudentDisplayName(st)}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-slate-500 whitespace-nowrap">{st.district}</td>
                                      <td className="py-1.5 px-3 text-slate-600 dark:text-slate-400 truncate max-w-[200px]">{st.school}</td>
                                      <td className="py-1.5 px-2 font-mono text-[10.5px] text-sky-700 dark:text-sky-300 text-center">{st.utisCode || '—'}</td>
                                      <td className="py-1.5 px-2.5 text-center">
                                        <span className="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-200 border border-cyan-300 dark:border-cyan-700 inline-block">
                                          {sc !== null ? `${sc} bal` : '0 bal'}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Səhifələmə (Pagination) - Bütün Excel Şagirdlərinin İnteqrasiyası */}
                        {totalSubStudentPages > 1 && (
                          <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs gap-2">
                            <span className="text-slate-500 font-semibold text-[11px]">
                              Cəmi {totalSubStudents} şagirddən {(currentSubStudentPage - 1) * SUBJECT_STUDENT_PAGE_SIZE + 1} - {Math.min(currentSubStudentPage * SUBJECT_STUDENT_PAGE_SIZE, totalSubStudents)} arası göstərilir
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={currentSubStudentPage <= 1}
                                onClick={() => setSubjectStudentPage((p) => Math.max(1, p - 1))}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>Əvvəlki</span>
                              </button>
                              <span className="px-2.5 py-1 font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                                {currentSubStudentPage} / {totalSubStudentPages}
                              </span>
                              <button
                                type="button"
                                disabled={currentSubStudentPage >= totalSubStudentPages}
                                onClick={() => setSubjectStudentPage((p) => Math.min(totalSubStudentPages, p + 1))}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 font-bold transition-all cursor-pointer flex items-center gap-1 text-xs"
                              >
                                <span>Növbəti</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              );
            })()}
          </div>
        )}

        {/* ==============================================================
            BÖLMƏ: MONİTORİNQLƏRİN MÜQAYİSƏSİ (DİNAMİKA)
            ============================================================== */}
        {activeTab === 'monitoring_dynamics' && (
          <div id="section-monitoring_dynamics" className="flex flex-col gap-5 animate-in fade-in duration-200 scroll-mt-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    I, II və III Monitorinqlər Üzrə İnkişaf Dinamikası
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Hər mərhələ üzrə artım və azalma faizlərinin real vaxt müqayisəsi
                  </p>
                </div>
              </div>

              {/* Monitorinq Mərhələlərinin Cari Status Göstəriciləri */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-lg border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>I Monitorinq (Aktiv)</span>
                </span>
                <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 opacity-80">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>II Monitorinq (Gözlənilir)</span>
                </span>
                <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 opacity-80">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>III Monitorinq (Gözlənilir)</span>
                </span>
              </div>
            </div>

            {/* Məlumat və Şəffaflıq Bildirişi */}
            <div className="bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/60 rounded-2xl p-3.5 flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <p className="text-xs text-sky-900 dark:text-sky-200 leading-relaxed font-medium">
                <strong>Rəsmi Protokol:</strong> Hal-hazırda XI siniflər üzrə <strong>yalnız I Monitorinq</strong> (Buraxılış Qiymətləndirmə Monitorinqi-1) keçirildiyi üçün 1-ci sütunda faktiki nəticələr əks olunub. Yanvar və Aprel aylarında növbəti monitorinqlər keçirildikcə II və III sütunlar, eləcə də ümumi artım/azalma faizləri avtomatik tamamlanacaqdır.
              </p>
            </div>

            {/* Dinamika Cədvəli */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-black uppercase border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-3 px-3.5">Rayon / Şəhər</th>
                      <th className="py-3 px-3 text-center">I Monitorinq (Oktyabr)</th>
                      <th className="py-3 px-3 text-center">II Monitorinq (Yanvar)</th>
                      <th className="py-3 px-3 text-center">III Monitorinq (Aprel)</th>
                      <th className="py-3 px-3 text-center">Ümumi Artım / Azalma</th>
                      <th className="py-3 px-4">İnkişaf Trayektoriyası</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {districts.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">{d.name}</td>
                        <td className="py-3 px-3 text-center text-slate-800 dark:text-slate-200 font-black">
                          {d.studentsCount > 0 && d.dynamics.mon1 > 0 ? (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              {d.dynamics.mon1}%
                            </span>
                          ) : '—'}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300 font-bold">
                          {d.studentsCount > 0 && d.dynamics.mon2 > 0 ? (
                            `${d.dynamics.mon2}%`
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 font-normal italic text-[11px]">Keçirilməyib</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-900 dark:text-white font-black text-sm">
                          {d.studentsCount > 0 && d.dynamics.mon3 > 0 ? (
                            `${d.dynamics.mon3}%`
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 font-normal italic text-[11px]">Keçirilməyib</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {d.studentsCount > 0 && d.dynamics.changePct !== 0 ? (
                            <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded font-black text-xs ${
                              d.dynamics.changePct >= 0
                                ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                            }`}>
                              {d.dynamics.changePct >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                              {d.dynamics.changePct >= 0 ? `+${d.dynamics.changePct}%` : `${d.dynamics.changePct}%`}
                            </span>
                          ) : d.studentsCount > 0 && d.dynamics.mon1 > 0 && d.dynamics.mon2 === 0 && d.dynamics.mon3 === 0 ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/60">
                              <Clock className="w-3 h-3" />
                              Yalnız I Mərhələ
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {d.studentsCount > 0 && (d.dynamics.mon1 > 0 || d.dynamics.mon2 > 0 || d.dynamics.mon3 > 0) ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                d.dynamics.mon1 > 0
                                  ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono'
                                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                              }`}>
                                I: {d.dynamics.mon1 > 0 ? `${d.dynamics.mon1}%` : '—'}
                              </span>
                              <span className="text-slate-400 text-[10px]">→</span>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                                d.dynamics.mon2 > 0
                                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-mono font-bold'
                                  : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 border border-dashed border-slate-300 dark:border-slate-700'
                              }`}>
                                {d.dynamics.mon2 > 0 ? `II: ${d.dynamics.mon2}%` : 'II: Gözlənilir'}
                              </span>
                              <span className="text-slate-400 text-[10px]">→</span>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                                d.dynamics.mon3 > 0
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono font-bold'
                                  : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 border border-dashed border-slate-300 dark:border-slate-700'
                              }`}>
                                {d.dynamics.mon3 > 0 ? `III: ${d.dynamics.mon3}%` : 'III: Gözlənilir'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">İmtahan nəticəsi yoxdur</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Monitorinqlər Üzrə Müqayisəli İnkişaf Qrafiki (I, II və III Monitorinq Sütunları) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      Monitorinqlər Üzrə İnkişaf Dinamikası Qrafiki
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      I, II və III mərhələ üzrə rayonların orta bal və faiz artım trayektoriyası
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-indigo-500"></span>
                    <span>I Monitorinq (Aktiv)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 border border-dashed border-purple-400"></span>
                    <span>II Monitorinq (Gözlənilir)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 border border-dashed border-emerald-400"></span>
                    <span>III Monitorinq (Gözlənilir)</span>
                  </div>
                </div>
              </div>

              {/* 8 Rayonun 3 Mərhələli Müqayisə Diaqramı */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2">
                {districts.map((d) => {
                  const mon1 = d.dynamics.mon1 || 0;
                  const mon2 = d.dynamics.mon2 || 0;
                  const mon3 = d.dynamics.mon3 || 0;
                  const hasData = d.studentsCount > 0;
                  const latestMon = mon3 > 0 ? { val: mon3, label: 'III' } : mon2 > 0 ? { val: mon2, label: 'II' } : mon1 > 0 ? { val: mon1, label: 'I' } : null;
                  const latestBal = latestMon ? Math.round(latestMon.val * 3 * 10) / 10 : 0;

                  return (
                    <div
                      key={d.id}
                      className="bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 rounded-2xl p-2.5 flex flex-col justify-between gap-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-slate-900 dark:text-white truncate">
                          {d.name.replace(' rayonu', '').replace(' şəhəri', '')}
                        </span>
                        {hasData && d.dynamics.changePct !== 0 ? (
                          <span className={`text-[9px] font-black px-1 rounded ${
                            d.dynamics.changePct >= 0
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                              : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                          }`}>
                            {d.dynamics.changePct >= 0 ? `+${d.dynamics.changePct}%` : `${d.dynamics.changePct}%`}
                          </span>
                        ) : hasData && mon1 > 0 && mon2 === 0 ? (
                          <span className="text-[8px] font-bold px-1 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                            I Mərhələ
                          </span>
                        ) : null}
                      </div>

                      {/* 3 Sütunlu Çubuqlar */}
                      <div className="h-28 flex items-end justify-center gap-1.5 pt-2 pb-1 border-b border-slate-200/60 dark:border-slate-700/60">
                        {/* I Monitorinq */}
                        <div className="flex-1 flex flex-col items-center justify-end h-full group relative">
                          <span className="text-[8px] font-bold text-slate-500 mb-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {hasData && mon1 > 0 ? `${mon1}%` : '—'}
                          </span>
                          <div
                            className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-t-md transition-all duration-500 shadow-2xs"
                            style={{ height: `${hasData && mon1 > 0 ? Math.max(10, mon1) : 4}%` }}
                            title={`I Monitorinq: ${hasData && mon1 > 0 ? `${mon1}% (${Math.round(mon1 * 3)} bal)` : 'Yoxdur'}`}
                          />
                        </div>

                        {/* II Monitorinq */}
                        <div className="flex-1 flex flex-col items-center justify-end h-full group relative">
                          <span className="text-[8px] font-bold text-slate-500 mb-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {hasData && mon2 > 0 ? `${mon2}%` : '—'}
                          </span>
                          <div
                            className={`w-full rounded-t-md transition-all duration-500 ${
                              hasData && mon2 > 0
                                ? 'bg-purple-500 hover:bg-purple-600 shadow-2xs'
                                : 'bg-slate-200/60 dark:bg-slate-800/40 border border-dashed border-purple-400/40'
                            }`}
                            style={{ height: `${hasData && mon2 > 0 ? Math.max(10, mon2) : 6}%` }}
                            title={`II Monitorinq: ${hasData && mon2 > 0 ? `${mon2}% (${Math.round(mon2 * 3)} bal)` : 'Hələ keçirilməyib (Gözlənilir)'}`}
                          />
                        </div>

                        {/* III Monitorinq */}
                        <div className="flex-1 flex flex-col items-center justify-end h-full group relative">
                          <span className="text-[8px] font-bold text-slate-500 mb-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {hasData && mon3 > 0 ? `${mon3}%` : '—'}
                          </span>
                          <div
                            className={`w-full rounded-t-md transition-all duration-500 ${
                              hasData && mon3 > 0
                                ? 'bg-emerald-500 hover:bg-emerald-600 shadow-2xs'
                                : 'bg-slate-200/60 dark:bg-slate-800/40 border border-dashed border-emerald-400/40'
                            }`}
                            style={{ height: `${hasData && mon3 > 0 ? Math.max(10, mon3) : 6}%` }}
                            title={`III Monitorinq: ${hasData && mon3 > 0 ? `${mon3}% (${Math.round(mon3 * 3)} bal)` : 'Hələ keçirilməyib (Gözlənilir)'}`}
                          />
                        </div>
                      </div>

                      {/* Alt Məlumat: Ən son nəticə (Orta bal və faiz) */}
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 font-semibold">{latestMon ? `${latestMon.label} Mon.:` : 'Cari Bal:'}</span>
                        <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {latestMon ? `${latestBal} bal (${latestMon.val}%)` : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sonda: Həmçinin Liderlər və Nəticə Müqayisəsi Diaqramı */}
            
          </div>
        )}

        {/* ==============================================================
            ADMINISTRATOR ÜÇÜN: MƏKTƏBLƏRİN MƏRKƏZİ REYESTRİ
            ============================================================== */}
        {activeTab === 'admin_schools' && user.role === 'admin' && (
          <div id="section-admin_schools" className="flex flex-col gap-5 animate-in fade-in duration-200 scroll-mt-6">
            {/* Yeni Məktəb Əlavə Etmə Formu */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col gap-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <PlusCircle className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900">
                  Reyestrə Yeni Məktəb Əlavə Et (Mərkəzləşdirilmiş İdarəetmə)
                </h3>
              </div>

              {adminSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 font-bold animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{adminSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleCreateSchool} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Məktəbin Rəsmi Adı: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newSchoolName}
                    onChange={(e) => setNewSchoolName(e.target.value)}
                    placeholder="Məsələn: Culfa şəhər 4 nömrəli tam orta məktəb"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Rayon / Şəhər: <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newSchoolDistrict}
                    onChange={(e) => setNewSchoolDistrict(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:bg-white focus:outline-none"
                  >
                    {NAKHCHIVAN_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    UTİS Məktəb Kodu:
                  </label>
                  <input
                    type="text"
                    maxLength={7}
                    value={newSchoolUtis}
                    onChange={(e) => setNewSchoolUtis(e.target.value.replace(/\D/g, ''))}
                    placeholder="7005018"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-800 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-md shadow-indigo-100 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Məktəbi Reyestrə Daxil Et</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Mövcud Məktəblərin Siyahısı */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
              <div className="p-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-800 tracking-wider">
                  Mərkəzi Reyestrdəki Məktəblər ({schoolsList.length} Məktəb)
                </span>
                <span className="text-xs text-slate-500 font-semibold">
                  Təkrar yaradılmaya icazə verilmir
                </span>
              </div>
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 text-[10px] font-black uppercase border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3">Məktəbin Adı</th>
                      <th className="py-2.5 px-3">Rayon</th>
                      <th className="py-2.5 px-3 text-center">UTİS Kodu</th>
                      <th className="py-2.5 px-3 text-center">Növü</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {schoolsList.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{s.name}</td>
                        <td className="py-2.5 px-3 text-slate-600">{s.district}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-500">{s.utis_code}</td>
                        <td className="py-2.5 px-3 text-center text-slate-600">{s.type === 'lisey' ? 'Lisey' : 'Tam Orta'}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Aktiv
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Sonda Diaqram: Hansı Məktəb, Rayon və Şagird daha çox nəticə göstərib (həm bal, həm faiz göstəricisi ilə) */}
            
          </div>
        )}

      </div>

      {/* ==============================================================
          MƏKTƏB DETALLARI MODALI
          ============================================================== */}
      {modalSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 flex flex-col gap-4 border border-slate-200">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {modalSchool.district} • {modalSchool.studentsCount > 0 ? `Reytinq #${modalSchool.nmrRank}` : 'İştirak etməyib'}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">{modalSchool.name}</h3>
                <span className="text-xs text-slate-500 font-mono">UTİS: {modalSchool.utisCode || '700xxxx'}</span>
              </div>
              <button
                type="button"
                onClick={() => setModalSchool(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Məktəbin Orta Bal və KPI-ları */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">İştirakçı</span>
                <span className="text-base font-black text-slate-800">{modalSchool.studentsCount} şagird</span>
              </div>
              <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
                <span className="text-[10px] text-emerald-700 font-bold block uppercase">Orta Bal %</span>
                <span className="text-lg font-black text-emerald-950">
                  {modalSchool.studentsCount > 0 ? `${modalSchool.overallScore}%` : '—'}
                </span>
              </div>
              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-200">
                <span className="text-[10px] text-indigo-700 font-bold block uppercase">Rayon Sırası</span>
                <span className="text-base font-black text-indigo-950">
                  {modalSchool.studentsCount > 0 ? `#${modalSchool.districtRank}` : '—'}
                </span>
              </div>
            </div>

            {/* Siniflər Üzrə Göstəricilər (IV, VI, IX, XI) */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] font-black uppercase text-slate-700 tracking-wider">
                Monitorinq Sinifləri Üzrə Orta Göstəricilər:
              </span>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {MONITORING_GRADES.map((g) => (
                  <div key={g} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold block">{g}</span>
                    <span className="text-sm font-black text-slate-900 mt-0.5 block">
                      {modalSchool.studentsCount > 0 && modalSchool.gradeScores[g] > 0 ? `${modalSchool.gradeScores[g]}%` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Fənlər Üzrə Göstəricilər */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] font-black uppercase text-slate-700 tracking-wider">
                Əsas Fənlər Üzrə Nəticələr:
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(modalSchool.subjectScores).map(([sub, score]) => (
                  <div key={sub} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-slate-700 font-semibold truncate">{sub}</span>
                    <span className="font-black text-emerald-700">
                      {modalSchool.studentsCount > 0 && score > 0 ? `${score}%` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-between items-center border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSelectedDistrictName(modalSchool.district);
                  setSelectedSchoolName(modalSchool.name);
                  setActiveTab('stage1_students');
                  setModalSchool(null);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Bu Məktəbin Şagird Reytinqini Aç</span>
              </button>

              <button
                type="button"
                onClick={() => setModalSchool(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Bağla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
