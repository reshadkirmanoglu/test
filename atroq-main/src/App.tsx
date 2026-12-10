// src/App.tsx
import React, { useState, useEffect, Suspense, lazy, useCallback } from 'react';
import { ArrowLeft } from 'lucide-react';
import { User, UserRole, Test } from './types';
import { api } from './lib/api';
import { getDefaultAvatarForRole } from './lib/avatarUtils';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { CategoryHubView } from './components/CategoryHubView';
import { isTeacherCategoryHubTab } from './lib/teacherCategories';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ratingNav } from './lib/ratingNavigation';
import { useThemeLanguage } from './context/ThemeLanguageContext';

// Lazy-loaded pages & heavy modals for fast initial load and lower memory footprint
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard').then(m => ({ default: m.TeacherDashboard })));
const TestCreatorPage = lazy(() => import('./pages/TestCreatorPage').then(m => ({ default: m.TestCreatorPage })));
const MyTestsPage = lazy(() => import('./pages/MyTestsPage').then(m => ({ default: m.MyTestsPage })));
const QuestionBankPage = lazy(() => import('./pages/QuestionBankPage').then(m => ({ default: m.QuestionBankPage })));
const InteractiveTestTaking = lazy(() => import('./pages/InteractiveTestTaking').then(m => ({ default: m.InteractiveTestTaking })));
const AnsweredTestPage = lazy(() => import('./pages/AnsweredTestPage').then(m => ({ default: m.AnsweredTestPage })));
const OmrTestCreatorPage = lazy(() => import('./pages/OmrTestCreatorPage').then(m => ({ default: m.OmrTestCreatorPage })));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then(m => ({ default: m.ResultsPage })));
const StatisticsPage = lazy(() => import('./pages/StatisticsPage').then(m => ({ default: m.StatisticsPage })));
const ClassesPage = lazy(() => import('./pages/ClassesPage').then(m => ({ default: m.ClassesPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard').then(m => ({ default: m.StudentDashboard })));
const PrintableView = lazy(() => import('./components/PrintableView').then(m => ({ default: m.PrintableView })));
const ShareTestModal = lazy(() => import('./components/ShareTestModal').then(m => ({ default: m.ShareTestModal })));
const ProActivationModal = lazy(() => import('./components/ProActivationModal').then(m => ({ default: m.ProActivationModal })));
const AdminAuthModal = lazy(() => import('./components/AdminAuthModal').then(m => ({ default: m.AdminAuthModal })));
const AuthModal = lazy(() => import('./components/AuthModal').then(m => ({ default: m.AuthModal })));
const AiTestCreatorPage = lazy(() => import('./pages/AiTestCreatorPage').then(m => ({ default: m.AiTestCreatorPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const LessonsCenter = lazy(() => import('./components/LessonsCenter').then(m => ({ default: m.LessonsCenter })));
const RfoOlympiadSection = lazy(() => import('./components/RfoOlympiadSection').then(m => ({ default: m.RfoOlympiadSection })));
const TestStoreSection = lazy(() => import('./components/TestStoreSection').then(m => ({ default: m.TestStoreSection })));
const AdminStoreManager = lazy(() => import('./components/AdminStoreManager').then(m => ({ default: m.AdminStoreManager })));
const DistrictSchoolsManager = lazy(() => import('./components/DistrictSchoolsManager').then(m => ({ default: m.DistrictSchoolsManager })));
const MinistryExamsPage = lazy(() => import('./pages/MinistryExamsPage').then(m => ({ default: m.MinistryExamsPage })));
const UtisDatabasePage = lazy(() => import('./pages/UtisDatabasePage').then(m => ({ default: m.UtisDatabasePage })));
const VisualMathLabPage = lazy(() => import('./pages/VisualMathLabPage').then(m => ({ default: m.VisualMathLabPage })));
const ReelsPage = lazy(() => import('./pages/ReelsPage').then(m => ({ default: m.ReelsPage })));
const TeacherProfilePage = lazy(() => import('./pages/TeacherProfilePage').then(m => ({ default: m.TeacherProfilePage })));
const LessonPlanStudioPage = lazy(() => import('./pages/LessonPlanStudioPage').then(m => ({ default: m.LessonPlanStudioPage })));

// EDUNEX Vahid Reytinqlər və Qəbul Statistikası Səhifələri
const RatingsHubPage = lazy(() => import('./pages/ratings/RatingsHubPage').then(m => ({ default: m.RatingsHubPage })));
const SchoolRankingsPage = lazy(() => import('./pages/ratings/SchoolRankingsPage').then(m => ({ default: m.SchoolRankingsPage })));
const StudentGeneralRankingsPage = lazy(() => import('./pages/ratings/StudentRankingsPages').then(m => ({ default: m.StudentGeneralRankingsPage })));
const StudentExamRankingsPage = lazy(() => import('./pages/ratings/StudentRankingsPages').then(m => ({ default: m.StudentExamRankingsPage })));
const StudentMonitoringRankingsPage = lazy(() => import('./pages/ratings/StudentRankingsPages').then(m => ({ default: m.StudentMonitoringRankingsPage })));
const StudentGradeRankingsPage = lazy(() => import('./pages/ratings/StudentRankingsPages').then(m => ({ default: m.StudentGradeRankingsPage })));
const StudentSubjectRankingsPage = lazy(() => import('./pages/ratings/StudentRankingsPages').then(m => ({ default: m.StudentSubjectRankingsPage })));
const DistrictRankingsPage = lazy(() => import('./pages/ratings/DistrictRankingsPage').then(m => ({ default: m.DistrictRankingsPage })));
const CityRankingsPage = lazy(() => import('./pages/ratings/CityRankingsPage').then(m => ({ default: m.CityRankingsPage })));
const ExamRankingsPage = lazy(() => import('./pages/ratings/ExamRankingsPage').then(m => ({ default: m.ExamRankingsPage })));
const MonitoringRankingsPage = lazy(() => import('./pages/ratings/MonitoringRankingsPage').then(m => ({ default: m.MonitoringRankingsPage })));
const MonitoringDetailPage = lazy(() => import('./pages/ratings/MonitoringDetailPage').then(m => ({ default: m.MonitoringDetailPage })));
const OtherRankingsPage = lazy(() => import('./pages/ratings/OtherRankingsPage').then(m => ({ default: m.OtherRankingsPage })));
const Admissions11HePage = lazy(() => import('./pages/ratings/AdmissionsPages').then(m => ({ default: m.Admissions11HePage })));
const Admissions11CollegePage = lazy(() => import('./pages/ratings/AdmissionsPages').then(m => ({ default: m.Admissions11CollegePage })));
const Admissions11TotalPage = lazy(() => import('./pages/ratings/AdmissionsPages').then(m => ({ default: m.Admissions11TotalPage })));
const Admissions9CollegePage = lazy(() => import('./pages/ratings/AdmissionsPages').then(m => ({ default: m.Admissions9CollegePage })));
const StatisticalUploadPage = lazy(() => import('./pages/admin/StatisticalUploadPage').then(m => ({ default: m.StatisticalUploadPage })));
const DistrictStatisticalDetailPage = lazy(() => import('./pages/statistics/DistrictStatisticalDetailPage').then(m => ({ default: m.DistrictStatisticalDetailPage })));
const DistrictComparisonPage = lazy(() => import('./pages/statistics/DistrictComparisonPage').then(m => ({ default: m.DistrictComparisonPage })));
const HigherEducationComparisonPage = lazy(() => import('./pages/statistics/HigherEducationComparisonPage').then(m => ({ default: m.HigherEducationComparisonPage })));

const PageLoader: React.FC<{ label?: string }> = ({ label = 'Yüklənir...' }) => (
  <div className="flex flex-col items-center justify-center min-h-[260px] w-full gap-3 p-6">
    <div className="w-8 h-8 rounded-full border-3 border-sky-500/30 border-t-sky-600 animate-spin" />
    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
  </div>
);

const ADMIN_ONLY_TABS = new Set([
  'users',
  'activation_codes',
  'packages',
  'subscriptions',
  'audit',
  'admin_statistical_upload',
]);

const STUDENT_ONLY_TABS = new Set([
  'student_home',
  'enter_test',
  'student_free_tests',
  'student_paid_tests',
  'student_purchased_tests',
  'active_tests',
  'completed_tests',
]);

function sanitizeTabForRole(tab: string, role: UserRole): string {
  const removedPrefixes = ['rating', 'ministry_exams', 'regional_stats', 'statistical_', 'admin_statistical_', 'student_database'];
  if (removedPrefixes.some((p) => tab.startsWith(p))) {
    return role === 'student' ? 'student_home' : role === 'admin' ? 'users' : 'dashboard';
  }
  if (role === 'teacher') {
    if (ADMIN_ONLY_TABS.has(tab) || STUDENT_ONLY_TABS.has(tab)) return 'dashboard';
    return tab || 'dashboard';
  }
  if (role === 'student') {
    if (ADMIN_ONLY_TABS.has(tab)) return 'student_home';
    const allowedStudent = new Set([...STUDENT_ONLY_TABS, 'student_learn', 'reels', 'teacher_profile', 'visual_math', 'results', 'settings', 'profile']);
    return allowedStudent.has(tab) ? tab : 'student_home';
  }
  if (role === 'admin') {
    if (tab === 'dashboard' || isTeacherCategoryHubTab(tab) || tab === 'teacher_lessons' || tab === 'lesson_plans' || STUDENT_ONLY_TABS.has(tab)) return 'users';
    return tab || 'users';
  }
  return tab || 'dashboard';
}

const DEFAULT_TEACHER: User = {
  id: 'usr-teacher-1',
  email: 'nermin.memmedova@edunex.az',
  full_name: 'Nərmin Məmmədova',
  phone: '',
  role: 'teacher',
  school: 'Bakı 132-134 nömrəli Təhsil Kompleksi',
  status: 'active',
  is_pro: true,
  pro_expires_at: '2027-11-15T00:00:00.000Z'
};

const DEFAULT_STUDENT: User = {
  id: 'usr-student-1',
  email: 'eli.hesenov@edunex.az',
  full_name: 'Əli Həsənov',
  phone: '',
  role: 'student',
  school: '9A sinfi',
  status: 'active',
  is_pro: false,
};

export function App() {
  const hasRealTokenOnBoot = (() => {
    try {
      const t = localStorage.getItem('edunex_token');
      return Boolean(t && t !== 'offline-token');
    } catch {
      return false;
    }
  })();

  // While server verifies a stored token, hold rendering of role-specific panels so wrong panel never flashes
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(hasRealTokenOnBoot);

  // Current logged in user
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const cached = api.getCurrentUser();
    if (cached && cached.role !== 'admin') {
      if (cached.role === 'teacher' && cached.full_name === 'Müəllim') {
        return { ...cached, full_name: DEFAULT_TEACHER.full_name };
      }
      if (cached.role === 'student' && cached.full_name === 'Şagird') {
        return { ...cached, full_name: DEFAULT_STUDENT.full_name };
      }
      return cached;
    }
    return DEFAULT_TEACHER;
  });

  // Startup role picker (asks on site open: Müəllim / Şagird / Admin)
  const [showStartupRoleModal, setShowStartupRoleModal] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('edunex_role_chosen') !== '1';
    } catch {
      return false;
    }
  });

  // Navigation tab state (URL sync: ?tab=...)
  const [activeTab, setActiveTab] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') || 'dashboard';
    const initialRole = api.getCurrentUser()?.role || 'teacher';
    return sanitizeTabForRole(tab, initialRole);
  });
  const [ratingParams, setRatingParams] = useState<Record<string, string>>(() => {
    const params = new URLSearchParams(window.location.search);
    const obj: Record<string, string> = {};
    params.forEach((val, key) => {
      if (key !== 'tab' && key !== 'take' && key !== 'editTestId') obj[key] = val;
    });
    return obj;
  });
  const [selectedTeacherProfile, setSelectedTeacherProfile] = useState<{ id?: string; name: string } | null>(null);

  const syncTabToUrl = useCallback((tab: string, editTestIdVal?: string | null) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      if (tab === 'create_test' && editTestIdVal) {
        url.searchParams.set('editTestId', editTestIdVal);
      } else {
        url.searchParams.delete('editTestId');
      }
      window.history.replaceState({ tab }, '', url.toString());
    } catch { }
  }, []);

  const navigateToTab = useCallback((tab: string, editTestIdVal?: string | null) => {
    setActiveTab(tab);
    syncTabToUrl(tab, editTestIdVal);
  }, [syncTabToUrl]);

  // Verify session with server on boot so F5 / browser reopen always opens the exact server-verified role panel
  useEffect(() => {
    let cancelled = false;
    api.verifySession().then((verifiedUser) => {
      if (cancelled) return;
      const resolvedUser = verifiedUser || (() => {
        const cached = api.getCurrentUser();
        return cached && cached.role !== 'admin' ? cached : DEFAULT_TEACHER;
      })();
      setCurrentUser(resolvedUser);
      setActiveTab((prev) => {
        const next = sanitizeTabForRole(prev, resolvedUser.role);
        syncTabToUrl(next, new URLSearchParams(window.location.search).get('editTestId'));
        return next;
      });
      setIsAuthChecking(false);
    }).catch(() => {
      if (!cancelled) setIsAuthChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, [syncTabToUrl]);

  const handleNavigateRating = (newTab: string, params: Record<string, string> = {}) => {
    if (activeTab !== newTab || JSON.stringify(ratingParams) !== JSON.stringify(params)) {
      ratingNav.push({
        tab: activeTab,
        params: ratingParams
      });
    }
    setRatingParams(params);
    setActiveTab(newTab);

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', newTab);
      Array.from(url.searchParams.keys()).forEach((k) => {
        if (k !== 'tab' && k !== 'take') url.searchParams.delete(k);
      });
      Object.entries(params).forEach(([k, v]) => {
        if (v) url.searchParams.set(k, v);
      });
      window.history.pushState({ tab: newTab, params }, '', url.toString());
    } catch { }
  };

  const handleRatingBack = () => {
    const prev = ratingNav.pop();
    if (prev && prev.tab) {
      setRatingParams(prev.params || {});
      setActiveTab(prev.tab);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', prev.tab);
        Array.from(url.searchParams.keys()).forEach((k) => {
          if (k !== 'tab' && k !== 'take') url.searchParams.delete(k);
        });
        if (prev.params) {
          Object.entries(prev.params).forEach(([k, v]) => url.searchParams.set(k, v));
        }
        window.history.pushState({ tab: prev.tab, params: prev.params }, '', url.toString());
      } catch { }
    } else {
      handleNavigateRating('ratings_hub');
    }
  };

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const p = new URLSearchParams(window.location.search);
      const rawTab = p.get('tab') || (e.state?.tab) || 'dashboard';
      const rParams: Record<string, string> = {};
      p.forEach((v, k) => {
        if (k !== 'tab' && k !== 'take' && k !== 'editTestId') rParams[k] = v;
      });
      setRatingParams(rParams);
      setActiveTab(sanitizeTabForRole(rawTab, currentUser.role));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [currentUser.role]);
  const { theme, setTheme } = useThemeLanguage();
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [testMenuOpen, setTestMenuOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Sub-views & Modals
  const [editingTestId, setEditingTestId] = useState<string | null>(() => {
    return new URLSearchParams(window.location.search).get('editTestId') || null;
  });
  const [viewingAnsweredTestId, setViewingAnsweredTestId] = useState<string | null>(null);
  const [printingTest, setPrintingTest] = useState<Test | null>(null);
  const [sharingTest, setSharingTest] = useState<Test | null>(null);
  const [showProModal, setShowProModal] = useState<boolean>(false);
  const [showAdminAuthModal, setShowAdminAuthModal] = useState<boolean>(false);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [isLoggedOut, setIsLoggedOut] = useState<boolean>(false);
  const [resultsFilterTestId, setResultsFilterTestId] = useState<string | null>(null);

  // Direct Student Exam Taking Mode (via query param `?take=CODE` or direct PIN entry)
  const [examShareCode, setExamShareCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('take');
  });

  // Role switch handler
  const handleSwitchRole = (role: UserRole) => {
    if (role === 'teacher') {
      api.logout();
      try {
        localStorage.setItem('edunex_user', JSON.stringify(DEFAULT_TEACHER));
      } catch { }
      setCurrentUser(DEFAULT_TEACHER);
      setViewingAnsweredTestId(null);
      navigateToTab('dashboard');
    } else if (role === 'student') {
      api.logout();
      try {
        localStorage.setItem('edunex_user', JSON.stringify(DEFAULT_STUDENT));
      } catch { }
      setCurrentUser(DEFAULT_STUDENT);
      setViewingAnsweredTestId(null);
      navigateToTab('student_home');
    } else if (role === 'admin') {
      setShowAdminAuthModal(true);
    }
  };

  const handleStartTest = (test: Test) => {
    if (test.share_code) {
      setExamShareCode(test.share_code);
    } else {
      setExamShareCode(test.id);
    }
  };

  if (isAuthChecking) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50 dark:bg-[#0b0f19] app-root-shell">
        <PageLoader label="Hesab və səlahiyyətlər yoxlanılır..." />
      </div>
    );
  }

  // If user opened with direct link `?take=EDX-XXXX-XXXX`, show student exam taking immediately
  if (examShareCode) {
    return (
      <ErrorBoundary onResetToHome={() => setExamShareCode(null)}>
        <Suspense fallback={<PageLoader label="İmtahan yüklənir..." />}>
          <InteractiveTestTaking
            shareCode={examShareCode}
            testId={examShareCode}
            onExit={() => {
              setExamShareCode(null);
              try {
                document.body.style.overflow = '';
                document.documentElement.style.overflow = '';
                window.history.replaceState({}, document.title, window.location.pathname);
              } catch (e) { }
            }}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  // Printable View for A4 Paper Export
  if (printingTest) {
    return (
      <ErrorBoundary onResetToHome={() => setPrintingTest(null)}>
        <Suspense fallback={<PageLoader label="Çap görünüşü hazırlanır..." />}>
          <PrintableView
            test={printingTest}
            onBack={() => setPrintingTest(null)}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (isLoggedOut) {
    return (
      <div className="min-h-screen w-full bg-[#EAF5FC] dark:bg-[#0b0f19] flex items-center justify-center">
        <AuthModal
          isOpen={true}
          onClose={() => {}}
          onOpenAdminLogin={() => setShowAdminAuthModal(true)}
          onSuccess={(user) => {
            setIsLoggedOut(false);
            setShowAuthModal(false);
            setCurrentUser(user);
            if (user.role === 'student') {
              navigateToTab('student_home');
            } else if (user.role === 'admin') {
              navigateToTab('users');
            } else {
              navigateToTab('dashboard');
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex overflow-hidden bg-slate-50 dark:bg-[#0b0f19] font-sans app-root-shell select-none">
      {/* 1. Modern Collapsible Sidebar on Desktop + Mobile Drawer */}
      <Sidebar
        role={currentUser.role}
        activeTab={activeTab}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        onSwitchRole={handleSwitchRole}
        onSelectTab={(tab) => {
          if (viewingAnsweredTestId) setViewingAnsweredTestId(null);
          setSidebarOpen(false);
          if (tab === 'create_test') {
            setEditingTestId(null);
            navigateToTab(tab, null);
          } else {
            navigateToTab(tab);
          }
        }}
        className={`${sidebarOpen ? 'fixed inset-y-0 left-0 z-50 shadow-2xl flex' : 'hidden md:flex'} shrink-0 h-full`}
      />

      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* 2. Main Content Column (Navbar + Main Content) */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <Navbar
          currentUser={currentUser}
          activeTab={activeTab}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebarCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onSwitchRole={handleSwitchRole}
          onOpenProModal={() => setShowProModal(true)}
          onOpenAdminAuth={() => setShowAdminAuthModal(true)}
          onOpenAuthModal={() => setShowAuthModal(true)}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onSelectCategory={(_catId, _itemId) => {
            if (viewingAnsweredTestId) setViewingAnsweredTestId(null);
            navigateToTab('exams_hub');
          }}
          onNavigateTab={(tab) => {
            if (viewingAnsweredTestId) setViewingAnsweredTestId(null);
            navigateToTab(tab);
          }}
          onLogout={() => {
            api.logout();
            setViewingAnsweredTestId(null);
            setIsLoggedOut(true);
            setShowAuthModal(true);
          }}
        />

        {/* Main Content Area */}
        <main className={`flex-1 min-w-0 min-h-0 bg-slate-50 dark:bg-[#0b0f19] app-main-container ${activeTab === 'omr_test' || activeTab === 'ai_test' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto overflow-x-hidden'}`}>
          <ErrorBoundary
            onResetToHome={() => {
              setViewingAnsweredTestId(null);
              navigateToTab(currentUser.role === 'student' ? 'student_home' : currentUser.role === 'admin' ? 'users' : 'dashboard');
            }}
          >
            <Suspense fallback={<PageLoader />}>
              {viewingAnsweredTestId ? (
                <AnsweredTestPage
                  testId={viewingAnsweredTestId}
                  onBack={() => setViewingAnsweredTestId(null)}
                  onPrint={(t) => setPrintingTest(t)}
                  onShare={(t) => setSharingTest(t)}
                />
              ) : (
                <>
                  {activeTab === 'district_schools' ? (
                    <DistrictSchoolsManager />
                  ) : activeTab === 'ministry_exams' ? (
                    <MinistryExamsPage user={currentUser} onNavigateTab={setActiveTab} />
                  ) : activeTab === 'visual_math' ? (
                    <VisualMathLabPage
                      user={currentUser}
                      onBack={() => setActiveTab(currentUser.role === 'student' ? 'enter_test' : 'dashboard')}
                    />
                  ) : activeTab === 'ratings_hub' ? (
                    <RatingsHubPage user={currentUser} onNavigateTab={handleNavigateRating} />
                  ) : activeTab === 'rating_schools' ? (
                    <SchoolRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                      initialDistrict={ratingParams.district}
                      initialType={ratingParams.type}
                    />
                  ) : activeTab === 'rating_students_general' ? (
                    <StudentGeneralRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      initialSchool={ratingParams.school}
                    />
                  ) : activeTab === 'rating_students_exams' ? (
                    <StudentExamRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                    />
                  ) : activeTab === 'rating_students_monitoring' ? (
                    <StudentMonitoringRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                    />
                  ) : activeTab === 'rating_students_grades' ? (
                    <StudentGradeRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                    />
                  ) : activeTab === 'rating_students_subjects' ? (
                    <StudentSubjectRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                    />
                  ) : activeTab === 'rating_districts' ? (
                    <DistrictRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_cities' ? (
                    <CityRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_exams' ? (
                    <ExamRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_monitorings' ? (
                    <MonitoringRankingsPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'test_store' || activeTab === 'exams_hub' ? (
                    <TestStoreSection
                      userId={currentUser.id}
                      userName={currentUser.full_name}
                      onOpenTest={(testId) => {
                        setExamShareCode(testId);
                      }}
                    />
                  ) : activeTab === 'rfo_olympiads' ? (
                    <RfoOlympiadSection
                      role={currentUser.role === 'admin' ? 'admin' : 'student'}
                      userId={currentUser.id}
                      userName={currentUser.full_name}
                    />
                  ) : activeTab === 'reels' ? (
                    <ReelsPage
                      user={currentUser}
                      onNavigateTab={(tab) => navigateToTab(tab)}
                      onStartTest={(code) => setExamShareCode(code)}
                      onOpenTeacherProfile={(teacher) => {
                        setSelectedTeacherProfile(teacher);
                        navigateToTab('teacher_profile');
                      }}
                    />
                  ) : activeTab === 'teacher_profile' ? (
                    <TeacherProfilePage
                      currentUser={currentUser}
                      teacherId={selectedTeacherProfile?.id || (currentUser.role === 'teacher' ? currentUser.id : undefined)}
                      teacherName={selectedTeacherProfile?.name || (currentUser.role === 'teacher' ? currentUser.full_name : 'Nərmin Məmmədova')}
                      onBack={() => window.history.back()}
                      onStartTest={(code) => setExamShareCode(code)}
                      onOpenReels={() => navigateToTab('reels')}
                    />
                  ) : activeTab === 'about' ? (
                    <AboutPage
                      onBack={() => window.history.back()}
                      onGoHome={() => navigateToTab('dashboard')}
                    />
                  ) : activeTab === 'rating_monitoring_detail' ? (
                    <MonitoringDetailPage
                      monitoringId={ratingParams.id || 'excel-mon-9-9-sinif-monitorig-neticeler'}
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_other' ? (
                    <OtherRankingsPage
                      category={(ratingParams.category as any) || 'olympiad'}
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                    />
                  ) : activeTab === 'rating_adm_11_he' ? (
                    <Admissions11HePage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_adm_11_college' ? (
                    <Admissions11CollegePage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_adm_11_total' ? (
                    <Admissions11TotalPage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'rating_adm_9_college' ? (
                    <Admissions9CollegePage
                      onBack={handleRatingBack}
                      onGoToHub={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                    />
                  ) : activeTab === 'admin_statistical_upload' ? (
                    <StatisticalUploadPage
                      onBack={() => handleNavigateRating('ratings_hub')}
                      onNavigateTab={handleNavigateRating}
                      adminName={currentUser.full_name}
                    />
                  ) : activeTab === 'statistical_district' ? (
                    <DistrictStatisticalDetailPage
                      districtName={ratingParams.district || 'Naxçıvan şəhəri'}
                      onSelectDistrict={(d) => handleNavigateRating('statistical_district', { district: d })}
                      onGoToDistrictComparison={() => handleNavigateRating('statistical_district_comparison')}
                      onBack={handleRatingBack}
                    />
                  ) : activeTab === 'statistical_district_comparison' ? (
                    <DistrictComparisonPage
                      onSelectDistrict={(d) => handleNavigateRating('statistical_district', { district: d })}
                      onBack={handleRatingBack}
                    />
                  ) : activeTab === 'statistical_higher_education' ? (
                    <HigherEducationComparisonPage
                      onBack={handleRatingBack}
                    />
                  ) : (
                    <>
                      {/* TEACHER VIEWS */}
                      {currentUser.role === 'teacher' && (
                        <>
                          {isTeacherCategoryHubTab(activeTab) && (
                            <CategoryHubView
                              categoryId={activeTab}
                              user={currentUser}
                              onSelectTab={(tab) => {
                                if (tab === 'create_test') {
                                  setEditingTestId(null);
                                  navigateToTab(tab, null);
                                } else {
                                  navigateToTab(tab);
                                }
                              }}
                              onOpenTest={(testId) => {
                                setEditingTestId(testId);
                                navigateToTab('create_test', testId);
                              }}
                              onShareTest={(test) => setSharingTest(test)}
                              onPrintTest={(test) => setPrintingTest(test)}
                              onViewResults={(testId) => {
                                setResultsFilterTestId(testId);
                                navigateToTab('results');
                              }}
                            />
                          )}

                          {(activeTab === 'teacher_lessons' || activeTab === 'student_learn') && (
                            <LessonsCenter
                              role={currentUser.role}
                              userId={currentUser.id}
                              userName={currentUser.full_name}
                            />
                          )}

                          {activeTab === 'lesson_plans' && (
                            <LessonPlanStudioPage user={currentUser} />
                          )}

                          {activeTab === 'dashboard' && (
                            <TeacherDashboard
                              user={currentUser}
                              onNavigate={(tab) => {
                                if (tab === 'create_test') {
                                  setEditingTestId(null);
                                  navigateToTab(tab, null);
                                } else {
                                  navigateToTab(tab);
                                }
                              }}
                              onShareTest={(test) => setSharingTest(test)}
                              onOpenTest={(testId) => {
                                setEditingTestId(testId);
                                navigateToTab('create_test', testId);
                              }}
                            />
                          )}

                          {activeTab === 'create_test' && (
                            <TestCreatorPage
                              user={currentUser}
                              editTestId={editingTestId}
                              onBack={() => navigateToTab('cat_test_engineering')}
                              onSaved={(test, shouldShare) => {
                                if (shouldShare) {
                                  setSharingTest(test);
                                }
                                navigateToTab('my_tests');
                              }}
                            />
                          )}

                          {activeTab === 'ai_test' && (
                            <AiTestCreatorPage
                              user={currentUser}
                              onBack={() => navigateToTab('cat_test_engineering')}
                              onOpenInteractiveEditor={(testId) => {
                                setEditingTestId(testId);
                                navigateToTab('create_test', testId);
                              }}
                              onOpenOmrEditor={(testId) => {
                                setViewingAnsweredTestId(testId);
                              }}
                              onTestSaved={(test, shouldShare) => {
                                if (shouldShare) {
                                  setSharingTest(test);
                                }
                                navigateToTab('my_tests');
                              }}
                            />
                          )}

                          {(activeTab === 'my_tests' || activeTab === 'exams_hub' || activeTab === 'exams_subjects' || activeTab === 'exams_grades' || activeTab === 'shared_tests' || activeTab === 'archive') && (
                            <MyTestsPage
                              user={currentUser}
                              initialTab={
                                activeTab === 'exams_subjects' ? 'subjects' :
                                  activeTab === 'exams_grades' ? 'grades' :
                                    activeTab === 'exams_hub' ? 'subjects' :
                                      activeTab === 'archive' ? 'archive' :
                                        'all'
                              }
                              initialStatus={activeTab === 'archive' ? 'archived' : 'all'}
                              onNavigateCreate={() => {
                                setEditingTestId(null);
                                navigateToTab('create_test', null);
                              }}
                              onEditTest={(testId) => {
                                setEditingTestId(testId);
                                navigateToTab('create_test', testId);
                              }}
                              onOpenAnsweredTest={(testId) => {
                                setViewingAnsweredTestId(testId);
                              }}
                              onShareTest={(test) => setSharingTest(test)}
                              onPrintTest={(test) => setPrintingTest(test)}
                              onViewResults={(testId) => {
                                setResultsFilterTestId(testId);
                                navigateToTab('results');
                              }}
                              onStartTest={(test) => {
                                handleStartTest(test);
                              }}
                            />
                          )}

                          {activeTab === 'omr_test' && (
                            <OmrTestCreatorPage
                              user={currentUser}
                              onBack={() => navigateToTab('cat_test_engineering')}
                              onSaved={() => navigateToTab('my_tests')}
                            />
                          )}

                          {activeTab === 'question_bank' && (
                            <QuestionBankPage
                              user={currentUser}
                              onSendToTest={async (targetMode, qIds) => {
                                try {
                                  const res = await api.sendBankQuestionsToTest(qIds, targetMode);
                                  if (targetMode === 'answered') {
                                    setViewingAnsweredTestId(res.test_id);
                                  } else {
                                    // Open Share link modal for interactive test
                                    setSharingTest({
                                      id: res.test_id,
                                      title: `Bankdan yaradılmış test (${qIds.length} sual)`,
                                      exam_model: 'Buraxılış imtahanı',
                                      subject: 'Riyaziyyat',
                                      duration_minutes: qIds.length * 2,
                                      total_questions: qIds.length,
                                      total_points: qIds.length * 4,
                                      grading_rule: 'standard',
                                      result_display_mode: 'immediate',
                                      test_mode: 'interactive',
                                      status: 'published',
                                      share_code: res.share_code,
                                      is_link_active: true,
                                      grade_group: '9-cu sinif',
                                      topic: 'Sual bankı seçimi'
                                    });
                                    setActiveTab('my_tests');
                                  }
                                } catch (err: any) {
                                  alert(err.message || 'Xəta baş verdi');
                                }
                              }}
                            />
                          )}

                          {activeTab === 'classes' || activeTab === 'students' ? (
                            <ClassesPage user={currentUser} />
                          ) : null}

                          {activeTab === 'results' && (
                            <ResultsPage
                              user={currentUser}
                              initialTestId={resultsFilterTestId}
                            />
                          )}

                          {activeTab === 'statistics' && (
                            <StatisticsPage user={currentUser} />
                          )}

                          {activeTab === 'settings' && (
                            <SettingsPage
                              user={currentUser}
                              onOpenProModal={() => setShowProModal(true)}
                              onUserUpdate={(u) => setCurrentUser(u)}
                              onSwitchRole={handleSwitchRole}
                            />
                          )}
                        </>
                      )}

                      {/* STUDENT VIEWS */}
                      {currentUser.role === 'student' && (
                        activeTab === 'settings' ? (
                          <SettingsPage
                            user={currentUser}
                            onOpenProModal={() => setShowProModal(true)}
                            onUserUpdate={(u) => setCurrentUser(u)}
                            onSwitchRole={handleSwitchRole}
                          />
                        ) : (
                        <StudentDashboard
                          user={currentUser}
                          initialTab={activeTab}
                          onNavigate={(tab) => navigateToTab(tab)}
                          onEnterTestCode={(code) => setExamShareCode(code)}
                          onTakeTest={(testId) => {
                            api.getTestById(testId).then(t => {
                              if (t) {
                                setExamShareCode(t.share_code || t.id);
                              } else {
                                setExamShareCode(testId);
                              }
                            }).catch(() => {
                              setExamShareCode(testId);
                            });
                          }}
                        />
                        )
                      )}

                      {/* ADMIN VIEWS */}
                      {currentUser.role === 'admin' && (
                        activeTab === 'settings' ? (
                          <SettingsPage
                            user={currentUser}
                            onUpdateUser={setCurrentUser}
                            onSwitchRole={handleSwitchRole}
                          />
                        ) : activeTab === 'admin_store' ? (
                          <AdminStoreManager
                            onCreateTest={(mode) => {
                              setEditingTestId(null);
                              navigateToTab(mode, null);
                            }}
                            onEditTest={(testId) => {
                              setEditingTestId(testId);
                              navigateToTab('create_test', testId);
                            }}
                          />
                        ) : activeTab === 'create_test' ? (
                          <TestCreatorPage
                            user={currentUser}
                            editTestId={editingTestId}
                            onSaved={() => {
                              setEditingTestId(null);
                              navigateToTab('admin_store', null);
                            }}
                            onBack={() => {
                              setEditingTestId(null);
                              navigateToTab('admin_store', null);
                            }}
                            onCancel={() => {
                              setEditingTestId(null);
                              navigateToTab('admin_store', null);
                            }}
                          />
                        ) : activeTab === 'omr_test' ? (
                          <OmrTestCreatorPage
                            user={currentUser}
                            onSaved={() => navigateToTab('admin_store', null)}
                            onBack={() => navigateToTab('admin_store', null)}
                          />
                        ) : activeTab === 'ai_test' ? (
                          <AiTestCreatorPage
                            user={currentUser}
                            onSaved={() => navigateToTab('admin_store', null)}
                            onBack={() => navigateToTab('admin_store', null)}
                          />
                        ) : (
                          <AdminPage
                            currentUser={currentUser}
                            externalTab={activeTab}
                            onNavigateTab={(tab) => handleNavigateRating(tab)}
                          />
                        )
                      )}
                    </>
                  )}
                </>
              )}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <Suspense fallback={null}>
        {/* Share Test Modal */}
        {sharingTest && (
          <ShareTestModal
            test={sharingTest}
            onClose={() => setSharingTest(null)}
            onEditTest={(tId) => {
              setSharingTest(null);
              setEditingTestId(tId);
              navigateToTab('create_test', tId);
            }}
          />
        )}

        {/* PRO Activation Modal */}
        {showProModal && (
          <ProActivationModal
            user={currentUser}
            onClose={() => setShowProModal(false)}
            onSuccess={(u) => {
              setCurrentUser(u);
              api.login('muellim@edunex.az', 'muellim123').catch(() => { });
            }}
          />
        )}

        {/* Admin Authentication Modal */}
        {showAdminAuthModal && (
          <AdminAuthModal
            onClose={() => setShowAdminAuthModal(false)}
            onSuccess={(adminUser) => {
              setCurrentUser(adminUser);
              setViewingAnsweredTestId(null);
              navigateToTab('users');
            }}
          />
        )}

        {/* Sayt açılanda rol seçimi modalı (Müəllim / Şagird / Admin) */}
        {showStartupRoleModal && !examShareCode && (
          <div className="fixed inset-0 z-[120] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full p-6 flex flex-col gap-5">
              <div className="text-center">
                <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                  Hansı hesabla daxil olmaq istəyirsiniz?
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Paneli seçin. İstənilən vaxt Parametrlər bölməsindən hesabı dəyişə bilərsiniz.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      role: 'teacher' as UserRole,
                      title: 'Müəllim',
                      name: DEFAULT_TEACHER.full_name,
                      desc: 'Testlər, siniflər, videolar və şagird nəticələri',
                      tint: 'hover:border-[#155EEF] bg-sky-50/60 dark:bg-slate-800/70',
                    },
                    {
                      role: 'student' as UserRole,
                      title: 'Şagird',
                      name: DEFAULT_STUDENT.full_name,
                      desc: 'Sınaqlar, video dərslər və şəxsi nəticələr',
                      tint: 'hover:border-emerald-500 bg-emerald-50/60 dark:bg-slate-800/70',
                    },
                    {
                      role: 'admin' as UserRole,
                      title: 'Admin',
                      name: 'Sistem idarəetməsi',
                      desc: 'İstifadəçilər, mağaza və platforma nəzarəti',
                      tint: 'hover:border-slate-500 bg-slate-50 dark:bg-slate-800/70',
                    },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => {
                      try {
                        sessionStorage.setItem('edunex_role_chosen', '1');
                      } catch {}
                      setShowStartupRoleModal(false);
                      handleSwitchRole(opt.role);
                    }}
                    className={`p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-left flex flex-col items-center text-center gap-3 transition-colors cursor-pointer ${opt.tint}`}
                  >
                    <img
                      src={getDefaultAvatarForRole(opt.role)}
                      alt={opt.title}
                      className="w-16 h-16 rounded-2xl object-cover border border-white dark:border-slate-700 shadow-xs"
                    />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {opt.title}
                      </div>
                      <div className="text-xs font-medium text-[#155EEF] dark:text-blue-400 mt-0.5">
                        {opt.name}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Futuristic Cyber Quantum Auth Modal (Daxil Ol / Qeydiyyat) */}
        {showAuthModal && (
          <AuthModal
            isOpen={showAuthModal}
            onClose={() => setShowAuthModal(false)}
            onSuccess={(loggedUser) => {
              setCurrentUser(loggedUser);
              setViewingAnsweredTestId(null);
              if (loggedUser.role === 'admin') {
                navigateToTab('users');
              } else if (loggedUser.role === 'student') {
                navigateToTab('student_home');
              } else {
                navigateToTab('dashboard');
              }
            }}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
