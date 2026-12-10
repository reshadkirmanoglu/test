// src/lib/navTranslations.ts
// ATROQ EDUNEX - Multi-Language Navigation & Tab Translations (AZ, EN, RU)

export type SupportedLang = 'az' | 'en' | 'ru';

export const TAB_TRANSLATIONS: Record<string, Record<SupportedLang, string>> = {
  dashboard: {
    az: 'Ana Səhifə',
    en: 'Home',
    ru: 'Главная'
  },
  teacher_lessons: {
    az: 'Dərslər',
    en: 'Lesson',
    ru: 'Уроки'
  },
  lesson_plans: {
    az: 'Dərs İcmalı',
    en: 'Lesson Plans',
    ru: 'Планы уроков'
  },
  student_home: {
    az: 'Ana Səhifə',
    en: 'Home',
    ru: 'Главная'
  },
  student_learn: {
    az: 'Öyrən',
    en: 'Learn',
    ru: 'Обучение'
  },
  reels: {
    az: 'Video',
    en: 'Video',
    ru: 'Видео'
  },
  cat_test_engineering: {
    az: 'Test Mühəndisliyi',
    en: 'Test Engineering',
    ru: 'Конструктор тестов'
  },
  cat_exams: {
    az: 'Sınaqlar',
    en: 'Mock Exams',
    ru: 'Пробные экзамены'
  },
  cat_teaching: {
    az: 'Tədris və Məktəb',
    en: 'Teaching & School',
    ru: 'Обучение и школа'
  },
  test_create_group: {
    az: 'Test Yarat',
    en: 'Create Test',
    ru: 'Создать тест'
  },
  create_test: {
    az: 'İnteraktiv Test Yarat',
    en: 'Create Interactive Test',
    ru: 'Создать интерактивный тест'
  },
  visual_math: {
    az: 'Word Equation Redaktoru',
    en: 'Word Equation Editor',
    ru: 'Редактор формул Word Equation'
  },
  ai_test: {
    az: 'AI ilə Test Yarat',
    en: 'Create AI Test',
    ru: 'Создать тест с ИИ'
  },
  omr_test: {
    az: 'OMR / PDF Test Çapı',
    en: 'OMR / PDF Print Test',
    ru: 'Печать OMR / PDF тестов'
  },
  video_studio_group: {
    az: 'AI Video Dərs Studio',
    en: 'AI Video Lesson Studio',
    ru: 'AI Видео-студия уроков'
  },
  video_studio_new: {
    az: 'Yeni video dərs',
    en: 'New Video Lesson',
    ru: 'Новый видеоурок'
  },
  video_studio_library: {
    az: 'Hazırladığım videolar',
    en: 'My Videos',
    ru: 'Мои видео'
  },
  video_studio_drafts: {
    az: 'Saxlanılmış layihələr',
    en: 'Saved Projects',
    ru: 'Сохранённые проекты'
  },
  exams_hub: {
    az: 'Test Store',
    en: 'Test Store',
    ru: 'Test Store'
  },
  exams_group: {
    az: 'Sınaq İmtahanları',
    en: 'Mock Exams',
    ru: 'Пробные экзамены'
  },
  my_tests: {
    az: 'Mənim testlərim',
    en: 'My Tests',
    ru: 'Мои тесты'
  },
  question_bank: {
    az: 'Sual Bankı',
    en: 'Question Bank',
    ru: 'Банк вопросов'
  },
  student_database: {
    az: 'Şagird Bazası (UTİS)',
    en: 'Student Database (UTIS)',
    ru: 'База учащихся (UTIS)'
  },
  classes: {
    az: 'Sinif və Şagirdlər',
    en: 'Classes & Students',
    ru: 'Классы и ученики'
  },
  results: {
    az: 'Nəticələr və Jurnal',
    en: 'Results & Gradebook',
    ru: 'Результаты и журнал'
  },
  statistics: {
    az: 'Akademik Statistika',
    en: 'Academic Statistics',
    ru: 'Академическая статистика'
  },
  ministry_exams: {
    az: 'Nazirlik Monitorinqləri (9-cu Sinif)',
    en: 'Ministry Monitorings (Grade 9)',
    ru: 'Мониторинги министерства (9 класс)'
  },
  regional_stats: {
    az: 'Regional Reytinq & Analitika',
    en: 'Regional Ranking & Analytics',
    ru: 'Региональный рейтинг и аналитика'
  },
  statistical_district_comparison: {
    az: 'Rayonlararası Müqayisə',
    en: 'Inter-District Comparison',
    ru: 'Межрайонное сравнение'
  },
  statistical_higher_education: {
    az: 'Ali Təhsil Reytinqi',
    en: 'Higher Education Ranking',
    ru: 'Рейтинг высшего образования'
  },
  ratings_group: {
    az: 'Reytinq Portalı',
    en: 'Rankings Portal',
    ru: 'Портал рейтингов'
  },
  ratings_hub: {
    az: 'Bütün Reytinqlər Portalı',
    en: 'All Rankings Portal',
    ru: 'Портал всех рейтингов'
  },
  rating_schools: {
    az: '1. Məktəblər Üzrə Reytinq',
    en: '1. School Rankings',
    ru: '1. Рейтинг школ'
  },
  rating_students_general: {
    az: '2. Şagirdlər Üzrə Reytinq',
    en: '2. Student Rankings',
    ru: '2. Рейтинг учащихся'
  },
  rating_districts: {
    az: '3. Rayonlar Üzrə Reytinq',
    en: '3. District Rankings',
    ru: '3. Рейтинг районов'
  },
  rating_cities: {
    az: '4. Şəhərlər Üzrə Reytinq',
    en: '4. City Rankings',
    ru: '4. Рейтинг городов'
  },
  rating_exams: {
    az: '5. İmtahanlar Üzrə Reytinq',
    en: '5. Exam Rankings',
    ru: '5. Рейтинг экзаменов'
  },
  rating_monitorings: {
    az: '6. Monitorinqlər Üzrə Reytinq',
    en: '6. Monitoring Rankings',
    ru: '6. Рейтинг мониторингов'
  },
  rating_monitoring_detail: {
    az: 'Fərdi Monitorinq Reytinq Səhifəsi',
    en: 'Individual Monitoring Ranking',
    ru: 'Индивидуальный рейтинг мониторинга'
  },
  rating_other: {
    az: '7. Digər Mövcud Reytinqlər',
    en: '7. Other Rankings',
    ru: '7. Прочие рейтинги'
  },
  rating_adm_11_total: {
    az: '8. Abituriyent Qəbul Reytinqi',
    en: '8. University Admission Rank',
    ru: '8. Рейтинг поступления абитуриентов'
  },
  rating_adm_11_he: {
    az: '11 İllik: Ali Məktəbə Qəbul',
    en: 'Grade 11: University Admission',
    ru: '11 лет: Поступление в вузы'
  },
  rating_adm_11_college: {
    az: '11 İllik: Kollecə Qəbul',
    en: 'Grade 11: College Admission',
    ru: '11 лет: Поступление в колледжи'
  },
  rating_adm_9_college: {
    az: '9 İllik: Kollecə Qəbul',
    en: 'Grade 9: College Admission',
    ru: '9 лет: Поступление в колледжи'
  },
  enter_test: {
    az: 'Testə Daxil Ol',
    en: 'Enter Test',
    ru: 'Войти в тест'
  },
  active_tests: {
    az: 'Aktiv Sınaqlar',
    en: 'Active Exams',
    ru: 'Активные тесты'
  },
  completed_tests: {
    az: 'Tamamlanmış Sınaqlar',
    en: 'Completed Exams',
    ru: 'Завершенные тесты'
  },
  about: {
    az: 'Platforma Haqqında',
    en: 'About Platform',
    ru: 'О платформе'
  },
  archive: {
    az: 'İmtahan Arxivi',
    en: 'Exam Archive',
    ru: 'Архив экзаменов'
  },
  settings: {
    az: 'Parametrlər',
    en: 'Settings',
    ru: 'Настройки'
  },
  users: {
    az: 'İstifadəçilər',
    en: 'Users',
    ru: 'Пользователи'
  },
  admin_statistical_upload: {
    az: 'Statistik Məlumat İdxalı',
    en: 'Statistical Data Import',
    ru: 'Импорт статистики'
  },
  activation_codes: {
    az: 'Aktivasiya Kodları',
    en: 'Activation Codes',
    ru: 'Коды активации'
  },
  packages: {
    az: 'Paketlər və Qiymətlər',
    en: 'Packages & Pricing',
    ru: 'Пакеты и цены'
  },
  subscriptions: {
    az: 'Abunəliklər & Ödənişlər',
    en: 'Subscriptions & Payments',
    ru: 'Подписки и платежи'
  },
  stats: {
    az: 'İstifadə Statistikası',
    en: 'Usage Statistics',
    ru: 'Статистика использования'
  },
  audit: {
    az: 'Audit Jurnalı',
    en: 'Audit Log',
    ru: 'Журнал аудита'
  },
  profile: {
    az: 'Şəxsi Məlumatlar',
    en: 'Profile & Account',
    ru: 'Личный профиль'
  }
};

