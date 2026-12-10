// src/pages/MyTestsPage.tsx
import React, { useState, useEffect } from 'react';
import { User, Test, TestStatus } from '../types';
import { api } from '../lib/api';
import {
  ASSESSMENT_CATEGORY_TABS,
  AssessmentCategory,
  classifyAssessmentCategory,
} from '../lib/testMarketplaceUtils';
import {
  PlusCircle,
  Search,
  Filter,
  Share2,
  Edit3,
  Copy,
  Trash2,
  Archive,
  Printer,
  BarChart2,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  BookOpen,
  GraduationCap,
  Layers,
  Play,
  Calendar,
  Sparkles,
  Calculator,
  Compass,
  Cpu,
  Globe,
  Languages,
  Brain,
  CheckCircle2,
  Eye,
  FileQuestion,
  Award,
  Check
} from 'lucide-react';

interface MyTestsPageProps {
  user: User;
  initialTab?: 'subjects' | 'grades' | 'all' | 'archive' | 'models';
  initialStatus?: string;
  onNavigateCreate: () => void;
  onEditTest: (testId: string) => void;
  onOpenAnsweredTest?: (testId: string) => void;
  onShareTest: (test: Test) => void;
  onPrintTest: (test: Test) => void;
  onViewResults: (testId: string) => void;
  onStartTest?: (test: Test) => void;
}

