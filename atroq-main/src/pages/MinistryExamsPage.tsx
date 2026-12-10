// src/pages/MinistryExamsPage.tsx
// ATROQ EDUCATION – SINAQ İMTAHANI NƏTİCƏLƏRİNİN AVTOMATİK ƏLDƏ EDİLMƏSİ MODULU
// Naxçıvan MR Təhsil Nazirliyinin sınaq imtahanı nəticələri və UTİS inteqrasiyası

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  RefreshCw,
  Play,
  Square,
  CheckSquare,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
  Settings,
  Database,
  History,
  BarChart3,
  Users,
  Award,
  Trash2,
  ExternalLink,
  ChevronDown,
  Info,
  Check,
  RotateCw,
  Building2,
  GraduationCap,
  Send,
  TrendingUp,
  Trophy,
  Sparkles,
  CheckCheck,
  Upload,
  Download,
  ChevronRight,
  Eye,
  FileCheck,
  Filter
} from 'lucide-react';
import { api } from '../lib/api';
import { exportMinistryExamResultsToExcel } from '../lib/export-utils';
import {
  parseMinistryExcelBuffer,
  generateSampleMinistryExcel,
  ExcelParseResult,
  ParsedSchoolGroup,
  ParsedStudentRecord
} from '../lib/ministryExcelParser';
import { User } from '../types';

interface MinistryExamsPageProps {
  user: User;
  onNavigateTab?: (tab: string) => void;
}

interface MinistryExamOption {
  id: string;
  title: string;
}

interface StudentItem {
  id: string;
  full_name: string;
  first_name?: string;
  last_name?: string;
  father_name?: string;
  utis_code?: string;
  fin_code?: string;
  grade_class: string;
  school_name?: string;
  district?: string;
  settlement?: string;
}

export interface SubjectScoreItem {
  subject: string;
  score: number | null;
  net?: number | null;
  correct?: number | null;
  wrong?: number | null;
  question_count?: number | null;
  percentage?: number | null;
}

export interface QueryResultItem {
  id: string;
  student_id: string;
  student_name: string;
  student_surname?: string;
  father_name?: string;
  utis_code: string;
  grade: string;
  exam_id: string;
  exam_title: string;
  score: number | null;
  total_net?: number | null;
  percentage?: number | null;
  total_correct?: number | null;
  total_wrong?: number | null;
  subjects?: SubjectScoreItem[];
  details_json?: string | null;
  status: 'found' | 'not_found' | 'error' | 'no_utis';
  error_message?: string | null;
  fetched_at: string;
}

export function extractResultMetrics(r: {
  score: number | null;
  percentage?: number | null;
  total_correct?: number | null;
  total_wrong?: number | null;
  subjects?: SubjectScoreItem[];
  details_json?: string | null;
}) {
  let parsed: any = null;
  if (r.details_json) {
    try {
      parsed = JSON.parse(r.details_json);
    } catch {}
  }
  const subs = extractResultSubjects(r);
  const hasCorr = subs.some(s => typeof s.correct === 'number');
  const hasWrong = subs.some(s => typeof s.wrong === 'number');

  const totalCorrect =
    typeof r.total_correct === 'number'
      ? r.total_correct
      : typeof parsed?.total_correct === 'number'
        ? parsed.total_correct
        : hasCorr
          ? subs.reduce((a, s) => a + (typeof s.correct === 'number' ? s.correct : 0), 0)
          : null;

  const totalWrong =
    typeof r.total_wrong === 'number'
      ? r.total_wrong
      : typeof parsed?.total_wrong === 'number'
        ? parsed.total_wrong
        : hasWrong
          ? subs.reduce((a, s) => a + (typeof s.wrong === 'number' ? s.wrong : 0), 0)
          : null;

  const percentage =
    typeof r.percentage === 'number'
      ? r.percentage
      : typeof parsed?.percentage === 'number'
        ? parsed.percentage
        : typeof r.score === 'number'
          ? Math.round((r.score / 300) * 1000) / 10
          : null;

  return { percentage, totalCorrect, totalWrong };
}

export function extractStudentNameParts(r: {
  student_name?: string;
  student_surname?: string;
  father_name?: string;
  details_json?: string | null;
}) {
  let father = (r.father_name || '').trim();
  if (!father && r.details_json) {
    try {
      const p = JSON.parse(r.details_json);
      if (p && p.father_name) father = String(p.father_name).trim();
    } catch {}
  }
  const first = (r.student_name || '').trim();
  const last = (r.student_surname || '').trim();
  return {
    first: first || '—',
    last: last || '—',
    father: father || '—',
  };
}

export function computeMinistryOverallStats(rows: QueryResultItem[]) {
  const participants = rows.filter((r) => r.status === 'found');
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalPossible = 0;
  let scoreSum = 0;
  let scoreCount = 0;

  const subAcc = {
    az: { corr: 0, wrong: 0, poss: 0, scoreSum: 0, count: 0 },
    riy: { corr: 0, wrong: 0, poss: 0, scoreSum: 0, count: 0 },
    xar: { corr: 0, wrong: 0, poss: 0, scoreSum: 0, count: 0 },
  };

  const accSub = (bucket: typeof subAcc.az, sub?: SubjectScoreItem) => {
    if (!sub) return;
    if (typeof sub.score === 'number' && !isNaN(sub.score)) {
      bucket.scoreSum += sub.score;
      bucket.count++;
    }
    if (typeof sub.wrong === 'number') {
      bucket.wrong += sub.wrong;
    }
    if (typeof sub.correct === 'number') {
      bucket.corr += sub.correct;
      const w = typeof sub.wrong === 'number' ? sub.wrong : 0;
      const poss = typeof sub.question_count === 'number' && sub.question_count > 0
        ? sub.question_count
        : (typeof sub.percentage === 'number' && sub.percentage > 0 && sub.correct > 0
          ? Math.round(sub.correct / (sub.percentage / 100))
          : sub.correct + w);
      bucket.poss += poss > 0 ? poss : sub.correct + w;
    }
  };

  for (const r of participants) {
    const m = extractResultMetrics(r);
    const { anaDili, riyaz, xarici } = parseSubjectsBreakdown(r);
    accSub(subAcc.az, anaDili);
    accSub(subAcc.riy, riyaz);
    accSub(subAcc.xar, xarici);

    if (typeof m.totalCorrect === 'number') {
      totalCorrect += m.totalCorrect;
      const wrongVal = typeof m.totalWrong === 'number' ? m.totalWrong : 0;
      totalWrong += wrongVal;
      const inferredPossible =
        typeof m.percentage === 'number' && m.percentage > 0 && m.totalCorrect > 0
          ? Math.round(m.totalCorrect / (m.percentage / 100))
          : (m.totalCorrect + wrongVal);
      totalPossible += inferredPossible > 0 ? inferredPossible : (m.totalCorrect + wrongVal);
    }
    if (typeof r.score === 'number' && !isNaN(r.score)) {
      scoreSum += r.score;
      scoreCount++;
    }
  }

  const fmtSub = (b: typeof subAcc.az) => ({
    totalCorrect: b.corr,
    totalWrong: b.wrong,
    totalScore: Math.round(b.scoreSum * 10) / 10,
    avgScore: b.count > 0 ? Math.round((b.scoreSum / b.count) * 10) / 10 : 0,
  });

  const avgScore = scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 10) / 10 : 0;
  const overallPercentage =
    totalPossible > 0
      ? Math.round((totalCorrect / totalPossible) * 1000) / 10
      : scoreCount > 0
        ? Math.round((scoreSum / (scoreCount * 300)) * 1000) / 10
        : 0;

  return {
    totalCount: rows.length,
    participantCount: participants.length,
    notFoundCount: rows.length - participants.length,
    totalCorrect,
    totalWrong,
    totalPossible,
    avgScore,
    overallPercentage,
    az: fmtSub(subAcc.az),
    riy: fmtSub(subAcc.riy),
    xar: fmtSub(subAcc.xar),
  };
}

export function extractResultSubjects(r: {
  subjects?: SubjectScoreItem[];
  details_json?: string | null;
}): SubjectScoreItem[] {
  if (Array.isArray(r.subjects) && r.subjects.length > 0) return r.subjects;
  if (r.details_json) {
    try {
      const parsed = JSON.parse(r.details_json);
      if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
        return parsed.subjects;
      }
    } catch {}
  }
  return [];
}

export function parseSubjectsBreakdown(r: {
  subjects?: SubjectScoreItem[];
  details_json?: string | null;
}) {
  const subs = extractResultSubjects(r);
  const anaDili = subs.find(s => {
    const n = (s.subject || '').toLowerCase();
    return n.includes('ana') || n.includes('azərb') || n.includes('azerb');
  });
  const riyaz = subs.find(s => {
    const n = (s.subject || '').toLowerCase();
    return n.includes('riyaz') || n.includes('math');
  });
  const xarici = subs.find(s => {
    const n = (s.subject || '').toLowerCase();
    return n.includes('xarici') || n.includes('ingilis') || n.includes('rus') || n.includes('frans') || n.includes('dil');
  });
  return { anaDili, riyaz, xarici };
}

export function formatStudentDisplayName(r: {
  student_name?: string;
  student_surname?: string;
  father_name?: string;
}): string {
  const first = (r.student_name || '').trim();
  const last = (r.student_surname || '').trim();
  const father = (r.father_name || '').trim();

  let nameParts: string[] = [];
  if (first && last) {
    let cleanFirst = first;
    if (cleanFirst.toLowerCase().endsWith(last.toLowerCase())) {
      cleanFirst = cleanFirst.slice(0, cleanFirst.length - last.length).trim();
    }
    nameParts.push(cleanFirst, last);
  } else {
    nameParts.push(first || last);
  }

  if (father) {
    const combined = nameParts.join(' ').toLowerCase();
    if (!combined.includes(father.toLowerCase())) {
      nameParts.push(father);
    }
  }

  return nameParts.filter(Boolean).join(' ');
}

// Bütün Siniflər (I - XI siniflər)
export const ALL_MINISTRY_GRADES = [
  'I sinif', 'II sinif', 'III sinif', 'IV sinif', 'V sinif',
  'VI sinif', 'VII sinif', 'VIII sinif', 'IX sinif', 'X sinif', 'XI sinif'
];