export const GROUP_TRANSLATIONS: Record<string, Record<SupportedLang, string>> = {
  'Əsas Panel': {
    az: 'Əsas Panel',
    en: 'Main Panel',
    ru: 'Главная панель'
  },
  'Test Mühəndisliyi': {
    az: 'Test Mühəndisliyi',
    en: 'Test Engineering',
    ru: 'Конструктор тестов'
  },
  'Sınaqlar və Arxiv': {
    az: 'Sınaqlar və Arxiv',
    en: 'Exams & Archive',
    ru: 'Экзамены и архив'
  },
  'Tədris və Məktəb': {
    az: 'Tədris və Məktəb',
    en: 'Teaching & School',
    ru: 'Обучение и школа'
  },
  'Reytinqlər və Monitorinq': {
    az: 'Reytinqlər və Monitorinq',
    en: 'Rankings & Monitoring',
    ru: 'Рейтинги и мониторинг'
  },
  'İdarəetmə': {
    az: 'İdarəetmə',
    en: 'Management',
    ru: 'Управление'
  },
  'Təhlil və Reytinqlər': {
    az: 'Təhlil və Reytinqlər',
    en: 'Analysis & Rankings',
    ru: 'Анализ и рейтинги'
  },
  'İmtahan Mərkəzi': {
    az: 'İmtahan Mərkəzi',
    en: 'Exam Center',
    ru: 'Экзаменационный центр'
  },
  'Təhsil & Reytinq': {
    az: 'Təhsil & Reytinq',
    en: 'Education & Rankings',
    ru: 'Образование и рейтинги'
  },
  'Sistem': {
    az: 'Sistem',
    en: 'System',
    ru: 'Система'
  }
};

