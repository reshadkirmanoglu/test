// src/lib/teacherCategories.ts
// Single-source configuration for the 4 simplified Teacher navigation categories
// and their centered sub-category hub cards.

import type { LucideIcon } from 'lucide-react';
import {
  Home,
  FilePenLine,
  Trophy,
  BookOpen,
  FileText,
  CirclePlay,
  GraduationCap,
  Edit3,
  Sparkles,
  Printer,
  Layers,
  FileQuestion,
  Archive,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import type { SupportedLang } from './navTranslations';

export type TeacherCategoryId =
  | 'dashboard'
  | 'teacher_lessons'
  | 'lesson_plans'
  | 'reels'
  | 'cat_test_engineering'
  | 'cat_exams'
  | 'cat_teaching';

export type TeacherHubCategoryId =
  | 'cat_test_engineering'
  | 'cat_exams'
  | 'cat_teaching';

export type TeacherSubAccent = 'blue' | 'violet' | 'emerald' | 'sky' | 'indigo' | 'amber';

export interface TeacherSubCategory {
  id: string;
  icon: LucideIcon;
  badge?: string;
  accent: TeacherSubAccent;
  title: Record<SupportedLang, string>;
  description: Record<SupportedLang, string>;
  features: Record<SupportedLang, string[]>;
  actionLabel: Record<SupportedLang, string>;
}

export interface TeacherCategoryConfig {
  id: TeacherCategoryId;
  icon: LucideIcon;
  accent: TeacherSubAccent;
  title: Record<SupportedLang, string>;
  subtitle: Record<SupportedLang, string>;
  subItems: TeacherSubCategory[];
  matchTabs?: string[];
  disabled?: boolean;
  comingSoonBadge?: Record<SupportedLang, string>;
}

export const TEACHER_CATEGORIES: TeacherCategoryConfig[] = [
  {
    id: 'dashboard',
    icon: Home,
    accent: 'blue',
    title: {
      az: 'Ana Səhifə',
      en: 'Home',
      ru: 'Главная',
    },
    subtitle: {
      az: 'Ümumi göstəricilər, son testlər və sürətli idarəetmə mərkəzi',
      en: 'Overview metrics, recent tests, and quick management hub',
      ru: 'Общие показатели, недавние тесты и центр быстрого управления',
    },
    subItems: [],
  },
  {
    id: 'teacher_lessons',
    icon: BookOpen,
    accent: 'blue',
    title: {
      az: 'Dərslər',
      en: 'Lessons',
      ru: 'Уроки',
    },
    subtitle: {
      az: 'Elektron dərsliklər, dərs planları, interaktiv dərslər, AI müəllim və tapşırıqlar',
      en: 'Lessons and course materials coming soon',
      ru: 'Уроки и учебные материалы скоро появятся',
    },
    subItems: [],
  },
  {
    id: 'lesson_plans',
    icon: FileText,
    accent: 'indigo',
    title: {
      az: 'Dərs İcmalı',
      en: 'Lesson Plans',
      ru: 'Планы уроков',
    },
    subtitle: {
      az: 'AI əsaslı dərs icmalı hazırlama, redaktə, PDF ixracı və çap studiyası',
      en: 'AI-powered lesson plan studio with editing, PDF export, and printing',
      ru: 'Студия планов уроков с ИИ, редактированием, экспортом PDF и печатью',
    },
    subItems: [],
  },
  {
    id: 'reels',
    icon: CirclePlay,
    accent: 'violet',
    title: {
      az: 'Video',
      en: 'Video',
      ru: 'Видео',
    },
    subtitle: {
      az: 'Qısa təhsil videoları və sürətli dərs izahları',
      en: 'Short educational videos and micro-lessons',
      ru: 'Короткие образовательные видео и микро-уроки',
    },
    subItems: [],
  },
  {
    id: 'cat_test_engineering',
    icon: FilePenLine,
    accent: 'blue',
    title: {
      az: 'Test Mühəndisliyi',
      en: 'Test Engineering',
      ru: 'Конструктор тестов',
    },
    subtitle: {
      az: 'İnteraktiv, süni intellekt və çap formatlı testləri hazırlamaq üçün bölmə seçin',
      en: 'Choose a workspace to build interactive, AI-powered, or printable OMR/PDF tests',
      ru: 'Выберите раздел для создания интерактивных, ИИ или печатных OMR/PDF тестов',
    },
    subItems: [
      {
        id: 'create_test',
        icon: Edit3,
        accent: 'blue',
        title: {
          az: 'İnteraktiv Test Yarat',
          en: 'Create Interactive Test',
          ru: 'Создать интерактивный тест',
        },
        description: {
          az: 'DİM modelləri, riyazi düstur redaktoru və qrafiklərlə peşəkar onlayn testlər qurun.',
          en: 'Build online tests with exam models, math formula editor, and graphs.',
          ru: 'Создавайте онлайн-тесты с моделями экзаменов, формулами и графиками.',
        },
        features: {
          az: ['KaTeX', 'Qrafik', 'DİM'],
          en: ['KaTeX', 'Graphs', 'Exam Models'],
          ru: ['KaTeX', 'Графики', 'Модели'],
        },
        actionLabel: {
          az: 'Test yaratmağa başla',
          en: 'Start creating',
          ru: 'Начать создание',
        },
      },
      {
        id: 'ai_test',
        icon: Sparkles,
        badge: 'AI',
        accent: 'violet',
        title: {
          az: 'AI ilə Test Yarat',
          en: 'Create AI Test',
          ru: 'Создать тест с ИИ',
        },
        description: {
          az: 'Mövzu, sinif və çətinliyə görə saniyələr içində süni intellektlə suallar yaradın.',
          en: 'Generate curriculum-aligned questions in seconds by topic and grade.',
          ru: 'Генерируйте вопросы с ИИ за секунды по теме, классу и сложности.',
        },
        features: {
          az: ['Süni İntellekt', 'Avto-həll', 'Sürətli'],
          en: ['AI Engine', 'Auto-solve', 'Fast'],
          ru: ['ИИ-генератор', 'Авто-разбор', 'Быстро'],
        },
        actionLabel: {
          az: 'AI generatoru aç',
          en: 'Open AI generator',
          ru: 'Открыть ИИ-генератор',
        },
      },
      {
        id: 'omr_test',
        icon: Printer,
        badge: 'PDF',
        accent: 'emerald',
        title: {
          az: 'OMR / PDF Test Çapı',
          en: 'OMR / PDF Print Test',
          ru: 'Печать OMR / PDF тестов',
        },
        description: {
          az: 'A4 formatında çap hazır imtahan kitabçası və OMR cavab vərəqi tərtib edin.',
          en: 'Design A4 printable exam booklets and scannable OMR answer sheets.',
          ru: 'Создавайте готовые к печати буклеты A4 и листы ответов OMR.',
        },
        features: {
          az: ['A4 Kitabça', 'OMR Vərəq', 'PDF'],
          en: ['A4 Booklet', 'OMR Sheet', 'PDF'],
          ru: ['Буклет A4', 'Бланк OMR', 'PDF'],
        },
        actionLabel: {
          az: 'Çap redaktorunu aç',
          en: 'Open print editor',
          ru: 'Открыть редактор печати',
        },
      },
    ],
  },
  {
    id: 'cat_exams',
    icon: Trophy,
    accent: 'sky',
    title: {
      az: 'Sınaqlar',
      en: 'Mock Exams',
      ru: 'Пробные экзамены',
    },
    subtitle: {
      az: 'Hazır test mağazası, yaratdığınız testlər və arxivlənmiş sınaqlara keçid edin',
      en: 'Access the test store, your published exams, and archived mock assessments',
      ru: 'Переходите к магазину тестов, вашим экзаменам и архиву пробных работ',
    },
    matchTabs: [
      'exams_hub',
      'test_store',
      'my_tests',
      'archive',
      'exams_subjects',
      'exams_grades',
      'shared_tests',
    ],
    subItems: [
      {
        id: 'exams_hub',
        icon: Layers,
        badge: 'Store',
        accent: 'sky',
        title: {
          az: 'Test Store',
          en: 'Test Store',
          ru: 'Test Store',
        },
        description: {
          az: 'Fənn və imtahan növlərinə görə hazır sınaq imtahanlarını kəşf edin.',
          en: 'Browse ready-to-use mock exams categorized by subject and exam model.',
          ru: 'Просматривайте готовые пробные экзамены по предметам и моделям.',
        },
        features: {
          az: ['Hazır bazalar', 'Fənn üzrə', 'Sürətli'],
          en: ['Ready Packs', 'By Subject', 'Instant'],
          ru: ['Готовые наборы', 'По предметам', 'Быстро'],
        },
        actionLabel: {
          az: 'Mağazanı aç',
          en: 'Open store',
          ru: 'Открыть магазин',
        },
      },
      {
        id: 'my_tests',
        icon: FileQuestion,
        accent: 'indigo',
        title: {
          az: 'Mənim testlərim',
          en: 'My Tests',
          ru: 'Мои тесты',
        },
        description: {
          az: 'Yaratdığınız aktiv testləri redaktə edin, paylaşın, çap edin və idarə edin.',
          en: 'Edit, share, print, and manage all active tests you have created.',
          ru: 'Редактируйте, делитесь, печатайте и управляйте своими тестами.',
        },
        features: {
          az: ['Paylaşım', 'Redaktə', 'Çap'],
          en: ['Share', 'Edit', 'Print'],
          ru: ['Поделиться', 'Правка', 'Печать'],
        },
        actionLabel: {
          az: 'Testlərə bax',
          en: 'View my tests',
          ru: 'Открыть тесты',
        },
      },
      {
        id: 'archive',
        icon: Archive,
        accent: 'amber',
        title: {
          az: 'İmtahan Arxivi',
          en: 'Exam Archive',
          ru: 'Архив экзаменов',
        },
        description: {
          az: 'Arxivlənmiş sınaq imtahanlarını görüntüləyin və istənilən vaxt bərpa edin.',
          en: 'Review previously archived mock exams and restore them whenever needed.',
          ru: 'Просматривайте архивные экзамены и восстанавливайте их в любой момент.',
        },
        features: {
          az: ['Tarixçə', 'Bərpa', 'Arxiv'],
          en: ['History', 'Restore', 'Archive'],
          ru: ['История', 'Возврат', 'Архив'],
        },
        actionLabel: {
          az: 'Arxivi aç',
          en: 'Open archive',
          ru: 'Открыть архив',
        },
      },
    ],
  },
  {
    id: 'cat_teaching',
    icon: GraduationCap,
    accent: 'emerald',
    title: {
      az: 'Tədris və Məktəb',
      en: 'Teaching & School',
      ru: 'Обучение и школа',
    },
    subtitle: {
      az: 'Sinifləri, şagird nəticələrini və akademik statistikanı bir mərkəzdən idarə edin',
      en: 'Manage classes, student gradebooks, and academic analytics from one workspace',
      ru: 'Управляйте классами, журналом результатов и академической аналитикой',
    },
    matchTabs: ['classes', 'students', 'results', 'statistics'],
    subItems: [
      {
        id: 'classes',
        icon: GraduationCap,
        accent: 'sky',
        title: {
          az: 'Sinif və Şagirdlər',
          en: 'Classes & Students',
          ru: 'Классы и ученики',
        },
        description: {
          az: 'Sinif qruplarını yaradın, şagird siyahılarını və qrupları sistemli idarə edin.',
          en: 'Organize class rosters, enroll students, and manage teaching groups.',
          ru: 'Создавайте классы, ведите списки учеников и учебные группы.',
        },
        features: {
          az: ['Siniflər', 'Şagird siyahısı', 'Qruplar'],
          en: ['Classes', 'Rosters', 'Groups'],
          ru: ['Классы', 'Списки', 'Группы'],
        },
        actionLabel: {
          az: 'Sinifləri aç',
          en: 'Manage classes',
          ru: 'Открыть классы',
        },
      },
      {
        id: 'results',
        icon: BarChart3,
        accent: 'emerald',
        title: {
          az: 'Nəticələr və Jurnal',
          en: 'Results & Gradebook',
          ru: 'Результаты и журнал',
        },
        description: {
          az: 'Şagird ballarını, cavab kartlarını və Excel/PDF hesabatlarını izləyin.',
          en: 'Inspect student exam scores, answer breakdowns, and exportable reports.',
          ru: 'Отслеживайте баллы учеников, карты ответов и отчёты Excel/PDF.',
        },
        features: {
          az: ['Qiymət jurnalı', 'Cavab kartı', 'Excel / PDF'],
          en: ['Gradebook', 'Answer Cards', 'Excel / PDF'],
          ru: ['Журнал', 'Ответы', 'Excel / PDF'],
        },
        actionLabel: {
          az: 'Jurnala keç',
          en: 'Open gradebook',
          ru: 'Открыть журнал',
        },
      },
      {
        id: 'statistics',
        icon: TrendingUp,
        accent: 'violet',
        title: {
          az: 'Akademik Statistika',
          en: 'Academic Statistics',
          ru: 'Академическая статистика',
        },
        description: {
          az: 'Sinif ortalamalarını, mənimsəmə faizlərini və sual analitikasını analiz edin.',
          en: 'Track class averages, topic mastery rates, and question-level analytics.',
          ru: 'Анализируйте средние баллы, усвоение тем и статистику вопросов.',
        },
        features: {
          az: ['Analitika', 'Qrafiklər', 'Müqayisə'],
          en: ['Analytics', 'Charts', 'Comparison'],
          ru: ['Аналитика', 'Графики', 'Сравнение'],
        },
        actionLabel: {
          az: 'Statistikanı aç',
          en: 'View analytics',
          ru: 'Открыть статистику',
        },
      },
    ],
  },
];

const HUB_IDS = new Set<string>(['cat_test_engineering', 'cat_exams', 'cat_teaching']);

export function isTeacherCategoryHubTab(tab: string): tab is TeacherHubCategoryId {
  return HUB_IDS.has(tab);
}

export function getTeacherCategoryById(id: string): TeacherCategoryConfig | undefined {
  return TEACHER_CATEGORIES.find((cat) => cat.id === id);
}

export function getTeacherParentCategory(tab: string): TeacherHubCategoryId | null {
  if (!tab || tab === 'dashboard' || isTeacherCategoryHubTab(tab)) {
    return null;
  }
  for (const cat of TEACHER_CATEGORIES) {
    if (cat.id === 'dashboard') continue;
    if (cat.subItems.some((sub) => sub.id === tab) || cat.matchTabs?.includes(tab)) {
      return cat.id as TeacherHubCategoryId;
    }
  }
  return null;
}
