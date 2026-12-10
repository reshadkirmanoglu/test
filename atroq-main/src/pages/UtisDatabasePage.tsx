// src/pages/UtisDatabasePage.tsx
// ATROQ Education – UTİS İnteqrasiyası və Ölkə üzrə Məktəb-Şagird Bazası (Azərbaycan Respublikası Vahid Reyestri)

import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { User } from '../types';
import { api } from '../lib/api';
import { exportMinistryExamResultsToExcel } from '../lib/export-utils';
import {
  Building2,
  Users2,
  GraduationCap,
  Award,
  Search,
  Filter,
  RefreshCw,
  Download,
  Upload,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  ExternalLink,
  ShieldCheck,
  Globe,
  Sliders,
  ChevronRight,
  TrendingUp,
  BarChart3,
  Check,
  X,
  FileSpreadsheet,
  Layers,
  ArrowRight,
  ShieldAlert,
  Info,
  Send,
  Trophy,
  Sparkles
} from 'lucide-react';

interface UtisDatabasePageProps {
  user: User;
  onNavigateTab?: (tab: string) => void;
}

export function formatSchoolUnifiedName(school: any): string {
  if (!school) return '';
  const district = (school.district || '').trim();
  const cleanSettlement = (school.settlement || '')
    .replace(/\b(kənd|kəndi|qəsəbə|qəsəbəsi|şəhəri)\b/gi, '')
    .trim();
  const settlement = cleanSettlement && cleanSettlement !== district.replace(/\s+(rayonu|şəhəri)/i, '').trim()
    ? `, ${cleanSettlement}`
    : '';
  const prefix = district ? `${district}${settlement}` : '';
  const schoolName = (school.name || '')
    .replace(/\b(kənd|kəndi|qəsəbə|qəsəbəsi)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  if (prefix) {
    if (schoolName.toLowerCase().startsWith(prefix.toLowerCase())) {
      return schoolName;
    }
    return `${prefix} – ${schoolName}`;
  }
  return schoolName;
}

export const UtisDatabasePage: React.FC<UtisDatabasePageProps> = ({ user, onNavigateTab }) => {
  const [syncingToRegionalStats, setSyncingToRegionalStats] = useState<boolean>(false);
  // Əsas Tablar (Məktəblər Bazası ayrıca xüsusi bölmə kimi əlavə olundu)
  const [activeMainTab, setActiveMainTab] = useState<'registry' | 'schools' | 'exams' | 'stats' | 'excel' | 'gateway'>('registry');

  // Məktəblər Bazası Filtrləri (Bütün Azərbaycan üzrə)
  const [schoolSearchQuery, setSchoolSearchQuery] = useState<string>('');
  const [schoolRegionFilter, setSchoolRegionFilter] = useState<string>('all');
  const [schoolDistrictFilter, setSchoolDistrictFilter] = useState<string>('all');
  const [schoolTypeFilter, setSchoolTypeFilter] = useState<string>('all');
  const schoolFileInputRef = useRef<HTMLInputElement>(null);

  // Rayon, Kənd və Məktəb bazası
  const [districts, setDistricts] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedRegistryStudentIds, setSelectedRegistryStudentIds] = useState<Set<string>>(new Set());

  // Reyestr Filtrləri
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedSettlement, setSelectedSettlement] = useState<string>('all');
  const [selectedSchool, setSelectedSchool] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Reyestr Statistikası
  const [totalStudentsCount, setTotalStudentsCount] = useState<number>(0);
  const [withUtisCount, setWithUtisCount] = useState<number>(0);
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);

  // Modal State-ləri
  const [showAddStudentModal, setShowAddStudentModal] = useState<boolean>(false);
  const [editingStudent, setEditingStudent] = useState<any | null>(null);
  const [showAddSchoolModal, setShowAddSchoolModal] = useState<boolean>(false);
  const [showAddDistrictModal, setShowAddDistrictModal] = useState<boolean>(false);
  const [showAddSettlementModal, setShowAddSettlementModal] = useState<boolean>(false);

  // Forma State-ləri
  const [studentForm, setStudentForm] = useState({
    first_name: '',
    last_name: '',
    father_name: '',
    fin_code: '',
    utis_code: '',
    grade_class: 'IX sinif',
    district: 'Babək rayonu',
    settlement: 'Cəhri',
    school_name: 'Q.Sadiqov adına Cəhri 2 nömrəli tam orta məktəb'
  });

  // UTİS-dən Şagirdləri Yükləmə Modal State-ləri
  const [showUtisImportModal, setShowUtisImportModal] = useState<boolean>(false);
  const [loadingUtisSchoolStudents, setLoadingUtisSchoolStudents] = useState<boolean>(false);
  const [isCommittingUtisStudents, setIsCommittingUtisStudents] = useState<boolean>(false);
  const [utisCandidateStudents, setUtisCandidateStudents] = useState<any[]>([]);
  const [selectedUtisCandidateCodes, setSelectedUtisCandidateCodes] = useState<Set<string>>(new Set());
  const [utisImportMetadata, setUtisImportMetadata] = useState<{
    total_found: number;
    new_count: number;
    exists_count: number;
    official_gateway_connected: boolean;
    school?: { name?: string; district?: string; utis_code?: string };
  } | null>(null);

  const [schoolForm, setSchoolForm] = useState({
    name: '',
    district: 'Babək rayonu',
    settlement: '',
    utis_code: '',
    school_type: 'tam_orta'
  });

  const [districtForm, setDistrictForm] = useState({
    name: '',
    region_type: 'rayon',
    parent_region: 'Naxçıvan MR'
  });

  const [settlementForm, setSettlementForm] = useState({
    district_name: 'Babək rayonu',
    name: '',
    settlement_type: 'kend'
  });

  // ==========================================
  // SINAQ İMTAHANLARI VƏ UTİS NƏTİCƏLƏRİ STATE-LƏRİ
  // ==========================================
  const [availableExams, setAvailableExams] = useState<{ id: string; title: string }[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedExamTitle, setSelectedExamTitle] = useState<string>('');
  const [loadingExams, setLoadingExams] = useState<boolean>(false);

  // İmtahana cəlb olunacaq şagird filtrləri
  const [examDistrict, setExamDistrict] = useState<string>('all');
  const [examSchool, setExamSchool] = useState<string>('all');
  const [examGrade, setExamGrade] = useState<string>('all');
  const [examStudentsList, setExamStudentsList] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());

  // Canlı Sorğu və İrəliləyiş
  const [isQuerying, setIsQuerying] = useState<boolean>(false);
  const [cancelRequested, setCancelRequested] = useState<boolean>(false);
  const [queryProgress, setQueryProgress] = useState({
    total: 0,
    checked: 0,
    found: 0,
    notFound: 0,
    errors: 0,
    currentStudentName: '',
    percentage: 0
  });

  const [liveResults, setLiveResults] = useState<any[]>([]);
  const [historyResults, setHistoryResults] = useState<any[]>([]);
  const [historyStats, setHistoryStats] = useState<any>({});
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  // ==========================================
  // NAZİRLİK UTİS GATEWAY VƏ SİNXRONLAŞDIRMA
  // ==========================================
  const [utisSettings, setUtisSettings] = useState<Record<string, string>>({});
  const [gatewayUrl, setGatewayUrl] = useState<string>('https://utis.edu.az/api/v1');
  const [examSourceUrl, setExamSourceUrl] = useState<string>('https://nmr.edu.az/search-live-exam-result');
  const [apiKey, setApiKey] = useState<string>('');
  const [orgCode, setOrgCode] = useState<string>('ATROQ-AZ-2026');
  const [syncHistory, setSyncHistory] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  // Regional Statistika State-ləri
  const [regionalStatsData, setRegionalStatsData] = useState<any>({
    overview: {},
    districts: [],
    schools: []
  });
  const [loadingStats, setLoadingStats] = useState<boolean>(false);

  // Bildiriş / Xəbərdarlıq mesajı
  const [alertBanner, setAlertBanner] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Sinif Seçimləri (I - XI siniflər)
  const ROMAN_CLASSES = [
    'I sinif', 'II sinif', 'III sinif', 'IV sinif', 'V sinif',
    'VI sinif', 'VII sinif', 'VIII sinif', 'IX sinif', 'X sinif', 'XI sinif'
  ];

  // ==========================================
  // İLKİN YÜKLƏMƏ VƏ BAZA MƏLUMATLARI
  // ==========================================
  useEffect(() => {
    loadDistricts();
    loadSchools();
    loadStudents();
    loadExams();
    loadUtisSettings();
    loadSyncHistory();
  }, []);

  // Rayon dəyişdikdə kəndləri və məktəbləri yenilə
  useEffect(() => {
    loadSettlements(selectedDistrict);
    loadSchools(selectedDistrict, selectedSettlement);
  }, [selectedDistrict, selectedSettlement]);

  // Reyestr filtrləri dəyişdikdə şagirdləri gətir
  useEffect(() => {
    loadStudents();
  }, [selectedDistrict, selectedSettlement, selectedSchool, selectedGrade, searchQuery]);

  // İmtahan filtri dəyişdikdə imtahan şagirdlərini gətir
  useEffect(() => {
    loadExamStudents();
  }, [examDistrict, examSchool, examGrade]);

  const loadDistricts = async () => {
    const res = await api.getUtisDistricts();
    if (res.success && res.districts) {
      setDistricts(res.districts);
    }
  };

  const loadSettlements = async (districtName?: string) => {
    const res = await api.getUtisSettlements(undefined, districtName);
    if (res.success && res.settlements) {
      setSettlements(res.settlements);
    }
  };

  const loadSchools = async (district?: string, settlement?: string) => {
    const res = await api.getUtisSchools(district, settlement);
    if (res.success && res.schools) {
      setSchools(res.schools);
    }
  };

  const loadStudents = async () => {
    setLoading(true);
    const res = await api.getUtisStudents({
      district: selectedDistrict,
      settlement: selectedSettlement,
      school: selectedSchool,
      grade: selectedGrade,
      search: searchQuery
    });
    setLoading(false);
    if (res.success) {
      setStudents(res.students);
      setTotalStudentsCount(res.total);
      setWithUtisCount(res.with_utis_count);
      if (Array.isArray(res.available_classes) && res.available_classes.length > 0) {
        setAvailableClasses(res.available_classes);
      }
    }
  };

  const loadExamStudents = async () => {
    const res = await api.getMinistryStudents(examGrade, examDistrict, examSchool);
    if (res.success) {
      setExamStudentsList(res.students);
      // İlkin olaraq UTİS kodu olan bütün şagirdləri seç
      const validIds = new Set<string>();
      res.students.forEach((s: any) => {
        if (s.utis_code && s.utis_code.trim().length >= 5) {
          validIds.add(s.id);
        }
      });
      setSelectedStudentIds(validIds);
    }
  };

  const loadExams = async () => {
    setLoadingExams(true);
    const res = await api.getAvailableMinistryExams();
    setLoadingExams(false);
    if (res.exams && res.exams.length > 0) {
      setAvailableExams(res.exams);
      setSelectedExamId(res.exams[0].id);
      setSelectedExamTitle(res.exams[0].title);
    }
  };

  const loadUtisSettings = async () => {
    const res = await api.getUtisSettings();
    if (res.success && res.settings) {
      setUtisSettings(res.settings);
      if (res.settings.api_url) setGatewayUrl(res.settings.api_url);
      if (res.settings.exam_source_url) setExamSourceUrl(res.settings.exam_source_url);
      if (res.settings.api_key) setApiKey(res.settings.api_key);
      if (res.settings.organization_code) setOrgCode(res.settings.organization_code);
    }
  };

  const loadSyncHistory = async () => {
    const res = await api.getUtisSyncHistory();
    if (res.success && res.history) {
      setSyncHistory(res.history);
    }
  };

  const loadRegionalStats = async () => {
    setLoadingStats(true);
    const res = await api.getUtisStats();
    setLoadingStats(false);
    if (res.success) {
      setRegionalStatsData(res);
    }
  };

  const loadHistoryResults = async () => {
    setLoadingHistory(true);
    const res = await api.getMinistryExamResults();
    setLoadingHistory(false);
    if (res.success) {
      setHistoryResults(res.results || []);
      setHistoryStats(res.stats || {});
    }
  };

  useEffect(() => {
    if (activeMainTab === 'stats') {
      loadRegionalStats();
      loadHistoryResults();
    }
  }, [activeMainTab]);

  // ==========================================
  // ŞAGİRD VƏ MƏKTƏB BAZASININ İDARƏ EDİLMƏSİ
  // ==========================================
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.first_name || !studentForm.last_name) {
      setAlertBanner({ type: 'error', message: 'Şagirdin adı və soyadı daxil edilməlidir' });
      return;
    }
    if (!studentForm.utis_code || studentForm.utis_code.trim().length < 5) {
      setAlertBanner({ type: 'error', message: 'Düzgün və etibarlı UTİS kodu daxil edilməlidir (ən azı 5 rəqəm)' });
      return;
    }

    if (editingStudent) {
      const res = await api.updateUtisStudent(editingStudent.id, studentForm);
      if (res.success) {
        setAlertBanner({ type: 'success', message: 'Şagird məlumatları yeniləndi' });
        setShowAddStudentModal(false);
        setEditingStudent(null);
        loadStudents();
      } else {
        setAlertBanner({ type: 'error', message: res.error || 'Yenilənmə zamanı xəta baş verdi' });
      }
    } else {
      const res = await api.addUtisStudent(studentForm);
      if (res.success) {
        setAlertBanner({ type: 'success', message: res.message || 'Şagird bazaya əlavə edildi' });
        setShowAddStudentModal(false);
        setStudentForm({
          first_name: '',
          last_name: '',
          father_name: '',
          fin_code: '',
          utis_code: '',
          grade_class: 'IX sinif',
          district: selectedDistrict !== 'all' ? selectedDistrict : 'Babək rayonu',
          settlement: selectedSettlement !== 'all' ? selectedSettlement : 'Cəhri qəsəbəsi',
          school_name: selectedSchool !== 'all' ? selectedSchool : 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb'
        });
        loadStudents();
      } else {
        setAlertBanner({ type: 'error', message: res.error || 'Əlavə edilərkən xəta baş verdi' });
      }
    }
  };

  // ==========================================
  // UTİS-DƏN ŞAGİRDLƏRİN YÜKLƏNMƏSİ VƏ TƏSDİQİ (TƏLƏB 3)
  // ==========================================
  const handleFetchSchoolStudentsFromUtis = async () => {
    if (!selectedSchool || selectedSchool === 'all') {
      setAlertBanner({ type: 'info', message: 'Zəhmət olmasa, əvvəlcə siyahıdan konkret məktəb seçin.' });
      return;
    }
    const currentSchoolObj = schools.find((s) => s.name === selectedSchool);
    const utisCode = currentSchoolObj?.utis_code || '';

    try {
      setLoadingUtisSchoolStudents(true);
      const res = await api.fetchUtisSchoolStudents({
        school_id: currentSchoolObj?.id,
        school_name: selectedSchool,
        utis_code: utisCode,
        district: selectedDistrict !== 'all' ? selectedDistrict : currentSchoolObj?.district
      });

      if (res.success && Array.isArray(res.students)) {
        setUtisCandidateStudents(res.students);
        setUtisImportMetadata({
          total_found: res.total_found || res.students.length,
          new_count: res.new_count || 0,
          exists_count: res.exists_count || 0,
          official_gateway_connected: !!res.official_gateway_connected,
          school: res.school
        });
        // İlkin olaraq bazada olmayan bütün yeni şagirdləri işarələ
        const initialSelected = new Set<string>();
        res.students.forEach((st: any) => {
          if (!st.already_exists && st.utis_code) {
            initialSelected.add(st.utis_code);
          }
        });
        setSelectedUtisCandidateCodes(initialSelected);
        setShowUtisImportModal(true);
      } else {
        setAlertBanner({ type: 'error', message: res.error || 'UTİS-dən şagird siyahısı əldə edilə bilmədi.' });
      }
    } catch (err: any) {
      setAlertBanner({ type: 'error', message: 'UTİS sorğusunda xəta: ' + err.message });
    } finally {
      setLoadingUtisSchoolStudents(false);
    }
  };

  const toggleUtisCandidateSelection = (code: string) => {
    setSelectedUtisCandidateCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  const handleSelectAllUtisCandidates = (selectAll: boolean) => {
    if (selectAll) {
      const allCodes = new Set<string>();
      utisCandidateStudents.forEach((st) => {
        if (st.utis_code) allCodes.add(st.utis_code);
      });
      setSelectedUtisCandidateCodes(allCodes);
    } else {
      setSelectedUtisCandidateCodes(new Set());
    }
  };

  const handleCommitUtisStudents = async () => {
    const studentsToCommit = utisCandidateStudents.filter((st) => selectedUtisCandidateCodes.has(st.utis_code));
    if (studentsToCommit.length === 0) {
      setAlertBanner({ type: 'info', message: 'Bazaya əlavə etmək üçün ən azı bir şagird seçilməlidir.' });
      return;
    }

    try {
      setIsCommittingUtisStudents(true);
      const res = await api.commitUtisStudents(studentsToCommit);
      if (res.success) {
        setAlertBanner({
          type: 'success',
          message: res.message || `${res.added_count} şagird uğurla ATROQ bazasına əlavə edildi.`
        });
        setShowUtisImportModal(false);
        loadStudents();
      } else {
        setAlertBanner({ type: 'error', message: res.error || 'Şagirdlər bazaya əlavə edilərkən xəta baş verdi.' });
      }
    } catch (err: any) {
      setAlertBanner({ type: 'error', message: 'Yadda saxlama zamanı xəta: ' + err.message });
    } finally {
      setIsCommittingUtisStudents(false);
    }
  };

  const handleDeleteStudent = async (id: string, name: string) => {
    if (!window.confirm(`«${name}» adlı şagirdi UTİS bazasından silmək istədiyinizə əminsiniz?`)) return;
    const res = await api.deleteUtisStudent(id);
    if (res.success) {
      setAlertBanner({ type: 'success', message: 'Şagird bazadan silindi' });
      const next = new Set(selectedRegistryStudentIds);
      next.delete(id);
      setSelectedRegistryStudentIds(next);
      loadStudents();
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Silinmə zamanı xəta' });
    }
  };

  const toggleSelectStudent = (id: string) => {
    const next = new Set(selectedRegistryStudentIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRegistryStudentIds(next);
  };

  const toggleSelectAllStudents = () => {
    if (selectedRegistryStudentIds.size === students.length && students.length > 0) {
      setSelectedRegistryStudentIds(new Set());
    } else {
      setSelectedRegistryStudentIds(new Set(students.map((s: any) => s.id)));
    }
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedRegistryStudentIds.size === 0) return;
    const count = selectedRegistryStudentIds.size;
    if (!window.confirm(`Seçilmiş ${count} şagirdi UTİS bazasından birdəfəlik silmək istədiyinizə əminsiniz?`)) return;
    const res = await api.bulkDeleteUtisStudents({ ids: Array.from(selectedRegistryStudentIds) });
    if (res.success) {
      setAlertBanner({ type: 'success', message: `${res.count || count} şagird bazadan silindi` });
      setSelectedRegistryStudentIds(new Set());
      loadStudents();
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Silinmə zamanı xəta' });
    }
  };

  const handleDeleteCurrentFilteredStudents = async () => {
    if (students.length === 0) return;
    const count = students.length;
    const contextMsg = selectedGrade && selectedGrade !== 'all'
      ? `«${selectedSchool !== 'all' ? selectedSchool : 'Seçilmiş məktəb'}» üzrə «${selectedGrade}» sinfindəki bütün ${count} şagirdi`
      : `Hazırda ekranda göstərilən bütün ${count} şagirdi`;

    if (!window.confirm(`${contextMsg} UTİS bazasından birdəfəlik silmək istədiyinizə əminsiniz?\n\n(Silindikdən sonra təmizlənmiş siyahını Excel faylı ilə birbaşa yenidən yükləyə bilərsiniz)`)) return;

    const idsToDelete = students.map((s: any) => s.id);
    const res = await api.bulkDeleteUtisStudents({ ids: idsToDelete });
    if (res.success) {
      setAlertBanner({ type: 'success', message: `${res.count || count} şagird bazadan silindi` });
      setSelectedRegistryStudentIds(new Set());
      loadStudents();
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Silinmə zamanı xəta' });
    }
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolForm.name || !schoolForm.district) {
      setAlertBanner({ type: 'error', message: 'Məktəb adı və rayon daxil edilməlidir' });
      return;
    }
    const res = await api.addUtisSchool(schoolForm);
    if (res.success) {
      setAlertBanner({ type: 'success', message: res.message || 'Yeni məktəb əlavə edildi' });
      setShowAddSchoolModal(false);
      setSchoolForm({ name: '', district: 'Babək rayonu', settlement: '', utis_code: '', school_type: 'tam_orta' });
      loadSchools();
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Xəta baş verdi' });
    }
  };

  const handleDeleteSchool = async (id: string, name: string) => {
    if (!window.confirm(`«${name}» məktəbini bazadan silmək istədiyinizə əminsiniz?`)) return;
    const res = await api.deleteUtisSchool(id);
    if (res.success) {
      setAlertBanner({ type: 'success', message: res.message || 'Məktəb silindi' });
      loadSchools();
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Silinmə xətası' });
    }
  };

  // İqtisadi / Regional Zonaların Siyahısı
  const economicRegions = useMemo(() => {
    const set = new Set<string>();
    districts.forEach(d => {
      if (d.parent_region) set.add(d.parent_region);
    });
    return Array.from(set).sort();
  }, [districts]);

  // Vahid Azərbaycan Məktəbləri Reyestri (A-dan Z-yə Əlifba Sıralaması ilə)
  const filteredSchools = useMemo(() => {
    let list = [...schools];

    if (schoolSearchQuery.trim()) {
      const q = schoolSearchQuery.toLowerCase().trim();
      list = list.filter(s => {
        const unifiedName = formatSchoolUnifiedName(s).toLowerCase();
        const matchUnified = unifiedName.includes(q);
        const matchName = (s.name || '').toLowerCase().includes(q);
        const matchUtis = (s.utis_code || '').toLowerCase().includes(q);
        const matchSettlement = (s.settlement || '').toLowerCase().includes(q);
        const matchDistrict = (s.district || '').toLowerCase().includes(q);
        return matchUnified || matchName || matchUtis || matchSettlement || matchDistrict;
      });
    }

    // Azərbaycan əlifbasına uyğun A-dan Z-yə sıralama (az-AZ localeCompare)
    return list.sort((a, b) => {
      const nameA = formatSchoolUnifiedName(a);
      const nameB = formatSchoolUnifiedName(b);
      return nameA.localeCompare(nameB, 'az', { sensitivity: 'base' });
    });
  }, [schools, schoolSearchQuery]);

  // Sınaq İmtahanı Bölməsində Rayona görə Süzgəclənmiş Məktəblər
  const examFilteredSchools = useMemo(() => {
    if (!examDistrict || examDistrict === 'all') return schools;
    const cleanDist = examDistrict.replace(/\s+(rayonu|şəhəri)/i, '').toLowerCase().trim();
    const isBaki = cleanDist === 'bakı' || examDistrict.toLowerCase().includes('bakı');
    const bakiDistricts = new Set(['sabunçu rayonu', 'qaradağ rayonu', 'xəzər rayonu', 'yasamal rayonu', 'səbail rayonu', 'nəsimi rayonu', 'nərimanov rayonu', 'xətai rayonu', 'nizami rayonu', 'suraxanı rayonu', 'binəqədi rayonu', 'pirallahı rayonu', 'bakı şəhəri']);

    return schools.filter(s => {
      if (!s.district) return false;
      const sDist = s.district.toLowerCase();
      if (isBaki && (bakiDistricts.has(sDist) || sDist.includes('bakı'))) return true;
      return sDist === examDistrict.toLowerCase() || sDist.includes(cleanDist) || examDistrict.toLowerCase().includes(sDist);
    });
  }, [schools, examDistrict]);

  // Məktəblərin Excel İxracı
  const handleExportSchoolsExcel = () => {
    if (filteredSchools.length === 0) {
      setAlertBanner({ type: 'info', message: 'İxrac ediləcək məktəb məlumatı tapılmadı' });
      return;
    }

    const exportData = filteredSchools.map((s, idx) => ({
      'Sıra №': idx + 1,
      'Vahid Reyestr Adı': formatSchoolUnifiedName(s),
      'Məktəbin adı': s.name,
      'Rayon / Şəhər': s.district,
      'Kənd / Qəsəbə': s.settlement || '',
      'UTİS kodu': s.utis_code || '',
      'Məktəb tipi': s.school_type || 'tam_orta',
      'Şagird sayı': s.student_count || 0
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Məktəblər');
    const fileName = `ATROQ_Azərbaycan_Məktəbləri_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName);
    setAlertBanner({ type: 'success', message: `Məktəblər ${fileName} faylına ixrac edildi` });
  };

  // Məktəblər Şablonu
  const handleDownloadSchoolTemplate = () => {
    const sample = [
      {
        'Məktəbin adı': 'Şuşa şəhər 1 nömrəli tam orta məktəb',
        'Rayon / Şəhər': 'Şuşa rayonu',
        'Kənd / Qəsəbə': 'Şuşa şəhər mərkəzi',
        'UTİS kodu': '8001001',
        'Məktəb tipi': 'tam_orta'
      },
      {
        'Məktəbin adı': 'Bakı şəhəri 287 nömrəli Zəkalar liseyi',
        'Rayon / Şəhər': 'Bakı şəhəri - Yasamal',
        'Kənd / Qəsəbə': 'Yasamal qəsəbəsi',
        'UTİS kodu': '1001287',
        'Məktəb tipi': 'lisey'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Məktəblər Şablon');
    XLSX.writeFile(wb, 'ATROQ_Məktəblər_İdxal_Sablon.xlsx');
  };

  // Məktəblərin Excel-lə İdxalı
  const handleSchoolsExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data: any[] = XLSX.utils.sheet_to_json(ws);

        if (!data || data.length === 0) {
          setAlertBanner({ type: 'error', message: 'Faylda heç bir məktəb məlumatı tapılmadı' });
          return;
        }

        const res = await api.importUtisSchools(data);
        if (res.success) {
          setAlertBanner({ type: 'success', message: res.message || 'Məktəblər uğurla bazaya əlavə edildi' });
          loadSchools();
        } else {
          setAlertBanner({ type: 'error', message: res.error || 'İdxal zamanı xəta baş verdi' });
        }
      } catch (err: any) {
        setAlertBanner({ type: 'error', message: 'Excel faylının oxunmasında xəta: ' + err.message });
      }
    };
    reader.readAsBinaryString(file);
    if (e.target) e.target.value = '';
  };

  const handleSaveDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!districtForm.name) {
      setAlertBanner({ type: 'error', message: 'Rayon/Şəhər adı daxil edilməlidir' });
      return;
    }
    const res = await api.addUtisDistrict(districtForm);
    if (res.success) {
      setAlertBanner({ type: 'success', message: res.message || 'Yeni rayon/şəhər bazaya salındı' });
      setShowAddDistrictModal(false);
      setDistrictForm({ name: '', region_type: 'rayon', parent_region: 'Naxçıvan MR' });
      loadDistricts();
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Xəta baş verdi' });
    }
  };

  const handleSaveSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlementForm.name) {
      setAlertBanner({ type: 'error', message: 'Kənd və ya qəsəbə adı daxil edilməlidir' });
      return;
    }
    const res = await api.addUtisSettlement(settlementForm);
    if (res.success) {
      setAlertBanner({ type: 'success', message: res.message || 'Kənd/qəsəbə bazaya əlavə edildi' });
      setShowAddSettlementModal(false);
      setSettlementForm({ district_name: 'Babək rayonu', name: '', settlement_type: 'kend' });
      loadSettlements(selectedDistrict);
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Xəta baş verdi' });
    }
  };

  // ==========================================
  // SINAQ İMTAHANLARI VƏ CANLI UTİS SORĞUSU
  // ==========================================
  const toggleStudentSelection = (id: string) => {
    const next = new Set(selectedStudentIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedStudentIds(next);
  };

  const selectAllStudents = () => {
    const next = new Set<string>();
    examStudentsList.forEach(s => {
      if (s.utis_code && s.utis_code.trim().length >= 5) {
        next.add(s.id);
      }
    });
    setSelectedStudentIds(next);
  };

  const deselectAllStudents = () => {
    setSelectedStudentIds(new Set());
  };

  const handleRunBatchExamQuery = async () => {
    const targets = examStudentsList.filter(s => selectedStudentIds.has(s.id));
    if (targets.length === 0) {
      setAlertBanner({ type: 'error', message: 'Nəticəsi yoxlanılacaq ən azı bir şagird seçilməlidir' });
      return;
    }
    if (!selectedExamId) {
      setAlertBanner({ type: 'error', message: 'Zəhmət olmasa sınaq imtahanını seçin' });
      return;
    }

    setIsQuerying(true);
    setCancelRequested(false);
    setLiveResults([]);

    let checked = 0;
    let found = 0;
    let notFound = 0;
    let errors = 0;
    const resultsAccumulator: any[] = [];

    setQueryProgress({
      total: targets.length,
      checked: 0,
      found: 0,
      notFound: 0,
      errors: 0,
      currentStudentName: targets[0].full_name,
      percentage: 0
    });

    for (let i = 0; i < targets.length; i++) {
      if (cancelRequested) {
        setAlertBanner({ type: 'info', message: 'Sorğu istifadəçi tərəfindən dayandırıldı' });
        break;
      }

      const st = targets[i];
      setQueryProgress(prev => ({
        ...prev,
        currentStudentName: st.full_name,
        checked: i,
        percentage: Math.round((i / targets.length) * 100)
      }));

      try {
        const queryRes = await api.queryMinistryStudent({
          student_id: st.id,
          student_name: st.full_name,
          student_surname: st.last_name || '',
          utis_code: st.utis_code || '',
          grade: st.grade_class || 'IX sinif',
          exam_id: selectedExamId,
          exam_title: selectedExamTitle
        });

        const resData = queryRes.result || {
          student_id: st.id,
          student_name: st.full_name,
          utis_code: st.utis_code,
          grade: st.grade_class,
          exam_title: selectedExamTitle,
          status: 'error',
          error_message: queryRes.error || 'Əlaqə xətası'
        };

        if (resData.status === 'found') found++;
        else if (resData.status === 'not_found' || resData.status === 'no_utis') notFound++;
        else errors++;

        checked++;
        resultsAccumulator.push(resData);
        setLiveResults([...resultsAccumulator]);
      } catch (err: any) {
        errors++;
        checked++;
        const errResult = {
          student_id: st.id,
          student_name: st.full_name,
          utis_code: st.utis_code,
          grade: st.grade_class,
          exam_title: selectedExamTitle,
          status: 'error',
          error_message: err.message || 'Sorğu xətası'
        };
        resultsAccumulator.push(errResult);
        setLiveResults([...resultsAccumulator]);
      }

      setQueryProgress({
        total: targets.length,
        checked,
        found,
        notFound,
        errors,
        currentStudentName: i < targets.length - 1 ? targets[i + 1].full_name : '',
        percentage: Math.round((checked / targets.length) * 100)
      });

      // Nazirliyin saytının limitini qorumaq üçün idarə olunan fasilə (600ms)
      if (i < targets.length - 1) {
        await new Promise(r => setTimeout(r, 600));
      }
    }

    setIsQuerying(false);
    setAlertBanner({
      type: 'success',
      message: `Sorğu tamamlandı: ${found} nəticə tapıldı, ${notFound} tapılmadı, ${errors} xəta.`
    });
  };

  // Tək bir şagirdin nəticəsini yenidən yoxla
  const handleRetrySingle = async (item: any) => {
    try {
      const res = await api.queryMinistryStudent({
        student_id: item.student_id,
        student_name: item.student_name,
        student_surname: item.student_surname || '',
        utis_code: item.utis_code,
        grade: item.grade || 'IX sinif',
        exam_id: selectedExamId,
        exam_title: selectedExamTitle
      });

      if (res.result) {
        setLiveResults(prev => prev.map(p => p.student_id === item.student_id ? res.result : p));
        setAlertBanner({ type: 'success', message: `${item.student_name} üçün nəticə yeniləndi: ${res.result.status === 'found' ? res.result.score + ' bal' : 'Tapılmadı'}` });
      }
    } catch (e: any) {
      setAlertBanner({ type: 'error', message: 'Təkrar yoxlanış zamanı xəta: ' + e.message });
    }
  };

  // ==========================================
  // NƏTİCƏLƏRİ REGİONAL STATİSTİKAYA GÖNDƏR
  // ==========================================
  const handleSyncLiveResultsToRegionalStats = async (studentId?: string) => {
    const validResults = liveResults.filter((r) => r.status === 'found');
    if (validResults.length === 0) {
      setAlertBanner({
        type: 'info',
        message: 'Regional Statistikaya göndərmək üçün ən azı 1 tapılmış sınaq nəticəsi olmalıdır.'
      });
      return;
    }

    setSyncingToRegionalStats(true);
    try {
      let payload: any;
      if (studentId) {
        const match = validResults.find((r) => r.student_id === studentId || r.id === studentId);
        if (match?.id && !match.id.startsWith('err-')) {
          payload = { ids: [match.id] };
        } else {
          payload = { exam_id: selectedExamId };
        }
      } else {
        const dbIds = validResults.map((r) => r.id).filter((id) => id && !id.startsWith('err-'));
        payload = dbIds.length > 0 ? { ids: dbIds } : { exam_id: selectedExamId, all: true };
      }

      const res = await api.syncMinistryResultsToRegionalStats(payload);
      if (res && res.success) {
        const count = res.count || validResults.length;
        setAlertBanner({
          type: 'success',
          message: res.message || `${count} şagirdin nəticəsi «Regional Statistika və Akademik Reytinq» sisteminə uğurla göndərildi!`
        });
        loadHistoryResults();
      } else {
        setAlertBanner({
          type: 'error',
          message: res?.message || 'Regional statistikaya göndərilərkən xəta baş verdi.'
        });
      }
    } catch (err: any) {
      setAlertBanner({
        type: 'error',
        message: 'Sinxronizasiya xətası: ' + err.message
      });
    } finally {
      setSyncingToRegionalStats(false);
    }
  };

  // ==========================================
  // UTİS SİNXRONLAŞDIRMA VƏ QAPI PARAMETRLƏRİ
  // ==========================================
  const handleSaveUtisSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.updateUtisSettings({
      api_url: gatewayUrl,
      exam_source_url: examSourceUrl,
      api_key: apiKey,
      organization_code: orgCode
    });
    if (res.success) {
      setAlertBanner({ type: 'success', message: 'UTİS sistem tənzimləmələri yadda saxlanıldı' });
    } else {
      setAlertBanner({ type: 'error', message: res.error || 'Yadda saxlanılarkən xəta' });
    }
  };

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('UTİS elektron reyestri ilə əlaqə qurulur və məlumatlar yoxlanılır...');
    const res = await api.syncUtis();
    setIsSyncing(false);
    if (res.success) {
      setSyncStatusMsg(res.message || 'Sinxronlaşdırma uğurla başa çatdı');
      setAlertBanner({ type: 'success', message: res.message || 'UTİS bazası ilə sinxronlaşdırıldı' });
      loadSyncHistory();
      loadStudents();
    } else {
      setSyncStatusMsg('Xəta: ' + (res.error || 'Əlaqə qurula bilmədi'));
      setAlertBanner({ type: 'error', message: res.error || 'Sinxronlaşdırma xətası' });
    }
  };

  // ==========================================
  // EXCEL İDXALI VƏ İXRACI
  // ==========================================
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportDatabaseExcel = () => {
    if (students.length === 0) {
      setAlertBanner({ type: 'info', message: 'İxrac ediləcək şagird məlumatı yoxdur' });
      return;
    }

    const exportData = students.map((s, idx) => ({
      'Sıra №': idx + 1,
      'Adı': s.first_name || s.full_name?.split(' ')[0] || '',
      'Soyadı': s.last_name || s.full_name?.split(' ')[1] || '',
      'Ata adı': s.father_name || '',
      'UTİS kodu': s.utis_code || '',
      'FİN kodu': s.fin_code || '',
      'Sinfi': s.grade_class || '',
      'Məktəb': s.school_name || '',
      'Rayon / Şəhər': s.district || '',
      'Kənd / Qəsəbə': s.settlement || '',
      'Son Yenilənmə': s.updated_at ? new Date(s.updated_at).toLocaleDateString('az-AZ') : ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'UTİS Şagird Bazası');
    const fileName = `ATROQ_UTIS_Məktəb_Şagird_Bazası_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName);
    setAlertBanner({ type: 'success', message: `Məlumatlar ${fileName} faylına ixrac edildi` });
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'Adı': 'Murad',
        'Soyadı': 'Əliyev',
        'Ata adı': 'Rəşad',
        'UTİS kodu': '4512389',
        'FİN kodu': '7ABC123',
        'Sinfi': 'IX sinif',
        'Məktəb': 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb',
        'Rayon / Şəhər': 'Babək rayonu',
        'Kənd / Qəsəbə': 'Cəhri qəsəbəsi'
      },
      {
        'Adı': 'Aysel',
        'Soyadı': 'Məmmədova',
        'Ata adı': 'Vüqar',
        'UTİS kodu': '4512390',
        'FİN kodu': '7XYZ456',
        'Sinfi': 'XI sinif',
        'Məktəb': 'Şıxmahmud kənd tam orta məktəbi',
        'Rayon / Şəhər': 'Babək rayonu',
        'Kənd / Qəsəbə': 'Şıxmahmud kəndi'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'UTİS İdxal Şablonu');
    XLSX.writeFile(wb, 'ATROQ_UTIS_Məktəb_Şagird_Sablon.xlsx');
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const data = new Uint8Array(buffer);
        const wb = XLSX.read(data, { type: 'array', cellDates: true });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];

        // 2D grid kimi oxuyuruq (istənilən başlıq sətri və birləşdirilmiş xanaları dəqiq tutmaq üçün)
        const rawGrid: any[][] = XLSX.utils.sheet_to_json(ws, {
          header: 1,
          raw: false,
          defval: ''
        });

        if (!rawGrid || rawGrid.length === 0) {
          setAlertBanner({ type: 'error', message: 'Excel faylında məlumat tapılmadı' });
          return;
        }

        // Başlıq sətirlərini normallaşdıran köməkçi (Azərbaycan və Türk hərfləri, durğu işarələri)
        const cleanHeader = (val: any) => {
          if (!val) return '';
          return String(val)
            .replace(/\u0130/g, 'i') // Böyük İ -> i
            .replace(/\u0131/g, 'i') // Kiçik ı -> i
            .replace(/\u0049/g, 'i') // Böyük I -> i
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/ə/g, 'e')
            .replace(/ö/g, 'o')
            .replace(/ü/g, 'u')
            .replace(/ş/g, 's')
            .replace(/ç/g, 'c')
            .replace(/ğ/g, 'g')
            .replace(/[\s_\-.,/\\():#№\*\?\[\]]/g, '');
        };

        // 1. Başlıq Sətrini Tap (İlk 15 sətri yoxlayır)
        let headerRowIdx = 0;
        let maxHeaderScore = -1;

        for (let r = 0; r < Math.min(15, rawGrid.length); r++) {
          const row = rawGrid[r];
          if (!Array.isArray(row)) continue;
          let score = 0;
          for (const cell of row) {
            const c = cleanHeader(cell);
            if (c.includes('soyad') || c.includes('familiy') || c.includes('surname') || c.includes('soyisim')) score += 5;
            if (c === 'ad' || c === 'adi' || c.includes('firstname') || c.includes('sagirdad') || c.startsWith('ad') || c.includes('isim')) score += 5;
            if (c.includes('ata') || c.includes('father') || c.includes('baba')) score += 5;
            if (c.includes('utis') || c.includes('isnomre') || c.includes('isno') || c.includes('studentcode') || c.includes('kod')) score += 6;
            if (c.includes('fin') || c.includes('pin')) score += 6;
            if (c.includes('sinif') || c.includes('sinfi') || c.includes('grade') || c.includes('class')) score += 4;
            if (c.includes('mekteb') || c.includes('school') || c.includes('muessise')) score += 3;
            if (c === 'saa' || c === 'fio' || c.includes('tamad') || c.includes('adsoyad')) score += 5;
          }
          if (score > maxHeaderScore) {
            maxHeaderScore = score;
            headerRowIdx = r;
          }
        }

        // 2. Sütun İndekslərini Müəyyənləşdir
        let colLastName = -1;
        let colFirstName = -1;
        let colFatherName = -1;
        let colFullName = -1;
        let colUtis = -1;
        let colFin = -1;
        let colGrade = -1;
        let colSchool = -1;
        let colDistrict = -1;
        let colSettlement = -1;

        const headerCells = rawGrid[headerRowIdx] || [];
        headerCells.forEach((cell, idx) => {
          const norm = cleanHeader(cell);
          if (!norm) return;

          // UTİS kodu / İş nömrəsi
          if (norm.includes('utis') || norm.includes('isnomre') || norm.includes('isno') || norm.includes('studentcode') || (norm.includes('sagird') && norm.includes('kod'))) {
            colUtis = idx;
            return;
          }

          // FİN / PİN kodu
          if (norm.includes('fin') || norm.includes('pin')) {
            colFin = idx;
            return;
          }

          // Ata adı (Mütləq Ad-dan əvvəl yoxlanır)
          if (norm.includes('ata') || norm.includes('father') || norm.includes('baba')) {
            colFatherName = idx;
            return;
          }

          // Soyad (Mütləq Ad-dan əvvəl yoxlanır)
          if (norm.includes('soyad') || norm.includes('familiy') || norm.includes('lastname') || norm.includes('surname') || norm.includes('soyisim')) {
            colLastName = idx;
            return;
          }

          // Bütöv Ad (S.A.A., FİO, Tam adı, Ad Soyad Ata adı)
          if (norm === 'saa' || norm === 'fio' || norm.includes('tamad') || norm.includes('adsoyad') || norm.includes('soyadad') || norm.includes('fullname')) {
            colFullName = idx;
            return;
          }

          // Ad (Yalnız soyad və ata adından sonra)
          if (norm === 'ad' || norm === 'adi' || norm === 'ism' || norm === 'ismi' || norm === 'first' || norm.includes('firstname') || norm.startsWith('ad')) {
            colFirstName = idx;
            return;
          }

          // Sinif
          if (norm.includes('sinif') || norm.includes('sinfi') || norm.includes('grade') || norm.includes('class')) {
            colGrade = idx;
            return;
          }

          // Məktəb
          if (norm.includes('mekteb') || norm.includes('school') || norm.includes('muessise')) {
            colSchool = idx;
            return;
          }

          // Rayon
          if (norm.includes('rayon') || norm.includes('district') || norm.includes('seher')) {
            colDistrict = idx;
            return;
          }

          // Kənd / Qəsəbə
          if (norm.includes('kend') || norm.includes('qesebe') || norm.includes('settlement')) {
            colSettlement = idx;
            return;
          }
        });

        // Heuristik A: Əgər Ad sütunu açıq tapılmayıbsa, Soyad və Ata adının arasındakı sütundur
        if (colFirstName === -1) {
          if (colLastName !== -1 && colFatherName !== -1 && Math.abs(colFatherName - colLastName) === 2) {
            colFirstName = Math.min(colLastName, colFatherName) + 1;
          } else if (colLastName === 0 && colFatherName === 2) {
            colFirstName = 1;
          } else if (colLastName === 1 && colFatherName === 3) {
            colFirstName = 2;
          }
        }

        // Heuristik B: Əgər UTİS sütunu başlıqdan tapılmayıbsa, 6-8 rəqəmli sətirlər olan sütunu axtar
        if (colUtis === -1) {
          const sampleRows = rawGrid.slice(headerRowIdx + 1, headerRowIdx + 25);
          const colCounts: Record<number, number> = {};
          sampleRows.forEach(row => {
            if (!Array.isArray(row)) return;
            row.forEach((val, cIdx) => {
              if (cIdx === colFirstName || cIdx === colLastName || cIdx === colFatherName || cIdx === colFin || cIdx === colGrade) return;
              const sVal = String(val || '').trim();
              if (/^\d{6,8}$/.test(sVal)) {
                colCounts[cIdx] = (colCounts[cIdx] || 0) + 1;
              }
            });
          });
          let bestCol = -1;
          let bestCount = 0;
          Object.entries(colCounts).forEach(([cStr, count]) => {
            if (count > bestCount) {
              bestCount = count;
              bestCol = parseInt(cStr);
            }
          });
          if (bestCol !== -1 && bestCount >= 2) {
            colUtis = bestCol;
          }
        }

        // Heuristik C: Əgər heç bir ad sütunu tapılmayıbsa, standart 1, 2, 3 ardıcıllığı
        if (colFirstName === -1 && colLastName === -1 && colFullName === -1) {
          colLastName = 1;
          colFirstName = 2;
          colFatherName = 3;
          if (colUtis === -1) colUtis = 4;
          if (colFin === -1) colFin = 5;
        }

        // 3. Məlumat Sətirlərini Emal Et
        const dataRows = rawGrid.slice(headerRowIdx + 1);
        const parsedStudents: any[] = [];

        const defaultGradeVal = selectedGrade && selectedGrade !== 'all' ? selectedGrade : 'IX sinif';
        const defaultSchoolVal = selectedSchool && selectedSchool !== 'all' ? selectedSchool : 'Q.Sadiqov adına Cəhri 2 nömrəli tam orta məktəb';
        const defaultDistrictVal = selectedDistrict && selectedDistrict !== 'all' ? selectedDistrict : 'Babək rayonu';

        for (const row of dataRows) {
          if (!Array.isArray(row) || row.every(c => String(c || '').trim() === '')) {
            continue;
          }

          let firstName = colFirstName !== -1 ? String(row[colFirstName] || '').trim() : '';
          let lastName = colLastName !== -1 ? String(row[colLastName] || '').trim() : '';
          let fatherName = colFatherName !== -1 ? String(row[colFatherName] || '').trim() : '';
          const singleFullName = colFullName !== -1 ? String(row[colFullName] || '').trim() : '';

          // Bütöv addan ayırma (Soyad Ad Ata adı və ya Ad Soyad Ata adı)
          if ((!firstName || !lastName) && singleFullName) {
            const parts = singleFullName.split(/\s+/).filter(Boolean);
            if (parts.length >= 3) {
              const lastPart = parts[parts.length - 1].toLowerCase();
              if (lastPart === 'oğlu' || lastPart === 'oglu' || lastPart === 'qızı' || lastPart === 'qizi') {
                lastName = parts[0];
                firstName = parts[1];
                if (!fatherName) fatherName = parts.slice(2).join(' ');
              } else {
                lastName = parts[0];
                firstName = parts[1];
                if (!fatherName) fatherName = parts.slice(2).join(' ');
              }
            } else if (parts.length === 2) {
              lastName = parts[0];
              firstName = parts[1];
            } else if (parts.length === 1) {
              firstName = parts[0];
            }
          }

          // Boş sətirləri keç
          if (!firstName && !lastName && !singleFullName) {
            continue;
          }

          let utis = colUtis !== -1 ? String(row[colUtis] || '').trim() : '';
          // Rəqəmlər kənarında nöqtə və ya boşluq varsa təmizlə
          utis = utis.replace(/[^\d]/g, '');
          if (!utis || utis.length < 4) {
            utis = '9' + Math.floor(100000 + Math.random() * 900000);
          }

          let fin = colFin !== -1 ? String(row[colFin] || '').trim().toUpperCase() : '';
          fin = fin.replace(/[^A-Z0-9]/g, '');

          let grade = colGrade !== -1 ? String(row[colGrade] || '').trim() : '';
          if (!grade) {
            grade = defaultGradeVal;
          }
          if (grade && !grade.toLowerCase().includes('sinif')) {
            grade = `${grade} sinif`;
          }

          let school = colSchool !== -1 ? String(row[colSchool] || '').trim() : '';
          if (!school) {
            school = defaultSchoolVal;
          }

          let dist = colDistrict !== -1 ? String(row[colDistrict] || '').trim() : '';
          if (!dist) {
            dist = defaultDistrictVal;
          }

          let settl = colSettlement !== -1 ? String(row[colSettlement] || '').trim() : 'Cəhri qəsəbəsi';

          const fullName = `${firstName} ${lastName}`.trim() || singleFullName;

          parsedStudents.push({
            first_name: firstName,
            last_name: lastName,
            father_name: fatherName,
            full_name: fullName,
            utis_code: utis,
            fin_code: fin,
            grade_class: grade,
            school_name: school,
            district: dist,
            settlement: settl
          });
        }

        if (parsedStudents.length === 0) {
          setAlertBanner({
            type: 'error',
            message: 'Excel faylında heç bir şagird adı aşkar edilmədi. Zəhmət olmasa, faylın birinci və ya ikinci sətrində «Ad», «Soyad», «UTİS» sütunlarının olduğunu yoxlayın.'
          });
          return;
        }

        // 4. Serverə Birbaşa Toplu İdxal (Fast Batch Import)
        setLoading(true);
        const res = await api.bulkImportUtisStudents({
          students: parsedStudents,
          default_school: defaultSchoolVal,
          default_district: defaultDistrictVal,
          default_grade: defaultGradeVal
        });
        setLoading(false);

        if (res.success) {
          setAlertBanner({
            type: 'success',
            message: `Excel idxalı uğurla tamamlandı: ${res.added_count || 0} yeni şagird əlavə edildi${res.updated_count ? `, ${res.updated_count} şagird yeniləndi` : ''} (Cəmi ${parsedStudents.length} şagird).`
          });
          loadStudents();
        } else {
          setAlertBanner({
            type: 'error',
            message: 'İdxal zamanı xəta: ' + (res.error || 'Naməlum xəta baş verdi')
          });
        }
      } catch (err: any) {
        setAlertBanner({ type: 'error', message: 'Excel faylının oxunmasında xəta: ' + err.message });
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
    if (e.target) e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 transition-colors">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ========================================== */}
        {/* BAŞLIQ VƏ MODULUN ƏSAS İDARƏETMƏ PANELİ (Səma və Dəniz Mavisi İşıqlı Dizayn) */}
        {/* ========================================== */}
        <div className="bg-white border border-sky-100 rounded-3xl p-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-sky-500 to-blue-700 rounded-2xl shadow-md shadow-sky-500/20 text-white">
                <Building2 className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-sky-950">
                    UTİS İnteqrasiyası və Məktəb Bazası
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">
                    Ölkə Vahid Reyestri
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-sky-700/80 mt-0.5 font-medium">
                  Azərbaycan Respublikası üzrə məktəblərin və şagirdlərin UTİS inteqrasiyası, sınaq imtahanları və regional reytinq platforması
                </p>
              </div>
            </div>

            {/* İnteqrasiya Statusu Göstəricisi */}
            <div className="flex items-center gap-2 bg-sky-50/80 border border-sky-200 rounded-xl px-3.5 py-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-xs">
                <span className="text-slate-600 font-medium">UTİS Reyestr Statusu: </span>
                <span className="text-emerald-700 font-bold">Aktiv və Dinamik</span>
              </div>
            </div>
          </div>

          {/* ƏSAS TAB NAVİQASİYASI (5 ƏSAS BÖLMƏ - DÜZGÜN NİZAMLANMIŞ VƏ ÇIXINTISIZ) */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-4 border-b border-sky-100 dark:border-slate-800 pb-3">
            <button
              onClick={() => setActiveMainTab('registry')}
              className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeMainTab === 'registry'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20 border border-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-800 dark:hover:text-white hover:bg-sky-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <Users2 className="w-4 h-4" />
              <span>Şagird Bazası (UTİS)</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${activeMainTab === 'registry' ? 'bg-white/20 text-white' : 'bg-sky-100 text-sky-800'}`}>
                {totalStudentsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveMainTab('schools')}
              className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeMainTab === 'schools'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20 border border-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-800 dark:hover:text-white hover:bg-sky-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Məktəblər Bazası</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${activeMainTab === 'schools' ? 'bg-white/20 text-white' : 'bg-sky-100 text-emerald-700 font-bold'}`}>
                {schools.length}
              </span>
            </button>

            <button
              onClick={() => setActiveMainTab('exams')}
              className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeMainTab === 'exams'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20 border border-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-800 dark:hover:text-white hover:bg-sky-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Sınaq İmtahanları & UTİS</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${activeMainTab === 'exams' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800 font-bold'}`}>
                Canlı
              </span>
            </button>

            <button
              onClick={() => setActiveMainTab('stats')}
              className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeMainTab === 'stats'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20 border border-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-800 dark:hover:text-white hover:bg-sky-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Regional Statistika & Reytinq</span>
            </button>

            <button
              onClick={() => setActiveMainTab('excel')}
              className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeMainTab === 'excel'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20 border border-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-800 dark:hover:text-white hover:bg-sky-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel İdxal / İxrac</span>
            </button>

            <button
              onClick={() => setActiveMainTab('gateway')}
              className={`flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeMainTab === 'gateway'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20 border border-sky-600'
                  : 'text-slate-600 dark:text-slate-300 hover:text-sky-800 dark:hover:text-white hover:bg-sky-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>UTİS Tənzimləmələri</span>
            </button>
          </div>
        </div>

        {/* XƏBƏRDARLIQ VƏ YA UĞUR BANNERİ */}
        {alertBanner && (
          <div className={`p-4 rounded-xl border flex items-center justify-between text-xs sm:text-sm transition-all ${
            alertBanner.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
              : alertBanner.type === 'error'
              ? 'bg-red-950/60 border-red-800 text-red-200'
              : 'bg-blue-950/60 border-blue-800 text-blue-200'
          }`}>
            <div className="flex items-center gap-2">
              {alertBanner.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
              {alertBanner.type === 'error' && <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />}
              {alertBanner.type === 'info' && <Info className="w-5 h-5 text-blue-400 shrink-0" />}
              <span>{alertBanner.message}</span>
            </div>
            <button onClick={() => setAlertBanner(null)} className="p-1 hover:bg-slate-800/50 rounded-lg text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: MƏKTƏB VƏ ŞAGİRD BAZASI (DİNAMİK ÖLKƏ VƏ REGİONAL REYESTRİ)         */}
        {/* ========================================================================= */}
        {activeMainTab === 'registry' && (
          <div className="space-y-6">

            {/* ƏSAS STATİSTİK KARTLAR */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Rayon və Şəhərlər</span>
                <p className="text-xl sm:text-2xl font-black text-sky-950 mt-1">{districts.length}</p>
                <span className="text-[10px] text-sky-700 font-bold">Bütün Azərbaycan üzrə</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Qeydiyyatdakı Məktəblər</span>
                <p className="text-xl sm:text-2xl font-black text-sky-950 mt-1">{schools.length}</p>
                <span className="text-[10px] text-blue-700 font-bold">Dinamik baza</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Ümumi Şagird Sayı</span>
                <p className="text-xl sm:text-2xl font-black text-sky-950 mt-1">{totalStudentsCount}</p>
                <span className="text-[10px] text-emerald-700 font-bold">Aktiv şagirdlər</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">UTİS Kodlu Şagirdlər</span>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">{withUtisCount}</p>
                <span className="text-[10px] text-slate-500">{Math.round((withUtisCount / (totalStudentsCount || 1)) * 100)}% təminat</span>
              </div>
            </div>

            {/* DİNAMİK FİLTR PANELİ VƏ İNZİBATİ ƏLAVƏ DÜYMƏLƏRİ */}
            <div className="bg-white border border-sky-100 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-sky-100 pb-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-sky-700" />
                  <h3 className="text-sm font-black text-sky-950">İyerarxik Axtarış və Filtrlər</h3>
                </div>

                {/* Dinamik Yeni Struktur Əlavə Et Düymələri */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setShowAddDistrictModal(true)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-sky-700" />
                    <span>Yeni Rayon/Şəhər</span>
                  </button>
                  <button
                    onClick={() => setShowAddSchoolModal(true)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Yeni Məktəb</span>
                  </button>
                  <button
                    onClick={() => {
                      setEditingStudent(null);
                      setShowAddStudentModal(true);
                    }}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Yeni Şagird</span>
                  </button>
                </div>
              </div>

              {/* FİLTR SEÇİMLƏRİ */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Rayon və ya Şəhər */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Rayon / Şəhər:</label>
                  <select
                    value={selectedDistrict}
                    onChange={(e) => {
                      setSelectedDistrict(e.target.value);
                      setSelectedSettlement('all');
                      setSelectedSchool('all');
                    }}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                  >
                    <option value="all">Bütün Rayon və Şəhərlər</option>
                    {districts.map(d => (
                      <option key={d.id} value={d.name}>{d.name} ({d.student_count || 0} şagird)</option>
                    ))}
                  </select>
                </div>

                {/* 2. Məktəb */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Məktəb:</label>
                  <select
                    value={selectedSchool}
                    onChange={(e) => setSelectedSchool(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                  >
                    <option value="all">Bütün Məktəblər</option>
                    {schools.map(s => (
                      <option key={s.id} value={s.name}>{s.name} ({s.student_count || 0})</option>
                    ))}
                  </select>
                </div>

                {/* 3. Sinif (I - XI və Məktəb Bölmələri) */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Sinif:</label>
                  <select
                    value={selectedGrade}
                    onChange={(e) => setSelectedGrade(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                  >
                    <option value="all">Bütün Siniflər (I - XI)</option>
                    <optgroup label="Ümumi Siniflər (Bütün bölmələr)">
                      {ROMAN_CLASSES.map(cls => (
                        <option key={cls} value={cls}>{cls}</option>
                      ))}
                    </optgroup>
                    {availableClasses.length > 0 && (
                      <optgroup label="Məktəb Korpus və Bölmələri">
                        {availableClasses.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>

              {/* CANLI AXTARIŞ SƏTRİ */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Şagirdin adı, soyadı, ata adı və ya 7-rəqəmli UTİS kodu ilə dərhal axtar..."
                  className="w-full bg-white border border-sky-200 rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 shadow-2xs transition-colors"
                />
              </div>

              {/* SEÇİLMİŞ MƏKTƏBİN RƏSMİ UTİS KODU VƏ ŞAGİRDLƏRİ UTİS-DƏN YÜKLƏ DÜYMƏSİ */}
              {selectedSchool !== 'all' && (
                <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-md animate-in fade-in">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-sky-950/80 border border-sky-800 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-sky-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-white truncate">{selectedSchool}</span>
                        {(() => {
                          const scObj = schools.find((s) => s.name === selectedSchool);
                          return scObj?.utis_code ? (
                            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-sky-900/80 text-sky-200 border border-sky-700">
                              Məktəb UTİS Kodu: {scObj.utis_code}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] bg-amber-900/60 text-amber-200 border border-amber-700">
                              UTİS kodu qeyd olunmayıb
                            </span>
                          );
                        })()}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 font-medium">
                        {selectedDistrict !== 'all' ? selectedDistrict : 'Azərbaycan Məktəbi'} • UTİS rəsmi şagird siyahısı və sinif bazası
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://utis.edu.az"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-95 text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                      title="Təhsil Şöbəsinin UTİS admini SİMA proqramı ilə daxil olmaq üçün rəsmi portala keçid"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>UTİS Portalını Aç (SİMA Girişi)</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleFetchSchoolStudentsFromUtis}
                      disabled={loadingUtisSchoolStudents}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 active:scale-95 text-white shadow-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {loadingUtisSchoolStudents ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Şagirdləri UTİS-dən Yüklə</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ŞAGİRDLƏRİN ƏTRAFLI CƏDVƏLİ */}
            <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-sky-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black text-sky-950">Şagirdlərin Siyahısı</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-50 text-sky-800 border border-sky-200">
                    {students.length} şagird göstərilir
                  </span>
                  {selectedRegistryStudentIds.size > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-300 animate-pulse">
                      {selectedRegistryStudentIds.size} şagird seçilib
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* 1. Seçilmiş Şagirdləri Sil Düyməsi */}
                  {selectedRegistryStudentIds.size > 0 && (
                    <button
                      type="button"
                      onClick={handleBulkDeleteSelected}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer animate-in fade-in"
                      title="Seçilmiş şagirdləri bazadan sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Seçilənləri Sil ({selectedRegistryStudentIds.size})</span>
                    </button>
                  )}

                  {/* 2. Filtrlənmiş Şagirdləri (Məs: 9-cu sinfi) Birdəfəlik Sil Düyməsi */}
                  {students.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDeleteCurrentFilteredStudents}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Hazırda göstərilən bütün şagirdləri bazadan sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {selectedGrade && selectedGrade !== 'all'
                          ? `${selectedGrade} Şagirdlərini Sil (${students.length})`
                          : `Siyahını Təmizlə (${students.length})`}
                      </span>
                    </button>
                  )}

                  {/* 3. Excel ilə Birbaşa İdxal Düyməsi */}
                  <label className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Excel ilə İdxal</span>
                    <input type="file" accept=".xlsx, .xls" onChange={handleExcelUpload} className="hidden" />
                  </label>

                  {/* 4. Excel İxrac Düyməsi */}
                  <button
                    onClick={handleExportDatabaseExcel}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Excel-ə İxrac Et</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[580px] overflow-y-auto scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white uppercase tracking-wider text-[11px] font-bold">
                    <tr>
                      <th className="py-2.5 px-2.5 w-8 text-center">
                        <input
                          type="checkbox"
                          checked={students.length > 0 && selectedRegistryStudentIds.size === students.length}
                          onChange={toggleSelectAllStudents}
                          className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                          title="Bütün siyahını seç / seçimi ləğv et"
                        />
                      </th>
                      <th className="py-2.5 px-2.5 w-10 text-center font-mono">№</th>
                      <th className="py-2.5 px-3">Şagirdin Adı, Soyadı</th>
                      <th className="py-2.5 px-3">Ata Adı</th>
                      <th className="py-2.5 px-2.5">Sinfi</th>
                      <th className="py-2.5 px-2.5 font-mono">FİN Kodu</th>
                      <th className="py-2.5 px-3 font-mono">UTİS Kodu</th>
                      <th className="py-2.5 px-3">Məktəb</th>
                      <th className="py-2.5 px-3">Rayon / Şəhər</th>
                      <th className="py-2.5 px-2.5 text-right">Əməliyyat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {loading ? (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
                          Məlumatlar yüklənir...
                        </td>
                      </tr>
                    ) : students.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-slate-500">
                          Seçilmiş filtrlərə uyğun heç bir şagird tapılmadı.
                        </td>
                      </tr>
                    ) : (
                      students.map((st, idx) => {
                        const isSelected = selectedRegistryStudentIds.has(st.id);
                        return (
                          <tr
                            key={st.id}
                            className={`transition-colors select-none text-[12px] ${
                              isSelected
                                ? 'bg-rose-50/90 hover:bg-rose-100/80 text-rose-950 font-medium'
                                : 'hover:bg-sky-50/80 even:bg-sky-50/20'
                            }`}
                          >
                            <td className="py-2 px-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectStudent(st.id)}
                                className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                              />
                            </td>
                            <td className="py-2 px-2.5 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">{st.full_name}</td>
                            <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">{st.father_name || '—'}</td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-sky-50 text-sky-900 border border-sky-100">
                              {st.grade_class || '—'}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 font-mono text-slate-700 whitespace-nowrap">
                            {st.fin_code ? (
                              <span className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200 font-bold text-[11px]">
                                {st.fin_code}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">—</span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono font-medium whitespace-nowrap">
                            {st.utis_code ? (
                              <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px] font-bold">
                                {st.utis_code}
                              </span>
                            ) : (
                              <span className="text-rose-600 text-[10px] bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 font-bold">
                                UTİS Yoxdur
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-700 max-w-xs truncate" title={st.school_name}>
                            {st.school_name || '—'}
                          </td>
                          <td className="py-2 px-3 text-slate-600 text-[11px] whitespace-nowrap">
                            <div>{st.district || '—'}</div>
                            {st.settlement && <div className="text-slate-400 text-[10px]">{st.settlement}</div>}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingStudent(st);
                                  setStudentForm({
                                    first_name: st.first_name || st.full_name?.split(' ')[0] || '',
                                    last_name: st.last_name || st.full_name?.split(' ')[1] || '',
                                    father_name: st.father_name || '',
                                    fin_code: st.fin_code || '',
                                    utis_code: st.utis_code || '',
                                    grade_class: st.grade_class || 'IX sinif',
                                    district: st.district || 'Babək rayonu',
                                    settlement: st.settlement || 'Cəhri qəsəbəsi',
                                    school_name: st.school_name || 'Q.Sadiqov adına Cəhri qəsəbə 2 №-li tam orta məktəb'
                                  });
                                  setShowAddStudentModal(true);
                                }}
                                className="p-1.5 hover:bg-sky-50 text-slate-400 hover:text-sky-700 rounded-lg transition-colors cursor-pointer"
                                title="Redaktə et"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteStudent(st.id, st.full_name)}
                                className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                                title="Sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: MƏKTƏBLƏR BAZASI (BÜTÜN AZƏRBAYCAN MƏKTƏB REYESTRİ)                   */}
        {/* ========================================================================= */}
        {activeMainTab === 'schools' && (
          <div className="space-y-6">

            {/* MƏKTƏB STATİSTİKA KARTLARI */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Ümumi Məktəblər</span>
                <p className="text-xl sm:text-2xl font-black text-sky-950 mt-1">{schools.length}</p>
                <span className="text-[10px] text-sky-700 font-bold">Bütün Azərbaycan üzrə</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Əhatə Olunan Rayonlar</span>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                  {new Set(schools.map(s => s.district).filter(Boolean)).size} / {districts.length}
                </p>
                <span className="text-[10px] text-emerald-700 font-bold">14 İqtisadi Zona</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Lisey və Gimnaziyalar</span>
                <p className="text-xl sm:text-2xl font-black text-blue-700 mt-1">
                  {schools.filter(s => s.school_type === 'lisey' || s.school_type === 'gimnaziya').length}
                </p>
                <span className="text-[10px] text-blue-700 font-bold">Xüsusi tipli müəssisələr</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Filtrə Uyğun Məktəblər</span>
                <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">{filteredSchools.length}</p>
                <span className="text-[10px] text-slate-500">Cari seçim üzrə</span>
              </div>
            </div>

            {/* FİLTR VƏ ƏMƏLİYYATLAR PANELİ */}
            <div className="bg-white border border-sky-100 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-sky-100 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-700" />
                  <h3 className="text-sm font-black text-sky-950">Azərbaycan Məktəblər Reyestri və Axtarış</h3>
                </div>

                {/* Əməliyyat Düymələri: Əlavə et, Excel idxal, Excel ixrac, Şablon */}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    ref={schoolFileInputRef}
                    onChange={handleSchoolsExcelUpload}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />
                  <button
                    onClick={() => setShowAddSchoolModal(true)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Yeni Məktəb</span>
                  </button>
                  <button
                    onClick={() => schoolFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-700" />
                    <span>Excel ilə İdxal</span>
                  </button>
                  <button
                    onClick={handleDownloadSchoolTemplate}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Excel şablonunu endir"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Şablon Endir</span>
                  </button>
                  <button
                    onClick={handleExportSchoolsExcel}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                    <span>Excel İxrac ({filteredSchools.length})</span>
                  </button>
                </div>
              </div>

              {/* VAHİD AXTARIŞ PANELİ */}
              <div className="bg-sky-50/50 border border-sky-200/80 rounded-xl p-3.5 space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-sky-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={schoolSearchQuery}
                    onChange={(e) => setSchoolSearchQuery(e.target.value)}
                    placeholder="Məktəb adı, nömrəsi (məs: 148, 135, 35, 15, 106), şəhər, rayon və ya qəsəbə/kənd üzrə axtar..."
                    className="w-full pl-10 pr-10 py-2.5 bg-white border border-sky-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 shadow-2xs"
                  />
                  {schoolSearchQuery && (
                    <button
                      onClick={() => setSchoolSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 px-1 gap-2">
                  <span>Ölkə üzrə bütün məktəblər Azərbaycan əlifbası ilə <strong>A-dan Z-yə</strong> vahid siyahıda sıralanmışdır (Tələb 1.2).</span>
                  <div className="flex items-center gap-2">
                    {schoolSearchQuery && (
                      <button
                        onClick={() => setSchoolSearchQuery('')}
                        className="text-xs text-sky-700 hover:text-blue-800 underline cursor-pointer"
                      >
                        Axtarışı sıfırla
                      </button>
                    )}
                    <span className="text-emerald-700 font-bold font-mono">Tapıldı: {filteredSchools.length} məktəb</span>
                  </div>
                </div>
              </div>
            </div>

            {/* MƏKTƏBLƏR CƏDVƏLİ (VAHİD REYESTR FORMASI) */}
            <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-sky-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-700" />
                  <h4 className="text-sm font-black text-sky-950">Naxçıvan Muxtar Respublikasının Məktəbləri (Vahid Siyahı)</h4>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-sky-50 text-sky-800 font-mono font-bold border border-sky-200">
                    {filteredSchools.length} məktəb
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white uppercase text-[11px] tracking-wider font-bold">
                      <th className="py-3 px-3 w-12 text-center font-bold">№</th>
                      <th className="py-3 px-4 font-bold">Vahid Reyestr Adı (Şəhər / Rayon – Məktəb)</th>
                      <th className="py-3 px-3 font-bold text-center">Rəsmi UTİS Kodu</th>
                      <th className="py-3 px-3 font-bold">Rayon / Şəhər</th>
                      <th className="py-3 px-3 font-bold text-center">Tipi</th>
                      <th className="py-3 px-3 font-bold text-center">Şagird Sayı</th>
                      <th className="py-3 px-3 text-center font-bold">Əməliyyat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {filteredSchools.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          Axtarış sorğusuna uyğun heç bir məktəb tapılmadı
                        </td>
                      </tr>
                    ) : (
                      filteredSchools.map((school, idx) => (
                        <tr key={school.id} className="hover:bg-sky-50/80 transition-colors even:bg-sky-50/20">
                          <td className="py-3 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 flex items-center gap-2">
                              <Building2 className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                              <span className="text-slate-900">{formatSchoolUnifiedName(school)}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-bold text-emerald-700">
                            {school.utis_code ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                                {school.utis_code}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-700">
                            <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-900 border border-sky-100 text-[11px] font-semibold">
                              {school.district || '—'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                              school.school_type === 'lisey' || school.school_type === 'gimnaziya'
                                ? 'bg-blue-50 text-blue-900 border border-blue-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {school.school_type === 'tam_orta' ? 'Tam orta' :
                               school.school_type === 'umumi_orta' ? 'Ümumi orta' :
                               school.school_type === 'ibtidai' ? 'İbtidai' :
                               school.school_type === 'lisey' ? 'Lisey' :
                               school.school_type === 'gimnaziya' ? 'Gimnaziya' :
                               school.school_type === 'ozel' ? 'Özəl' : (school.school_type || 'Tam orta')}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-100 text-sky-900 border border-sky-200">
                              {school.student_count || 0}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => handleDeleteSchool(school.id, school.name)}
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                              title="Məktəbi sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: SINAQ İMTAHANLARI VƏ CANLI UTİS SORĞUSU                              */}
        {/* ========================================================================= */}
        {activeMainTab === 'exams' && (
          <div className="space-y-6">

            {/* 1. İMTAHAN SEÇİMİ */}
            <div className="bg-white border border-sky-100 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-sky-100 text-sky-800 flex items-center justify-center text-xs font-black">1</div>
                  <h3 className="text-sm font-black text-sky-950">Sınaq İmtahanını Seçin (Nazirliyin Rəsmi Siyahısı)</h3>
                </div>
                <button
                  onClick={loadExams}
                  disabled={loadingExams}
                  className="p-1.5 hover:bg-sky-50 rounded-lg text-slate-500 hover:text-sky-700 flex items-center gap-1 text-xs cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingExams ? 'animate-spin text-sky-600' : ''}`} />
                  <span>Yenilə</span>
                </button>
              </div>

              <select
                value={selectedExamId}
                onChange={(e) => {
                  setSelectedExamId(e.target.value);
                  const found = availableExams.find(ex => ex.id === e.target.value);
                  if (found) setSelectedExamTitle(found.title);
                }}
                className="w-full bg-white border border-sky-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600 font-bold shadow-2xs"
              >
                {availableExams.map(ex => (
                  <option key={ex.id} value={ex.id}>№{ex.id} • {ex.title}</option>
                ))}
              </select>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Rəsmi mənbə: <a href={examSourceUrl} target="_blank" rel="noreferrer" className="text-sky-700 underline font-medium">{examSourceUrl}</a></span>
                <span>Seçilmiş İmtahan Kodu: <strong className="text-sky-950 font-mono">{selectedExamId}</strong></span>
              </div>
            </div>

            {/* 2. DİNAMİK BAZADAN RAYON, MƏKTƏB VƏ ŞAGİRD SEÇİLMƏSİ */}
            <div className="bg-white border border-sky-100 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-sky-100 text-sky-800 flex items-center justify-center text-xs font-black">2</div>
                  <h3 className="text-sm font-black text-sky-950">Şagirdlərin Seçilməsi (Rayon və Məktəbə görə)</h3>
                </div>
                <div className="text-xs text-slate-500">
                  Seçilib: <strong className="text-sky-800 font-mono font-bold">{selectedStudentIds.size}</strong> / {examStudentsList.length} şagird
                </div>
              </div>

              {/* Filtr Zolağı: Rayon, Məktəb, Sinif */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Rayon / Şəhər Seçin:</label>
                  <select
                    value={examDistrict}
                    onChange={(e) => {
                      const newDist = e.target.value;
                      setExamDistrict(newDist);
                      setExamSchool('all');
                    }}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 font-semibold shadow-2xs"
                  >
                    <option value="all">Bütün Rayon və Şəhərlər ({districts.length})</option>
                    {districts.map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Məktəb Seçin:</label>
                  <select
                    value={examSchool}
                    onChange={(e) => setExamSchool(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 font-semibold shadow-2xs"
                  >
                    <option value="all">Bütün Məktəblər ({examFilteredSchools.length})</option>
                    {examFilteredSchools.map(s => (
                      <option key={s.id} value={s.name}>
                        {formatSchoolUnifiedName(s)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Sinif Seçin:</label>
                  <select
                    value={examGrade}
                    onChange={(e) => setExamGrade(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 font-semibold shadow-2xs"
                  >
                    <option value="all">Bütün Siniflər</option>
                    {ROMAN_CLASSES.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Seçim Düymələri */}
              <div className="flex items-center justify-between pt-2 border-t border-sky-100">
                <div className="flex items-center gap-2">
                  <button
                    onClick={selectAllStudents}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 transition-colors cursor-pointer"
                  >
                    Hamısını Seç (UTİS kodlu)
                  </button>
                  <button
                    onClick={deselectAllStudents}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                  >
                    Seçimi Təmizlə
                  </button>
                </div>

                {/* ƏSAS ƏMƏLİYYAT DÜYMƏSİ: NƏTİCƏLƏRİ ƏLDƏ ET VƏ REGİONAL STATİSTİKAYA GÖNDƏR */}
                <div className="flex items-center gap-2 flex-wrap">
                  {isQuerying ? (
                    <button
                      onClick={() => setCancelRequested(true)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs flex items-center gap-2 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Sorğunu Dayandır</span>
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleRunBatchExamQuery}
                        disabled={selectedStudentIds.size === 0}
                        className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-md shadow-sky-600/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                      >
                        <Globe className="w-4 h-4" />
                        <span>Nəticələri Avtomatik Əldə Et ({selectedStudentIds.size} şagird)</span>
                      </button>

                      {liveResults.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSyncLiveResultsToRegionalStats()}
                          disabled={syncingToRegionalStats}
                          className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 active:scale-95 text-white shadow-md shadow-orange-500/25 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                          title="Əldə edilmiş sınaq nəticələrini Regional Statistika və Akademik Reytinq sisteminə göndər"
                        >
                          {syncingToRegionalStats ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                          <span>Regional Statistikaya Göndər</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* TƏLƏB 2.4: ŞAGİRDLƏRİN SİYAHISI EXCEL CƏDVƏLİ FORMASINDA */}
              <div className="overflow-x-auto border border-sky-100 rounded-2xl bg-white shadow-xs max-h-80 overflow-y-auto scrollbar-thin">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white font-bold uppercase text-[11px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={
                            examStudentsList.length > 0 &&
                            examStudentsList.every(s => !s.utis_code || selectedStudentIds.has(s.id))
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              const sIds = new Set<string>();
                              examStudentsList.forEach(s => {
                                if (s.utis_code && s.utis_code.trim()) sIds.add(s.id);
                              });
                              setSelectedStudentIds(sIds);
                            } else {
                              setSelectedStudentIds(new Set());
                            }
                          }}
                          className="w-3.5 h-3.5 rounded text-sky-600 cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-2.5 w-12 text-center font-mono">№</th>
                      <th className="py-2.5 px-3">Adı</th>
                      <th className="py-2.5 px-3">Soyadı</th>
                      <th className="py-2.5 px-3">Ata adı</th>
                      <th className="py-2.5 px-3 text-center">Sinif</th>
                      <th className="py-2.5 px-3 font-mono text-center">UTİS kodu</th>
                      <th className="py-2.5 px-3 font-mono text-center">FİN kodu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {examStudentsList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-500">
                          Seçilmiş məktəb və sinif üzrə şagird tapılmadı
                        </td>
                      </tr>
                    ) : (
                      examStudentsList.map((st, idx) => {
                        const isSelected = selectedStudentIds.has(st.id);
                        const hasUtis = !!(st.utis_code && st.utis_code.trim().length >= 4);

                        const nameParts = (st.full_name || '').split(' ');
                        const fName = st.first_name || nameParts[0] || '';
                        const lName = st.last_name || nameParts.slice(1).join(' ') || '';
                        const fatherName = st.father_name || '—';

                        return (
                          <tr
                            key={st.id}
                            onClick={() => hasUtis && toggleStudentSelection(st.id)}
                            className={`transition-colors cursor-pointer text-xs select-none ${
                              !hasUtis
                                ? 'opacity-40 bg-slate-50 text-slate-400 cursor-not-allowed'
                                : isSelected
                                ? 'bg-sky-50 font-bold text-sky-950'
                                : 'hover:bg-sky-50/60 text-slate-800 even:bg-sky-50/20'
                            }`}
                          >
                            <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={!hasUtis}
                                onChange={() => hasUtis && toggleStudentSelection(st.id)}
                                className="w-3.5 h-3.5 rounded text-sky-600 cursor-pointer"
                              />
                            </td>
                            <td className="py-2 px-2.5 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">{fName}</td>
                            <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">{lName}</td>
                            <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">{fatherName}</td>
                            <td className="py-2 px-3 text-center whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-50 text-sky-900 border border-sky-100">
                                {st.grade_class}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono text-center whitespace-nowrap">
                              {hasUtis ? (
                                <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{st.utis_code}</span>
                              ) : (
                                <span className="text-rose-600 text-[11px] font-bold">Yoxdur</span>
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono text-center text-slate-700 whitespace-nowrap">
                              {st.fin_code ? <span className="font-bold">{st.fin_code}</span> : '—'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. İRƏLİLƏYİŞ PANELİ VƏ STATUS KARTLARI */}
            {(isQuerying || liveResults.length > 0) && (
              <div className="bg-white border border-sky-100 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-sky-700" />
                    <h3 className="text-sm font-black text-sky-950">Sorğunun Gedişatı və Nəticə Göstəriciləri</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-sky-700">{queryProgress.percentage}%</span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-sky-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-sky-600 to-blue-700 h-full transition-all duration-300"
                    style={{ width: `${queryProgress.percentage}%` }}
                  />
                </div>

                {isQuerying && (
                  <p className="text-xs text-slate-500 font-medium">
                    Hal-hazırda yoxlanılır: <strong className="text-sky-950 font-bold">{queryProgress.currentStudentName}</strong>
                  </p>
                )}

                {/* 5 Status Kartı */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
                  <div className="bg-white border border-sky-100 rounded-xl p-3 text-center shadow-2xs">
                    <span className="text-[11px] text-slate-500 font-semibold">Ümumi Say</span>
                    <p className="text-lg font-black text-sky-950 mt-0.5">{queryProgress.total}</p>
                  </div>
                  <div className="bg-white border border-sky-100 rounded-xl p-3 text-center shadow-2xs">
                    <span className="text-[11px] text-slate-500 font-semibold">Yoxlanılan</span>
                    <p className="text-lg font-black text-sky-700 mt-0.5">{queryProgress.checked}</p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center shadow-2xs">
                    <span className="text-[11px] text-emerald-800 font-semibold">Tapılan Nəticə</span>
                    <p className="text-lg font-black text-emerald-700 mt-0.5">{queryProgress.found}</p>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center shadow-2xs">
                    <span className="text-[11px] text-amber-800 font-semibold">Tapılmadı</span>
                    <p className="text-lg font-black text-amber-700 mt-0.5">{queryProgress.notFound}</p>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center col-span-2 sm:col-span-1 shadow-2xs">
                    <span className="text-[11px] text-rose-800 font-semibold">Xətalı Sorğu</span>
                    <p className="text-lg font-black text-rose-700 mt-0.5">{queryProgress.errors}</p>
                  </div>
                </div>

                {/* NƏTİCƏLƏR GƏLDİKDƏN SONRA REGİONAL STATİSTİKAYA GÖNDƏR BLOKU */}
                {queryProgress.found > 0 && !isQuerying && (
                  <div className="mt-3 p-3.5 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border border-orange-200/90 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in fade-in">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Sparkles className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-orange-950">
                          {queryProgress.found} şagirdin sınaq balı uğurla tapıldı!
                        </h4>
                        <p className="text-[11px] text-orange-800 font-medium">
                          Bu nəticələri birbaşa «Regional Statistika və Akademik Reytinq» sisteminə göndərə bilərsiniz.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleSyncLiveResultsToRegionalStats()}
                        disabled={syncingToRegionalStats}
                        className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 active:scale-95 text-white shadow-md shadow-orange-500/25 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {syncingToRegionalStats ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Regional Statistikaya Göndər</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onNavigateTab) onNavigateTab('regional_stats');
                          else setActiveMainTab('stats');
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                        <span>Reytinqə Bax →</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. ƏLDƏ EDİLMİŞ CANLI NƏTİCƏLƏR CƏDVƏLİ */}
            {liveResults.length > 0 && (
              <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs space-y-3">
                <div className="p-4 border-b border-sky-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-sky-950">Əldə Edilmiş Sınaq Nəticələri</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-50 text-sky-800 border border-sky-200">
                      {liveResults.length} nəticə
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleSyncLiveResultsToRegionalStats()}
                      disabled={syncingToRegionalStats}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-600 hover:to-amber-600 active:scale-95 text-white shadow-md shadow-orange-500/25 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                      title="Bütün əldə edilmiş sınaq nəticələrini Regional Statistika və Akademik Reytinq sisteminə göndər"
                    >
                      {syncingToRegionalStats ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Regional Statistikaya Göndər</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (onNavigateTab) onNavigateTab('regional_stats');
                        else setActiveMainTab('stats');
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      title="Regional Statistika və Akademik Reytinq səhifəsini aç"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      <span>Reytinqə Bax →</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => exportMinistryExamResultsToExcel(liveResults, selectedExamTitle, examGrade)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel-ə İxrac (.xlsx)</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-2.5 px-3 w-12 text-center">№</th>
                        <th className="py-2.5 px-4">Şagirdin Adı, Soyadı</th>
                        <th className="py-2.5 px-3">Sinfi</th>
                        <th className="py-2.5 px-4">UTİS Kodu</th>
                        <th className="py-2.5 px-4">İmtahanın Adı</th>
                        <th className="py-2.5 px-3 text-center">Topladığı Ümumi Bal</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3 text-right">Əməliyyat / Reytinq</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100/70 font-normal">
                      {liveResults.map((r, idx) => (
                        <tr key={r.student_id || idx} className="hover:bg-sky-50/80 transition-colors even:bg-sky-50/20">
                          <td className="py-2.5 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                          <td className="py-2.5 px-4 font-bold text-slate-900">{r.student_name}</td>
                          <td className="py-2.5 px-3 text-slate-700 font-semibold">{r.grade || '—'}</td>
                          <td className="py-2.5 px-4 font-mono font-bold text-sky-800">{r.utis_code}</td>
                          <td className="py-2.5 px-4 text-slate-700 max-w-xs truncate" title={r.exam_title}>{r.exam_title}</td>
                          <td className="py-2.5 px-3 text-center">
                            {r.status === 'found' && r.score !== null ? (
                              <div className="flex flex-col items-center">
                                <span className="px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs">
                                  {r.score} bal
                                </span>
                                {r.total_net !== undefined && r.total_net !== null && (
                                  <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                                    Net: {r.total_net}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 font-mono">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {r.status === 'found' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Tapıldı
                              </span>
                            ) : r.status === 'not_found' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Nəticə tapılmadı
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200" title={r.error_message}>
                                Xəta baş verdi
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {r.status === 'found' && (
                                <button
                                  type="button"
                                  onClick={() => handleSyncLiveResultsToRegionalStats(r.student_id)}
                                  disabled={syncingToRegionalStats}
                                  className="px-2 py-1 rounded text-[10px] font-bold bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-colors cursor-pointer inline-flex items-center gap-1 active:scale-95 disabled:opacity-50"
                                  title="Bu şagirdin nəticəsini Regional Reytinqə göndər"
                                >
                                  <Send className="w-3 h-3 text-orange-600" />
                                  <span>Reytinqə Göndər</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleRetrySingle(r)}
                                className="px-2 py-1 rounded text-[10px] font-bold text-sky-700 hover:text-white hover:bg-sky-700 border border-sky-200 transition-colors cursor-pointer"
                                title="Təkrar yoxla"
                              >
                                Yenilə
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: REGİONAL STATİSTİKA VƏ REYTİNQ                                      */}
        {/* ========================================================================= */}
        {activeMainTab === 'stats' && (
          <div className="space-y-6">

            {/* KPI İCMAL KARTLARI */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Ümumi Məktəblər</span>
                <p className="text-xl sm:text-2xl font-black text-sky-950 mt-1">{regionalStatsData.overview?.total_schools || schools.length}</p>
                <span className="text-[10px] text-sky-700 font-bold">Azərbaycan üzrə</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Ümumi Şagirdlər</span>
                <p className="text-xl sm:text-2xl font-black text-sky-950 mt-1">{regionalStatsData.overview?.total_students || totalStudentsCount}</p>
                <span className="text-[10px] text-blue-700 font-bold">Reyestrdə aktiv</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Yoxlanılan Sınaq Nəticələri</span>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">{historyStats?.total || 0}</p>
                <span className="text-[10px] text-emerald-700 font-bold">{historyStats?.participated_count || 0} iştirakçı</span>
              </div>
              <div className="bg-white border border-sky-100 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-slate-500 font-semibold">Orta Sınaq Balı</span>
                <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">{historyStats?.avg_score || 0}</p>
                <span className="text-[10px] text-slate-500">Ən yüksək: {historyStats?.max_score || 0}</span>
              </div>
            </div>

            {/* MƏKTƏBLƏRİN REYTİNQ CƏDVƏLİ */}
            <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-sky-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-sky-950">Məktəblərin Şagird və Sınaq Reytinqi</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Məktəblər üzrə şagird sayı, toplanmış nəticələr və orta bal sıralaması</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white uppercase tracking-wider text-[11px] font-bold">
                      <th className="py-3 px-3 w-12 text-center">№</th>
                      <th className="py-3 px-4">Məktəbin Adı</th>
                      <th className="py-3 px-4">Rayon / Şəhər</th>
                      <th className="py-3 px-3">Kənd / Qəsəbə</th>
                      <th className="py-3 px-3 text-center">UTİS Kodu</th>
                      <th className="py-3 px-3 text-center">Şagird Sayı</th>
                      <th className="py-3 px-3 text-center">Orta Bal</th>
                      <th className="py-3 px-3 text-center">Ən Yüksək</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {(regionalStatsData.schools || schools).map((sch: any, idx: number) => (
                      <tr key={sch.id || idx} className="hover:bg-sky-50/80 transition-colors even:bg-sky-50/20">
                        <td className="py-3 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{sch.name || sch.school_name}</td>
                        <td className="py-3 px-4 text-slate-700">{sch.district}</td>
                        <td className="py-3 px-3 text-slate-600">{sch.settlement || '—'}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-emerald-700">{sch.utis_code || '—'}</td>
                        <td className="py-3 px-3 text-center font-bold text-sky-950">{sch.student_count || 0}</td>
                        <td className="py-3 px-3 text-center font-mono text-amber-700 font-bold">{sch.avg_score ? Number(sch.avg_score).toFixed(1) : '—'}</td>
                        <td className="py-3 px-3 text-center font-mono text-emerald-700 font-bold">{sch.max_score ? sch.max_score : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RAYONLAR ÜZRƏ MÜQAYİSƏ CƏDVƏLİ */}
            <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-sky-100">
                <h3 className="text-sm font-black text-sky-950">Rayon və Şəhərlər üzrə Müqayisəli Təhlil</h3>
                <p className="text-xs text-slate-500 mt-0.5">Azərbaycanın rayonları üzrə məktəb, şagird və imtahan aktivliyi</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white uppercase tracking-wider text-[11px] font-bold">
                      <th className="py-3 px-3 w-12 text-center">№</th>
                      <th className="py-3 px-4">Rayon / Şəhər</th>
                      <th className="py-3 px-4">İqtisadi / Regional Zona</th>
                      <th className="py-3 px-3 text-center">Məktəb Sayı</th>
                      <th className="py-3 px-3 text-center">Şagird Sayı</th>
                      <th className="py-3 px-3 text-center">Sınaq Nəticələri</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {(regionalStatsData.districts || districts).map((dst: any, idx: number) => (
                      <tr key={dst.id || idx} className="hover:bg-sky-50/80 transition-colors even:bg-sky-50/20">
                        <td className="py-3 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{dst.name || dst.district_name}</td>
                        <td className="py-3 px-4 text-slate-600">{dst.parent_region || 'Azərbaycan'}</td>
                        <td className="py-3 px-3 text-center font-mono text-sky-700 font-bold">{dst.school_count || 0}</td>
                        <td className="py-3 px-3 text-center font-mono text-emerald-700 font-bold">{dst.student_count || 0}</td>
                        <td className="py-3 px-3 text-center font-mono text-amber-700 font-bold">{dst.exam_results_count || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: EXCEL İLƏ İDXAL VƏ İXRAC                                            */}
        {/* ========================================================================= */}
        {activeMainTab === 'excel' && (
          <div className="space-y-6">

            <div className="bg-white border border-sky-100 rounded-2xl p-6 shadow-xs space-y-6">
              <div>
                <h3 className="text-base font-black text-sky-950">Excel ilə Alternativ Şagird və Məktəb İdxalı</h3>
                <p className="text-xs text-slate-500 mt-1">
                  UTİS portalına rəsmi birbaşa qoşulma olmadığı hallarda və ya yeni məktəb qoşulduqda şagird bazasını Excel (.xlsx / .xls) faylından bir kliklə bazaya əlavə edə bilərsiniz.
                </p>
              </div>

              {/* TƏLƏB 8 ÜZRƏ TƏLİMAT VƏ ŞABLON */}
              <div className="bg-sky-50/50 border border-sky-200/80 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-sky-800 uppercase tracking-wider">Excel Faylında Tələb Olunan Sütunlar:</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-700">
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">1. Adı</div>
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">2. Soyadı</div>
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">3. Ata adı</div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold shadow-2xs">4. UTİS kodu (Əsas)</div>
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">5. Sinfi (məs: IX sinif)</div>
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">6. Məktəb adı</div>
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">7. Rayon / Şəhər</div>
                  <div className="p-2.5 rounded-xl bg-white border border-sky-100 font-semibold shadow-2xs">8. Kənd / Qəsəbə</div>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={handleDownloadTemplate}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-sky-50 text-sky-800 border border-sky-200 flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Download className="w-4 h-4 text-sky-700" />
                    <span>Nümunəvi Excel Şablonunu Yüklə (.xlsx)</span>
                  </button>
                </div>
              </div>

              {/* FAYL YÜKLƏMƏ SAHƏSİ */}
              <div className="border-2 border-dashed border-sky-200 hover:border-sky-400 rounded-3xl p-8 text-center transition-colors bg-sky-50/20">
                <Upload className="w-10 h-10 text-sky-600 mx-auto mb-3" />
                <p className="text-sm font-bold text-sky-950 mb-1">Excel faylınızı buraya sürükləyin və ya seçin</p>
                <p className="text-xs text-slate-400 mb-4">Dəstəklənən formatlar: .xlsx, .xls (Maksimum 10,000 sətir)</p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleExcelUpload}
                  accept=".xlsx, .xls"
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-md shadow-sky-600/20 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Kompüterdən Fayl Seçin</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: NAZİRLİK UTİS GATEWAY VƏ TƏNZİMLƏMƏLƏR                               */}
        {/* ========================================================================= */}
        {activeMainTab === 'gateway' && (
          <div className="space-y-6">

            {/* RƏSMİ İCAZƏ VƏ HÜQUQİ STATUS XƏBƏRDARLIĞI */}
            <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-sky-800">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-black uppercase tracking-wider">Azərbaycan Respublikası Elm və Təhsil Nazirliyi UTİS İnteqrasiya Protokolu</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Elm və Təhsil Nazirliyinin dövlət təhlükəsizlik və fərdi məlumatların qorunması qaydalarına əsasən, mərkəzləşdirilmiş UTİS sisteminə birbaşa çıxış rəsmi dövlət akkreditasiyası, ikitərəfli müqavilə və təhlükəsizlik tokeni (API Açarı) ilə təmin olunur.
              </p>
              <div className="p-3 bg-white rounded-xl border border-sky-200 text-[11px] text-slate-600 flex items-center justify-between shadow-2xs">
                <span>Rəsmi İnteqrasiya Hazırlığı: <strong className="text-emerald-700">Tam Hazır (Level 4 Ready)</strong></span>
                <span>Təşkilat Kodu: <strong className="text-sky-950 font-mono font-bold">{orgCode}</strong></span>
              </div>
            </div>

            {/* GATEWAY VƏ SİNXRONLAŞDIRMA FORMASI */}
            <div className="bg-white border border-sky-100 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-sky-100 pb-3">
                <h3 className="text-sm font-black text-sky-950">İnteqrasiya Qapısı Parametrləri</h3>
                <button
                  onClick={handleTriggerSync}
                  disabled={isSyncing}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-xs flex items-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Sinxronlaşdırılır...' : 'İndi Sinxronlaşdır'}</span>
                </button>
              </div>

              {syncStatusMsg && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 font-medium">
                  {syncStatusMsg}
                </div>
              )}

              <form onSubmit={handleSaveUtisSettings} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">UTİS Mərkəzi Gateway URL:</label>
                    <input
                      type="url"
                      value={gatewayUrl}
                      onChange={(e) => setGatewayUrl(e.target.value)}
                      className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-mono shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Sınaq İmtahanları Mənbə URL:</label>
                    <input
                      type="url"
                      value={examSourceUrl}
                      onChange={(e) => setExamSourceUrl(e.target.value)}
                      className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-mono shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Təşkilatın UTİS Kodu:</label>
                    <input
                      type="text"
                      value={orgCode}
                      onChange={(e) => setOrgCode(e.target.value)}
                      className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-mono shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Rəsmi API Açarı (Token):</label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Nazirlik tərəfindən təqdim edilən token"
                      className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 font-mono shadow-2xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end pt-3">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs cursor-pointer"
                  >
                    Tənzimləmələri Saxla
                  </button>
                </div>
              </form>
            </div>

            {/* SİNXRONLAŞDIRMA TARİXÇƏSİ */}
            <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-sky-100">
                <h3 className="text-sm font-black text-sky-950">Sinxronlaşdırma Tarixçəsi</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white uppercase tracking-wider text-[11px] font-bold">
                      <th className="py-3 px-4">Tarix</th>
                      <th className="py-3 px-4">Növ</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Sinxron Qeydlər</th>
                      <th className="py-3 px-4">Qeyd və Nəticə</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {syncHistory.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400">Hələ ki, sinxronlaşdırma qeydi yoxdur.</td>
                      </tr>
                    ) : (
                      syncHistory.map((sh, idx) => (
                        <tr key={sh.id || idx} className="hover:bg-sky-50/80 transition-colors even:bg-sky-50/20">
                          <td className="py-3 px-4 font-mono text-slate-700">
                            {new Date(sh.created_at).toLocaleString('az-AZ')}
                          </td>
                          <td className="py-3 px-4 text-slate-800 font-semibold">{sh.sync_type}</td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Uğurlu
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-bold text-sky-950">{sh.total_synced}</td>
                          <td className="py-3 px-4 text-slate-600 text-xs">{sh.notes}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: YENİ VƏ YA REDAKTƏ EDİLƏN ŞAGİRD                                 */}
      {/* ========================================================================= */}
      {showAddStudentModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-sky-100 rounded-3xl w-full max-w-lg p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-base font-black text-sky-950">
                {editingStudent ? 'Şagird Məlumatlarını Redaktə Et' : 'Yeni Şagird Əlavə Et'}
              </h3>
              <button
                onClick={() => {
                  setShowAddStudentModal(false);
                  setEditingStudent(null);
                }}
                className="p-1.5 hover:bg-sky-50 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Adı:</label>
                  <input
                    type="text"
                    required
                    value={studentForm.first_name}
                    onChange={(e) => setStudentForm({ ...studentForm, first_name: e.target.value })}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Soyadı:</label>
                  <input
                    type="text"
                    required
                    value={studentForm.last_name}
                    onChange={(e) => setStudentForm({ ...studentForm, last_name: e.target.value })}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Ata Adı:</label>
                  <input
                    type="text"
                    value={studentForm.father_name}
                    onChange={(e) => setStudentForm({ ...studentForm, father_name: e.target.value })}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">FİN Kodu (7 simvol):</label>
                  <input
                    type="text"
                    maxLength={7}
                    value={studentForm.fin_code}
                    onChange={(e) => setStudentForm({ ...studentForm, fin_code: e.target.value.toUpperCase() })}
                    placeholder="Məs: 7ABC123"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-sky-800 font-mono font-bold focus:outline-none focus:border-blue-600 uppercase shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">UTİS Kodu (7 rəqəmli):</label>
                  <input
                    type="text"
                    required
                    value={studentForm.utis_code}
                    onChange={(e) => setStudentForm({ ...studentForm, utis_code: e.target.value })}
                    placeholder="Məs: 4709365"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-emerald-700 font-mono font-bold focus:outline-none focus:border-emerald-600 shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Sinfi:</label>
                  <select
                    value={studentForm.grade_class}
                    onChange={(e) => setStudentForm({ ...studentForm, grade_class: e.target.value })}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                  >
                    {ROMAN_CLASSES.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Rayon / Şəhər:</label>
                  <select
                    value={studentForm.district}
                    onChange={(e) => setStudentForm({ ...studentForm, district: e.target.value })}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                  >
                    {districts.map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Kənd və ya Qəsəbə:</label>
                <input
                  type="text"
                  value={studentForm.settlement}
                  onChange={(e) => setStudentForm({ ...studentForm, settlement: e.target.value })}
                  placeholder="Məs: Cəhri qəsəbəsi, Şıxmahmud kəndi"
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Məktəb:</label>
                <select
                  value={studentForm.school_name}
                  onChange={(e) => setStudentForm({ ...studentForm, school_name: e.target.value })}
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                >
                  {schools.map(s => (
                    <option key={s.id} value={s.name}>{s.name} ({s.district})</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-sky-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddStudentModal(false);
                    setEditingStudent(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  Ləğv Et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs cursor-pointer"
                >
                  {editingStudent ? 'Yadda Saxla' : 'Əlavə Et'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: YENİ MƏKTƏB ƏLAVƏ ET                                              */}
      {/* ========================================================================= */}
      {showAddSchoolModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-sky-100 rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-base font-black text-sky-950">Yeni Məktəb Əlavə Et</h3>
              <button onClick={() => setShowAddSchoolModal(false)} className="p-1.5 hover:bg-sky-50 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSchool} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Məktəbin Rəsmi Adı:</label>
                <input
                  type="text"
                  required
                  value={schoolForm.name}
                  onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                  placeholder="Məs: Şıxmahmud kənd tam orta məktəbi"
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Rayon / Şəhər:</label>
                <select
                  value={schoolForm.district}
                  onChange={(e) => setSchoolForm({ ...schoolForm, district: e.target.value })}
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                >
                  {districts.map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Kənd və ya Qəsəbə:</label>
                <input
                  type="text"
                  value={schoolForm.settlement}
                  onChange={(e) => setSchoolForm({ ...schoolForm, settlement: e.target.value })}
                  placeholder="Məs: Şıxmahmud kəndi"
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Məktəb UTİS Kodu:</label>
                  <input
                    type="text"
                    value={schoolForm.utis_code}
                    onChange={(e) => setSchoolForm({ ...schoolForm, utis_code: e.target.value })}
                    placeholder="Məs: 7002009"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-emerald-700 font-mono font-bold focus:outline-none focus:border-emerald-600 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Məktəb Tipi:</label>
                  <select
                    value={schoolForm.school_type}
                    onChange={(e) => setSchoolForm({ ...schoolForm, school_type: e.target.value })}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                  >
                    <option value="tam_orta">Tam orta</option>
                    <option value="umumi_orta">Ümumi orta</option>
                    <option value="lisey">Lisey</option>
                    <option value="gimnaziya">Gimnaziya</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-sky-100">
                <button
                  type="button"
                  onClick={() => setShowAddSchoolModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  Ləğv Et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
                >
                  Məktəbi Əlavə Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: YENİ RAYON / ŞƏHƏR ƏLAVƏ ET                                       */}
      {/* ========================================================================= */}
      {showAddDistrictModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-sky-100 rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-base font-black text-sky-950">Yeni Rayon / Şəhər Əlavə Et</h3>
              <button onClick={() => setShowAddDistrictModal(false)} className="p-1 hover:bg-sky-50 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDistrict} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Adı:</label>
                <input
                  type="text"
                  required
                  value={districtForm.name}
                  onChange={(e) => setDistrictForm({ ...districtForm, name: e.target.value })}
                  placeholder="Məs: Şuşa rayonu, Şəki şəhəri"
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Növü:</label>
                <select
                  value={districtForm.region_type}
                  onChange={(e) => setDistrictForm({ ...districtForm, region_type: e.target.value })}
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                >
                  <option value="rayon">Rayon</option>
                  <option value="seher">Şəhər</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">İqtisadi / Coğrafi Zona:</label>
                <input
                  type="text"
                  value={districtForm.parent_region}
                  onChange={(e) => setDistrictForm({ ...districtForm, parent_region: e.target.value })}
                  placeholder="Məs: Naxçıvan MR, Qarabağ, Bakı"
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-sky-100">
                <button
                  type="button"
                  onClick={() => setShowAddDistrictModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  Ləğv Et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs cursor-pointer"
                >
                  Rayon Əlavə Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: YENİ KƏND / QƏSƏBƏ ƏLAVƏ ET                                       */}
      {/* ========================================================================= */}
      {showAddSettlementModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-sky-100 rounded-3xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <h3 className="text-base font-black text-sky-950">Yeni Kənd / Qəsəbə Əlavə Et</h3>
              <button onClick={() => setShowAddSettlementModal(false)} className="p-1 hover:bg-sky-50 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettlement} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Aid Olduğu Rayon / Şəhər:</label>
                <select
                  value={settlementForm.district_name}
                  onChange={(e) => setSettlementForm({ ...settlementForm, district_name: e.target.value })}
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                >
                  {districts.map(d => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Kənd və ya Qəsəbə Adı:</label>
                <input
                  type="text"
                  required
                  value={settlementForm.name}
                  onChange={(e) => setSettlementForm({ ...settlementForm, name: e.target.value })}
                  placeholder="Məs: Şıxmahmud kəndi, Cəhri qəsəbəsi"
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Növü:</label>
                <select
                  value={settlementForm.settlement_type}
                  onChange={(e) => setSettlementForm({ ...settlementForm, settlement_type: e.target.value })}
                  className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600 shadow-2xs"
                >
                  <option value="kend">Kənd</option>
                  <option value="qesebe">Qəsəbə</option>
                  <option value="seher_merkezi">Şəhər Mərkəzi</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-sky-100">
                <button
                  type="button"
                  onClick={() => setShowAddSettlementModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  Ləğv Et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs cursor-pointer"
                >
                  Kənd/Qəsəbə Əlavə Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: UTİS-DƏN ŞAGİRDLƏRİN YÜKLƏNMƏSİ VƏ TƏSDİQ MODALI                 */}
      {/* ========================================================================= */}
      {showUtisImportModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-sky-100 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Başlığı */}
            <div className="p-4 sm:p-5 border-b border-sky-100 flex items-center justify-between gap-3 bg-sky-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-sky-950 flex items-center gap-2">
                    <span>Məktəb Şagirdlərinin UTİS Bazasından Yüklənməsi</span>
                    {utisImportMetadata?.official_gateway_connected ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Rəsmi Gateway Aktivdir
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                        UTİS Məlumat Protokolu
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    {selectedSchool} ({selectedDistrict !== 'all' ? selectedDistrict : 'Azərbaycan'})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="https://utis.edu.az"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Təhsil Şöbəsinin UTİS admini SİMA proqramı ilə daxil olmaq üçün"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>SİMA ilə UTİS Aç</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowUtisImportModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Xülasə Zolağı və Filtrlər */}
            <div className="p-4 border-b border-sky-100 bg-sky-50/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1 rounded-xl bg-white text-slate-700 font-bold border border-sky-200 shadow-2xs">
                  Tapılan Cəmi: {utisImportMetadata?.total_found || utisCandidateStudents.length}
                </span>
                <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 shadow-2xs">
                  Yeni Əlavə Olunacaq: {utisImportMetadata?.new_count ?? utisCandidateStudents.filter((s) => !s.already_exists).length}
                </span>
                <span className="px-3 py-1 rounded-xl bg-slate-50 text-slate-500 font-bold border border-slate-200 shadow-2xs">
                  Artıq Bazada Olan: {utisImportMetadata?.exists_count ?? utisCandidateStudents.filter((s) => s.already_exists).length}
                </span>
                <span className="px-3 py-1 rounded-xl bg-sky-100 text-sky-900 font-bold border border-sky-200 shadow-2xs">
                  Seçilib: {selectedUtisCandidateCodes.size} şagird
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectAllUtisCandidates(true)}
                  className="px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 rounded-xl transition-colors cursor-pointer"
                >
                  Hamısını Seç
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectAllUtisCandidates(false)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Seçimi Təmizlə
                </button>
              </div>
            </div>

            {/* Şagirdlərin Təsdiq Cədvəli */}
            <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
              {utisCandidateStudents.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Bu məktəb üzrə UTİS-də aktiv şagird siyahısı aşkar edilmədi.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-gradient-to-r from-sky-700 via-sky-800 to-blue-800 border-b border-sky-800 text-white uppercase tracking-wider text-[11px] font-bold">
                    <tr>
                      <th className="py-2.5 px-2.5 w-10 text-center">Seç</th>
                      <th className="py-2.5 px-2 w-10 text-center font-mono">№</th>
                      <th className="py-2.5 px-3">Adı və Soyadı</th>
                      <th className="py-2.5 px-3">Ata Adı</th>
                      <th className="py-2.5 px-2.5 font-mono">FİN Kodu</th>
                      <th className="py-2.5 px-3 font-mono">UTİS Kodu</th>
                      <th className="py-2.5 px-2.5">Sinfi</th>
                      <th className="py-2.5 px-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-100/70 font-normal">
                    {utisCandidateStudents.map((st, idx) => {
                      const isChecked = selectedUtisCandidateCodes.has(st.utis_code);
                      return (
                        <tr
                          key={st.utis_code || idx}
                          onClick={() => toggleUtisCandidateSelection(st.utis_code)}
                          className={`hover:bg-sky-50/80 transition-colors cursor-pointer select-none text-[12px] even:bg-sky-50/20 ${
                            st.already_exists ? 'opacity-70 bg-slate-50' : ''
                          }`}
                        >
                          <td className="py-1.5 px-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleUtisCandidateSelection(st.utis_code)}
                              className="w-3.5 h-3.5 rounded text-sky-600 cursor-pointer"
                            />
                          </td>
                          <td className="py-1.5 px-2 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                          <td className="py-1.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {st.full_name || `${st.first_name || ''} ${st.last_name || ''}`.trim()}
                          </td>
                          <td className="py-1.5 px-3 font-bold text-slate-900 whitespace-nowrap">{st.father_name || '—'}</td>
                          <td className="py-1.5 px-2.5 font-mono font-bold text-sky-800 text-[11px] whitespace-nowrap">
                            {st.fin_code || '—'}
                          </td>
                          <td className="py-1.5 px-3 font-mono font-bold text-emerald-700 text-[11px] whitespace-nowrap">
                            {st.utis_code}
                          </td>
                          <td className="py-1.5 px-2.5 whitespace-nowrap">
                            <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-sky-50 text-sky-900 border border-sky-100">
                              {st.grade_class}
                            </span>
                          </td>
                          <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                            {st.already_exists ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                Artıq Bazadadır
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Yeni Şagird
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Düymələri */}
            <div className="p-4 border-t border-sky-100 bg-sky-50/50 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                UTİS Kodu əsas identifikator kimi qəbul edilir və sistemdə heç vaxt dublikat yaranmır.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowUtisImportModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                >
                  Ləğv Et
                </button>
                <button
                  type="button"
                  onClick={handleCommitUtisStudents}
                  disabled={isCommittingUtisStudents || selectedUtisCandidateCodes.size === 0}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-blue-700 hover:from-sky-700 hover:to-blue-800 text-white shadow-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isCommittingUtisStudents ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>Seçilmiş Şagirdləri Bazaya Əlavə Et ({selectedUtisCandidateCodes.size})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