export const UI_TRANSLATIONS: Record<string, Record<SupportedLang, string>> = {
  quickNav: {
    az: 'Sürətli Keçid',
    en: 'Quick Nav',
    ru: 'Быстрый переход'
  },
  teacherPortal: {
    az: 'Müəllim Portalı',
    en: 'Teacher Portal',
    ru: 'Портал учителя'
  },
  studentPortal: {
    az: 'Şagird Portalı',
    en: 'Student Portal',
    ru: 'Портал ученика'
  },
  adminPortal: {
    az: 'Administrator',
    en: 'Administrator',
    ru: 'Администратор'
  },
  systemActive: {
    az: 'Sistem aktivdir',
    en: 'System active',
    ru: 'Система активна'
  },
  collapsePanel: {
    az: 'Paneli yığcamlaşdır',
    en: 'Collapse sidebar',
    ru: 'Свернуть панель'
  },
  expandPanel: {
    az: 'Genişləndir',
    en: 'Expand sidebar',
    ru: 'Развернуть панель'
  }
};

export function getTabTitle(tabId: string, lang: SupportedLang = 'az'): string {
  if (TAB_TRANSLATIONS[tabId] && TAB_TRANSLATIONS[tabId][lang]) {
    return TAB_TRANSLATIONS[tabId][lang];
  }
  return tabId;
}

export function getNavGroupTitle(title: string, lang: SupportedLang = 'az'): string {
  if (GROUP_TRANSLATIONS[title] && GROUP_TRANSLATIONS[title][lang]) {
    return GROUP_TRANSLATIONS[title][lang];
  }
  return title;
}