export const MinistryExamsPage: React.FC<MinistryExamsPageProps> = ({ user, onNavigateTab }) => {
  // Navigation Tabs: 'query' (Yeni Sorğu / Link), 'excel' (Excel İdxalı), 'history' (Nəticələr Tarixçəsi), 'settings' (Tənzimləmələr)
  const [activeSubTab, setActiveSubTab] = useState<'query' | 'excel' | 'history' | 'settings'>('query');

  // Excel İdxalı və Monitorinq Emalı State
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelFileBuffer, setExcelFileBuffer] = useState<ArrayBuffer | null>(null);
  const [excelSelectedDistrict, setExcelSelectedDistrict] = useState<string>('');
  const [excelSelectedSchool, setExcelSelectedSchool] = useState<string>('');
  const [excelParseResult, setExcelParseResult] = useState<ExcelParseResult | null>(null);
  const [parsingExcel, setParsingExcel] = useState<boolean>(false);
  const [importingExcel, setImportingExcel] = useState<boolean>(false);
  const [excelImportSuccess, setExcelImportSuccess] = useState<{
    count: number;
    importedCount: number;
    updatedCount: number;
    schoolsCount: number;
    message: string;
    exam_id: string;
  } | null>(null);
  const [excelExamTitle, setExcelExamTitle] = useState<string>('Nazirlik Monitorinqi (Rəsmi Nəticələr)');
  const [excelMonitoringPeriod, setExcelMonitoringPeriod] = useState<string>('I Monitorinq');
  const [excelGrade, setExcelGrade] = useState<string>('IX sinif');
  const [expandedSchoolName, setExpandedSchoolName] = useState<string | null>(null);
  const [excelSchoolSearch, setExcelSchoolSearch] = useState<string>('');
  const [showOnlyWarnings, setShowOnlyWarnings] = useState<boolean>(false);
  const excelFileInputRef = useRef<HTMLInputElement | null>(null);

  // Exam Selection State
  const [availableExams, setAvailableExams] = useState<MinistryExamOption[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [customExamTitle, setCustomExamTitle] = useState<string>('');
  const [isCustomExam, setIsCustomExam] = useState<boolean>(false);
  const [loadingExams, setLoadingExams] = useState<boolean>(false);
  const [examSourceUrl, setExamSourceUrl] = useState<string>('https://nmr.edu.az/search-live-exam-result');

  // Students & Grade Filter State
  const [allStudents, setAllStudents] = useState<StudentItem[]>([]);
  const [availableGrades, setAvailableGrades] = useState<string[]>(ALL_MINISTRY_GRADES);
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>('all');
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState<string>('all');
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>('all');
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);

  // Live Query / Batch Execution State
  const [isQuerying, setIsQuerying] = useState<boolean>(false);
  const [queryProgress, setQueryProgress] = useState<{
    total: number;
    current: number;
    found: number;
    notFound: number;
    error: number;
    percentage: number;
  }>({ total: 0, current: 0, found: 0, notFound: 0, error: 0, percentage: 0 });
  const stopQueryRef = useRef<boolean>(false);

  // Live Results Table State (Cari sorğunun nəticələri)
  const [liveResults, setLiveResults] = useState<QueryResultItem[]>([]);

  // History / Saved Database Results State
  const [historyResults, setHistoryResults] = useState<QueryResultItem[]>([]);
  const [historyStats, setHistoryStats] = useState<any>({
    total: 0,
    participated_count: 0,
    avg_score: 0,
    max_score: 0,
    min_score: 0,
    not_found_count: 0,
    error_count: 0
  });
  const [historyExamFilter, setHistoryExamFilter] = useState<string>('all');
  const [historyGradeFilter, setHistoryGradeFilter] = useState<string>('all');
  const [historyPage, setHistoryPage] = useState<number>(1);
  const [historyLimit, setHistoryLimit] = useState<number>(50);
  const [historyTotalPages, setHistoryTotalPages] = useState<number>(1);
  const [historySearchQuery, setHistorySearchQuery] = useState<string>('');
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [allSchoolsList, setAllSchoolsList] = useState<any[]>([]);

  // Regional Reytinqə göndərmə və sinxronizasiya vəziyyətləri
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<Set<string>>(new Set());
  const [syncingToRanking, setSyncingToRanking] = useState<boolean>(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);

  // Settings State
  const [settingsUrlInput, setSettingsUrlInput] = useState<string>('');
  const [testingConnection, setTestingConnection] = useState<boolean>(false);
  const [connectionTestResult, setConnectionTestResult] = useState<{ success: boolean; msg: string } | null>(null);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);

  // Load Initial Settings, Available Exams, Students, Official Schools
  useEffect(() => {
    loadSettings();
    loadAvailableExams();
    loadStudents();
    loadHistoryResults();
    loadOfficialSchools();
  }, []);

  const loadOfficialSchools = async () => {
    try {
      const res = await api.getUtisSchools();
      if (res.success && Array.isArray(res.schools)) {
        setAllSchoolsList(res.schools);
      }
    } catch {}
  };

  // Update selected student IDs whenever grade filter changes
  useEffect(() => {
    if (selectedGradeFilter !== 'all') {
      const validInGrade = allStudents
        .filter(s => (s.grade_class === selectedGradeFilter || s.grade_class?.startsWith(selectedGradeFilter)) && s.utis_code && s.utis_code.trim())
        .map(s => s.id);
      setSelectedStudentIds(new Set(validInGrade));
    }
  }, [selectedGradeFilter, allStudents]);

  // Load Settings
  const loadSettings = async () => {
    try {
      const res = await api.getMinistrySettings();
      if (res && res.url) {
        setExamSourceUrl(res.url);
        setSettingsUrlInput(res.url);
      }
    } catch {}
  };

  // Load Available Exams from Ministry
  const loadAvailableExams = async () => {
    setLoadingExams(true);
    try {
      const res = await api.getAvailableMinistryExams();
      if (res && res.exams && res.exams.length > 0) {
        setAvailableExams(res.exams);
        setSelectedExamId(res.exams[0].id);
      }
    } catch (e) {
      console.error('Error loading exams:', e);
    } finally {
      setLoadingExams(false);
    }
  };

  // Load Students from DB
  const loadStudents = async () => {
    setLoadingStudents(true);
    try {
      const res = await api.getMinistryStudents();
      if (res && res.students) {
        setAllStudents(res.students);
        const dynamicGrades = Array.from(new Set([...ALL_MINISTRY_GRADES, ...(res.grades || [])]));
        setAvailableGrades(dynamicGrades);

        // By default select all students who have a valid UTIS code
        const validUtisIds = res.students
          .filter((s: StudentItem) => s.utis_code && s.utis_code.trim())
          .map((s: StudentItem) => s.id);
        setSelectedStudentIds(new Set(validUtisIds));
      } else {
        setAvailableGrades(ALL_MINISTRY_GRADES);
      }
    } catch (e) {
      console.error('Error loading students:', e);
      setAvailableGrades(ALL_MINISTRY_GRADES);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Load History (Paginated, fast and lightweight)
  const loadHistoryResults = async (
    overrideExam?: any,
    overrideGrade?: any,
    overridePage?: number,
    overrideSearch?: string
  ) => {
    setLoadingHistory(true);
    try {
      const eFilter = typeof overrideExam === 'string' ? overrideExam : historyExamFilter;
      const gFilter = typeof overrideGrade === 'string' ? overrideGrade : historyGradeFilter;
      const pNum = typeof overridePage === 'number' ? overridePage : historyPage;
      const sQuery = typeof overrideSearch === 'string' ? overrideSearch : historySearchQuery;

      const res = await api.getMinistryExamResults(
        eFilter !== 'all' ? eFilter : undefined,
        gFilter !== 'all' ? gFilter : undefined,
        pNum,
        historyLimit,
        sQuery
      );
      if (res && res.results) {
        setHistoryResults(res.results);
        setHistoryStats(res.stats || {});
        if (res.pagination) {
          setHistoryTotalPages(res.pagination.totalPages || 1);
        }
      }
    } catch (e) {
      console.error('Error loading history:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Active Exam Title
  const activeExamTitle = useMemo(() => {
    if (isCustomExam) return customExamTitle || 'Fərdi Sınaq İmtahanı';
    const found = availableExams.find(e => e.id === selectedExamId);
    return found ? found.title : 'Sınaq İmtahanı';
  }, [isCustomExam, customExamTitle, selectedExamId, availableExams]);

  // Available Districts and Schools for filtering (Bütün Azərbaycan rayon və şəhərləri)
  const availableDistricts = useMemo(() => {
    const set = new Set<string>();
    allSchoolsList.forEach((s) => {
      if (s.district) set.add(s.district);
    });
    allStudents.forEach((s) => {
      if (s.district) set.add(s.district);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'az'));
  }, [allStudents, allSchoolsList]);

  const availableSchools = useMemo(() => {
    const set = new Set<string>();
    const cleanDist = selectedDistrictFilter.replace(/\s+(rayonu|şəhəri)/i, '').toLowerCase().trim();
    const isBaki = cleanDist === 'bakı' || selectedDistrictFilter.toLowerCase().includes('bakı');
    const bakiDistricts = new Set(['sabunçu rayonu', 'qaradağ rayonu', 'xəzər rayonu', 'yasamal rayonu', 'səbail rayonu', 'nəsimi rayonu', 'nərimanov rayonu', 'xətai rayonu', 'nizami rayonu', 'suraxanı rayonu', 'binəqədi rayonu', 'pirallahı rayonu', 'bakı şəhəri']);

    // 1. Rəsmi Məktəb Reyestrindən gətirilən bütün məktəblər
    allSchoolsList.forEach((s) => {
      if (!s.name) return;
      if (selectedDistrictFilter === 'all') {
        set.add(s.name);
      } else if (s.district) {
        const sDist = s.district.toLowerCase();
        if (isBaki && (bakiDistricts.has(sDist) || sDist.includes('bakı'))) {
          set.add(s.name);
        } else if (sDist === selectedDistrictFilter.toLowerCase() || sDist.includes(cleanDist) || selectedDistrictFilter.toLowerCase().includes(sDist)) {
          set.add(s.name);
        }
      }
    });

    // 2. Şagird bazasındakı mövcud məktəblər
    allStudents.forEach((s) => {
      if (s.school_name) {
        if (selectedDistrictFilter === 'all' || s.district === selectedDistrictFilter) {
          set.add(s.school_name);
        }
      }
    });

    return Array.from(set).sort((a, b) => a.localeCompare(b, 'az'));
  }, [allStudents, allSchoolsList, selectedDistrictFilter]);

  // Ümumi nəticə faizi və fənn üzrə göstəricilər (yalnız iştirak edən şagirdlər)
  const liveOverallMetrics = useMemo(() => computeMinistryOverallStats(liveResults), [liveResults]);
  const historyOverallMetrics = useMemo(() => computeMinistryOverallStats(historyResults), [historyResults]);

  // Filtered Students for Query Screen (strict district, school & grade matching)
  const filteredStudents = useMemo(() => {
    const normGrade = (g?: string) => (g || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const normText = (t?: string) => (t || '').trim().toLowerCase().replace(/№-?li|nömrəli|nomreli/g, 'n').replace(/\s+/g, ' ');
    const targetGrade = normGrade(selectedGradeFilter);
    const targetDist = normText(selectedDistrictFilter);
    const targetSch = normText(selectedSchoolFilter);
    return allStudents.filter((s) => {
      const matchesDistrict = selectedDistrictFilter === 'all' || normText(s.district) === targetDist;
      const matchesSchool = selectedSchoolFilter === 'all' || normText(s.school_name) === targetSch;
      const sGrade = normGrade(s.grade_class);
      const matchesGrade =
        selectedGradeFilter === 'all' ||
        sGrade === targetGrade ||
        sGrade.split(' ')[0] === targetGrade.split(' ')[0];
      const q = studentSearchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (s.full_name && s.full_name.toLowerCase().includes(q)) ||
        (s.first_name && s.first_name.toLowerCase().includes(q)) ||
        (s.last_name && s.last_name.toLowerCase().includes(q)) ||
        (s.father_name && s.father_name.toLowerCase().includes(q)) ||
        (s.utis_code && s.utis_code.toLowerCase().includes(q)) ||
        (s.fin_code && s.fin_code.toLowerCase().includes(q)) ||
        (s.school_name && s.school_name.toLowerCase().includes(q)) ||
        (s.grade_class && s.grade_class.toLowerCase().includes(q));

      return matchesDistrict && matchesSchool && matchesGrade && matchesSearch;
    });
  }, [allStudents, selectedDistrictFilter, selectedSchoolFilter, selectedGradeFilter, studentSearchQuery]);

  // Filtered schools for Excel preview
  const filteredExcelSchools = useMemo(() => {
    if (!excelParseResult) return [];
    return excelParseResult.schools.filter((sch) => {
      const q = excelSchoolSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        sch.school_name.toLowerCase().includes(q) ||
        sch.official_school_name.toLowerCase().includes(q) ||
        sch.district.toLowerCase().includes(q);
      const matchesWarning = !showOnlyWarnings || sch.students.some((s) => s.has_warning);
      return matchesSearch && matchesWarning;
    });
  }, [excelParseResult, excelSchoolSearch, showOnlyWarnings]);

  // Toggle Single Student Selection
  const toggleStudentSelection = (id: string) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Select / Deselect All Filtered Students
  const handleSelectAllFiltered = (select: boolean) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      filteredStudents.forEach(s => {
        if (s.utis_code && s.utis_code.trim()) {
          if (select) next.add(s.id);
          else next.delete(s.id);
        }
      });
      return next;
    });
  };

  // Sorğu Siyahısından Şagirdləri Bazadan Sil
  const handleBulkDeleteQueryStudents = async () => {
    if (selectedStudentIds.size === 0) return;
    const count = selectedStudentIds.size;
    if (!window.confirm(`Seçilmiş ${count} şagirdi şagird bazasından birdəfəlik silmək istədiyinizə əminsiniz?`)) return;
    try {
      const res = await api.bulkDeleteUtisStudents({ ids: Array.from(selectedStudentIds) });
      if (res && res.success) {
        setSelectedStudentIds(new Set());
        loadStudents();
      } else {
        alert(res?.error || 'Silinmə zamanı xəta');
      }
    } catch (e: any) {
      alert('Xəta: ' + e.message);
    }
  };

  // Batch Execution: Start Querying Ministry Site
  const handleStartBatchQuery = async () => {
    const targetStudents = filteredStudents.filter(s => selectedStudentIds.has(s.id) && s.utis_code && s.utis_code.trim());

    if (targetStudents.length === 0) {
      alert('Zəhmət olmasa, sorğu göndərmək üçün ən azı bir UTİS kodu olan şagird seçin.');
      return;
    }

    if (!selectedExamId && !isCustomExam) {
      alert('Zəhmət olmasa, imtahanı seçin.');
      return;
    }

    setIsQuerying(true);
    stopQueryRef.current = false;

    setQueryProgress({
      total: targetStudents.length,
      current: 0,
      found: 0,
      notFound: 0,
      error: 0,
      percentage: 0
    });

    const resultsCollector: QueryResultItem[] = [];

    for (let i = 0; i < targetStudents.length; i++) {
      if (stopQueryRef.current) break;

      const st = targetStudents[i];
      const payload = {
        student_id: st.id,
        student_name: st.first_name || st.full_name.split(' ')[0] || st.full_name,
        student_surname: st.last_name || st.full_name.split(' ')[1] || '',
        father_name: st.father_name || '',
        utis_code: st.utis_code || '',
        grade: st.grade_class || 'Ümumi',
        exam_id: selectedExamId || 'custom-1',
        exam_title: activeExamTitle
      };

      try {
        const res = await api.queryMinistryStudent(payload);
        if (res && res.result) {
          resultsCollector.push(res.result);
          setLiveResults([...resultsCollector]);

          setQueryProgress(prev => {
            const current = i + 1;
            const found = prev.found + (res.result.status === 'found' ? 1 : 0);
            const notFound = prev.notFound + (res.result.status === 'not_found' ? 1 : 0);
            const error = prev.error + (res.result.status === 'error' ? 1 : 0);
            const percentage = Math.round((current / targetStudents.length) * 100);
            return { ...prev, current, found, notFound, error, percentage };
          });
        }
      } catch (err) {
        const errResult: QueryResultItem = {
          id: 'err-' + st.id,
          student_id: st.id,
          student_name: st.full_name,
          utis_code: st.utis_code || '',
          grade: st.grade_class,
          exam_id: selectedExamId,
          exam_title: activeExamTitle,
          score: null,
          status: 'error',
          error_message: 'Şəbəkə xətası baş verdi',
          fetched_at: new Date().toISOString()
        };
        resultsCollector.push(errResult);
        setLiveResults([...resultsCollector]);
      }

      // 600ms controlled rate-limiting delay between requests
      if (i < targetStudents.length - 1 && !stopQueryRef.current) {
        await new Promise(r => setTimeout(r, 650));
      }
    }

    setIsQuerying(false);
    // Reload history after batch finishes
    loadHistoryResults();
  };

  // Stop / Cancel Query
  const handleStopQuery = () => {
    stopQueryRef.current = true;
    setIsQuerying(false);
  };

  // Retry Single Student Query
  const handleRetrySingle = async (item: QueryResultItem) => {
    const payload = {
      student_id: item.student_id,
      student_name: item.student_name,
      student_surname: item.student_surname,
      father_name: item.father_name || '',
      utis_code: item.utis_code,
      grade: item.grade,
      exam_id: item.exam_id,
      exam_title: item.exam_title
    };

    try {
      const res = await api.queryMinistryStudent(payload);
      if (res && res.result) {
        setLiveResults(prev => prev.map(r => r.student_id === item.student_id ? res.result : r));
        loadHistoryResults();
      }
    } catch (e: any) {
      alert('Təkrar sorğu zamanı xəta: ' + e.message);
    }
  };

  // Delete History Record
  const handleDeleteHistoryRecord = async (id: string) => {
    if (!window.confirm('Bu sınaq nəticəsini bazadan silmək istədiyinizə əminsiniz?')) return;
    try {
      await api.deleteMinistryExamResult(id);
      loadHistoryResults();
    } catch (e: any) {
      alert('Silinərkən xəta: ' + e.message);
    }
  };

  // Seçilmiş Nəticələri Toplu Sil
  const handleBulkDeleteSelectedHistory = async () => {
    if (selectedHistoryIds.size === 0) return;
    const count = selectedHistoryIds.size;
    if (!window.confirm(`Seçilmiş ${count} şagirdin sınaq nəticəsini bazadan birdəfəlik silmək istədiyinizə əminsiniz?`)) return;

    try {
      const res = await api.bulkDeleteMinistryExamResults({ ids: Array.from(selectedHistoryIds) });
      if (res && res.success) {
        setSelectedHistoryIds(new Set());
        loadHistoryResults();
        loadStudents();
      } else {
        alert(res?.message || 'Silinmə zamanı xəta baş verdi');
      }
    } catch (e: any) {
      alert('Xəta: ' + e.message);
    }
  };

  // Bütün Göstərilən Nəticələri Sil / Siyahını Təmizlə
  const handleDeleteAllFilteredHistory = async () => {
    if (historyResults.length === 0) return;
    const count = historyResults.length;
    const gradeText = historyGradeFilter !== 'all' ? `«${historyGradeFilter}» üzrə ` : '';
    const examText = historyExamFilter !== 'all' ? `seçilmiş imtahan üzrə ` : '';
    if (!window.confirm(`${gradeText}${examText}göstərilən bütün ${count} sınaq nəticəsini bazadan birdəfəlik silmək istədiyinizə əminsiniz?`)) return;

    try {
      const idsToDelete = historyResults.map(r => r.id);
      const res = await api.bulkDeleteMinistryExamResults({ ids: idsToDelete });
      if (res && res.success) {
        setSelectedHistoryIds(new Set());
        loadHistoryResults();
        loadStudents();
      } else {
        alert(res?.message || 'Silinmə zamanı xəta baş verdi');
      }
    } catch (e: any) {
      alert('Xəta: ' + e.message);
    }
  };

  // Sync / Send History Results to Regional Statistics & Academic Ranking
  const handleSyncToRegionalStats = async (specificIds?: string[]) => {
    const idsToSend = specificIds || (selectedHistoryIds.size > 0 ? Array.from(selectedHistoryIds) : undefined);
    const availableCount = idsToSend ? idsToSend.length : historyResults.filter(r => r.status === 'found').length;

    if (availableCount === 0) {
      alert('Regional Reytinqə göndərmək üçün ən azı 1 tapılmış sınaq nəticəsi olmalıdır.');
      return;
    }

    setSyncingToRanking(true);
    try {
      const payload = idsToSend ? { ids: idsToSend } : { exam_id: historyExamFilter, all: true };
      const res = await api.syncMinistryResultsToRegionalStats(payload);
      if (res && res.success) {
        setSyncSuccessMsg(res.message || `${res.count || availableCount} şagirdin nəticəsi Regional Reytinqə uğurla göndərildi!`);
        setTimeout(() => setSyncSuccessMsg(null), 8000);
        setSelectedHistoryIds(new Set());
        loadHistoryResults();
        loadStudents();
      } else {
        alert(res?.message || 'Sinxronizasiya zamanı xəta baş verdi');
      }
    } catch (e: any) {
      alert('Sinxronizasiya xətası: ' + e.message);
    } finally {
      setSyncingToRanking(false);
    }
  };

  // Canlı Nəticələri Regional Statistika və Akademik Reytinq Sisteminə Göndər
  const handleSyncLiveResultsToRegionalStats = async (specificStudentId?: string) => {
    const validLiveResults = liveResults.filter(r => r.status === 'found');
    if (validLiveResults.length === 0) {
      alert('Regional Statistikaya göndərmək üçün ən azı 1 tapılmış sınaq nəticəsi olmalıdır.');
      return;
    }

    setSyncingToRanking(true);
    try {
      let payload: any;
      if (specificStudentId) {
        const item = validLiveResults.find(r => r.student_id === specificStudentId || r.id === specificStudentId);
        if (item?.id && !item.id.startsWith('err-')) {
          payload = { ids: [item.id] };
        } else {
          payload = { exam_id: selectedExamId };
        }
      } else {
        const dbIds = validLiveResults.map(r => r.id).filter(id => id && !id.startsWith('err-'));
        payload = dbIds.length > 0 ? { ids: dbIds } : { exam_id: selectedExamId, all: true };
      }

      const res = await api.syncMinistryResultsToRegionalStats(payload);
      if (res && res.success) {
        setSyncSuccessMsg(res.message || `${res.count || validLiveResults.length} şagirdin nəticəsi Regional Statistika və Akademik Reytinq sisteminə uğurla göndərildi!`);
        setTimeout(() => setSyncSuccessMsg(null), 10000);
        loadHistoryResults();
        loadStudents();
      } else {
        alert(res?.message || 'Sinxronizasiya zamanı xəta baş verdi');
      }
    } catch (e: any) {
      alert('Sinxronizasiya xətası: ' + e.message);
    } finally {
      setSyncingToRanking(false);
    }
  };

  const handleToggleSelectAllHistory = () => {
    if (selectedHistoryIds.size === historyResults.length && historyResults.length > 0) {
      setSelectedHistoryIds(new Set());
    } else {
      setSelectedHistoryIds(new Set(historyResults.map(r => r.id)));
    }
  };

  const handleToggleSelectHistoryRow = (id: string) => {
    const next = new Set(selectedHistoryIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedHistoryIds(next);
  };

  // Save Settings
  const handleSaveSettings = async () => {
    if (!settingsUrlInput || !settingsUrlInput.trim().startsWith('http')) {
      alert('Zəhmət olmasa, düzgün veb link daxil edin (məs: https://nmr.edu.az/search-live-exam-result)');
      return;
    }
    setSavingSettings(true);
    try {
      const res = await api.updateMinistrySettings(settingsUrlInput.trim());
      if (res && res.success) {
        setExamSourceUrl(settingsUrlInput.trim());
        alert('İmtahan saytının linki uğurla yadda saxlanıldı.');
        loadAvailableExams();
      } else {
        alert(res.error || 'Yadda saxlanılarkən xəta baş verdi.');
      }
    } catch (e: any) {
      alert('Xəta: ' + e.message);
    } finally {
      setSavingSettings(false);
    }
  };

  // Test Connection to Ministry URL
  const handleTestConnection = async () => {
    setTestingConnection(true);
    setConnectionTestResult(null);
    try {
      const res = await api.getAvailableMinistryExams();
      if (res && res.success && res.exams) {
        setConnectionTestResult({
          success: true,
          msg: `Əlaqə uğurludur! Saytdan ${res.exams.length} aktiv sınaq imtahanı aşkar edildi.`
        });
        setAvailableExams(res.exams);
      } else {
        setConnectionTestResult({
          success: false,
          msg: res.error || 'Sayta qoşulmaq mümkün olmadı. Zəhmət olmasa linki yoxlayın.'
        });
      }
    } catch (e: any) {
      setConnectionTestResult({
        success: false,
        msg: 'Qoşulma xətası: ' + e.message
      });
    } finally {
      setTestingConnection(false);
    }
  };

  // ==============================================================
  // EXCEL İDXALI VƏ 9-CU SİNİF MONİTORİNQ EMALI FUNKSİYALARI
  // ==============================================================

  const handleExcelFileSelect = async (file: File) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'xlsx' && ext !== 'xls') {
      alert('Yalnız .xlsx və ya .xls formatında Excel faylları qəbul edilir.');
      return;
    }

    setExcelFile(file);
    setParsingExcel(true);
    setExcelImportSuccess(null);

    const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '').replace(/[_–-]/g, ' ');
    if (nameWithoutExt.length > 5) {
      setExcelExamTitle(nameWithoutExt);
    }

    try {
      const buffer = await file.arrayBuffer();
      setExcelFileBuffer(buffer);
      const result = parseMinistryExcelBuffer(buffer, file.name, {
        defaultDistrict: excelSelectedDistrict || undefined,
        defaultSchool: excelSelectedSchool || undefined,
      });
      setExcelParseResult(result);
      if (!result.success) {
        alert(result.errors.join('\n'));
      }
    } catch (err: any) {
      alert('Excel oxunarkən xəta: ' + err.message);
    } finally {
      setParsingExcel(false);
    }
  };

  const handleDownloadSampleTemplate = () => {
    try {
      const buffer = generateSampleMinistryExcel();
      const blob = new Blob([buffer as any], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '9cu_sinif_monitorinq_numune_nazirlik.xlsx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert('Şablon endirilərkən xəta: ' + e.message);
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!excelParseResult || excelParseResult.all_students.length === 0) {
      alert('İdxal üçün etibarlı şagird məlumatı tapılmadı.');
      return;
    }

    const validRecords = excelParseResult.all_students.map((s) => ({
      student_name: s.student_name,
      student_surname: s.student_surname,
      father_name: s.father_name,
      full_name: s.full_name,
      utis_code: s.utis_code,
      fin_code: s.fin_code,
      grade: s.grade || excelGrade,
      school_id: s.school_id,
      school_name: s.official_school_name || s.school_name,
      district: s.district,
      score: s.score,
      total_net: s.total_net,
      subjects: s.subjects
    }));

    setImportingExcel(true);
    try {
      const cleanSlug = excelExamTitle
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 40);
      const examId = `excel-mon-${cleanSlug || Date.now()}`;

      const res = await api.importMinistryExcelResults({
        exam_title: excelExamTitle.trim() || 'Nazirlik Monitorinqi (Rəsmi Nəticələr)',
        exam_id: examId,
        grade: excelGrade,
        monitoring_period: excelMonitoringPeriod,
        records: validRecords
      });

      if (res && res.success) {
        setExcelImportSuccess({
          count: res.count || validRecords.length,
          importedCount: res.importedCount || 0,
          updatedCount: res.updatedCount || 0,
          schoolsCount: res.schoolsCount || excelParseResult.schools.length,
          message: res.message || 'Məlumatlar uğurla qəbul edildi və məktəb reytinqi yeniləndi!',
          exam_id: examId
        });
        loadHistoryResults();
        loadStudents();
      } else {
        alert(res?.error || res?.message || 'İdxal zamanı server xətası baş verdi.');
      }
    } catch (err: any) {
      alert('İdxal xətası: ' + err.message);
    } finally {
      setImportingExcel(false);
    }
  };

  const handleResetExcel = () => {
    setExcelFile(null);
    setExcelFileBuffer(null);
    setExcelParseResult(null);
    setExcelImportSuccess(null);
    setExpandedSchoolName(null);
    if (excelFileInputRef.current) {
      excelFileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-transparent text-slate-900 dark:text-slate-100 p-3 sm:p-6 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col gap-5">

        {/* ============================================================== */}
        {/* HEADER: MODULUN BAŞLIĞI VƏ NAVİQASİYA TABLARI                   */}
        {/* ============================================================== */}
        <div className="bg-white border border-sky-100 rounded-3xl p-4 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 via-blue-600 to-indigo-600 text-white flex items-center justify-center font-black shadow-md shadow-sky-600/20 shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-sky-950">
                  Sınaq İmtahanları
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 font-extrabold text-[10.5px]">
                  Naxçıvan MR • UTİS İnteqrasiyası
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Nazirliyin sınaq portalından şagirdlərin ballarını UTİS kodları ilə avtomatik əldə edin, bazaya yazın və təhlil aparın
              </p>
            </div>
          </div>

          {/* Sub-tab Navigation (Kompaktlaşdırılmış menyular) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold gap-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setActiveSubTab('query')}
                className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'query'
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-xs font-black'
                    : 'text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <Play className="w-3 h-3" />
                <span>Link İlə Canlı Sorğu</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('excel')}
                className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'excel'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-xs font-black'
                    : 'text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <FileSpreadsheet className="w-3 h-3" />
                <span>Excel faylı daxil et</span>
                <span className="px-1 py-0.1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-black">
                  Yeni
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSubTab('history');
                  loadHistoryResults();
                }}
                className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'history'
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-xs font-black'
                    : 'text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <History className="w-3 h-3" />
                <span>Nəticələr Tarixçəsi</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('settings')}
                className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'settings'
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-xs font-black'
                    : 'text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <Settings className="w-3 h-3" />
                <span>İmtahan Saytı</span>
              </button>
            </div>

            <a
              href="https://utis.edu.az"
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-95 text-white text-[11px] font-bold rounded-xl shadow-2xs flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
              title="Təhsil Şöbəsinin UTİS admini SİMA proqramı ilə daxil olmaq üçün rəsmi portala keçid"
            >
              <ExternalLink className="w-3 h-3" />
              <span>UTİS Portalı (SİMA Girişi)</span>
            </a>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: YENİ SORĞU (İmtahan Seçimi, Şagird Seçimi, Canlı Sorğu)   */}
        {/* ============================================================== */}
        {activeSubTab === 'query' && (
          <div className="flex flex-col gap-5 animate-in fade-in duration-150">
            {syncSuccessMsg && (
              <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs rounded-2xl flex flex-wrap items-center justify-between gap-3 font-semibold shadow-xs animate-in fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{syncSuccessMsg}</span>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('regional_stats')}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-black shrink-0 cursor-pointer flex items-center gap-1.5 shadow-xs transition-all"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Regional Reytinqdə Bax →</span>
                  </button>
                )}
              </div>
            )}

            {/* 1. İmtahan Seçimi Bloku */}
            <div className="bg-white border border-sky-100 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-sky-100 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-sky-700" />
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-950">
                    1. Sınaq İmtahanını Seçin
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCustomExam(!isCustomExam)}
                    className="text-[11px] font-bold text-sky-700 hover:text-blue-800 hover:underline cursor-pointer"
                  >
                    {isCustomExam ? '← Saytın imtahan siyahısına qayıt' : '+ Fərdi imtahan daxil et'}
                  </button>
                  <button
                    type="button"
                    onClick={loadAvailableExams}
                    disabled={loadingExams}
                    className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                    title="İmtahanları yenidən çək"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${loadingExams ? 'animate-spin text-sky-600' : ''}`} />
                  </button>
                </div>
              </div>

              {!isCustomExam ? (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Nazirliyin Saytındakı Sınaq İmtahanı:
                  </label>
                  <div className="relative">
                    <select
                      value={selectedExamId}
                      onChange={(e) => setSelectedExamId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-sky-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-600 cursor-pointer appearance-none pr-10 shadow-2xs"
                    >
                      {availableExams.length === 0 ? (
                        <option value="">İmtahanlar yüklənir...</option>
                      ) : (
                        availableExams.map(ex => (
                          <option key={ex.id} value={ex.id}>
                            №{ex.id} • {ex.title}
                          </option>
                        ))
                      )}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  <span className="text-[10.5px] text-slate-400">
                    Mənbə: <a href={examSourceUrl} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline inline-flex items-center gap-1">{examSourceUrl} <ExternalLink className="w-2.5 h-2.5" /></a>
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">
                      Fərdi İmtahan İdentifikatoru (ID):
                    </label>
                    <input
                      type="text"
                      value={selectedExamId}
                      onChange={(e) => setSelectedExamId(e.target.value)}
                      placeholder="Məsələn: 27 və ya 10"
                      className="px-3 py-2 bg-white border border-sky-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">
                      İmtahanın Adı:
                    </label>
                    <input
                      type="text"
                      value={customExamTitle}
                      onChange={(e) => setCustomExamTitle(e.target.value)}
                      placeholder="Məsələn: IX sinif Buraxılış Monitorinqi-1"
                      className="px-3 py-2 bg-white border border-sky-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. Sinfi və Şagirdləri Seç (ATROQ Şagird Bazası) */}
            <div className="bg-white border border-sky-100 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-sky-100">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-700" />
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-950">
                    2. Şagirdlərin Seçilməsi (ATROQ Bazasından)
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-500">Seçilib:</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 font-black border border-sky-200">
                    {selectedStudentIds.size} / {filteredStudents.length} şagird
                  </span>
                </div>
              </div>

              {/* Şəhər, Rayon, Məktəb, Sinif və Axtarış Filtrləri */}
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {/* Rayon / Şəhər */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Rayon / Şəhər:
                    </label>
                    <select
                      value={selectedDistrictFilter}
                      onChange={(e) => {
                        setSelectedDistrictFilter(e.target.value);
                        setSelectedSchoolFilter('all');
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-sky-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                    >
                      <option value="all">Bütün Rayon və Şəhərlər ({availableDistricts.length})</option>
                      {availableDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Məktəb */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Məktəb:
                    </label>
                    <select
                      value={selectedSchoolFilter}
                      onChange={(e) => setSelectedSchoolFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-sky-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                    >
                      <option value="all">Bütün Məktəblər ({availableSchools.length})</option>
                      {availableSchools.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Axtarış Sahəsi */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Axtarış:
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={studentSearchQuery}
                        onChange={(e) => setStudentSearchQuery(e.target.value)}
                        placeholder="Ad, soyad, ata adı, UTİS və ya FİN..."
                        className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-sky-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Sinif Seçimi və Seçim Əməliyyatları */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-sky-100">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">Sinif:</span>
                    <button
                      type="button"
                      onClick={() => setSelectedGradeFilter('all')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 transition-all cursor-pointer ${
                        selectedGradeFilter === 'all'
                          ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-2xs'
                          : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200/60'
                      }`}
                    >
                      Bütün ({allStudents.length})
                    </button>
                    {availableGrades.map((gr) => (
                      <button
                        key={gr}
                        type="button"
                        onClick={() => setSelectedGradeFilter(gr)}
                        className={`px-2 py-1 rounded-lg text-xs font-bold shrink-0 transition-all cursor-pointer ${
                          selectedGradeFilter === gr
                            ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-2xs'
                            : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200/60'
                        }`}
                      >
                        {gr}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('excel')}
                      className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer border border-emerald-200 flex items-center gap-1"
                      title="Excel faylından şagird siyahısı əlavə et"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel-dən əlavə et</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAllFiltered(true)}
                      className="px-2.5 py-1 text-xs font-bold text-sky-700 hover:text-blue-800 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer border border-sky-200"
                    >
                      Hamısını seç
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAllFiltered(false)}
                      className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      Təmizlə
                    </button>
                    {selectedStudentIds.size > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkDeleteQueryStudents}
                        className="px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer border border-rose-200 flex items-center gap-1 animate-in fade-in"
                        title="Seçilmiş şagirdləri bazadan sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Seçilənləri Sil ({selectedStudentIds.size})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* TƏLƏB: ŞAGİRDLƏRİN SİYAHISI EXCEL CƏDVƏLİ FORMASINDA */}
              <div className="overflow-x-auto border border-sky-200 rounded-2xl bg-white shadow-xs max-h-[460px] overflow-y-auto scrollbar-thin mt-1">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-20 bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 text-white uppercase text-[11px] font-black border-b border-sky-800 tracking-wider">
                    <tr>
                      <th className="py-2 px-2.5 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={
                            filteredStudents.length > 0 &&
                            filteredStudents.every((s) => !s.utis_code?.trim() || selectedStudentIds.has(s.id))
                          }
                          onChange={(e) => handleSelectAllFiltered(e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-blue-600 cursor-pointer"
                        />
                      </th>
                      <th className="py-2 px-2 w-10 text-center font-mono">№</th>
                      <th className="py-2 px-3">Ad</th>
                      <th className="py-2 px-3">Soyad</th>
                      <th className="py-2 px-3">Ata Adı</th>
                      <th className="py-2 px-2.5">Sinfi</th>
                      <th className="py-2 px-2.5 font-mono">FİN Kodu</th>
                      <th className="py-2 px-3 font-mono">UTİS Kodu</th>
                      <th className="py-2 px-3">Məktəb</th>
                      <th className="py-2 px-3">Rayon / Şəhər</th>
                      <th className="py-2 px-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-normal">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="p-6 text-center text-xs text-slate-400">
                          Seçilmiş meyarlara uyğun heç bir şagird tapılmadı
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((st, idx) => {
                        const isSelected = selectedStudentIds.has(st.id);
                        const hasUtis = !!(st.utis_code && st.utis_code.trim());

                        return (
                          <tr
                            key={st.id}
                            onClick={() => hasUtis && toggleStudentSelection(st.id)}
                            className={`transition-colors cursor-pointer text-[12px] select-none ${
                              !hasUtis
                                ? 'opacity-50 bg-slate-50/50 dark:bg-slate-950/40 text-slate-400 cursor-not-allowed'
                                : isSelected
                                ? 'bg-blue-50/80 dark:bg-blue-950/40 font-semibold'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <td className="py-1.5 px-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={!hasUtis}
                                onChange={() => hasUtis && toggleStudentSelection(st.id)}
                                className="w-3.5 h-3.5 rounded text-blue-600 cursor-pointer"
                              />
                            </td>
                            <td className="py-1.5 px-2 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="py-1.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              {st.first_name || (st.full_name ? st.full_name.split(' ')[1] || st.full_name.split(' ')[0] : '—')}
                            </td>
                            <td className="py-1.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              {st.last_name || (st.full_name ? st.full_name.split(' ')[0] : '—')}
                            </td>
                            {/* Ata adı eyni şrift və eyni aydınlıqda */}
                            <td className="py-1.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                              {st.father_name || '—'}
                            </td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">
                              <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-sky-50 text-sky-900 border border-sky-100">
                                {st.grade_class}
                              </span>
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                              {st.fin_code ? <span className="font-bold">{st.fin_code}</span> : '—'}
                            </td>
                            <td className="py-1.5 px-3 font-mono whitespace-nowrap">
                              {hasUtis ? (
                                <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px]">
                                  {st.utis_code}
                                </span>
                              ) : (
                                <span className="text-amber-700 text-[10px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                  UTİS yoxdur
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-3 text-slate-700 truncate max-w-[200px]" title={st.school_name}>
                              {st.school_name || '—'}
                            </td>
                            <td className="py-1.5 px-3 text-slate-600 whitespace-nowrap">
                              {st.district || '—'}
                            </td>
                            <td className="py-1.5 px-2.5 text-center whitespace-nowrap">
                              {hasUtis ? (
                                <span className="text-[10px] font-bold text-emerald-600">Hazırdır</span>
                              ) : (
                                <span className="text-[10px] font-bold text-amber-600">UTİS Yoxdur</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. Sorğunun Başladılması və İrəliləyiş Paneli */}
            <div className="bg-white border border-sky-100 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-sky-700" />
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-950">
                    3. Nəticələrin Avtomatik Əldə Edilməsi
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {!isQuerying ? (
                    <button
                      type="button"
                      onClick={handleStartBatchQuery}
                      disabled={selectedStudentIds.size === 0}
                      className="px-5 py-2.5 bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white font-black text-xs sm:text-sm rounded-xl shadow-md shadow-sky-600/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Nəticələri Əldə Et ({selectedStudentIds.size} Şagird)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopQuery}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-white" />
                      <span>Dayandır</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Bar & Real-time Live Counters */}
              {(isQuerying || queryProgress.current > 0) && (
                <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200/80 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-sky-950 flex items-center gap-2">
                      {isQuerying && <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />}
                      {isQuerying ? 'Nazirliyin saytından nəticələr sorğulanır...' : 'Sorğu tamamlandı'}
                    </span>
                    <span className="font-mono text-sky-700 font-black text-sm">
                      {queryProgress.percentage}%
                    </span>
                  </div>

                  {/* Visual Bar */}
                  <div className="w-full h-3 bg-sky-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-600 to-blue-700 transition-all duration-300"
                      style={{ width: `${queryProgress.percentage}%` }}
                    />
                  </div>

                  {/* Counters */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-sky-100 shadow-2xs">
                      <span className="text-[10px] text-slate-500 block font-semibold">Cəmi Şagird</span>
                      <strong className="text-sm font-black text-sky-950">{queryProgress.total}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-sky-100 shadow-2xs">
                      <span className="text-[10px] text-slate-500 block font-semibold">Yoxlanılan</span>
                      <strong className="text-sm font-black text-sky-700">{queryProgress.current}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 shadow-2xs">
                      <span className="text-[10px] text-emerald-700 block font-semibold">Tapılan (Bal)</span>
                      <strong className="text-sm font-black text-emerald-700">{queryProgress.found}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 shadow-2xs">
                      <span className="text-[10px] text-amber-700 block font-semibold">Tapılmayan</span>
                      <strong className="text-sm font-black text-amber-700">{queryProgress.notFound}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 shadow-2xs">
                      <span className="text-[10px] text-rose-700 block font-semibold">Xətalar</span>
                      <strong className="text-sm font-black text-rose-700">{queryProgress.error}</strong>
                    </div>
                  </div>

                  {/* Nəticələr Gəldikdən Sonra: Regional Statistikaya Göndər Bildiriş və Əməliyyat Bloku */}
                  {!isQuerying && queryProgress.current > 0 && queryProgress.found > 0 && (
                    <div className="mt-2 p-3.5 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 dark:from-slate-900 dark:via-orange-950/30 dark:to-slate-900 border border-orange-300 dark:border-orange-800/80 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in fade-in">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-orange-950 dark:text-orange-200">
                            {queryProgress.found} şagirdin nəticəsi uğurla əldə edildi!
                          </h4>
                          <p className="text-[11px] text-orange-800 dark:text-orange-300 font-medium">
                            Bu nəticələri birbaşa «Regional Statistika və Akademik Reytinq» sisteminə inteqrasiya edə bilərsiniz.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleSyncLiveResultsToRegionalStats()}
                          disabled={syncingToRanking}
                          className="px-4 py-2 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 active:scale-95 text-white text-xs font-black rounded-xl shadow-md shadow-orange-500/25 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                        >
                          {syncingToRanking ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Regional Statistikaya Göndər</span>
                        </button>
                        {onNavigateTab && (
                          <button
                            type="button"
                            onClick={() => onNavigateTab('regional_stats')}
                            className="px-3.5 py-2 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Trophy className="w-3.5 h-3.5 text-amber-500" />
                            <span>Reytinqə Bax →</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 4. Əldə Edilmiş Nəticələr Cədvəli */}
            <div className="bg-white border border-sky-100 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-sky-100">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-700" />
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-950">
                    4. Nəticələr Cədvəli ({liveResults.length > 0 ? liveResults.length : 0} Nəticə)
                  </h2>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {liveResults.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSyncLiveResultsToRegionalStats()}
                        disabled={syncingToRanking}
                        className="px-4 py-2 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 active:scale-95 text-white text-xs font-black rounded-xl shadow-md shadow-orange-500/25 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                        title="Əldə edilmiş bütün sınaq nəticələrini Regional Statistika və Akademik Reytinq sisteminə göndər"
                      >
                        {syncingToRanking ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Regional Statistikaya Göndər</span>
                      </button>

                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab('regional_stats')}
                          className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                          title="Regional Statistika və Akademik Reytinq səhifəsinə keç"
                        >
                          <Trophy className="w-3.5 h-3.5 text-amber-500" />
                          <span>Reytinqə Bax →</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => exportMinistryExamResultsToExcel(liveResults, activeExamTitle, selectedGradeFilter)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Excel-ə İxrac (.xlsx)</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {liveResults.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center gap-2 text-slate-400">
                  <Award className="w-10 h-10 opacity-30 text-sky-600" />
                  <p className="text-xs font-semibold text-slate-500">
                    Hələlik sorğu göndərilməyib. Yuxarıdakı «Nəticələri Əldə Et» düyməsinə klikləyərək imtahan ballarını çəkin.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {/* Canlı Sorğu Ümumi Göstəricilər Paneli */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-slate-500 block">Ümumi Şagird</span>
                      <strong className="text-base font-black text-slate-900">{liveOverallMetrics.totalCount}</strong>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-emerald-700 block">Tapılan</span>
                      <strong className="text-base font-black text-emerald-700">{liveOverallMetrics.participantCount}</strong>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-amber-700 block">Tapılmayan</span>
                      <strong className="text-base font-black text-amber-700">{liveOverallMetrics.notFoundCount}</strong>
                    </div>
                    <div className="bg-cyan-50 border border-cyan-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-cyan-800 block">Azərb. dili</span>
                      <strong className="text-xs font-black text-cyan-900">D:{liveOverallMetrics.az.totalCorrect} S:{liveOverallMetrics.az.totalWrong} • {liveOverallMetrics.az.avgScore} b</strong>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-emerald-800 block">Riyaziyyat</span>
                      <strong className="text-xs font-black text-emerald-900">D:{liveOverallMetrics.riy.totalCorrect} S:{liveOverallMetrics.riy.totalWrong} • {liveOverallMetrics.riy.avgScore} b</strong>
                    </div>
                    <div className="bg-purple-50 border border-purple-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-purple-800 block">Xarici dil</span>
                      <strong className="text-xs font-black text-purple-900">D:{liveOverallMetrics.xar.totalCorrect} S:{liveOverallMetrics.xar.totalWrong} • {liveOverallMetrics.xar.avgScore} b</strong>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-emerald-700 block">Ümumi Düz</span>
                      <strong className="text-base font-black text-emerald-700">{liveOverallMetrics.totalCorrect}</strong>
                    </div>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-rose-700 block">Ümumi Səhv</span>
                      <strong className="text-base font-black text-rose-700">{liveOverallMetrics.totalWrong}</strong>
                    </div>
                    <div className="bg-sky-50 border border-sky-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-sky-700 block">Orta Bal</span>
                      <strong className="text-base font-black text-sky-800">{liveOverallMetrics.avgScore}</strong>
                    </div>
                    <div className="bg-gradient-to-br from-indigo-600 to-sky-700 text-white rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-indigo-100 block">Ümumi Faiz</span>
                      <strong className="text-base font-black">{liveOverallMetrics.overallPercentage}%</strong>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-sky-100 shadow-xs">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-slate-900 text-white font-bold uppercase text-[10px] tracking-wider">
                      <tr>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center border-r border-slate-700">№</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-left border-r border-slate-700">Adı</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-left border-r border-slate-700">Soyadı</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-left border-r border-slate-700">Ata adı</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-center border-r border-slate-700">UTİS kodu</th>
                        <th colSpan={3} className="py-1 px-2 text-center bg-cyan-800 border-r border-slate-700">
                          Azərbaycan dili
                        </th>
                        <th colSpan={3} className="py-1 px-2 text-center bg-emerald-800 border-r border-slate-700">
                          Riyaziyyat
                        </th>
                        <th colSpan={3} className="py-1 px-2 text-center bg-purple-800 border-r border-slate-700">
                          Xarici dil
                        </th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center text-amber-300 border-r border-slate-700">Ümumi Bal</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center text-sky-300 border-r border-slate-700">Ümumi Faiz</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center border-r border-slate-700">Status</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center">Əməliyyat</th>
                      </tr>
                      <tr className="bg-slate-800 text-[9.5px]">
                        <th className="py-1 px-1.5 text-center text-cyan-200">Düz</th>
                        <th className="py-1 px-1.5 text-center text-rose-200">Səhv</th>
                        <th className="py-1 px-1.5 text-center text-white border-r border-slate-700">Bal</th>
                        <th className="py-1 px-1.5 text-center text-emerald-200">Düz</th>
                        <th className="py-1 px-1.5 text-center text-rose-200">Səhv</th>
                        <th className="py-1 px-1.5 text-center text-white border-r border-slate-700">Bal</th>
                        <th className="py-1 px-1.5 text-center text-purple-200">Düz</th>
                        <th className="py-1 px-1.5 text-center text-rose-200">Səhv</th>
                        <th className="py-1 px-1.5 text-center text-white border-r border-slate-700">Bal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100/70">
                      {liveResults.map((r, idx) => {
                        const isFound = r.status === 'found';
                        const isNotFound = r.status === 'not_found';
                        const names = extractStudentNameParts(r);
                        const metrics = extractResultMetrics(r);
                        const { anaDili, riyaz, xarici } = parseSubjectsBreakdown(r);
                        const renderSub = (sub?: SubjectScoreItem) => (
                          <>
                            <td className="py-1 px-1.5 text-center font-mono font-bold text-emerald-700 whitespace-nowrap">{isFound && sub?.correct !== null && sub?.correct !== undefined ? sub.correct : '—'}</td>
                            <td className="py-1 px-1.5 text-center font-mono font-bold text-rose-600 whitespace-nowrap">{isFound && sub?.wrong !== null && sub?.wrong !== undefined ? sub.wrong : '—'}</td>
                            <td className="py-1 px-1.5 text-center font-mono font-black text-slate-900 border-r border-slate-100 whitespace-nowrap">{isFound && sub?.score !== null && sub?.score !== undefined ? sub.score : '—'}</td>
                          </>
                        );

                        return (
                          <tr key={r.student_id + '-' + idx} className="hover:bg-sky-50/80 transition-colors even:bg-sky-50/20">
                            <td className="py-1 px-1.5 font-mono font-bold text-slate-400 text-center border-r border-slate-100 whitespace-nowrap">{idx + 1}</td>
                            <td className="py-1 px-2 font-bold text-slate-900 whitespace-nowrap">{names.first}</td>
                            <td className="py-1 px-2 font-bold text-slate-900 whitespace-nowrap">{names.last}</td>
                            <td className="py-1 px-2 text-slate-700 whitespace-nowrap">{names.father}</td>
                            <td className="py-1 px-2 font-mono font-bold text-sky-800 text-center border-r border-slate-100 whitespace-nowrap">{r.utis_code}</td>
                            {renderSub(anaDili)}
                            {renderSub(riyaz)}
                            {renderSub(xarici)}
                            <td className="py-1 px-1.5 text-center font-mono font-black text-emerald-800 whitespace-nowrap">
                              {isFound && r.score !== null ? r.score : '—'}
                            </td>
                            <td className="py-1 px-1.5 text-center font-mono font-bold text-sky-800 border-r border-slate-100 whitespace-nowrap">
                              {isFound && metrics.percentage !== null ? `${metrics.percentage}%` : '—'}
                            </td>
                            <td className="py-1 px-1.5 text-center whitespace-nowrap">
                              {isFound ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">Tapıldı</span>
                              ) : isNotFound ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[10px]">Tapılmadı</span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[10px]">Xəta</span>
                              )}
                            </td>
                            <td className="py-1 px-1.5 text-center whitespace-nowrap">
                              {isFound ? (
                                <button
                                  type="button"
                                  onClick={() => handleSyncLiveResultsToRegionalStats(r.student_id)}
                                  disabled={syncingToRanking}
                                  className="px-2 py-0.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                                  title="Bu şagirdin nəticəsini Regional Reytinqə göndər"
                                >
                                  <Send className="w-2.5 h-2.5 text-orange-600" />
                                  <span>Reytinqə</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleRetrySingle(r)}
                                  className="px-2 py-0.5 text-sky-700 hover:text-white hover:bg-sky-700 rounded text-[10px] font-bold border border-sky-200 cursor-pointer"
                                >
                                  Yenidən
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* ============================================================== */}
        {/* TAB: EXCEL İLƏ 9-CU SİNİF MONİTORİNQ NƏTİCƏLƏRİNİN İDXALI      */}
        {/* ============================================================== */}
        {activeSubTab === 'excel' && (
          <div className="flex flex-col gap-5 animate-in fade-in duration-150">

            {/* Başlıq və Məlumat Paneli */}
            <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg relative overflow-hidden">
              <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex flex-col gap-2 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black uppercase tracking-wider border border-emerald-500/30">
                      Rəsmi Nazirlik İnteqrasiyası
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-semibold">
                      Excel ilə Nəticələrin Daxil Edilməsi (9-cu və 11-ci Siniflər)
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                    Monitorinq Nəticələrinin Excel ilə Emalı və Məktəb Reytinqinə İnteqrasiyası
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Nazirlik tərəfindən göndərilən <code className="text-emerald-300 bg-emerald-950/60 px-1.5 py-0.5 rounded font-mono">.xlsx</code> və ya <code className="text-emerald-300 bg-emerald-950/60 px-1.5 py-0.5 rounded font-mono">.xls</code> faylını yükləyin. Şagirdlərin sinfi (9-cu sinif və 11-ci sinif) faylın daxilindən avtomatik müəyyən olunur, məktəblər ayrılır və göstəricilər EDUNEX reytinq sisteminə inteqrasiya olunur.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadSampleTemplate}
                    className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 border border-white/15 cursor-pointer shadow-xs"
                    title="Nazirliyin standart monitorinq cədvəlinin (9-cu və 11-ci siniflər) nümunəsini yükləyin"
                  >
                    <Download className="w-4 h-4 text-emerald-300" />
                    <span>Nümunə Şablon (.xlsx)</span>
                  </button>

                  {excelFile && (
                    <button
                      type="button"
                      onClick={handleResetExcel}
                      className="px-4 py-2.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 active:scale-95 text-rose-200 text-xs font-bold transition-all flex items-center justify-center gap-2 border border-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-rose-300" />
                      <span>Faylı Təmizlə</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Rayon və Məktəb Seçimi (Excel-də məktəb/rayon sütunu olmadıqda şagirdlər bu məktəbə yazılır) */}
            <div className="bg-white border border-sky-200 rounded-3xl p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-black text-sky-900 uppercase mb-1">
                  1. Rayon seçimi (məktəbə aid etmək üçün):
                </label>
                <select
                  value={excelSelectedDistrict}
                  onChange={(e) => {
                    const dist = e.target.value;
                    setExcelSelectedDistrict(dist);
                    setExcelSelectedSchool('');
                    if (excelFileBuffer && excelFile) {
                      setExcelParseResult(
                        parseMinistryExcelBuffer(excelFileBuffer, excelFile.name, {
                          defaultDistrict: dist || undefined,
                          defaultSchool: undefined,
                        })
                      );
                    }
                  }}
                  className="w-full px-3 py-2 bg-white border border-sky-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                >
                  <option value="">— Avtomatik (Excel / fayl adından) —</option>
                  {availableDistricts.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black text-sky-900 uppercase mb-1">
                  2. Məktəb seçimi (Excel-də məktəb sütunu yoxdursa):
                </label>
                <select
                  value={excelSelectedSchool}
                  onChange={(e) => {
                    const sch = e.target.value;
                    setExcelSelectedSchool(sch);
                    if (excelFileBuffer && excelFile) {
                      setExcelParseResult(
                        parseMinistryExcelBuffer(excelFileBuffer, excelFile.name, {
                          defaultDistrict: excelSelectedDistrict || undefined,
                          defaultSchool: sch || undefined,
                        })
                      );
                    }
                  }}
                  className="w-full px-3 py-2 bg-white border border-sky-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                >
                  <option value="">— Avtomatik (Excel / fayl adından) —</option>
                  {allSchoolsList
                    .filter((s) => !excelSelectedDistrict || s.district === excelSelectedDistrict)
                    .map((s) => (
                      <option key={s.id || s.name} value={s.name}>{s.name}</option>
                    ))}
                </select>
              </div>
            </div>

            {/* Uğur Bildirişi (İdxal bitdikdə) */}
            {excelImportSuccess && (
              <div className="bg-emerald-50 border-2 border-emerald-500 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in slide-in-from-top-2">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-black text-emerald-950">
                      Nəticələr Məktəb Reytinqinə Uğurla Əlavə Edildi!
                    </h3>
                    <p className="text-xs text-emerald-800">
                      {excelImportSuccess.message}
                    </p>
                    <div className="flex items-center gap-3 text-xs font-bold text-emerald-900 mt-1">
                      <span>• Cəmi nəticə: <strong>{excelImportSuccess.count}</strong></span>
                      <span>• Yeni əlavə: <strong>{excelImportSuccess.importedCount}</strong></span>
                      <span>• Yenilənən: <strong>{excelImportSuccess.updatedCount}</strong></span>
                      <span>• Əhatə olunan məktəb: <strong>{excelImportSuccess.schoolsCount}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('regional_stats')}
                      className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Trophy className="w-4 h-4" />
                      <span>Məktəb Reytinqinə Keç</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('history');
                      loadHistoryResults();
                    }}
                    className="px-4 py-2.5 bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                  >
                    Nəticələr Tarixçəsi
                  </button>
                </div>
              </div>
            )}

            {/* Fayl Yükləmə və Parametr Paneli */}
            <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm sm:text-base font-black text-slate-900">
                    1. Excel Faylının Seçilməsi və Monitorinq Parametrləri
                  </h3>
                </div>
                <span className="text-xs text-slate-500 font-medium">Formatlar: .xlsx, .xls</span>
              </div>

              {/* Parametrlər: İmtahan Başlığı, Mərhələ və Sinif */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sınaq / Monitorinq Adı
                  </label>
                  <input
                    type="text"
                    value={excelExamTitle}
                    onChange={(e) => setExcelExamTitle(e.target.value)}
                    placeholder="Məs: Nazirlik Monitorinqi (I Mərhələ)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Monitorinq Mərhələsi
                  </label>
                  <select
                    value={excelMonitoringPeriod}
                    onChange={(e) => setExcelMonitoringPeriod(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  >
                    <option value="I Monitorinq">I Monitorinq (Giriş/Noyabr)</option>
                    <option value="II Monitorinq">II Monitorinq (Yarımillik/Yanvar)</option>
                    <option value="III Monitorinq">III Monitorinq (Yekun/Aprel-May)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Standart Sinif (Faylda sinif qeyd olunmadıqda)
                  </label>
                  <select
                    value={excelGrade}
                    onChange={(e) => setExcelGrade(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  >
                    <option value="IX sinif">IX sinif (9-cu sinif)</option>
                    <option value="XI sinif">XI sinif (11-ci sinif)</option>
                    <option value="IV sinif">IV sinif (4-cü sinif)</option>
                    <option value="VI sinif">VI sinif (6-cı sinif)</option>
                  </select>
                  <p className="text-[10.5px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Sinif fayl daxilindəki məlumatlardan avtomatik (9-cu və ya 11-ci sinif) müəyyən edilir.</span>
                  </p>
                </div>
              </div>

              {/* Fayl Seçim Sahəsi (Drag and Drop) */}
              <input
                type="file"
                ref={excelFileInputRef}
                accept=".xlsx, .xls"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleExcelFileSelect(f);
                }}
              />

              {!excelFile ? (
                <div
                  onClick={() => excelFileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleExcelFileSelect(f);
                  }}
                  className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50/70 rounded-3xl p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3 group"
                >
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div className="flex flex-col gap-1 max-w-md">
                    <p className="text-sm font-black text-slate-800">
                      Nazirliyin göndərdiyi Excel faylını seçin və ya buraya sürükləyin
                    </p>
                    <p className="text-xs text-slate-500">
                      .xlsx və ya .xls formatları tam dəstəklənir. Sütun başlıqları avtomatik müəyyən edilir.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="mt-1 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-xl text-xs font-bold shadow-xs group-hover:shadow-md transition-all pointer-events-none"
                  >
                    Faylı Kompüterdən Seç
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-emerald-950">{excelFile.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          {(excelFile.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        {parsingExcel ? 'Excel faylı təhlil edilir...' : 'Fayl uğurla oxundu və məlumat strukturu təyin edildi'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => excelFileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      Faylı Dəyiş
                    </button>
                    <button
                      type="button"
                      onClick={handleResetExcel}
                      className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Önbaxış, Məktəblər Üzrə Qruplaşma və Reytinq Hesabatı */}
            {excelParseResult && (
              <div className="flex flex-col gap-5 animate-in fade-in duration-200">

                {/* Xülasə Göstəriciləri (Validation & Overview) */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Aşkar Edilən Məktəb</span>
                    <strong className="text-2xl font-black text-emerald-700">{excelParseResult.schools_count}</strong>
                    <span className="text-[10px] text-slate-400">Müstəqil qruplaşdırıldı</span>
                  </div>

                  <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Ümumi Şagird</span>
                    <strong className="text-2xl font-black text-sky-950">{excelParseResult.all_students.length}</strong>
                    <span className="text-[10px] text-slate-400">Oxunmuş sətirlər</span>
                  </div>

                  <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">İştirak Edənlər</span>
                    <strong className="text-2xl font-black text-blue-700">{excelParseResult.valid_records_count}</strong>
                    <span className="text-[10px] text-slate-400">Bal qeydə alınıb</span>
                  </div>

                  <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tanınan Fənlər</span>
                    <strong className="text-sm font-black text-indigo-700 truncate">
                      {excelParseResult.detected_subjects.join(', ') || 'Ümumi Bal'}
                    </strong>
                    <span className="text-[10px] text-slate-400">{excelParseResult.detected_subjects.length} fənn aşkarlandı</span>
                  </div>

                  <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Uyğunsuzluqlar</span>
                    <strong className={`text-2xl font-black ${excelParseResult.all_students.filter(s => s.has_warning).length > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                      {excelParseResult.all_students.filter(s => s.has_warning).length}
                    </strong>
                    <span className="text-[10px] text-slate-400">Boş bal və ya çatışmayan UTİS</span>
                  </div>
                </div>

                {/* Xəbərdarlıq Qutusu (əgər varsa) */}
                {excelParseResult.warnings.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold block mb-1">Məlumat strukturu üzrə qeydlər:</strong>
                      <ul className="list-disc list-inside space-y-0.5 text-amber-800">
                        {excelParseResult.warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Məktəblər Üzrə Qruplaşdırılmış Reytinq Cədvəli */}
                <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-amber-500" />
                      <div>
                        <h3 className="text-base font-black text-slate-900">
                          2. Məktəblər Üzrə Ayrılmış Göstəricilər və İlkin Reytinq
                        </h3>
                        <p className="text-xs text-slate-500">
                          Məktəblər monitorinqdə topladıqları orta bala görə ardıcıl sıralanmışdır (Maksimum 300 bal)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={excelSchoolSearch}
                          onChange={(e) => setExcelSchoolSearch(e.target.value)}
                          placeholder="Məktəb və ya rayon axtar..."
                          className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs w-48 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowOnlyWarnings(!showOnlyWarnings)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          showOnlyWarnings
                            ? 'bg-amber-100 border-amber-300 text-amber-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Yalnız Xəbərdarlıqlı
                      </button>
                    </div>
                  </div>

                  {/* Cədvəl */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-100">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/80 text-slate-600 font-black text-[11px] border-b border-slate-200/80">
                        <tr>
                          <th className="py-3 px-3 w-12 text-center">#</th>
                          <th className="py-3 px-3">Məktəbin Adı və Rayon</th>
                          <th className="py-3 px-3 text-center">Şagird Sayı</th>
                          <th className="py-3 px-3 text-center">Orta Bal (300)</th>
                          <th className="py-3 px-3 text-center">Azərbaycan Dili</th>
                          <th className="py-3 px-3 text-center">Riyaziyyat</th>
                          <th className="py-3 px-3 text-center">Xarici Dil</th>
                          <th className="py-3 px-3 text-center">Maks. Bal</th>
                          <th className="py-3 px-3 text-center">Keyfiyyət (≥50%)</th>
                          <th className="py-3 px-3 text-center">Şagirdlər</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredExcelSchools.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="text-center py-8 text-slate-400">
                              Axtarışa uyğun məktəb tapılmadı
                            </td>
                          </tr>
                        ) : (
                          filteredExcelSchools.map((sch, idx) => {
                            const isExpanded = expandedSchoolName === sch.official_school_name;
                            const azAvg = sch.subject_averages['Azərbaycan dili']?.avg_score;
                            const riyazAvg = sch.subject_averages['Riyaziyyat']?.avg_score;
                            const xariciAvg = sch.subject_averages['Xarici dil']?.avg_score;

                            return (
                              <React.Fragment key={idx}>
                                <tr className="hover:bg-sky-50/40 transition-colors">
                                  <td className="py-3 px-3 text-center font-black text-slate-500">
                                    {idx + 1}
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="flex flex-col">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-bold text-slate-900 text-xs">{sch.official_school_name}</span>
                                        {sch.is_official_matched && (
                                          <span className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-black">
                                            Rəsmi Reyestr
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[11px] text-slate-400 font-medium">{sch.district}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 text-center">
                                    <span className="font-bold text-slate-800">{sch.participated_students}</span>
                                    <span className="text-slate-400 text-[10.5px]"> / {sch.total_students}</span>
                                  </td>
                                  <td className="py-3 px-3 text-center">
                                    <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-black text-xs border border-emerald-200">
                                      {sch.avg_score} bal
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-center font-bold text-slate-700">
                                    {typeof azAvg === 'number' ? `${azAvg} b` : '-'}
                                  </td>
                                  <td className="py-3 px-3 text-center font-bold text-slate-700">
                                    {typeof riyazAvg === 'number' ? `${riyazAvg} b` : '-'}
                                  </td>
                                  <td className="py-3 px-3 text-center font-bold text-slate-700">
                                    {typeof xariciAvg === 'number' ? `${xariciAvg} b` : '-'}
                                  </td>
                                  <td className="py-3 px-3 text-center font-bold text-blue-700">
                                    {sch.max_score}
                                  </td>
                                  <td className="py-3 px-3 text-center">
                                    <span className="font-bold text-slate-800">{sch.quality_rate}%</span>
                                  </td>
                                  <td className="py-3 px-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedSchoolName(isExpanded ? null : sch.official_school_name)}
                                      className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-800 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1 mx-auto"
                                    >
                                      <span>{sch.students.length} şagird</span>
                                      <ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                    </button>
                                  </td>
                                </tr>

                                {/* Açılan Şagird Siyahısı (Accordion) */}
                                {isExpanded && (
                                  <tr className="bg-sky-50/20">
                                    <td colSpan={10} className="p-4 border-t border-b border-sky-100">
                                      <div className="bg-white rounded-2xl border border-sky-100 p-4 flex flex-col gap-3 shadow-xs">
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                          <h4 className="text-xs font-black text-slate-800">
                                            {sch.official_school_name} — Şagird Nəticələri ({sch.students.length} nəfər)
                                          </h4>
                                          <span className="text-[11px] text-slate-500 font-medium">
                                            Orta Bal: <strong>{sch.avg_score}</strong> | Maksimum: <strong>{sch.max_score}</strong>
                                          </span>
                                        </div>

                                        <div className="overflow-x-auto max-h-64 overflow-y-auto">
                                          <table className="w-full text-left text-xs">
                                            <thead className="text-[10.5px] font-bold text-slate-500 bg-slate-50 sticky top-0">
                                              <tr>
                                                <th className="py-1.5 px-2">№</th>
                                                <th className="py-1.5 px-2">UTİS Kodu</th>
                                                <th className="py-1.5 px-2">Şagirdin S.A.A.</th>
                                                <th className="py-1.5 px-2 text-center">Az. Dili</th>
                                                <th className="py-1.5 px-2 text-center">Riyaziyyat</th>
                                                <th className="py-1.5 px-2 text-center">Xarici Dil</th>
                                                <th className="py-1.5 px-2 text-center">Ümumi Bal</th>
                                                <th className="py-1.5 px-2">Qeyd / Xəbərdarlıq</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                              {sch.students.map((st, sIdx) => {
                                                const sAz = st.subjects.find(s => s.subject === 'Azərbaycan dili')?.score ?? '-';
                                                const sRiy = st.subjects.find(s => s.subject === 'Riyaziyyat')?.score ?? '-';
                                                const sXar = st.subjects.find(s => s.subject === 'Xarici dil')?.score ?? '-';

                                                return (
                                                  <tr key={sIdx} className="hover:bg-slate-50/60">
                                                    <td className="py-1.5 px-2 text-slate-400">{sIdx + 1}</td>
                                                    <td className="py-1.5 px-2 font-mono font-bold text-slate-700">{st.utis_code || '-'}</td>
                                                    <td className="py-1.5 px-2 font-bold text-slate-900">{st.full_name}</td>
                                                    <td className="py-1.5 px-2 text-center">{sAz}</td>
                                                    <td className="py-1.5 px-2 text-center">{sRiy}</td>
                                                    <td className="py-1.5 px-2 text-center">{sXar}</td>
                                                    <td className="py-1.5 px-2 text-center font-black text-emerald-700">
                                                      {st.score !== null ? `${st.score} bal` : <span className="text-slate-400">i/e</span>}
                                                    </td>
                                                    <td className="py-1.5 px-2 text-[10.5px]">
                                                      {st.has_warning ? (
                                                        <span className="text-amber-700 font-medium flex items-center gap-1">
                                                          <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                                                          {st.warning_message}
                                                        </span>
                                                      ) : (
                                                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                                          <Check className="w-3 h-3 shrink-0" />
                                                          <span>Düzgün</span>
                                                        </span>
                                                      )}
                                                    </td>
                                                  </tr>
                                                );
                                              })}
                                            </tbody>
                                          </table>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Təsdiqləmə və Reytinqə Daxil Etmə Paneli */}
                <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-2 border-emerald-300 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black shrink-0 shadow-sm">
                      <Award className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h4 className="text-base font-black text-slate-900">
                        Məlumatları Təsdiqləyin və Məktəb Reytinqinə Əlavə Edin
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                        Aşkar edilmiş <strong>{excelParseResult.schools_count} məktəb</strong> və <strong>{excelParseResult.valid_records_count} şagirdin</strong> nəticəsi EDUNEX Məktəb Reytinqi və Regional Statistika sisteminə ötürüləcək. Eyni şagird və imtahan üzrə əvvəlki nəticə varsa, avtomatik yenilənəcək (təkrar məlumat yaradılmayacaq).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      disabled={importingExcel}
                      onClick={handleConfirmExcelImport}
                      className="px-6 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 active:scale-95 disabled:opacity-50 text-white rounded-2xl font-black text-xs sm:text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {importingExcel ? (
                        <>
                          <RotateCw className="w-4 h-4 animate-spin" />
                          <span>Reytinqə Yazılır...</span>
                        </>
                      ) : (
                        <>
                          <CheckCheck className="w-4 h-4" />
                          <span>Nəticələri Təsdiqlə və Reytinqə Daxil Et</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: NƏTİCƏLƏR TARİXÇƏSİ VƏ STATİSTİK TƏHLİL                 */}
        {/* ============================================================== */}
        {activeSubTab === 'history' && (
          <div className="flex flex-col gap-5 animate-in fade-in duration-150">

            {/* Statistika Kartları */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">İştirakçı Sayı</span>
                <strong className="text-2xl font-black text-sky-950">{historyStats.participated_count || historyOverallMetrics.participantCount || 0}</strong>
                <span className="text-[10px] text-slate-400">Cəmi qeyd: {historyStats.total || 0}</span>
              </div>

              <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Ümumi Düzgün</span>
                <strong className="text-2xl font-black text-emerald-600">{historyOverallMetrics.totalCorrect}</strong>
                <span className="text-[10px] text-slate-400">Cəmi düzgün cavab</span>
              </div>

              <div className="bg-white border border-rose-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Ümumi Səhv</span>
                <strong className="text-2xl font-black text-rose-600">{historyOverallMetrics.totalWrong}</strong>
                <span className="text-[10px] text-slate-400">Cəmi səhv cavab</span>
              </div>

              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                <span className="text-[11px] font-bold text-sky-700 uppercase tracking-wider">Ümumi Orta Bal</span>
                <strong className="text-2xl font-black text-sky-700">{historyStats.avg_score || historyOverallMetrics.avgScore || 0}</strong>
                <span className="text-[10px] text-slate-400">Ən yüksək: {historyStats.max_score || 0}</span>
              </div>

              <div className="bg-gradient-to-br from-indigo-600 to-sky-700 text-white rounded-2xl p-4 shadow-sm flex flex-col gap-1">
                <span className="text-[11px] font-bold text-indigo-100 uppercase tracking-wider">Ümumi Nəticə Faizi</span>
                <strong className="text-2xl font-black">{historyOverallMetrics.overallPercentage}%</strong>
                <span className="text-[10px] text-indigo-100/90">
                  {historyOverallMetrics.totalPossible > 0
                    ? `${historyOverallMetrics.totalCorrect} / ${historyOverallMetrics.totalPossible} mümkün`
                    : 'İştirakçılar üzrə'}
                </span>
              </div>

              <div className="bg-white border border-amber-100 rounded-2xl p-4 shadow-xs flex flex-col gap-1">
                <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">İştirak Etməyən</span>
                <strong className="text-2xl font-black text-amber-600">{historyStats.not_found_count || 0}</strong>
                <span className="text-[10px] text-slate-400">Nəticə tapılmadı</span>
              </div>
            </div>

            {/* Tarixçə Cədvəli və Filtirlər */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-orange-500" />
                  <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    Sınaq İmtahanları Tarixçəsi
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-sky-50 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                    {historyResults.length} nəticə
                  </span>
                  {selectedHistoryIds.size > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800 animate-pulse">
                      {selectedHistoryIds.size} şagird seçilib
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Seçilmişləri Sil Düyməsi */}
                  {selectedHistoryIds.size > 0 && (
                    <button
                      type="button"
                      onClick={handleBulkDeleteSelectedHistory}
                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer animate-in fade-in"
                      title="Seçilmiş şagirdlərin sınaq nəticələrini bazadan sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Seçilənləri Sil ({selectedHistoryIds.size})</span>
                    </button>
                  )}

                  {/* Hamısını Sil / Siyahını Təmizlə Düyməsi */}
                  {historyResults.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDeleteAllFilteredHistory}
                      className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Hazırda göstərilən bütün sınaq nəticələrini sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {historyGradeFilter !== 'all'
                          ? `${historyGradeFilter} Nəticələrini Sil (${historyResults.length})`
                          : `Hamısını Sil (${historyResults.length})`}
                      </span>
                    </button>
                  )}

                  {/* Regional Reytinqə Göndər Düyməsi */}
                  <button
                    type="button"
                    onClick={() => handleSyncToRegionalStats()}
                    disabled={syncingToRanking || historyResults.filter(r => r.status === 'found').length === 0}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                    title="Nəticələri Regional Statistika və Akademik Reytinq bölməsinə göndər"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {syncingToRanking
                        ? 'Göndərilir...'
                        : selectedHistoryIds.size > 0
                          ? `Seçilmişləri Reytinqə Göndər (${selectedHistoryIds.size})`
                          : `Regional Reytinqə Göndər (${historyResults.filter(r => r.status === 'found').length})`}
                    </span>
                  </button>

                  {/* Regional Reytinqdə Bax Düyməsi */}
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('regional_stats')}
                      className="px-3.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      title="Regional Statistika və Akademik Reytinq səhifəsini aç"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      <span>Regional Reytinqdə Bax →</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => exportMinistryExamResultsToExcel(historyResults, 'Sinaq_Tarixce', historyGradeFilter)}
                    disabled={historyResults.length === 0}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel-ə İxrac (.xlsx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loadHistoryResults()}
                    className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    title="Yenilə"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Uğur Bildirişi */}
              {syncSuccessMsg && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs rounded-2xl flex items-center justify-between gap-2 font-semibold shadow-xs animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{syncSuccessMsg}</span>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('regional_stats')}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1 shadow-xs transition-colors"
                    >
                      <span>Reytinqi Aç →</span>
                    </button>
                  )}
                </div>
              )}

              {/* Avtomatik İnteqrasiya & Canlı Məlumat Paneli */}
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    <strong>Avtomatik Reytinq İnteqrasiyası:</strong> Sınaq İmtahanları Tarixçəsindəki nəticələr avtomatik olaraq «Regional Statistika və Akademik Reytinq» sisteminə göndərilir. İstədiyiniz vaxt <strong>«Regional Reytinqə Göndər»</strong> düyməsi ilə yeniləyə və ya reytinqdə nəzərdən keçirə bilərsiniz.
                  </span>
                </div>
              </div>

              {/* Filtirlər: İmtahan, Sinif və Canlı Axtarış */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">İmtahana görə filtr:</label>
                  <select
                    value={historyExamFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHistoryExamFilter(val);
                      setHistoryPage(1);
                      loadHistoryResults(val, undefined, 1);
                    }}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs focus:outline-none"
                  >
                    <option value="all">Bütün Sınaq İmtahanları</option>
                    {availableExams.map(ex => (
                      <option key={ex.id} value={ex.id}>№{ex.id} • {ex.title}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">Sinifə görə filtr:</label>
                  <select
                    value={historyGradeFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHistoryGradeFilter(val);
                      setHistoryPage(1);
                      loadHistoryResults(undefined, val, 1);
                    }}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs focus:outline-none"
                  >
                    <option value="all">Bütün Siniflər (I - XI)</option>
                    {ALL_MINISTRY_GRADES.map(gr => (
                      <option key={gr} value={gr}>{gr}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">Sürətli axtarış (Şagird, UTİS, Məktəb):</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={historySearchQuery}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHistorySearchQuery(val);
                        setHistoryPage(1);
                        loadHistoryResults(undefined, undefined, 1, val);
                      }}
                      placeholder="Şagirdin adı, UTİS və ya məktəb..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-sky-500"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
                  </div>
                </div>
              </div>

              {historyResults.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
                  <History className="w-8 h-8 opacity-30 text-sky-600" />
                  <span>Bazaya yazılmış heç bir nəticə tapılmadı.</span>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-slate-900 dark:bg-slate-950 text-white font-bold uppercase text-[10px] tracking-wider border-b border-slate-800">
                      <tr>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center w-7 border-r border-slate-700">
                          <input
                            type="checkbox"
                            checked={
                              selectedHistoryIds.size > 0 &&
                              selectedHistoryIds.size === historyResults.length
                            }
                            onChange={handleToggleSelectAllHistory}
                            className="w-3.5 h-3.5 rounded text-orange-500 focus:ring-orange-400 cursor-pointer accent-orange-500"
                            title="Hamısını seç / seçimi ləğv et"
                          />
                        </th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center font-bold border-r border-slate-700">№</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-left border-r border-slate-700">Adı</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-left border-r border-slate-700">Soyadı</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-left border-r border-slate-700">Ata adı</th>
                        <th rowSpan={2} className="py-1.5 px-2 text-center border-r border-slate-700">UTİS kodu</th>
                        <th colSpan={3} className="py-1 px-2 text-center bg-cyan-800 border-r border-slate-700">
                          Azərbaycan dili
                        </th>
                        <th colSpan={3} className="py-1 px-2 text-center bg-emerald-800 border-r border-slate-700">
                          Riyaziyyat
                        </th>
                        <th colSpan={3} className="py-1 px-2 text-center bg-purple-800 border-r border-slate-700">
                          Xarici dil
                        </th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center text-amber-300 font-black border-r border-slate-700">Ümumi Bal</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center text-sky-300 font-bold border-r border-slate-700">Ümumi Faiz</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center border-r border-slate-700">Status</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center border-r border-slate-700">Reytinq</th>
                        <th rowSpan={2} className="py-1.5 px-1.5 text-center">Əməliyyatlar</th>
                      </tr>
                      <tr className="bg-slate-800 text-[9.5px]">
                        <th className="py-1 px-1.5 text-center text-cyan-200">Düz</th>
                        <th className="py-1 px-1.5 text-center text-rose-200">Səhv</th>
                        <th className="py-1 px-1.5 text-center text-white border-r border-slate-700">Bal</th>
                        <th className="py-1 px-1.5 text-center text-emerald-200">Düz</th>
                        <th className="py-1 px-1.5 text-center text-rose-200">Səhv</th>
                        <th className="py-1 px-1.5 text-center text-white border-r border-slate-700">Bal</th>
                        <th className="py-1 px-1.5 text-center text-purple-200">Düz</th>
                        <th className="py-1 px-1.5 text-center text-rose-200">Səhv</th>
                        <th className="py-1 px-1.5 text-center text-white border-r border-slate-700">Bal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                      {historyResults.map((r, idx) => {
                        const isFound = r.status === 'found';
                        const isSelected = selectedHistoryIds.has(r.id);
                        const names = extractStudentNameParts(r);
                        const metrics = extractResultMetrics(r);
                        const { anaDili, riyaz, xarici } = parseSubjectsBreakdown(r);
                        const renderSub = (sub?: SubjectScoreItem) => (
                          <>
                            <td className="py-1 px-1.5 text-center font-mono font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">{isFound && sub?.correct !== null && sub?.correct !== undefined ? sub.correct : '—'}</td>
                            <td className="py-1 px-1.5 text-center font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">{isFound && sub?.wrong !== null && sub?.wrong !== undefined ? sub.wrong : '—'}</td>
                            <td className="py-1 px-1.5 text-center font-mono font-black text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">{isFound && sub?.score !== null && sub?.score !== undefined ? sub.score : '—'}</td>
                          </>
                        );

                        return (
                          <tr
                            key={r.id || idx}
                            className={`transition-colors ${
                              isSelected
                                ? 'bg-orange-50/70 dark:bg-orange-950/20'
                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/60 even:bg-slate-50/30 dark:even:bg-slate-900/40'
                            }`}
                          >
                            <td className="py-1 px-1.5 text-center border-r border-slate-100 dark:border-slate-800">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelectHistoryRow(r.id)}
                                disabled={!isFound}
                                className="w-3.5 h-3.5 rounded text-orange-500 focus:ring-orange-400 cursor-pointer accent-orange-500 disabled:opacity-30"
                              />
                            </td>
                            <td className="py-1 px-1.5 font-mono font-bold text-slate-400 text-center border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">{idx + 1}</td>
                            <td className="py-1 px-2 font-bold text-slate-900 dark:text-white whitespace-nowrap">{names.first}</td>
                            <td className="py-1 px-2 font-bold text-slate-900 dark:text-white whitespace-nowrap">{names.last}</td>
                            <td className="py-1 px-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">{names.father}</td>
                            <td className="py-1 px-2 font-mono font-bold text-sky-800 dark:text-sky-300 text-center border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">
                              {r.utis_code}
                            </td>
                            {renderSub(anaDili)}
                            {renderSub(riyaz)}
                            {renderSub(xarici)}
                            <td className="py-1 px-1.5 text-center font-mono font-black text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                              {isFound && r.score !== null ? r.score : '—'}
                            </td>
                            <td className="py-1 px-1.5 text-center font-mono font-bold text-sky-800 dark:text-sky-200 border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">
                              {isFound && metrics.percentage !== null ? `${metrics.percentage}%` : '—'}
                            </td>
                            <td className="py-1.5 px-1.5 text-center whitespace-nowrap">
                              {isFound ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[10px]">
                                  Tapıldı
                                </span>
                              ) : r.status === 'not_found' ? (
                                <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold text-[10px]">
                                  Tapılmadı
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold text-[10px]">
                                  Xəta
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-1.5 text-center whitespace-nowrap">
                              {isFound && r.score !== null ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[9.5px] inline-flex items-center gap-1">
                                  <Trophy className="w-3 h-3 text-amber-500" />
                                  <span>Reytinqdədir</span>
                                </span>
                              ) : (
                                <span className="text-slate-400 text-[10px]">—</span>
                              )}
                            </td>
                            <td className="py-1.5 px-1.5 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                {isFound && (
                                  <button
                                    type="button"
                                    onClick={() => handleSyncToRegionalStats([r.id])}
                                    className="p-1 text-slate-400 hover:text-orange-500 dark:hover:text-orange-400 rounded transition-colors cursor-pointer"
                                    title="Bu şagirdin nəticəsini Regional Reytinqə göndər / yenilə"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteHistoryRecord(r.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                  title="Qeydi sil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Səhifələmə (Pagination) və Sürətli Keçid */}
                {historyTotalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-medium">
                      <span>
                        Göstərilir: <strong className="text-slate-800 dark:text-slate-200">{((historyPage - 1) * historyLimit) + 1} - {Math.min(historyPage * historyLimit, historyStats.total || 0)}</strong> / Cəmi: <strong className="text-slate-800 dark:text-slate-200">{historyStats.total || 0}</strong> nəticə
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={historyPage <= 1}
                        onClick={() => {
                          const p = Math.max(1, historyPage - 1);
                          setHistoryPage(p);
                          loadHistoryResults(undefined, undefined, p);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shadow-2xs"
                      >
                        « Əvvəlki
                      </button>

                      <span className="px-2 py-1 text-slate-600 dark:text-slate-400 font-bold text-[11px]">
                        Səhifə {historyPage} / {historyTotalPages}
                      </span>

                      <button
                        type="button"
                        disabled={historyPage >= historyTotalPages}
                        onClick={() => {
                          const p = Math.min(historyTotalPages, historyPage + 1);
                          setHistoryPage(p);
                          loadHistoryResults(undefined, undefined, p);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shadow-2xs"
                      >
                        Növbəti »
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: İMTAHAN SAYTININ TƏNZİMLƏNMƏSİ                          */}
        {/* ============================================================== */}
        {activeSubTab === 'settings' && (
          <div className="flex flex-col gap-5 max-w-3xl mx-auto w-full animate-in fade-in duration-150">
            <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <div className="flex items-center gap-2 pb-3 border-b border-sky-100">
                <Settings className="w-5 h-5 text-sky-700" />
                <div>
                  <h2 className="text-sm sm:text-base font-black text-sky-950">
                    İmtahan Saytının Tənzimlənməsi
                  </h2>
                  <p className="text-xs text-slate-500">
                    Naxçıvan Muxtar Respublikasının Təhsil Nazirliyinin sınaq portalının ünvanı
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Portal Linki (URL):</span>
                  <span className="text-[10px] text-slate-400 font-normal">İlkin parametr: https://nmr.edu.az/search-live-exam-result</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={settingsUrlInput}
                    onChange={(e) => setSettingsUrlInput(e.target.value)}
                    placeholder="https://nmr.edu.az/search-live-exam-result"
                    className="flex-1 px-3.5 py-2.5 bg-white border border-sky-200 rounded-xl text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testingConnection}
                    className="px-3.5 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingConnection ? 'animate-spin text-sky-600' : ''}`} />
                    <span>Qoşulmanı Yoxla</span>
                  </button>
                </div>
              </div>

              {/* Qoşulma Testinin Nəticəsi */}
              {connectionTestResult && (
                <div className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  connectionTestResult.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {connectionTestResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                  <span>{connectionTestResult.msg}</span>
                </div>
              )}

              {/* Təhlükəsizlik və Texniki İnteqrasiya Bildirişi */}
              <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 text-xs text-sky-950 flex items-start gap-2.5 leading-relaxed">
                <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="font-black text-[11px] uppercase tracking-wide text-sky-900">Texniki Təhlükəsizlik və İnteqrasiya Rejimi</span>
                  <span className="text-slate-600 font-medium">
                    ATROQ Education sistemi Naxçıvan Təhsil Nazirliyinin rəsmi sınaq axtarış sisteminə təhlükəsiz inteqrasiya edir. Hər bir şagirdin UTİS kodu əsasında sorğu idarə olunan fasilələrlə (rate-limiting) göndərilir, heç bir kənar təhlükəsizlik baryeri pozulmur və sayt müvəqqəti əlçatmaz olduqda belə toplanmış nəticələr bazada qorunur.
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  className="px-6 py-2.5 bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white font-black text-xs sm:text-sm rounded-xl shadow-md shadow-sky-600/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {savingSettings ? 'Yadda saxlanılır...' : 'Yadda Saxla'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        
      </div>
    </div>
  );
};