const SUBJECTS_CONFIG = [
  { id: 'Azərbaycan dili', label: 'Azərbaycan dili', badge: 'Tədris dili', icon: BookOpen, color: 'from-blue-600 to-indigo-600', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'Ədəbiyyat', label: 'Ədəbiyyat', badge: 'Humanitar', icon: BookOpen, color: 'from-emerald-600 to-teal-600', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'Riyaziyyat', label: 'Riyaziyyat', badge: 'Dəqiq elm', icon: Calculator, color: 'from-violet-600 to-purple-600', bg: 'bg-violet-50 text-violet-700 border-violet-200' },
  { id: 'Fizika', label: 'Fizika', badge: 'Dəqiq elm', icon: Sparkles, color: 'from-sky-600 to-cyan-600', bg: 'bg-sky-50 text-sky-700 border-sky-200' },
  { id: 'Kimya', label: 'Kimya', badge: 'Təbiət', icon: Layers, color: 'from-amber-600 to-orange-600', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'Biologiya', label: 'Biologiya', badge: 'Təbiət', icon: Compass, color: 'from-green-600 to-emerald-600', bg: 'bg-green-50 text-green-700 border-green-200' },
  { id: 'İnformatika', label: 'İnformatika', badge: 'Rəqəmsal', icon: Cpu, color: 'from-cyan-600 to-blue-600', bg: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { id: 'Tarix', label: 'Tarix', badge: 'Humanitar', icon: Compass, color: 'from-amber-700 to-yellow-600', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'Coğrafiya', label: 'Coğrafiya', badge: 'Təbiət', icon: Globe, color: 'from-teal-600 to-emerald-600', bg: 'bg-teal-50 text-teal-700 border-teal-200' },
  { id: 'İngilis dili', label: 'İngilis dili', badge: 'Xarici dil', icon: Languages, color: 'from-rose-600 to-pink-600', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'Fransız dili', label: 'Fransız dili', badge: 'Xarici dil', icon: Languages, color: 'from-indigo-600 to-purple-600', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'Rus dili', label: 'Rus dili', badge: 'Xarici dil', icon: Languages, color: 'from-slate-600 to-slate-800', bg: 'bg-slate-50 text-slate-700 border-slate-200' },
  { id: 'Məntiq', label: 'Məntiq', badge: 'Qabiliyyət', icon: Brain, color: 'from-fuchsia-600 to-pink-600', bg: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
];

const GRADES_CONFIG = [
  '1-ci sinif',
  '2-ci sinif',
  '3-cü sinif',
  '4-cü sinif',
  '5-ci sinif',
  '6-cı sinif',
  '7-ci sinif',
  '8-ci sinif',
  '9-cu sinif',
  '10-cu sinif',
  '11-ci sinif',
  'Abituriyent'
];

export const EXAM_MODELS_CONFIG = [
  {
    id: 'buraxilis',
    label: 'Buraxılış İmtahanı',
    badge: 'DİM 9 & 11',
    icon: Award,
    color: 'from-blue-600 to-indigo-600',
    desc: '9 və 11-ci siniflər üzrə dövlət buraxılış imtahanları və mövzu sınaqları (MSİ/ÜSİ)',
    keywords: ['buraxılış', 'buraxilis', 'msi', 'üsi']
  },
  {
    id: 'blok',
    label: 'Blok İmtahanı',
    badge: 'I - IV Qruplar',
    icon: Layers,
    color: 'from-violet-600 to-purple-600',
    desc: 'Ali məktəblərə qəbul üzrə 1-ci, 2-ci, 3-cü və 4-cü ixtisas qrupları blok fənləri',
    keywords: ['blok', 'qrup', 'ixtisas']
  },
  {
    id: 'mektebdaxili',
    label: 'Məktəbdaxili Qiymətləndirmə',
    badge: 'KSQ & BSQ',
    icon: BookOpen,
    color: 'from-emerald-600 to-teal-600',
    desc: 'Bütün fənlər üzrə Kiçik Summativ, Böyük Summativ və Diaqnostik monitorinqlər',
    keywords: ['ksq', 'bsq', 'məktəbdaxili', 'summativ', 'monitoring', 'diaqnostik']
  },
  {
    id: 'liseyler',
    label: 'Liseylərə Qəbul',
    badge: 'FRTL, KBTL, Hərbi',
    icon: Compass,
    color: 'from-amber-600 to-orange-600',
    desc: 'Fizika-Riyaziyyat, Kimya-Biologiya və H.Əliyev adına Hərbi Lisey sınaqları',
    keywords: ['lisey', 'frtl', 'kbtl', 'hərbi']
  }
];

export const MyTestsPage: React.FC<MyTestsPageProps> = ({
  user,
  initialTab = 'all',
  initialStatus,
  onNavigateCreate,
  onEditTest,
  onOpenAnsweredTest,
  onShareTest,
  onPrintTest,
  onViewResults,
  onStartTest,
}) => {
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activePortalTab, setActivePortalTab] = useState<'subjects' | 'grades' | 'models' | 'all'>(
    initialTab === 'models' ? 'models' : 'all'
  );
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedModel, setSelectedModel] = useState<string>('all');
  const [testTypeFilter, setTestTypeFilter] = useState<'all' | 'ai' | 'standard' | 'omr'>('all');
  const [activeStatus, setActiveStatus] = useState<string>(initialStatus || (initialTab === 'archive' ? 'archived' : 'all'));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string>('');
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [testTypeTab, setTestTypeTab] = useState<'all' | 'interactive' | 'ai' | 'omr'>('all');
  const [assessmentCategory, setAssessmentCategory] = useState<'all' | AssessmentCategory>('all');
  const [deleting, setDeleting] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(30);

  // Sync initial tab if changed from parent
  useEffect(() => {
    if (initialTab === 'archive') {
      setActivePortalTab('all');
      setActiveStatus('archived');
    } else if (initialTab === 'models' || initialTab === 'subjects' || initialTab === 'grades' || initialTab === 'all') {
      setActivePortalTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (initialStatus) {
      setActiveStatus(initialStatus);
    }
  }, [initialStatus]);

  const loadTests = async () => {
    try {
      setLoading(true);
      const data = await api.getTests(user.id);
      setTests(data || []);
      setSelectedTestIds([]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTests();
  }, [user.id]);

  const handleDuplicate = async (testId: string) => {
    try {
      await api.duplicateTest(testId);
      setActionSuccess('Test uğurla nüsxələndi');
      setTimeout(() => setActionSuccess(''), 2500);
      loadTests();
    } catch {
      alert('Nüsxələmə zamanı xəta baş verdi');
    }
  };

  const handleDelete = async (testId: string) => {
    if (!window.confirm('Bu testi silmək istədiyinizdən əminsiniz?')) return;
    try {
      await api.deleteTest(testId);
      setActionSuccess('Test silindi');
      setSelectedTestIds(prev => prev.filter(id => id !== testId));
      setTimeout(() => setActionSuccess(''), 2500);
      loadTests();
    } catch {
      alert('Silinmə zamanı xəta');
    }
  };

  const handleToggleSelectTest = (testId: string) => {
    setSelectedTestIds(prev =>
      prev.includes(testId) ? prev.filter(id => id !== testId) : [...prev, testId]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedTestIds.length === filteredTests.length && filteredTests.length > 0) {
      setSelectedTestIds([]);
    } else {
      setSelectedTestIds(filteredTests.map(t => t.id));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTestIds.length === 0) return;
    const count = selectedTestIds.length;
    const confirmText = count === 1
      ? 'Seçilmiş 1 testi silmək istədiyinizdən əminsiniz?'
      : `Seçilmiş ${count} ədəd testi tamamilə silmək istədiyinizdən əminsiniz?`;
    if (!window.confirm(confirmText)) return;

    try {
      setDeleting(true);
      await Promise.all(selectedTestIds.map(id => api.deleteTest(id)));
      setActionSuccess(`${count} test uğurla silindi`);
      setSelectedTestIds([]);
      setTimeout(() => setActionSuccess(''), 2500);
      await loadTests();
    } catch (err) {
      console.error(err);
      alert('Testləri silərkən xəta baş verdi');
    } finally {
      setDeleting(false);
    }
  };

  const handleArchive = async (test: Test) => {
    try {
      const nextStatus = test.status === 'archived' ? 'published' : 'archived';
      await api.updateTest(test.id, { status: nextStatus });
      setActionSuccess(`Test ${nextStatus === 'archived' ? 'arxivləşdirildi' : 'arxivdən çıxarıldı'}`);
      setTimeout(() => setActionSuccess(''), 2500);
      loadTests();
    } catch {
      alert('Arxiv əməliyyatında xəta');
    }
  };

  // Helper to distinguish AI tests from standard mock exams
  const isAiTest = (t: Test) => {
    return t.test_type === 'ai' || (t.title && t.title.startsWith('ATROQ AI:')) || (t.exam_model && t.exam_model.toLowerCase().includes('ai'));
  };

  // Automated subject & grade matching (excludes AI tests from Sınaq İmtahanları portal counts)
  const getSubjectTestCount = (subjectName: string) => {
    return tests.filter(t => !isAiTest(t) && t.subject && t.subject.toLowerCase() === subjectName.toLowerCase()).length;
  };

  const getGradeTestCount = (gradeName: string) => {
    const clean = gradeName.replace(/[^0-9]/g, '');
    return tests.filter(t => {
      if (isAiTest(t)) return false;
      if (!t.grade_group) return false;
      if (clean && t.grade_group.includes(clean)) return true;
      if (gradeName.toLowerCase().includes('abituriyent') && t.grade_group.toLowerCase().includes('abituriyent')) return true;
      return t.grade_group.toLowerCase().includes(gradeName.toLowerCase());
    }).length;
  };

  const filteredTests = tests.filter((t) => {
    if (assessmentCategory !== 'all' && classifyAssessmentCategory(t) !== assessmentCategory) return false;
    if (testTypeTab === 'ai' && !isAiTest(t)) return false;
    if (testTypeTab === 'omr' && t.test_mode !== 'answered') return false;
    if (testTypeTab === 'interactive' && (isAiTest(t) || t.test_mode === 'answered')) return false;
    // Portal tab filter: AI tests do NOT automatically show up in "Sınaq imtahanları"
    if (activePortalTab === 'subjects' || activePortalTab === 'grades' || activePortalTab === 'models') {
      if (isAiTest(t)) return false;
    }

    if (activePortalTab === 'subjects' && selectedSubject !== 'all') {
      if (t.subject?.toLowerCase() !== selectedSubject.toLowerCase()) return false;
    }
    if (activePortalTab === 'grades' && selectedGrade !== 'all') {
      const clean = selectedGrade.replace(/[^0-9]/g, '');
      const matchGrade = clean ? t.grade_group?.includes(clean) : t.grade_group?.toLowerCase().includes(selectedGrade.toLowerCase());
      if (!matchGrade) return false;
    }
    if (activePortalTab === 'models' && selectedModel !== 'all') {
      const modelObj = EXAM_MODELS_CONFIG.find(m => m.id === selectedModel);
      if (modelObj) {
        const matches = modelObj.keywords.some(kw => 
          (t.exam_model && t.exam_model.toLowerCase().includes(kw)) ||
          (t.title && t.title.toLowerCase().includes(kw)) ||
          (t.topic && t.topic.toLowerCase().includes(kw))
        );
        if (!matches) return false;
      }
    }

    // In "Bütün Testlərim" tab, filter by test type pill if selected
    if (activePortalTab === 'all' && testTypeFilter !== 'all') {
      if (testTypeFilter === 'ai' && !isAiTest(t)) return false;
      if (testTypeFilter === 'omr' && !(t.test_mode === 'answered' || !!t.pdf_url)) return false;
      if (testTypeFilter === 'standard' && (isAiTest(t) || t.test_mode === 'answered' || !!t.pdf_url)) return false;
    }

    // Status filter
    const matchesStatus = activeStatus === 'all' ? t.status !== 'archived' : t.status === activeStatus;
    
    // Search
    const matchesSearch = !searchQuery.trim() ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.subject && t.subject.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.grade_group && t.grade_group.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.exam_model && t.exam_model.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesSearch;
  });

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Sınaq İmtahanları Portalı
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold">• Cəmi {tests.length} test</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {activePortalTab === 'subjects' ? 'Fənlər üzrə Sınaq İmtahanları' :
              activePortalTab === 'grades' ? 'Siniflər üzrə Sınaq İmtahanları' :
                'Bütün Sınaq İmtahanları'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dövlət İmtahan Mərkəzi (DİM) standartlarına uyğun sınaqlar, fənn və sinif bölmələri
          </p>
        </div>

        <button
          onClick={onNavigateCreate}
          className="atroq-btn-primary"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Yeni Test Yarat</span>
        </button>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 font-semibold">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          {actionSuccess}
        </div>
      )}

      {/* 3-Section Navigation Bar (Fənlər, Siniflər, Bütün Testlər) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-slate-100 dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActivePortalTab('subjects')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${activePortalTab === 'subjects'
              ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-600/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
              }`}
          >
            <Layers className="w-4 h-4" />
            <span>Fənlər</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePortalTab('grades')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${activePortalTab === 'grades'
              ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-600/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
              }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Siniflər</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePortalTab('models')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${
              activePortalTab === 'models'
                ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-600/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>İmtahan Modelləri</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActivePortalTab('all');
              setActiveStatus('all');
              setSelectedSubject('all');
              setSelectedGrade('all');
              setSelectedModel('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${activePortalTab === 'all' && activeStatus !== 'archived'
              ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-600/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
              }`}
          >
            <FileQuestion className="w-4 h-4" />
            <span>Bütün Testlərim ({tests.filter(t => t.status !== 'archived').length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActivePortalTab('all');
              setActiveStatus('archived');
              setSelectedSubject('all');
              setSelectedGrade('all');
              setSelectedModel('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${activePortalTab === 'all' && activeStatus === 'archived'
              ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-600/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
              }`}
          >
            <Archive className="w-4 h-4" />
            <span>Arxiv ({tests.filter(t => t.status === 'archived').length})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-auto sm:min-w-[260px] flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Sınaq adı və ya fənn axtar..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>
      </div>

      {/* Test Modulları Filtri (Bütün Testlərim bölməsində xüsusi kateqoriyalar) */}
      {activePortalTab === 'all' && (
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => setTestTypeFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${testTypeFilter === 'all'
              ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
          >
            Hamısı ({tests.length})
          </button>
          <button
            type="button"
            onClick={() => setTestTypeFilter('ai')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${testTypeFilter === 'ai'
              ? 'bg-indigo-600 text-white shadow-xs shadow-indigo-200 dark:shadow-none'
              : 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-slate-800'
              }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Testləri ({tests.filter(isAiTest).length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTestTypeFilter('standard')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${testTypeFilter === 'standard'
              ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-200 dark:shadow-none'
              : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-slate-800'
              }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Sınaq İmtahanları ({tests.filter(t => !isAiTest(t) && t.test_mode !== 'answered' && !t.pdf_url).length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTestTypeFilter('omr')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer ${testTypeFilter === 'omr'
              ? 'bg-violet-600 text-white shadow-xs shadow-violet-200'
              : 'bg-white text-violet-700 border border-violet-200 hover:bg-violet-50'
              }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>OMR / Çap Testləri ({tests.filter(t => t.test_mode === 'answered' || !!t.pdf_url).length})</span>
          </button>
        </div>
      )}

      {/* ==============================================================
          BÖLMƏ 1: FƏNLƏR ÜZRƏ SEÇİM PANESİ (Oxuyan.az dizaynı)
          ============================================================== */}
      {activePortalTab === 'subjects' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Fənn Kateqoriyasını Seçin:
            </span>
            {selectedSubject !== 'all' && (
              <button
                onClick={() => setSelectedSubject('all')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
              >
                Filtrləməni sıfırla (Bütün fənlər)
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3">
            {SUBJECTS_CONFIG.map((subj) => {
              const IconComp = subj.icon;
              const count = getSubjectTestCount(subj.label);
              const isSelected = selectedSubject.toLowerCase() === subj.label.toLowerCase();

              return (
                <div
                  key={subj.id}
                  onClick={() => setSelectedSubject(isSelected ? 'all' : subj.label)}
                  className={`p-3.5 rounded-2xl border transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer flex flex-col justify-between group ${isSelected
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-600 border-cyan-600 text-white shadow-md shadow-cyan-600/25'
                    : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-xs'
                    }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                      <IconComp className="w-4 h-4" />
                    </div>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}>
                      {count} test
                    </span>
                  </div>
                  <h4 className={`font-black text-xs truncate leading-tight ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400'}`}>
                    {subj.label}
                  </h4>
                  <span className={`text-[10px] mt-1 block font-semibold ${isSelected ? 'text-cyan-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {subj.badge}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==============================================================
          BÖLMƏ 2: SİNİFLƏR ÜZRƏ SEÇİM PANESİ (1-ci sinifdən 11-ci sinfə qədər)
          ============================================================== */}
      {activePortalTab === 'grades' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Sinif və Dərəcəni Seçin (1–11-ci siniflər):
            </span>
            {selectedGrade !== 'all' && (
              <button
                onClick={() => setSelectedGrade('all')}
                className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline font-bold"
              >
                Filtrləməni sıfırla (Bütün siniflər)
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {GRADES_CONFIG.map((grade) => {
              const count = getGradeTestCount(grade);
              const isSelected = selectedGrade === grade;

              return (
                <div
                  key={grade}
                  onClick={() => setSelectedGrade(isSelected ? 'all' : grade)}
                  className={`p-3 rounded-2xl border transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer flex items-center justify-between ${isSelected
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-600 border-cyan-600 text-white shadow-md shadow-cyan-600/25'
                    : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-xs'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <GraduationCap className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-cyan-600 dark:text-cyan-400'}`} />
                    <span className={`font-black text-xs ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{grade}</span>
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}>
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==============================================================
          BÖLMƏ 3: İMTAHAN MODELLƏRİ (Buraxılış, Blok, Məktəbdaxili, Liseylər)
          ============================================================== */}
      {activePortalTab === 'models' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              İmtahan Modelini Seçin:
            </span>
            {selectedModel !== 'all' && (
              <button
                onClick={() => setSelectedModel('all')}
                className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline font-bold cursor-pointer"
              >
                Filtrləməni sıfırla (Bütün modellər)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {EXAM_MODELS_CONFIG.map((model) => {
              const IconComp = model.icon;
              const isSelected = selectedModel === model.id;

              return (
                <div
                  key={model.id}
                  onClick={() => setSelectedModel(isSelected ? 'all' : model.id)}
                  className={`p-4 rounded-2xl border transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer flex flex-col justify-between group ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-600 to-sky-600 border-cyan-600 text-white shadow-md shadow-cyan-600/25'
                      : 'bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        <IconComp className="w-5 h-5" />
                      </div>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}>
                        {model.badge}
                      </span>
                    </div>

                    <h4 className={`font-black text-sm leading-tight ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400'}`}>
                      {model.label}
                    </h4>
                    <p className={`text-[11px] mt-1.5 leading-relaxed ${isSelected ? 'text-orange-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {model.desc}
                    </p>
                  </div>

                  <div className={`mt-4 pt-3 border-t ${isSelected ? 'border-orange-400/50' : 'border-slate-100 dark:border-slate-800'} flex items-center justify-between text-xs font-bold`}>
                    <span className={`inline-flex items-center gap-1 ${isSelected ? 'text-white font-black' : 'text-orange-600 dark:text-orange-400'}`}>
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Seçilib</span>
                        </>
                      ) : (
                        'Sınaqlara Bax →'
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* İmtahanlar | Sınaq İmtahanları | Testlər Ayrımı */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        {ASSESSMENT_CATEGORY_TABS.map((tab) => {
          const isSelected = assessmentCategory === tab.id;
          const count =
            tab.id === 'all'
              ? tests.filter((t) => t.status !== 'archived').length
              : tests.filter((t) => t.status !== 'archived' && classifyAssessmentCategory(t) === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAssessmentCategory(tab.id)}
              className={`h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#155EEF] text-white border-[#155EEF]'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#155EEF]/40'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Status Tabs and Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveStatus('all')}
            className={`px-3 py-1.5 rounded-lg transition-[transform,background-color,border-color,box-shadow,color] ${activeStatus === 'all' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-orange-600 dark:hover:text-white'
              }`}
          >
            Aktiv Testlər
          </button>
          <button
            onClick={() => setActiveStatus('published')}
            className={`px-3 py-1.5 rounded-lg transition-[transform,background-color,border-color,box-shadow,color] ${activeStatus === 'published' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-orange-600 dark:hover:text-white'
              }`}
          >
            Yayımlanmış
          </button>
          <button
            onClick={() => setActiveStatus('draft')}
            className={`px-3 py-1.5 rounded-lg transition-[transform,background-color,border-color,box-shadow,color] ${activeStatus === 'draft' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-orange-600 dark:hover:text-white'
              }`}
          >
            Qaralama
          </button>
          <button
            onClick={() => setActiveStatus('completed')}
            className={`px-3 py-1.5 rounded-lg transition-[transform,background-color,border-color,box-shadow,color] ${activeStatus === 'completed' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-orange-600 dark:hover:text-white'
              }`}
          >
            Tamamlanmış
          </button>
        </div>

        {filteredTests.length > 0 && (
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              <input
                type="checkbox"
                checked={filteredTests.length > 0 && selectedTestIds.length === filteredTests.length}
                onChange={handleToggleSelectAll}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer accent-indigo-600"
              />
              <span>Hamısını seç ({selectedTestIds.length} / {filteredTests.length})</span>
            </label>

            {selectedTestIds.length > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={deleting}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? 'Silinir...' : `Sil (${selectedTestIds.length})`}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ==============================================================
          TEST KARTLARI VƏ «TESTƏ BAŞLA» (Oxuyan.az Dizayn Nümunəsi)
          ============================================================== */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 dark:text-slate-500 text-xs">Testlər yüklənir...</div>
      ) : filteredTests.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center">
          <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
          <p className="text-slate-600 dark:text-slate-300 text-sm font-bold mb-1">Bu kateqoriyada sınaq imtahanı tapılmadı.</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mb-4">Yeni test yaradaraq şagirdlərinizlə dərhal paylaşa bilərsiniz.</p>
          <button
            onClick={onNavigateCreate}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-indigo-700"
          >
            İlk Testi Yarat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
          {filteredTests.slice(0, visibleCount).map((test) => {
            const isAnsweredMode = test.test_mode === 'answered';
            const isSelected = selectedTestIds.includes(test.id);

            return (
              <div
                key={test.id}
                className={`bg-white dark:bg-[#111827] border rounded-xl p-2.5 shadow-2xs hover:shadow-xs transition-[transform,background-color,border-color,box-shadow,color] flex flex-col justify-between group ${isSelected
                  ? 'border-indigo-500 ring-1.5 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/30'
                  : 'border-slate-200/90 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/60'
                  }`}
              >
                <div>
                  {/* Top Badges & Selection Checkbox */}
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <div className="flex items-center gap-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleToggleSelectTest(test.id);
                        }}
                        className="w-3 h-3 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer accent-indigo-600 shrink-0"
                        title="Bu testi seç"
                      />
                      <span className="text-[8.5px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800 truncate">
                        {test.exam_model}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <span className={`text-[8px] font-bold px-1 py-0.2 rounded ${isAnsweredMode ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800' : 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800'
                        }`}>
                        {test.title.includes('AI') ? 'AI' : (isAnsweredMode ? 'OMR' : 'İnteraktiv')}
                      </span>
                      {test.is_paid ? (
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              await api.toggleTestSaleStatus(test.id, !test.sale_active);
                              loadTests();
                            } catch (err: any) {
                              alert(err.message || 'Xəta baş verdi');
                            }
                          }}
                          className={`text-[8px] font-black px-1.5 py-0.2 rounded border cursor-pointer ${
                            test.sale_active !== 0
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                          }`}
                          title="Ödənişli test (5 AZN) satış statusunu dəyişmək üçün klikləyin"
                        >
                          {test.sale_active !== 0 ? '5 AZN • Satışda' : '5 AZN • Deaktiv'}
                        </button>
                      ) : (
                        <span className="text-[8px] font-bold px-1 py-0.2 rounded bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800">
                          Pulsuz
                        </span>
                      )}
                      <span className="text-[7.5px] font-mono text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-1 py-0.2 rounded border border-slate-200 dark:border-slate-700">
                        {test.id}
                      </span>
                    </div>
                  </div>

                  {/* Test Title */}
                  <h3
                    onClick={() => {
                      if (onStartTest) {
                        onStartTest(test);
                      } else if (isAnsweredMode && onOpenAnsweredTest) {
                        onOpenAnsweredTest(test.id);
                      } else {
                        onEditTest(test.id);
                      }
                    }}
                    className="font-bold text-slate-900 dark:text-white text-[11.5px] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 cursor-pointer truncate leading-tight mb-1"
                    title={test.title}
                  >
                    {test.title}
                  </h3>

                  {/* Subject, Grade, and Topic Pills */}
                  <div className="flex flex-wrap items-center gap-1 text-[9px] mb-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-1 py-0.2 rounded border border-slate-200/80 dark:border-white/10 flex items-center gap-0.5">
                      <BookOpen className="w-2 h-2 text-indigo-600 dark:text-indigo-400" />
                      {test.subject}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/5 px-1 py-0.2 rounded border border-slate-200/80 dark:border-white/10 flex items-center gap-0.5">
                      <GraduationCap className="w-2 h-2 text-indigo-600 dark:text-indigo-400" />
                      {test.grade_group || 'Ümumi'}
                    </span>
                    {test.topic && !test.topic.includes('Sual bankı') && !test.topic.includes('Bankdan') && (
                      <span className="text-[8.5px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-white/5 px-1 py-0.2 rounded border border-slate-200/70 dark:border-white/10 truncate max-w-[100px]" title={test.topic}>
                        {test.topic}
                      </span>
                    )}
                  </div>

                  {/* Metrics bar: Compact Clean Statistics */}
                  <div className="grid grid-cols-3 gap-0.5 py-1 px-1 bg-slate-50/80 dark:bg-white/5 rounded-lg border border-slate-100 dark:border-white/5 text-center text-[9px] mb-1.5">
                    <div>
                      <span className="text-[7.5px] text-slate-400 dark:text-slate-500 block leading-tight">Suallar</span>
                      <strong className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px]">{test.total_questions}</strong>
                    </div>
                    <div>
                      <span className="text-[7.5px] text-slate-400 dark:text-slate-500 block leading-tight">Müddət</span>
                      <strong className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px]">{test.duration_minutes}m</strong>
                    </div>
                    <div>
                      <span className="text-[7.5px] text-slate-400 dark:text-slate-500 block leading-tight">İştirakçı</span>
                      <strong className="text-indigo-600 dark:text-indigo-400 font-bold text-[10.5px]">{test.completed_attempts || 0}</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom: «Testə başla» Button & Teacher Actions */}
                <div className="pt-1.5 border-t border-slate-100 dark:border-white/10 flex flex-col gap-1">
                  {/* Kompakt «TESTƏ BAŞLA» DÜYMƏSİ */}
                  <button
                    type="button"
                    onClick={() => {
                      if (onStartTest) {
                        onStartTest(test);
                      } else if (isAnsweredMode && onOpenAnsweredTest) {
                        onOpenAnsweredTest(test.id);
                      } else {
                        onEditTest(test.id);
                      }
                    }}
                    className="w-full py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-[10px] rounded-md shadow-2xs flex items-center justify-center gap-1 transition-[transform,background-color,border-color,box-shadow,color] cursor-pointer active:scale-[0.99]"
                    title="İmtahanı dərhal başlat"
                  >
                    <Play className="w-2.5 h-2.5 fill-white" />
                    <span>Testə başla</span>
                  </button>

                  {/* Teacher Quick Management Toolbar */}
                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onShareTest(test)}
                        className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded border border-emerald-200/80 dark:border-emerald-800 transition-colors"
                        title="Linki Paylaş"
                      >
                        <Share2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          if (isAnsweredMode && onOpenAnsweredTest) {
                            onOpenAnsweredTest(test.id);
                          } else {
                            onEditTest(test.id);
                          }
                        }}
                        className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 transition-colors"
                        title={isAnsweredMode ? 'OMR Test Vərəqi & Açarı' : 'Redaktə et'}
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => onPrintTest(test)}
                        className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 transition-colors"
                        title="Çap et / PDF"
                      >
                        <Printer className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDuplicate(test.id)}
                        className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 transition-colors"
                        title="Kopyasını çıxar"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleArchive(test)}
                        className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 transition-colors"
                        title={test.status === 'archived' ? 'Arxivdən çıxar' : 'Arxivləşdir'}
                      >
                        <Archive className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(test.id)}
                        className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded border border-rose-200 dark:border-rose-800 transition-colors"
                        title="Testi Sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      onClick={() => onViewResults(test.id)}
                      className="px-1.5 py-0.5 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded border border-indigo-200/80 dark:border-indigo-800 transition-colors flex items-center gap-0.5 text-[9px] font-bold"
                      title="Nəticələrə bax"
                    >
                      <BarChart2 className="w-2.5 h-2.5" />
                      <span>Nəticələr</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredTests.length > visibleCount && (
            <div className="col-span-full flex justify-center pt-2">
              <button
                onClick={() => setVisibleCount((prev) => prev + 30)}
                className="px-5 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 font-bold text-xs border border-sky-200 dark:border-sky-800 transition-colors cursor-pointer"
              >
                Daha çox göstər ({filteredTests.length - visibleCount} test qalıb)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
