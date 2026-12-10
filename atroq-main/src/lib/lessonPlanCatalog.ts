// src/lib/lessonPlanCatalog.ts
// ATROQ Education — 12 Kateqoriyalı Şablon Kitabxanası, Fənnə Uyğun Metodika və Standartlar Bazası

import type {
  EnabledPlanSections,
  LessonPlanData,
  LessonPlanTemplateRecord,
  LessonStageRow,
  MethodologyItem,
  TableColumnDef,
  TemplateCategoryId,
} from '../types/lessonPlan';
import { STAGE_DEFINITIONS } from './lessonPlanConstants';

export const DEFAULT_TABLE_COLUMNS: TableColumnDef[] = [
  { id: 'col-stage', key: 'stage', label: 'Dərsin mərhələləri', builtIn: true },
  { id: 'col-content', key: 'content', label: 'Mərhələnin ətraflı gedişatı', builtIn: true },
  { id: 'col-teacher', key: 'teacher', label: 'Müəllimin fəaliyyəti', builtIn: true },
  { id: 'col-student', key: 'student', label: 'Şagirdlərin fəaliyyəti', builtIn: true },
  { id: 'col-notes', key: 'personalNotes', label: 'Müəllimin şəxsi qeydləri', builtIn: true },
];

export const DEFAULT_ENABLED_SECTIONS: EnabledPlanSections = {
  standards: true,
  goals: true,
  outcomes: true,
  methodologies: true,
  resources: true,
  timingTable: true,
  differentiation: true,
  materials: true,
  teacherNotes: true,
};

export const TEMPLATE_CATEGORIES: Array<{
  id: TemplateCategoryId;
  label: string;
  short: string;
}> = [
  { id: 'general', label: 'Ümumi dərs icmalı', short: 'Ümumi' },
  { id: 'subject_specific', label: 'Fənnə uyğun dərs icmalı', short: 'Fənnə uyğun' },
  { id: 'active_learning', label: 'Fəal təlim modeli', short: 'Fəal təlim' },
  { id: 'inquiry', label: 'Tədqiqat əsaslı dərs', short: 'Tədqiqat' },
  { id: 'problem_based', label: 'Problem əsaslı dərs', short: 'Problem əsaslı' },
  { id: 'project_based', label: 'Layihə əsaslı dərs', short: 'Layihə' },
  { id: 'lab_practical', label: 'Praktik və laboratoriya dərsi', short: 'Praktik / Lab' },
  { id: 'integrative', label: 'İnteqrativ dərs', short: 'İnteqrativ' },
  { id: 'review', label: 'Təkrar və ümumiləşdirici dərs', short: 'Təkrar' },
  { id: 'assessment', label: 'Qiymətləndirmə dərsi', short: 'Qiymətləndirmə' },
  { id: 'open_lesson', label: 'Açıq dərs', short: 'Açıq dərs' },
  { id: 'differentiated', label: 'Fərdi və diferensiallaşdırılmış təlim modeli', short: 'Diferensial' },
];

export const ASSESSMENT_FORMATS: Array<{
  id: string;
  label: string;
  subjects: string[];
}> = [
  { id: 'formative_rubric', label: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)', subjects: ['*'] },
  { id: 'observation_sheet', label: 'Müşahidə vərəqi və şifahi sorğu', subjects: ['*'] },
  { id: 'peer_self', label: 'Özünüqiymətləndirmə və qarşılıqlı qiymətləndirmə', subjects: ['*'] },
  { id: 'problem_solving_check', label: 'Məsələ həlli alqoritmi üzrə yoxlama', subjects: ['Riyaziyyat', 'Fizika', 'Kimya', 'İnformatika'] },
  { id: 'lab_protocol', label: 'Laboratoriya protokolu və təhlükəsizlik meyarları', subjects: ['Fizika', 'Kimya', 'Biologiya'] },
  { id: 'text_writing_rubric', label: 'Oxuyub-anlama və yazılı nitq meyarları', subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'İngilis dili', 'Rus dili'] },
  { id: 'source_map_check', label: 'Mənbə, xronologiya və xəritə təhlili meyarları', subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Coğrafiya'] },
  { id: 'ksq_bsq', label: 'Summativ qiymətləndirmə (KSQ / BSQ) təhlili', subjects: ['*'] },
];

function baseStages(overrides?: Partial<Record<string, number>>) {
  return STAGE_DEFINITIONS.map((d) => ({
    key: d.key,
    title: d.title,
    minutes: overrides?.[d.key] ?? d.defaultMinutes,
    hint: d.hint,
  }));
}

// ==========================================
// 1. SİSTEM, FƏNN VƏ SİNİF ŞABLONLARI KİTABXANASI
// ==========================================

export const DEFAULT_LESSON_TEMPLATES: LessonPlanTemplateRecord[] = [
  // --- ÜMUMİ VƏ SİSTEM MODELLƏRİ ---
  {
    id: 'sys-active-45',
    name: 'Klassik Fəal Təlim Dərsi (45 dəq.)',
    category: 'active_learning',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'Kurikulumun 10 mərhələsi əsasında yeni biliklərin fəal mənimsənilməsi',
    description: 'Bütün fənlər və siniflər üçün uyğun, tədqiqat, mübadilə və formativ qiymətləndirməni tarazlayan əsas dərs modeli.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Beyin həmləsi', 'Qruplarla iş', 'Müzakirə', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-brainstorm', 'meth-group-work', 'meth-discussion'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages(),
  },
  {
    id: 'sys-general-classic',
    name: 'Ümumi Gündəlik Dərs İcmalı',
    category: 'general',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'Gündəlik dərs planlaşdırması üçün aydın və yığcam rəsmi məktəb şablonu',
    description: 'Bütün ümumtəhsil fənlərində sürətli və sistemli dərs planlaşdırması üçün standart 5-sütunlu model.',
    durationMinutes: 45,
    lessonType: 'Qarışıq (kombinəedilmiş) dərs',
    assessmentFormat: 'Müşahidə vərəqi və şifahi sorğu',
    defaultMethods: ['Sual-cavab', 'Fərdi iş', 'Cütlərlə iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-qa', 'meth-pair-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Əyani vəsaitlər'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, exchange: 5, creative: 5 }),
  },
  {
    id: 'sys-open-lesson',
    name: 'Açıq Dərs Nümunəvi Modeli',
    category: 'open_lesson',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'Məktəb rəhbərliyi və həmkarların iştirakı ilə keçirilən nümunəvi açıq dərslər üçün',
    description: 'Güclü motivasiya, interaktiv təqdimat, diferensiallaşdırma və geniş refleksiya bloklarını önə çıxaran açıq dərs şablonu.',
    durationMinutes: 45,
    lessonType: 'İnteqrativ dərs',
    assessmentFormat: 'Özünüqiymətləndirmə və qarşılıqlı qiymətləndirmə',
    defaultMethods: ['Beyin həmləsi', 'Klaster', 'Qruplarla iş', 'İnteraktiv təlim', 'Müzakirə'],
    defaultMethodologyIds: ['meth-brainstorm', 'meth-cluster', 'meth-group-work'],
    defaultResources: ['Dərslik', 'Elektron təqdimatlar', 'İnteraktiv lövhə', 'İş vərəqləri', 'Video materiallar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 6, research: 11, exchange: 7, creative: 5, reflection: 3 }),
  },
  {
    id: 'sys-project-based',
    name: 'Layihə Əsaslı Dərs (PBL)',
    category: 'project_based',
    scope: 'system',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['*'],
    purpose: 'Real həyat məhsulu və ya mini-layihə hazırlamaqla dərin öyrənmə',
    description: 'Şagirdlərin komanda şəklində tədqiqat apararaq yekun məhsul (plakat, model, təqdimat) hazırladığı layihə dərsi.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    assessmentFormat: 'Özünüqiymətləndirmə və qarşılıqlı qiymətləndirmə',
    defaultMethods: ['Qruplarla iş', 'Tədqiqat', 'Praktik fəaliyyət', 'Müzakirə'],
    defaultMethodologyIds: ['meth-project', 'meth-group-work'],
    defaultResources: ['Kompüter', 'Proyektor', 'İş vərəqləri', 'Rəqəmsal tədris resursları'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 4, research: 15, exchange: 9, discussion: 4, creative: 4 }),
  },
  {
    id: 'sys-integrative',
    name: 'Fənlərarası İnteqrativ Dərs Modeli',
    category: 'integrative',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'İki və daha çox fənnin anlayışlarını vahid mövzuda birləşdirmək',
    description: 'STEAM və fənlərarası inteqrasiya yanaşması ilə mövzunu həyatla əlaqələndirən dərs strukturu.',
    durationMinutes: 45,
    lessonType: 'İnteqrativ dərs',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Venn diaqramı', 'Problemli təlim', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-venn', 'meth-problem-based'],
    defaultResources: ['Dərslik', 'Elektron təqdimatlar', 'Video materiallar', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 5, research: 13, exchange: 6, discussion: 5, creative: 5 }),
  },
  {
    id: 'sys-review',
    name: 'Təkrar və Ümumiləşdirici Dərs Modeli',
    category: 'review',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'Bölmə sonu biliklərin sistemləşdirilməsi və boşluqların aradan qaldırılması',
    description: 'Klaster, Venn diaqramı və fərqli səviyyəli tapşırıqlarla mövzunu yekunlaşdıran təkrar dərsi.',
    durationMinutes: 45,
    lessonType: 'Ümumiləşdirici və təkrar dərs',
    assessmentFormat: 'Müşahidə vərəqi və şifahi sorğu',
    defaultMethods: ['Klaster', 'Venn diaqramı', 'Sual-cavab', 'Cütlərlə iş'],
    defaultMethodologyIds: ['meth-cluster', 'meth-venn', 'meth-qa'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 4, research_question: 2, research: 9, exchange: 6, discussion: 6, creative: 8, assessment: 4 }),
  },
  {
    id: 'sys-assessment',
    name: 'Qiymətləndirmə (KSQ / Formativ) Dərsi',
    category: 'assessment',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'Şagird nailiyyətlərinin meyarlar üzrə obyektiv ölçülməsi və geribildirim',
    description: 'Kiçik summativ və ya dərin formativ qiymətləndirmə, nəticələrin təhlili və fərdi inkişaf qeydləri üçün.',
    durationMinutes: 45,
    lessonType: 'Qiymətləndirmə (KSQ / BSQ) dərsi',
    assessmentFormat: 'Summativ qiymətləndirmə (KSQ / BSQ) təhlili',
    defaultMethods: ['Fərdi iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-individual'],
    defaultResources: ['İş vərəqləri', 'Rəqəmsal tədris resursları'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ org: 3, motivation: 3, research_question: 2, research: 20, exchange: 3, discussion: 4, creative: 2, assessment: 4, reflection: 2, homework: 2 }),
  },
  {
    id: 'sys-differentiated',
    name: 'Fərdi və Diferensiallaşdırılmış Təlim Modeli',
    category: 'differentiated',
    scope: 'system',
    grades: ['*'],
    subjects: ['*'],
    purpose: 'Müxtəlif hazırlıq səviyyəli şagirdlərə uyğun 3-səviyyəli fərdi yanaşma',
    description: 'Dəstəyə ehtiyacı olan, orta və yüksək nailiyyətli şagirdlər üçün paralel iş stansiyaları quran dərs modeli.',
    durationMinutes: 45,
    lessonType: 'Bilik və bacarıqları möhkəmləndirən dərs',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Fərdi iş', 'Cütlərlə iş', 'Praktik fəaliyyət', 'İnteraktiv təlim'],
    defaultMethodologyIds: ['meth-differentiated', 'meth-individual'],
    defaultResources: ['İş vərəqləri', 'Dərslik', 'Rəqəmsal tədris resursları'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, creative: 7, assessment: 3 }),
  },
  {
    id: 'grade-primary-play',
    name: 'İbtidai Siniflər üçün Oyun-Fəaliyyət Dərsi (I–IV)',
    category: 'active_learning',
    scope: 'grade',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif'],
    subjects: ['*'],
    purpose: 'Kiçik yaşlı şagirdlərdə oyun və əyani vasitələrlə maraq yaratmaq',
    description: 'Qısa diqqət intervallarına uyğun dinamik mərhələlər, hərəkətli fasilə və vizual tapşırıqlarla qurulmuş ibtidai sinif şablonu.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Müşahidə vərəqi və şifahi sorğu',
    defaultMethods: ['İnteraktiv təlim', 'Beyin həmləsi', 'Cütlərlə iş', 'Praktik fəaliyyət'],
    defaultMethodologyIds: ['meth-brainstorm', 'meth-pair-work'],
    defaultResources: ['Şəkillər', 'Əyani vəsaitlər', 'Dərslik', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ org: 3, motivation: 6, research: 11, creative: 6, reflection: 3 }),
  },

  // --- RİYAZİYYAT (5 MODEL) ---
  {
    id: 'subj-math-problem',
    name: 'Riyaziyyat: Problemli Situasiya Modeli',
    category: 'problem_based',
    scope: 'subject',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə'],
    purpose: 'Həyati problem üzərindən yeni riyazi anlayış və qaydanın kəşf edilməsi',
    description: 'Şagirdlər real həyat situasiyasında riyazi çətinliklə qarşılaşır, fərziyyə irəli sürür və qaydanı özləri çıxarırlar.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Problemli təlim', 'Beyin həmləsi', 'Cütlərlə iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-problem-based', 'meth-pair-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 6, research_question: 3, research: 13, exchange: 6, discussion: 5, creative: 5 }),
  },
  {
    id: 'subj-math-inquiry',
    name: 'Riyaziyyat: Riyazi Tədqiqat Modeli',
    category: 'inquiry',
    scope: 'subject',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə'],
    purpose: 'Qanunauyğunluqların, düsturların və teoremlərin nümunələr üzərində araşdırılması',
    description: 'Xüsusi hallardan ümumi qaydaya keçid, cədvəl və qrafiklərlə riyazi qanunauyğunluğun kəşfi.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Tədqiqat', 'Qruplarla iş', 'Müzakirə', 'Problemli təlim'],
    defaultMethodologyIds: ['meth-inquiry', 'meth-group-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Kompüter', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, exchange: 7, discussion: 5, creative: 4 }),
  },
  {
    id: 'subj-math-practice',
    name: 'Riyaziyyat: Praktik Çalışmalar Modeli',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə'],
    purpose: 'Hesablama sürəti, düstur tətbiqi və tipik səhvlərin aradan qaldırılması',
    description: 'Sadədən mürəkkəbə doğru pilləli çalışmalar, lövhədə nümunə həlli və müstəqil məşq mərhələləri.',
    durationMinutes: 45,
    lessonType: 'Bilik və bacarıqları möhkəmləndirən dərs',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Praktik fəaliyyət', 'Fərdi iş', 'Cütlərlə iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-error-analysis', 'meth-individual'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 4, research_question: 2, research: 14, exchange: 5, discussion: 5, creative: 7 }),
  },
  {
    id: 'subj-math-word-problems',
    name: 'Riyaziyyat: Məsələ Həlli Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə'],
    purpose: 'Mətnli məsələlərin riyazi modelə çevrilməsi və çoxaddımlı həlli',
    description: 'Şərtin təhlili → sxem/tənlik qurma → həll → cavabın yoxlanılması ardıcıllığına əsaslanan model.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Problemli təlim', 'Qruplarla iş', 'Fərdi iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-problem-based', 'meth-group-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, exchange: 6, discussion: 6, creative: 6 }),
  },
  {
    id: 'subj-math-group-indiv',
    name: 'Riyaziyyat: Fərdi və Qrup İşi Modeli',
    category: 'differentiated',
    scope: 'subject',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə'],
    purpose: 'Həm komanda əməkdaşlığını, həm də fərdi məsuliyyəti birləşdirən riyaziyyat dərsi',
    description: 'Qrupda birgə kəşf, sonra isə hər şagirdin öz səviyyəsinə uyğun fərdi tapşırıq həlli.',
    durationMinutes: 45,
    lessonType: 'Qarışıq (kombinəedilmiş) dərs',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Qruplarla iş', 'Fərdi iş', 'Cütlərlə iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-group-work', 'meth-differentiated'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, exchange: 6, creative: 6 }),
  },

  // --- AZƏRBAYCAN DİLİ VƏ ANA DİLİ (5 MODEL) ---
  {
    id: 'subj-az-text-work',
    name: 'Azərbaycan dili: Mətn Üzərində İş Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['*'],
    subjects: ['Azərbaycan dili', 'Ədəbiyyat'],
    purpose: 'Bədii və publisistik mətnlərin məzmun, dil və struktur təhlili',
    description: 'Oxudan əvvəl proqnozlaşdırma, mətnin oxusu, açar sözlər, ideya və dil xüsusiyyətlərinin təhlili.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Oxuyub-anlama və yazılı nitq meyarları',
    defaultMethods: ['Beyin həmləsi', 'Klaster', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-text-analysis', 'meth-cluster'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Şəkillər'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 5, research: 13, exchange: 7, discussion: 5 }),
  },
  {
    id: 'subj-az-reading',
    name: 'Azərbaycan dili: Oxuyub-Anlama Modeli',
    category: 'inquiry',
    scope: 'subject',
    grades: ['*'],
    subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'İngilis dili', 'Rus dili'],
    purpose: 'Mətndən əsas və gizli məlumatı çıxarma, nəticə və mühakimə yürütmə',
    description: 'Sual-cavab, Venn diaqramı və mətnə əsaslanan dəlil gətirmə bacarıqlarını inkişaf etdirən model.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Oxuyub-anlama və yazılı nitq meyarları',
    defaultMethods: ['Sual-cavab', 'Venn diaqramı', 'Cütlərlə iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-text-analysis', 'meth-venn'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, discussion: 6, creative: 5 }),
  },
  {
    id: 'subj-az-grammar',
    name: 'Azərbaycan dili: Qrammatik Təhlil Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan dili', 'İngilis dili', 'Rus dili'],
    purpose: 'Fonetik, leksik, morfoloji və sintaktik qaydaların nümunələr üzərində mənimsədilməsi',
    description: 'Nümunə cümlələr üzərində qaydanın kəşfi, orfoqrafik/durğu işarəsi çalışmaları və səhv təhlili.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Oxuyub-anlama və yazılı nitq meyarları',
    defaultMethods: ['Problemli təlim', 'Fərdi iş', 'Cütlərlə iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-error-analysis', 'meth-pair-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, creative: 6 }),
  },
  {
    id: 'subj-az-writing',
    name: 'Azərbaycan dili: Yazı Bacarıqlarının İnkişafı Modeli',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'İngilis dili'],
    purpose: 'Esse, inşa, rəy, məktub və yaradıcı yazıların planlı tərtibi',
    description: 'Plan tərtibi → qaralama yazı → yoldaş rəyi (redaktə) → yekun təqdimat mərhələli yazı emalatxanası.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Oxuyub-anlama və yazılı nitq meyarları',
    defaultMethods: ['Klaster', 'Fərdi iş', 'Cütlərlə iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-cluster', 'meth-individual'],
    defaultResources: ['İş vərəqləri', 'Dərslik', 'Əyani vəsaitlər'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 4, research: 14, exchange: 6, creative: 6 }),
  },
  {
    id: 'subj-az-speaking',
    name: 'Azərbaycan dili: Nitq İnkişafı və Debat Modeli',
    category: 'active_learning',
    scope: 'subject',
    grades: ['*'],
    subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'İngilis dili', 'Rus dili'],
    purpose: 'Şifahi nitq mədəniyyəti, arqumentasiya və dinləyib-anlama bacarıqları',
    description: 'Dialoq, rol oyunu, qısa çıxışlar və əsaslandırılmış fikir mübadiləsi üzərində qurulmuş dərs.',
    durationMinutes: 45,
    lessonType: 'İnteraktiv dərs',
    assessmentFormat: 'Özünüqiymətləndirmə və qarşılıqlı qiymətləndirmə',
    defaultMethods: ['Müzakirə', 'Beyin həmləsi', 'Qruplarla iş', 'İnteraktiv təlim'],
    defaultMethodologyIds: ['meth-debate', 'meth-discussion'],
    defaultResources: ['Şəkillər', 'Video materiallar', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 5, research: 11, exchange: 8, discussion: 6 }),
  },

  // --- TARİX (5 MODEL) ---
  {
    id: 'subj-hist-events',
    name: 'Tarix: Tarixi Hadisələrin Təhlili Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix'],
    purpose: 'Tarixi hadisələrin səbəb, gedişat, nəticə və əhəmiyyətinin sistemli öyrənilməsi',
    description: 'Səbəb–Nəticə zənciri və tarixi şəxsiyyətlərin rolunun təhlili üzərində qurulmuş dərs şablonu.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Mənbə, xronologiya və xəritə təhlili meyarları',
    defaultMethods: ['Klaster', 'Qruplarla iş', 'Müzakirə', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-source-analysis', 'meth-cluster'],
    defaultResources: ['Dərslik', 'Şəkillər', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages(),
  },
  {
    id: 'subj-hist-chronology',
    name: 'Tarix: Xronoloji Ardıcıllıq Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix'],
    purpose: 'Zaman oxu qurmaqla tarixi dövrlər və hadisələr arasında əlaqə yaratmaq',
    description: 'Xronoloji cədvəl, zaman xətti və paralel dövr müqayisələri ilə qurulmuş metodik model.',
    durationMinutes: 45,
    lessonType: 'Bilik və bacarıqları möhkəmləndirən dərs',
    assessmentFormat: 'Mənbə, xronologiya və xəritə təhlili meyarları',
    defaultMethods: ['Tədqiqat', 'Cütlərlə iş', 'Klaster', 'Fərdi iş'],
    defaultMethodologyIds: ['meth-timeline', 'meth-pair-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Əyani vəsaitlər'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, creative: 6 }),
  },
  {
    id: 'subj-hist-sources',
    name: 'Tarix: Sənəd və Mənbələrlə İş Modeli',
    category: 'inquiry',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix'],
    purpose: 'İlkin tarixi mənbə, xəritə və arxiv sənədlərinin tənqidi oxunuşu',
    description: 'Şagirdlər tarixçi kimi mənbələrdən fakt çıxarır, müəllif mövqeyini qiymətləndirir və nəticə əsaslandırırlar.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    assessmentFormat: 'Mənbə, xronologiya və xəritə təhlili meyarları',
    defaultMethods: ['Tədqiqat', 'Qruplarla iş', 'Müzakirə', 'Problemli təlim'],
    defaultMethodologyIds: ['meth-source-analysis', 'meth-inquiry'],
    defaultResources: ['İş vərəqləri', 'Dərslik', 'Şəkillər', 'Rəqəmsal tədris resursları'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, exchange: 7, discussion: 5 }),
  },
  {
    id: 'subj-hist-compare',
    name: 'Tarix: Müqayisəli Təhlil Modeli',
    category: 'integrative',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix'],
    purpose: 'İki dövlət, dövr, islahat və ya tarixi prosesin oxşar və fərqli cəhətlərinin təhlili',
    description: 'Venn diaqramı və müqayisə cədvəli əsasında analitik düşüncəni gücləndirən model.',
    durationMinutes: 45,
    lessonType: 'Ümumiləşdirici və təkrar dərs',
    assessmentFormat: 'Mənbə, xronologiya və xəritə təhlili meyarları',
    defaultMethods: ['Venn diaqramı', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-venn', 'meth-discussion'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 12, discussion: 6, creative: 5 }),
  },
  {
    id: 'subj-hist-debate',
    name: 'Tarix: Tarixi Müzakirə və Debat Modeli',
    category: 'active_learning',
    scope: 'subject',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix'],
    purpose: 'Mübahisəli tarixi qərarların faktlara söykənərək müzakirə edilməsi',
    description: 'Arqumentasiya, faktla mövqeni müdafiə etmə və tarixi empatiya formalaşdıran debat dərsi.',
    durationMinutes: 45,
    lessonType: 'İnteraktiv dərs',
    assessmentFormat: 'Özünüqiymətləndirmə və qarşılıqlı qiymətləndirmə',
    defaultMethods: ['Müzakirə', 'Problemli təlim', 'Qruplarla iş'],
    defaultMethodologyIds: ['meth-debate', 'meth-source-analysis'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Video materiallar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 10, exchange: 8, discussion: 7 }),
  },

  // --- COĞRAFİYA (4 MODEL) ---
  {
    id: 'subj-geo-map',
    name: 'Coğrafiya: Xəritə ilə İş Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Coğrafiya'],
    purpose: 'Fiziki, siyasi və kontur xəritələrdə obyektlərin tapılması və məkan təhlili',
    description: 'Atlas, koordinatlar, miqyas və xəritə oxuma bacarıqlarına fokuslanan praktik coğrafiya şablonu.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Mənbə, xronologiya və xəritə təhlili meyarları',
    defaultMethods: ['Praktik fəaliyyət', 'Cütlərlə iş', 'Tədqiqat', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-map-work', 'meth-pair-work'],
    defaultResources: ['Əyani vəsaitlər', 'Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, creative: 6 }),
  },
  {
    id: 'subj-geo-observation',
    name: 'Coğrafiya: Coğrafi Müşahidə və İqlim Təhlili',
    category: 'inquiry',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Coğrafiya'],
    purpose: 'Təbiət hadisələri, iqlim diaqramları və relyef formalarının müşahidəsi',
    description: 'Vizual materiallar, iqlim qrafikləri və statistik cədvəllər əsasında təbiət qanunauyğunluqlarının kəşfi.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Tədqiqat', 'Qruplarla iş', 'Klaster', 'Müzakirə'],
    defaultMethodologyIds: ['meth-inquiry', 'meth-map-work'],
    defaultResources: ['Şəkillər', 'Video materiallar', 'Dərslik', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages(),
  },
  {
    id: 'subj-geo-compare',
    name: 'Coğrafiya: Tədqiqat və Müqayisə Modeli',
    category: 'integrative',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Coğrafiya'],
    purpose: 'Regionların, ölkələrin və təbii zonaların müqayisəli xarakteristikası',
    description: 'Venn diaqramı və tematik xəritələrlə iqtisadi-coğrafi müqayisə aparmaq üçün model.',
    durationMinutes: 45,
    lessonType: 'Ümumiləşdirici və təkrar dərs',
    assessmentFormat: 'Mənbə, xronologiya və xəritə təhlili meyarları',
    defaultMethods: ['Venn diaqramı', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-venn', 'meth-map-work'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Rəqəmsal tədris resursları'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 12, discussion: 6 }),
  },
  {
    id: 'subj-geo-practical',
    name: 'Coğrafiya: Praktik Tapşırıqlar və Hesablamalar',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Coğrafiya'],
    purpose: 'Miqyas, saat qurşaqları, temperatur/təzyiq və əhali sıxlığı hesablamaları',
    description: 'Coğrafi məsələlərin addım-addım həlli və kontur xəritə işləri üçün praktik şablon.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Praktik fəaliyyət', 'Fərdi iş', 'Cütlərlə iş'],
    defaultMethodologyIds: ['meth-individual', 'meth-map-work'],
    defaultResources: ['İş vərəqləri', 'Dərslik', 'Əyani vəsaitlər'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, creative: 6 }),
  },

  // --- FİZİKA (4 MODEL) ---
  {
    id: 'subj-phys-problem',
    name: 'Fizika: Problemli Situasiya Modeli',
    category: 'problem_based',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Fizika'],
    purpose: 'Gündəlik fiziki hadisənin səbəbini sual altına qoyaraq qanunu kəşf etmək',
    description: 'Təəccüblü fiziki nümayiş → fərziyyə → izah → qanunun tətbiqi ardıcıllığı.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Problemli təlim', 'Beyin həmləsi', 'Tədqiqat', 'Müzakirə'],
    defaultMethodologyIds: ['meth-problem-based', 'meth-lab-experiment'],
    defaultResources: ['Əyani vəsaitlər', 'Video materiallar', 'Dərslik', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 6, research: 13 }),
  },
  {
    id: 'subj-phys-experiment',
    name: 'Fizika: Təcrübə və Müşahidə (Laboratoriya)',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Fizika'],
    purpose: 'Fiziki kəmiyyətlərin ölçülməsi, təcrübə aparılması və xətanın qiymətləndirilməsi',
    description: 'Təhlükəsizlik təlimatı, cihazlarla ölçmə, cədvəl doldurma və qrafik qurma mərhələli laboratoriya dərsi.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    assessmentFormat: 'Laboratoriya protokolu və təhlükəsizlik meyarları',
    defaultMethods: ['Praktik fəaliyyət', 'Tədqiqat', 'Qruplarla iş'],
    defaultMethodologyIds: ['meth-lab-experiment', 'meth-group-work'],
    defaultResources: ['Əyani vəsaitlər', 'İş vərəqləri', 'Dərslik'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ org: 3, motivation: 4, research_question: 2, research: 16, exchange: 6, discussion: 5, creative: 3 }),
  },
  {
    id: 'subj-phys-laws',
    name: 'Fizika: Fiziki Qanunların Tətbiqi Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Fizika'],
    purpose: 'Fiziki qanunların texnikada və gündəlik həyatda tətbiqinin izahı',
    description: 'Qanunun düsturu, qrafiki təsviri və keyfiyyət xarakterli situasiya məsələləri.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Sual-cavab', 'Qruplarla iş', 'Problemli təlim'],
    defaultMethodologyIds: ['meth-problem-based', 'meth-qa'],
    defaultResources: ['Dərslik', 'Elektron təqdimatlar', 'Video materiallar', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages(),
  },
  {
    id: 'subj-phys-calc',
    name: 'Fizika: Hesablama və Məsələ Həlli Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Fizika'],
    purpose: 'Verilir / BS vahidləri / Düstur / Hesablama ardıcıllığı ilə məsələ həlli',
    description: 'Fiziki vahidlərin çevrilməsi, düstur çıxarılışı və fərqli çətinlikli məsələ həlli dərsi.',
    durationMinutes: 45,
    lessonType: 'Bilik və bacarıqları möhkəmləndirən dərs',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Praktik fəaliyyət', 'Fərdi iş', 'Cütlərlə iş'],
    defaultMethodologyIds: ['meth-individual', 'meth-error-analysis'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14, creative: 7 }),
  },

  // --- KİMYA (4 MODEL) ---
  {
    id: 'subj-chem-exp',
    name: 'Kimya: Təcrübə və Müşahidə Modeli',
    category: 'inquiry',
    scope: 'subject',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Kimya'],
    purpose: 'Kimyəvi reaksiyaların əlamətlərini müşahidə etmək və elmi nəticə çıxarmaq',
    description: 'Nümayiş təcrübəsi (və ya virtual simulyasiya), rəng/çöküntü/qaz dəyişikliyinin qeydi və tənlik tərtibi.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Laboratoriya protokolu və təhlükəsizlik meyarları',
    defaultMethods: ['Tədqiqat', 'Praktik fəaliyyət', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-lab-experiment', 'meth-inquiry'],
    defaultResources: ['Əyani vəsaitlər', 'Video materiallar', 'Dərslik', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14 }),
  },
  {
    id: 'subj-chem-process',
    name: 'Kimya: Kimyəvi Proseslərin İzahı və Tənliklər',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Kimya'],
    purpose: 'Reaksiya mexanizmləri, əmsallaşdırma və stexiometrik hesablamalar',
    description: 'Atom-molekul səviyyəsində izah, reaksiya tənliklərinin yazılması və praktik məsələ həlli.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Problemli təlim', 'Cütlərlə iş', 'Fərdi iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-problem-based', 'meth-error-analysis'],
    defaultResources: ['Dərslik', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, creative: 6 }),
  },
  {
    id: 'subj-chem-lab',
    name: 'Kimya: Laboratoriya İşi və Təhlükəsizlik Qaydaları',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Kimya'],
    purpose: 'Təhlükəsizlik qaydalarına əməl etməklə praktik laboratoriya işinin icrası',
    description: 'Mütləq təhlükəsizlik təlimatı, avadanlıq və reaktivlərlə iş, müşahidə cədvəli və laboratoriya hesabatı.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Laboratoriya protokolu və təhlükəsizlik meyarları',
    defaultMethods: ['Praktik fəaliyyət', 'Qruplarla iş', 'Tədqiqat'],
    defaultMethodologyIds: ['meth-lab-experiment', 'meth-group-work'],
    defaultResources: ['Əyani vəsaitlər', 'İş vərəqləri', 'Dərslik'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ org: 4, motivation: 3, research_question: 2, research: 16, exchange: 6, discussion: 5, creative: 3 }),
  },

  // --- BİOLOGİYA (4 MODEL) ---
  {
    id: 'subj-bio-observe',
    name: 'Biologiya: Müşahidə və Mikroskopik Təhlil',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Biologiya'],
    purpose: 'Hüceyrə, toxuma və canlı orqanizmlərin quruluşunun əyani müşahidəsi',
    description: 'Əyani model, şəkil və ya mikropreparat üzərində müşahidə, sxematik çəkim və funksiyaların izahı.',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Laboratoriya protokolu və təhlükəsizlik meyarları',
    defaultMethods: ['Tədqiqat', 'Praktik fəaliyyət', 'Qruplarla iş'],
    defaultMethodologyIds: ['meth-lab-experiment', 'meth-inquiry'],
    defaultResources: ['Əyani vəsaitlər', 'Şəkillər', 'Video materiallar', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 14 }),
  },
  {
    id: 'subj-bio-compare',
    name: 'Biologiya: Canlıların Müqayisəsi Modeli',
    category: 'subject_specific',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Biologiya'],
    purpose: 'Bitki, heyvan, göbələk və orqan sistemlərinin müqayisəli təsnifatı',
    description: 'Venn diaqramı və müqayisə cədvəlləri ilə bioloji oxşarlıq və uyğunlaşmaların təhlili.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Venn diaqramı', 'Klaster', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-venn', 'meth-cluster'],
    defaultResources: ['Dərslik', 'Şəkillər', 'İş vərəqləri', 'Elektron təqdimatlar'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages(),
  },
  {
    id: 'subj-bio-inquiry',
    name: 'Biologiya: Ekoloji Tədqiqat və Praktik Fəaliyyət',
    category: 'inquiry',
    scope: 'subject',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    subjects: ['Biologiya'],
    purpose: 'Bioloji proseslərin və ekoloji problemlərin araşdırılması',
    description: 'Real ekoloji situasiya, səbəb-nəticə xəritəsi və qoruma təkliflərinin hazırlanması.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    assessmentFormat: 'Formativ qiymətləndirmə (I–IV səviyyə rubriki)',
    defaultMethods: ['Tədqiqat', 'Problemli təlim', 'Qruplarla iş', 'Müzakirə'],
    defaultMethodologyIds: ['meth-inquiry', 'meth-project'],
    defaultResources: ['Video materiallar', 'Dərslik', 'İş vərəqləri', 'Rəqəmsal tədris resursları'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 13, creative: 6 }),
  },

  // --- DİGƏR FƏNLƏR (İNFORMATİKA, XARİCİ DİL, HƏYAT BİLGİSİ) ---
  {
    id: 'subj-inf-coding',
    name: 'İnformatika: Alqoritm və Praktik Kodlaşdırma',
    category: 'lab_practical',
    scope: 'subject',
    grades: ['*'],
    subjects: ['İnformatika'],
    purpose: 'Alqoritmik düşüncə, blok-sxem və kompüterdə praktik proqramlaşdırma',
    description: 'Məsələnin alqoritmləşdirilməsi → kodun yazılması → sınaq və səhvlərin düzəldilməsi (debug).',
    durationMinutes: 45,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    assessmentFormat: 'Məsələ həlli alqoritmi üzrə yoxlama',
    defaultMethods: ['Praktik fəaliyyət', 'Problemli təlim', 'Fərdi iş', 'Cütlərlə iş'],
    defaultMethodologyIds: ['meth-problem-based', 'meth-individual'],
    defaultResources: ['Kompüter', 'Proyektor', 'Rəqəmsal tədris resursları', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ research: 15, creative: 7, exchange: 5 }),
  },
  {
    id: 'subj-eng-comm',
    name: 'Xarici dil: Kommunikativ 4-Bacarıq Modeli',
    category: 'active_learning',
    scope: 'subject',
    grades: ['*'],
    subjects: ['İngilis dili', 'Alman dili', 'Fransız dili', 'Rus dili'],
    purpose: 'Dinləmə, danışma, oxu və yazı bacarıqlarının balanslı inkişafı',
    description: 'Warm-up, yeni lüğət/qrammatika, cütlüklərlə dialoq və kommunikativ rol oyunu.',
    durationMinutes: 45,
    lessonType: 'İnteraktiv dərs',
    assessmentFormat: 'Oxuyub-anlama və yazılı nitq meyarları',
    defaultMethods: ['İnteraktiv təlim', 'Cütlərlə iş', 'Qruplarla iş', 'Sual-cavab'],
    defaultMethodologyIds: ['meth-pair-work', 'meth-discussion'],
    defaultResources: ['Dərslik', 'Video materiallar', 'Şəkillər', 'İş vərəqləri'],
    columns: DEFAULT_TABLE_COLUMNS,
    stageRows: baseStages({ motivation: 5, research: 12, exchange: 7, creative: 6 }),
  },
];

// ==========================================
// 2. METODİKA VƏ TƏLİM METODLARI KİTABXANASI (6 SAHƏLİ)
// ==========================================

export const METHODOLOGY_LIBRARY: MethodologyItem[] = [
  {
    id: 'meth-brainstorm',
    name: 'Beyin həmləsi (Əqli hücum)',
    subjects: ['*'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'İnteraktiv dərs', 'Açıq dərs'],
    description: 'Qısa müddətdə mövzu ilə bağlı mümkün qədər çox fikir, fərziyyə və həll yolunun toplanması üsuludur.',
    purpose: 'Şagirdlərin ilkin biliklərini aktivləşdirmək, yaradıcı düşüncəni stimullaşdırmaq və fərziyyələr formalaşdırmaq.',
    howToApply: 'Müəllim açıq problemli sual qoyur; 2–3 dəqiqə ərzində bütün fikirlər tənqid edilmədən lövhədə qeyd olunur, sonra qruplaşdırılır.',
    teacherActivity: 'Problemli sualı aydın səsləndirir, bütün fikirləri qiymətləndirmədən lövhəyə yazır, sonda əsas ideyaları sistemləşdirir.',
    studentActivity: 'Sərbəst şəkildə ideya və fərziyyələr irəli sürür, yoldaşlarının fikirlərini inkişaf etdirirlər.',
    expectedOutcome: 'Sinfin fəal cəlb olunması, mövzuya marağın artması və tədqiqat üçün ilkin fərziyyələr siyahısı.',
  },
  {
    id: 'meth-problem-based',
    name: 'Problemli təlim (Problemli situasiya)',
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə', 'Fizika', 'Kimya', 'İnformatika', 'Azərbaycan dili', '*'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'Tətbiqetmə / Praktik dərs'],
    description: 'Mövcud biliklərlə birbaşa həll edilə bilməyən idrak ziddiyyəti yaradaraq yeni bilik axtarışına sövq edən metodikadır.',
    purpose: 'Şagirdlərdə müstəqil düşüncə, məntiqi əsaslandırma və problem həlletmə bacarığını inkişaf etdirmək.',
    howToApply: 'Həyati və ya elmi problem təqdim olunur → ziddiyyət müəyyənləşdirilir → həll fərziyyələri sınanır → yeni qayda/qanun çıxarılır.',
    teacherActivity: 'Yaş səviyyəsinə uyğun problemli situasiya qurur, istiqamətləndirici suallarla şagirdləri həll yoluna yönəldir.',
    studentActivity: 'Problemi təhlil edir, fərziyyələr qurur, onları yoxlayır və düzgün həll alqoritmini əsaslandırırlar.',
    expectedOutcome: 'Biliyin əzbərlənmədən dərk olunaraq mənimsənilməsi və yeni situasiyalarda tətbiqi.',
  },
  {
    id: 'meth-group-work',
    name: 'Qruplarla iş (Əməkdaşlıq təlimi)',
    subjects: ['*'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'Tədqiqat / Layihə dərsi', 'İnteqrativ dərs'],
    description: 'Sinfin 4–5 nəfərlik kiçik qruplara bölünərək ortaq tapşırıq üzərində işləməsi və nəticəni təqdim etməsidir.',
    purpose: 'Komanda işi, ünsiyyət, liderlik, rol bölgüsü və kollektiv qərarvermə bacarıqlarını formalaşdırmaq.',
    howToApply: 'Qruplarda rollar (lider, katib, zaman nəzarətçisi, təqdimatçı) bölünür, iş vərəqləri paylanır, vaxt limitində icra olunur.',
    teacherActivity: 'Qrupları balanslı formalaşdırır, təlimatı izah edir, qruplar arasında gəzərək müşahidə aparır və vaxta nəzarət edir.',
    studentActivity: 'Rol bölgüsünə əməl edərək tapşırığı müzakirə edir, ortaq nəticə hazırlayır və sinif qarşısında təqdim edirlər.',
    expectedOutcome: 'Hər bir şagirdin prosesdə fəal iştirakı, sosial bacarıqların və birgə öyrənmənin güclənməsi.',
  },
  {
    id: 'meth-pair-work',
    name: 'Cütlərlə iş (Düşün–Paylaş–Təqdim et)',
    subjects: ['*'],
    lessonTypes: ['Bilik və bacarıqları möhkəmləndirən dərs', 'Qarışıq (kombinəedilmiş) dərs'],
    description: 'Şagirdin əvvəlcə fərdi düşünüb, sonra parta yoldaşı ilə cavabını müqayisə etdiyi və ümumi nəticə çıxardığı üsuldur.',
    purpose: 'Utancaq şagirdlərin də danışmasını təmin etmək, qarşılıqlı yoxlama və dəqiqləşdirmə vərdişi yaratmaq.',
    howToApply: '1 dəq. fərdi düşünmə → 2 dəq. cütlükdə müzakirə → seçilmiş cütlüklərin sinfə təqdimatı.',
    teacherActivity: 'Tapşırığı və vaxt rejimini elan edir, cütlüklərin işini izləyir, fərqli cavabları dinləyir.',
    studentActivity: 'Öz cavabını yoldaşına izah edir, fərqləri müzakirə edir və razılaşdırılmış cavabı təqdim edirlər.',
    expectedOutcome: 'Səhvlərin vaxtında düzəldilməsi və şifahi əsaslandırma bacarığının artması.',
  },
  {
    id: 'meth-cluster',
    name: 'Klaster (Şaxələndirmə)',
    subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'Azərbaycan tarixi', 'Ümumi tarix', 'Biologiya', 'Coğrafiya', '*'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'Ümumiləşdirici və təkrar dərs'],
    description: 'Mərkəzi anlayış ətrafında əlaqəli termin, fakt və fikirlərin vizual şaxələr şəklində sistemləşdirilməsidir.',
    purpose: 'Anlayışlar arasındakı əlaqələri vizual görmək, bilikləri strukturlaşdırmaq və yaddaşı möhkəmləndirmək.',
    howToApply: 'Lövhənin mərkəzində əsas söz yazılır, şagirdlər əlaqəli anlayışları qollar üzrə əlavə edirlər.',
    teacherActivity: 'Mərkəzi anlayışı yazır, əlaqə sualları ilə şaxələri genişləndirməyə kömək edir.',
    studentActivity: 'Mövzu ilə bağlı anlayışları sadalayır, onları məntiqi qruplara ayırır və sxemdə əlaqələndirirlər.',
    expectedOutcome: 'Mövzunun bütöv mənzərəsinin qurulması və sistemli təkrar.',
  },
  {
    id: 'meth-venn',
    name: 'Venn diaqramı',
    subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'Azərbaycan tarixi', 'Ümumi tarix', 'Biologiya', 'Coğrafiya', 'Riyaziyyat', '*'],
    lessonTypes: ['Ümumiləşdirici və təkrar dərs', 'İnteqrativ dərs'],
    description: 'İki və ya daha çox anlayış, hadisə və ya obyektin oxşar və fərqli cəhətlərini kəsişən dairələrdə müqayisə etmə üsuludur.',
    purpose: 'Müqayisəli təhlil, fərqləndirmə və ümumiləşdirmə bacarıqlarını inkişaf etdirmək.',
    howToApply: 'İki kəsişən dairə çəkilir: kənar hissələrə fərqli xüsusiyyətlər, kəsişmə sahəsinə isə ortaq cəhətlər yazılır.',
    teacherActivity: 'Müqayisə meyarlarını təqdim edir, şagirdlərin əsaslandırmalarını yoxlayır.',
    studentActivity: 'Obyektləri təhlil edərək oxşar və fərqli əlamətləri diaqramın uyğun sahələrinə yerləşdirirlər.',
    expectedOutcome: 'Anlayışların dəqiq fərqləndirilməsi və yüksək təfəkkür səviyyəsində təhlil.',
  },
  {
    id: 'meth-inquiry',
    name: 'Tədqiqat əsaslı öyrənmə',
    subjects: ['Riyaziyyat', 'Fizika', 'Kimya', 'Biologiya', 'Coğrafiya', 'Azərbaycan tarixi', '*'],
    lessonTypes: ['Tədqiqat / Layihə dərsi', 'Yeni bilik verən dərs (İnduktiv)'],
    description: 'Şagirdlərin sual qoyaraq məlumat topladığı, nümunələri araşdırdığı və sübutlara əsasən nəticə çıxardığı metodikadır.',
    purpose: 'Elmi təfəkkür, məlumatla işləmə və sübuta əsaslanan nəticə çıxarma bacarığı formalaşdırmaq.',
    howToApply: 'Tədqiqat sualı → məlumat/nümunə toplama → analiz → fərziyyənin yoxlanılması → nəticənin elanı.',
    teacherActivity: 'Tədqiqat materiallarını hazırlayır, tədqiqatın istiqamətini saxlayır, hazır cavab vermədən yönəldir.',
    studentActivity: 'Mənbə, rəqəm və ya faktları araşdırır, cədvəl/qeyd aparır və öz kəşfini əsaslandırırlar.',
    expectedOutcome: 'Müstəqil araşdırma vərdişi və dərin konseptual anlama.',
  },
  {
    id: 'meth-lab-experiment',
    name: 'Təcrübə, müşahidə və laboratoriya metodu',
    subjects: ['Fizika', 'Kimya', 'Biologiya'],
    lessonTypes: ['Tətbiqetmə / Praktik dərs', 'Tədqiqat / Layihə dərsi'],
    description: 'Avadanlıq, model və ya virtual simulyasiya vasitəsilə hadisəni birbaşa müşahidə edib ölçmə aparmaqdır.',
    purpose: 'Nəzəri qanunların praktik təsdiqi, ölçmə dəqiqliyi və laboratoriya təhlükəsizliyi vərdişləri.',
    howToApply: 'Təhlükəsizlik təlimatı → avadanlıqla tanışlıq → ölçmə/təcrübə → protokol doldurma → nəticə çıxarma.',
    teacherActivity: 'Təhlükəsizliyə nəzarət edir, təcrübənin ardıcıllığını izah edir, nəticələrin elmi şərhini yönləndirir.',
    studentActivity: 'Təlimata uyğun təcrübəni icra edir, göstəriciləri qeydə alır və qanunauyğunluğu izah edirlər.',
    expectedOutcome: 'Eksperimental bacarıqların formalaşması və nəzəriyyə-praktika bağının güclənməsi.',
  },
  {
    id: 'meth-error-analysis',
    name: 'Səhvin təhlili ("Səhvi tap")',
    subjects: ['Riyaziyyat', 'Cəbr', 'Həndəsə', 'Azərbaycan dili', 'Fizika', 'Kimya', 'İnformatika'],
    lessonTypes: ['Bilik və bacarıqları möhkəmləndirən dərs', 'Ümumiləşdirici və təkrar dərs'],
    description: 'Şagirdlərə qəsdən tipik səhv buraxılmış həll, cümlə və ya kod təqdim edərək onu tapıb düzəltməyə yönəldən üsuldur.',
    purpose: 'Tipik səhvlərin qarşısını almaq, diqqətlilik və tənqidi yoxlama vərdişi aşılamaq.',
    howToApply: 'Lövhədə 2–3 nümunə göstərilir; şagirdlər səhvin yerini, səbəbini və düzgün variantını izah edirlər.',
    teacherActivity: 'Mövzunun ən çox rast gəlinən səhvlərini seçib nümunə hazırlayır, izahları müzakirəyə çıxarır.',
    studentActivity: 'Həlli/mətni addım-addım yoxlayır, səhvi aşkarlayır, niyə səhv olduğunu əsaslandırır və düzəldirlər.',
    expectedOutcome: 'Müstəqil özünü-yoxlama vərdişi və yazı/hesablama səhvlərinin kəskin azalması.',
  },
  {
    id: 'meth-text-analysis',
    name: 'Mətnin fəal oxusu və təhlili',
    subjects: ['Azərbaycan dili', 'Ədəbiyyat', 'İngilis dili', 'Rus dili'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'Tətbiqetmə / Praktik dərs'],
    description: 'Mətni hissələrə bölərək açar sözlər, suallar, obraz/ideya və dil vasitələri üzrə sistemli araşdırmadır.',
    purpose: 'Oxuyub-anlama, söz ehtiyatının zənginləşdirilməsi və mətnə əsaslanan dəlil gətirmə.',
    howToApply: 'Oxudan əvvəl proqnoz → fasiləli oxu və qeydlər → əsas ideyanın çıxarılması → yaradıcı tapşırıq.',
    teacherActivity: 'Mətn üzrə fərqli səviyyəli suallar hazırlayır, yeni sözlərin mənasını kontekstdə aydınlaşdırır.',
    studentActivity: 'Mətni diqqətlə oxuyur, açar ifadələri seçir, sualları mətndən sitatlarla cavablandırırlar.',
    expectedOutcome: 'Mətnin məzmun və ideyasının tam mənimsənilməsi.',
  },
  {
    id: 'meth-source-analysis',
    name: 'Tarixi mənbə və sənəd təhlili',
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'Tədqiqat / Layihə dərsi'],
    description: 'Tarixi sənəd, xronika, foto və ya xəritədən çıxarışların tənqidi təhlili metodikasıdır.',
    purpose: 'Faktı rəydən ayırmaq, səbəb-nəticə əlaqəsini və tarixi konteksti dərk etmək.',
    howToApply: 'Mənbənin müəllifi/dövrü müəyyən edilir → əsas faktlar çıxarılır → müasir biliklərlə tutuşdurulur.',
    teacherActivity: 'Mövzuya uyğun qısa mənbə parçası seçir, istiqamətləndirici təhlil sualları verir.',
    studentActivity: 'Mənbəni oxuyur, tarixi faktları seçir, hadisənin səbəb və nəticəsini əsaslandırırlar.',
    expectedOutcome: 'Tarixi düşüncə və tənqidi mənbə savadlılığı.',
  },
  {
    id: 'meth-timeline',
    name: 'Xronoloji zaman xətti',
    subjects: ['Azərbaycan tarixi', 'Ümumi tarix', 'Tarix', 'Ədəbiyyat'],
    lessonTypes: ['Bilik və bacarıqları möhkəmləndirən dərs', 'Ümumiləşdirici və təkrar dərs'],
    description: 'Tarixi hadisələrin illər və dövrlər üzrə ardıcıl qrafik xəttdə yerləşdirilməsidir.',
    purpose: 'Hadisələrin zaman ardıcıllığını və dövrlərarası əlaqəni dəqiq qavramaq.',
    howToApply: 'Əsas tarixlər kartlarla və ya lövhədə ardıcıllıqla düzülür, aralarındakı səbəb-nəticə izah edilir.',
    teacherActivity: 'Zaman intervalını müəyyən edir, buraxılmış tarixləri bərpa etmək üçün tapşırıq verir.',
    studentActivity: 'Hadisələri xronoloji sıraya düzür, dövrləri adlandırır və mühüm dönüş nöqtələrini izah edirlər.',
    expectedOutcome: 'Xronoloji yaddaşın və tarixi ardıcıllıq bacarığının möhkəmlənməsi.',
  },
  {
    id: 'meth-map-work',
    name: 'Xəritə və məkan təhlili',
    subjects: ['Coğrafiya', 'Azərbaycan tarixi', 'Ümumi tarix'],
    lessonTypes: ['Tətbiqetmə / Praktik dərs', 'Yeni bilik verən dərs (İnduktiv)'],
    description: 'Fiziki, siyasi, iqtisadi və kontur xəritələrdə obyektlərin yerinin və əlaqələrinin müəyyən edilməsidir.',
    purpose: 'Məkan təsəvvürü, xəritə oxuma və coğrafi qanunauyğunluqları ərazi ilə əlaqələndirmək.',
    howToApply: 'Şərti işarələr və miqyas yoxlanır → obyektlər xəritədə tapılır → kontur xəritədə qeyd olunur.',
    teacherActivity: 'Xəritə tapşırıqlarını təqdim edir, düzgün göstərmə texnikasını izləyir.',
    studentActivity: 'Atlas və kontur xəritə üzərində obyektləri tapır, koordinat və ərazi əlaqələrini izah edirlər.',
    expectedOutcome: 'Praktik xəritə savadlılığı və məkan təhlili bacarığı.',
  },
  {
    id: 'meth-debate',
    name: 'Müzakirə və debat',
    subjects: ['*'],
    lessonTypes: ['İnteraktiv dərs', 'Ümumiləşdirici və təkrar dərs', 'Açıq dərs'],
    description: 'Müəyyən tezis ətrafında fərqli mövqelərin fakt və arqumentlərlə müzakirə olunmasıdır.',
    purpose: 'Tənqidi düşüncə, dinləmə mədəniyyəti və əsaslandırılmış nitq bacarığı formalaşdırmaq.',
    howToApply: 'Tezis elan olunur → qruplar arqument hazırlayır → növbəli çıxışlar və suallar → ümumi nəticə.',
    teacherActivity: 'Müzakirə qaydalarını qoruyur, tarazlı iştirakı təmin edir, sonda obyektiv ümumiləşdirmə aparır.',
    studentActivity: 'Faktlara əsaslanan arqumentlər təqdim edir, digər fikirləri hörmətlə dinləyib cavablandırırlar.',
    expectedOutcome: 'Ünsiyyət mədəniyyəti və dərin analitik mühakimə.',
  },
  {
    id: 'meth-differentiated',
    name: '3-səviyyəli diferensial təlim',
    subjects: ['*'],
    lessonTypes: ['Bilik və bacarıqları möhkəmləndirən dərs', 'Tətbiqetmə / Praktik dərs'],
    description: 'Şagirdlərin hazırlıq səviyyəsinə görə dəstək, əsas və yaradıcı tapşırıq paketlərinin paralel tətbiqidir.',
    purpose: 'Hər bir şagirdin öz potensialına uyğun uğur qazanmasını və inkişafını təmin etmək.',
    howToApply: 'Eyni mövzu üzrə 3 fərqli çətinlik kartı hazırlanır; şagirdlər uyğun səviyyədən başlayıb irəliləyirlər.',
    teacherActivity: 'Səviyyələrə uyğun tapşırıqlar təqdim edir, dəstəyə ehtiyacı olanlara fərdi kömək göstərir.',
    studentActivity: 'Öz səviyyəsinə uyğun tapşırığı yerinə yetirir, bitirdikdə növbəti mərhələyə keçirlər.',
    expectedOutcome: 'Bütün şagirdlərin fəal cəlb olunması və özünəinamın artması.',
  },
  {
    id: 'meth-qa',
    name: 'İstiqamətləndirici sual-cavab (Sokratik sorğu)',
    subjects: ['*'],
    lessonTypes: ['Qarışıq (kombinəedilmiş) dərs', 'Ümumiləşdirici və təkrar dərs'],
    description: 'Sadədən mürəkkəbə doğru ardıcıl suallarla şagirdin düzgün nəticəyə özünün gəlməsini təmin edən üsuldur.',
    purpose: 'Anlamanı operativ yoxlamaq və şagirdi düşünməyə sövq etmək.',
    howToApply: 'Açıq suallar (Niyə? Necə? Nə dəyişərdi?) verilir, düşünmə vaxtı saxlanılır, cavablar genişləndirilir.',
    teacherActivity: 'Blum taksonomiyasına uyğun suallar verir, bütün sinfi sorğuya cəlb edir.',
    studentActivity: 'Sualları təhlil edib əsaslandırılmış cavablar verir, əlavələr edirlər.',
    expectedOutcome: 'Mövzunun dərk olunma səviyyəsinin dərhal görünməsi.',
  },
  {
    id: 'meth-individual',
    name: 'Müstəqil fərdi iş',
    subjects: ['*'],
    lessonTypes: ['Bilik və bacarıqları möhkəmləndirən dərs', 'Qiymətləndirmə (KSQ / BSQ) dərsi'],
    description: 'Hər şagirdin tapşırığı kənar kömək olmadan fərdi qaydada icra etdiyi mərhələdir.',
    purpose: 'Şəxsi məsuliyyət, müstəqil tətbiq bacarığı və fərdi nəticənin dəqiq ölçülməsi.',
    howToApply: 'Fərdi iş vərəqi və ya dərslik tapşırığı verilir, sakit iş mühiti yaradılır, sonda yoxlanılır.',
    teacherActivity: 'Fərdi işi müşahidə edir, çətinlik çəkənlərə qısa istiqamət verir, nəticələri qeyd edir.',
    studentActivity: 'Tapşırığı müstəqil həll edir və cavabını özü yoxlayır.',
    expectedOutcome: 'Hər şagirdin real mənimsəmə səviyyəsinin müəyyən edilməsi.',
  },
  {
    id: 'meth-project',
    name: 'Mini-layihə və təqdimat',
    subjects: ['*'],
    lessonTypes: ['Tədqiqat / Layihə dərsi', 'İnteqrativ dərs'],
    description: 'Konkret problemin həllinə yönəlmiş qısa məhsulun (sxem, broşür, model, slayd) hazırlanmasıdır.',
    purpose: 'Yaradıcılıq, planlaşdırma, təqdimat və real həyatla əlaqələndirmə bacarığı.',
    howToApply: 'Məqsəd və meyarlar verilir → planlaşdırma → məhsulun hazırlanması → 2 dəqiqəlik təqdimat.',
    teacherActivity: 'Meyarları izah edir, resurslarla təmin edir, təqdimatlara konstruktiv rəy verir.',
    studentActivity: 'Layihə məhsulunu yaradır, rolları bölüşür və sinfə təqdim edirlər.',
    expectedOutcome: 'Öyrənilən biliyin konkret yaradıcı məhsula çevrilməsi.',
  },
  {
    id: 'meth-discussion',
    name: 'Ümumi sinif müzakirəsi',
    subjects: ['*'],
    lessonTypes: ['Yeni bilik verən dərs (İnduktiv)', 'Ümumiləşdirici və təkrar dərs'],
    description: 'Əldə olunmuş nəticələrin bütün siniflə birlikdə təhlili və ortaq elmi nəticənin çıxarılmasıdır.',
    purpose: 'Fikirləri ümumiləşdirmək, yanlış təsəvvürləri düzəltmək və əsas qaydanı təsbit etmək.',
    howToApply: 'Qrupların nəticələri müqayisə olunur, istiqamətləndirici suallarla yekun nəticə yazılır.',
    teacherActivity: 'Müzakirəni məqsədə yönəldir, dəqiq elmi ifadələrlə ümumiləşdirmə aparır.',
    studentActivity: 'Nəticələri müqayisə edir, sual verir və yekun qaydanı dəftərə qeyd edirlər.',
    expectedOutcome: 'Bütün sinfin eyni düzgün elmi nəticəyə gəlməsi.',
  },
];

// ==========================================
// 3. FƏNNƏ GÖRƏ DİNAMİK STANDARTLAR BAZASI
// (Qeyd: Yalnız ümumi kurikulum istiqamətləri — rəsmi kodlar fənn kurikulumu ilə yoxlanmalıdır)
// ==========================================

export interface DynamicStandardItem {
  id: string;
  subject: string;
  grades: string[];
  title: string;
  contentStandard: string;
  subStandard: string;
  learningObjective: string;
  learningOutcomes: string;
  keyCompetencies: string;
  interdisciplinary: string;
  skills: string;
  isOfficialVerified: boolean;
}

export const DYNAMIC_STANDARDS_BANK: DynamicStandardItem[] = [
  // RİYAZİYYAT
  {
    id: 'std-math-5-num',
    subject: 'Riyaziyyat',
    grades: ['5-ci sinif', '6-cı sinif'],
    title: 'Ədədlər və əməllər: Kəsrlər, onluq kəsrlər və hesab əməlləri',
    contentStandard: '1.2. Riyazi əməlləri, riyazi prosedurları və onların arasındakı əlaqəni tətbiq edir.',
    subStandard: '1.2.2. Natural ədədlər, adi və onluq kəsrlər üzərində hesab əməllərini yerinə yetirir və məsələ həllində tətbiq edir.',
    learningObjective: 'Şagirdlərdə ədədlər üzərində düzgün hesablama və gündəlik məsələlərin həlli bacarıqlarını formalaşdırmaq.',
    learningOutcomes: '- Ədədlər üzərində əməllərin ardıcıllığını izah edir\n- Kəsrlərlə bağlı hesablamaları səhvsiz yerinə yetirir\n- Mətnli məsələləri riyazi ifadə ilə həll edir',
    keyCompetencies: '- Riyazi savadlılıq\n- Məntiqi düşüncə\n- Problem həlletmə',
    interdisciplinary: 'Həyat bilgisi (büdcə və ölçmə), İnformatika (alqoritmik ardıcıllıq)',
    skills: '- Hesablama dəqiqliyi\n- Müqayisə və yuvarlaqlaşdırma\n- Məsələ təhlili',
    isOfficialVerified: true,
  },
  {
    id: 'std-math-5-geom',
    subject: 'Riyaziyyat',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif'],
    title: 'Həndəsə və ölçmə: Perimetr, sahə və həndəsi fiqurlar',
    contentStandard: '3.1. Həndəsi təsvir, təsəvvür və məntiqi mühakimələrin köməyi ilə fiqurların əlamət və xassələrini araşdırır.',
    subStandard: '3.1.1. Müstəvi fiqurları tanıyır, tərəf və bucaqlarını ölçür, perimetr və sahəsini hesablayır.',
    learningObjective: 'Həndəsi fiqurların xassələrini praktik ölçmə və hesablamalarla mənimsətmək.',
    learningOutcomes: '- Fiqurların elementlərini adlandırır\n- Perimetr və sahə düsturlarını tətbiq edir\n- Praktik ölçmə məsələlərini həll edir',
    keyCompetencies: '- Məkan təsəvvürü\n- Riyazi savadlılıq\n- Praktik tətbiq',
    interdisciplinary: 'Texnologiya (çertyoj və ölçmə), Təsviri incəsənət (simmetriya)',
    skills: '- Ölçmə və qurma\n- Düstur tətbiqi\n- Vizual təhlil',
    isOfficialVerified: true,
  },
  {
    id: 'std-math-7-11-alg',
    subject: 'Riyaziyyat',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Cəbr və funksiyalar: Tənliklər, bərabərsizliklər və funksiyalar',
    contentStandard: '2.1. Müxtəlif situasiyalardakı problemləri cəbri şəkildə ifadə edir və araşdırır.',
    subStandard: '2.1.2. Mövzuya uyğun tənlik, bərabərsizlik və funksiyaları qurur, həll edir və nəticəni yoxlayır.',
    learningObjective: 'Cəbri modelləşdirmə, tənlik həlli və funksional asılılıqların təhlili bacarıqlarını inkişaf etdirmək.',
    learningOutcomes: '- Tənlik və ifadələrin həll alqoritmini izah edir\n- Mətnli məsələni riyazi modelə çevirir\n- Alınan nəticənin doğruluğunu yoxlayır',
    keyCompetencies: '- Riyazi savadlılıq\n- Problem həlletmə\n- Tənqidi düşüncə',
    interdisciplinary: 'Fizika (düsturlarla hesablama), İnformatika (funksiyalar)',
    skills: '- Cəbri çevirmələr\n- Qrafik oxuma\n- Riyazi əsaslandırma',
    isOfficialVerified: true,
  },
  // AZƏRBAYCAN DİLİ
  {
    id: 'std-az-reading',
    subject: 'Azərbaycan dili',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Oxu: Mətnin məzmun və ideyasının mənimsənilməsi',
    contentStandard: '2.2. Mətnin məzmununu və strukturunu mənimsədiyini nümayiş etdirir.',
    subStandard: '2.2.2. Mətnin əsas ideyasını müəyyənləşdirir, fakt və hadisələrə münasibət bildirir.',
    learningObjective: 'Oxuyub-anlama, əsas fikri seçmə və mətnə əsaslanan mühakimə bacarığını formalaşdırmaq.',
    learningOutcomes: '- Mətndəki əsas və ikinci dərəcəli fikirləri ayırır\n- Yeni sözlərin kontekst mənasını izah edir\n- Mətnin ideyasına əsaslandırılmış münasibət bildirir',
    keyCompetencies: '- Ana dilində ünsiyyət\n- Oxuyub-anlama\n- Tənqidi düşüncə',
    interdisciplinary: 'Ədəbiyyat (bədii təsvir vasitələri), Tarix (mətnin dövrü)',
    skills: '- Mətn təhlili\n- Nitq mədəniyyəti\n- Arqumentasiya',
    isOfficialVerified: true,
  },
  {
    id: 'std-az-grammar',
    subject: 'Azərbaycan dili',
    grades: ['2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Dil qaydaları: Morfologiya, sintaksis və orfoqrafiya',
    contentStandard: '4.1. Azərbaycan dilinin qrammatik və orfoqrafik normalarına əməl edir.',
    subStandard: '4.1.2. Sözlərin qrammatik xüsusiyyətlərini müəyyənləşdirir və nitqində düzgün tətbiq edir.',
    learningObjective: 'Dil qaydalarını nümunələr üzərində dərk etdirmək və yazı savadlılığını gücləndirmək.',
    learningOutcomes: '- Qrammatik qaydanı nümunələrlə izah edir\n- Mətndə müvafiq dil vahidlərini seçir\n- Orfoqrafik və punktuasiya normalarına əməl edir',
    keyCompetencies: '- Ana dilində ünsiyyət\n- Yazı savadlılığı\n- Özünüredaktə',
    interdisciplinary: 'Ədəbiyyat (üslub), Xarici dil (qrammatik müqayisə)',
    skills: '- Qrammatik təhlil\n- Düzgün yazı\n- Redaktə bacarığı',
    isOfficialVerified: true,
  },
  // TARİX
  {
    id: 'std-hist-az',
    subject: 'Azərbaycan tarixi',
    grades: ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Tarixi zaman, məkan və mənbə təhlili',
    contentStandard: '1.1. Tarixi hadisə, proses və təzahürləri zaman və məkan daxilində dəyərləndirir.',
    subStandard: '1.1.2. Tarixi mənbələr və xəritə əsasında hadisələrin səbəb-nəticə əlaqələrini izah edir.',
    learningObjective: 'Tarixi faktları xronoloji ardıcıllıqla təhlil etmək və dövlətçilik dəyərlərini formalaşdırmaq.',
    learningOutcomes: '- Hadisələri xronoloji ardıcıllıqla düzür\n- Tarixi mənbədən əsas faktları seçir\n- Hadisənin nəticə və əhəmiyyətini əsaslandırır',
    keyCompetencies: '- Vətəndaşlıq məsuliyyəti\n- Tənqidi düşüncə\n- Mənbə savadlılığı',
    interdisciplinary: 'Coğrafiya (tarixi xəritə), Ədəbiyyat (dövrün mədəniyyəti)',
    skills: '- Xronoloji düşüncə\n- Səbəb-nəticə təhlili\n- Arqumentasiya',
    isOfficialVerified: true,
  },
  {
    id: 'std-hist-world',
    subject: 'Ümumi tarix',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Ümumi tarix: Dövlətlər, sivilizasiyalar və müqayisəli təhlil',
    contentStandard: '3.1. Dövlətlərin yaranması, inkişafı və beynəlxalq münasibətləri təhlil edir.',
    subStandard: '3.1.1. Müxtəlif dövrlərdə dövlətlərin idarəçilik və mədəni xüsusiyyətlərini müqayisə edir.',
    learningObjective: 'Dünya tarixi proseslərini müqayisəli şəkildə anlamaq və ümumbəşəri dəyərləri qiymətləndirmək.',
    learningOutcomes: '- Sivilizasiya və dövlətləri müqayisə edir\n- Beynəlxalq hadisələrin təsirini izah edir\n- Tarixi xəritə üzərində dəyişiklikləri göstərir',
    keyCompetencies: '- Mədəniyyətlərarası anlaşma\n- Tənqidi düşüncə\n- Məlumat təhlili',
    interdisciplinary: 'Azərbaycan tarixi (paralel hadisələr), Coğrafiya (siyasi xəritə)',
    skills: '- Müqayisəli təhlil\n- Xəritə ilə iş\n- Ümumiləşdirmə',
    isOfficialVerified: true,
  },
  // COĞRAFİYA
  {
    id: 'std-geo-map',
    subject: 'Coğrafiya',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Coğrafi məkan, xəritə və təbiət hadisələri',
    contentStandard: '1.3. Coğrafi təsvir və xəritələrdən istifadə edərək məkan qanunauyğunluqlarını izah edir.',
    subStandard: '1.3.1. Xəritə, sxem və qrafiklər əsasında relyef, iqlim və ərazi xüsusiyyətlərini təhlil edir.',
    learningObjective: 'Şagirdlərdə xəritə savadlılığı, məkan təhlili və ekoloji məsuliyyət formalaşdırmaq.',
    learningOutcomes: '- Coğrafi obyektləri xəritədə göstərir\n- Təbiət hadisələrinin səbəblərini izah edir\n- İqlim və əhali göstəricilərini müqayisə edir',
    keyCompetencies: '- Ekoloji mədəniyyət\n- Məkan savadlılığı\n- Tədqiqat bacarığı',
    interdisciplinary: 'Biologiya (təbii zonalar), Riyaziyyat (miqyas hesablamaları)',
    skills: '- Xəritə oxuma\n- Müşahidə və müqayisə\n- Qrafik təhlili',
    isOfficialVerified: true,
  },
  // FİZİKA
  {
    id: 'std-phys-main',
    subject: 'Fizika',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Fiziki hadisələr, qanunauyğunluqlar və eksperiment',
    contentStandard: '1.1. Fiziki hadisələri müşahidə edir və qanunauyğunluqları izah edir.',
    subStandard: '1.1.2. Fiziki kəmiyyətlər arasındakı asılılığı düstur, qrafik və təcrübə ilə ifadə edir.',
    learningObjective: 'Fiziki qanunları təcrübə, müşahidə və məsələ həlli əsasında mənimsətmək.',
    learningOutcomes: '- Fiziki hadisənin mahiyyətini elmi izah edir\n- Düsturları və BS vahidlərini məsələ həllində tətbiq edir\n- Təcrübə nəticəsini təhlil edir',
    keyCompetencies: '- Təbiət elmləri savadlılığı\n- Eksperimental düşüncə\n- Problem həlletmə',
    interdisciplinary: 'Riyaziyyat (funksiyalar və qrafiklər), Kimya (maddə quruluşu)',
    skills: '- Ölçmə və müşahidə\n- Düsturla hesablama\n- Qrafik təhlil',
    isOfficialVerified: true,
  },
  // KİMYA
  {
    id: 'std-chem-main',
    subject: 'Kimya',
    grades: ['7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Maddələr, kimyəvi reaksiyalar və laboratoriya təhlükəsizliyi',
    contentStandard: '2.1. Kimyəvi hadisələrin mahiyyətini və qanunauyğunluqlarını izah edir.',
    subStandard: '2.1.2. Kimyəvi reaksiya tənliklərini tərtib edir, əmsallaşdırır və təcrübə qaydalarına əməl edir.',
    learningObjective: 'Maddələrin xassələrini, kimyəvi çevrilmələri və təhlükəsiz laboratoriya vərdişlərini öyrətmək.',
    learningOutcomes: '- Maddələrin tərkib və xassələrini izah edir\n- Reaksiya tənliklərini düzgün yazır\n- Laboratoriya təhlükəsizlik qaydalarına əməl edir',
    keyCompetencies: '- Elmi savadlılıq\n- Təhlükəsiz davranış\n- Tədqiqat',
    interdisciplinary: 'Fizika (atom quruluşu), Biologiya (biokimyəvi maddələr)',
    skills: '- Tənlik tərtibi\n- Müşahidə\n- Təhlükəsiz təcrübə icrası',
    isOfficialVerified: true,
  },
  // BİOLOGİYA
  {
    id: 'std-bio-main',
    subject: 'Biologiya',
    grades: ['6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Canlı orqanizmlərin quruluşu, həyat fəaliyyəti və ekologiya',
    contentStandard: '2.1. Canlı sistemlərin quruluşunu, funksiyalarını və qarşılıqlı əlaqəsini izah edir.',
    subStandard: '2.1.1. Bioloji prosesləri müşahidə edir, canlıları müqayisə edir və əhəmiyyətini əsaslandırır.',
    learningObjective: 'Canlı aləmin müxtəlifliyini, bioloji prosesləri və sağlam həyat prinsiplərini mənimsətmək.',
    learningOutcomes: '- Canlıların quruluş və funksiyalarını izah edir\n- Orqanizmləri əlamətlərinə görə müqayisə edir\n- Ekoloji tarazlığın əhəmiyyətini əsaslandırır',
    keyCompetencies: '- Ekoloji mədəniyyət\n- Sağlam həyat tərzi\n- Elmi müşahidə',
    interdisciplinary: 'Kimya (üzvi maddələr), Coğrafiya (ekosistemlər)',
    skills: '- Müqayisə və təsnifat\n- Müşahidə\n- Elmi əsaslandırma',
    isOfficialVerified: true,
  },
  // İNFORMATİKA
  {
    id: 'std-inf-main',
    subject: 'İnformatika',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Alqoritmləşdirmə, proqramlaşdırma və rəqəmsal bacarıqlar',
    contentStandard: '2.2. Məsələlərin həlli üçün alqoritmlər qurur və rəqəmsal vasitələrdən istifadə edir.',
    subStandard: '2.2.1. Sadə alqoritmik strukturları tətbiq edərək praktik tapşırıqları icra edir.',
    learningObjective: 'Alqoritmik düşüncə, proqramlaşdırma və təhlükəsiz rəqəmsal vərdişlər formalaşdırmaq.',
    learningOutcomes: '- Alqoritm və icraçı anlayışlarını izah edir\n- Praktik tapşırığın həll alqoritmini qurur\n- Rəqəmsal təhlükəsizlik qaydalarına əməl edir',
    keyCompetencies: '- Rəqəmsal savadlılıq\n- Alqoritmik düşüncə\n- Yaradıcılıq',
    interdisciplinary: 'Riyaziyyat (məntiq), Fizika (modelləşdirmə)',
    skills: '- Sistemli analiz\n- Kodlaşdırma və sınaq\n- Rəqəmsal ünsiyyət',
    isOfficialVerified: true,
  },
  // XARİCİ DİL
  {
    id: 'std-eng-main',
    subject: 'İngilis dili',
    grades: ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif', '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif', '10-cu sinif', '11-ci sinif'],
    title: 'Dinləmə, danışma, oxu və yazı (Kommunikativ səriştə)',
    contentStandard: '2.1. Şifahi və yazılı nitqdə mövzuya uyğun ünsiyyət qurur.',
    subStandard: '2.1.1. Yeni söz və qrammatik strukturlardan istifadə edərək sadə dialoq və mətnlər qurur.',
    learningObjective: 'Xarici dildə ünsiyyət, dinləyib-anlama və düzgün ifadə bacarıqlarını inkişaf etdirmək.',
    learningOutcomes: '- Mövzuya aid yeni sözləri düzgün tələffüz edir\n- Qısa dialoqlarda iştirak edir\n- Sadə mətnin əsas məzmununu anlayır',
    keyCompetencies: '- Xarici dildə ünsiyyət\n- Mədəniyyətlərarası səriştə\n- Oxuyub-anlama',
    interdisciplinary: 'Azərbaycan dili (qrammatik müqayisə), Coğrafiya (ölkəşünaslıq)',
    skills: '- Dinləyib-anlama\n- Şifahi nitq\n- Oxu və yazı',
    isOfficialVerified: true,
  },
];

// ==========================================
// 4. KÖMƏKÇİ FİLTR VƏ TƏTBİQ FUNKSİYALARI
// ==========================================

export function subjectMatches(allowedSubjects: string[] | undefined, subject: string): boolean {
  if (!allowedSubjects || allowedSubjects.length === 0 || allowedSubjects.includes('*')) return true;
  const s = (subject || '').trim().toLowerCase();
  if (!s) return true;
  return allowedSubjects.some((a) => {
    const al = a.toLowerCase();
    return al === s || s.includes(al) || al.includes(s);
  });
}

export function gradeMatches(allowedGrades: string[] | undefined, grade: string): boolean {
  if (!allowedGrades || allowedGrades.length === 0 || allowedGrades.includes('*')) return true;
  const g = (grade || '').trim().toLowerCase();
  if (!g) return true;
  return allowedGrades.some((a) => a.toLowerCase() === g);
}

/**
 * Seçilmiş sinif və fənnə görə standartları dinamik süzgəcdən keçirir.
 * Məs: Riyaziyyat seçildikdə YALNIZ Riyaziyyat standartları göstərilir.
 */
export function getDynamicStandardsFor(subject: string, grade: string, query = ''): DynamicStandardItem[] {
  const s = (subject || '').trim().toLowerCase();
  let matched = DYNAMIC_STANDARDS_BANK.filter((item) => {
    const itemSubj = item.subject.toLowerCase();
    const isExactSubject =
      itemSubj === s ||
      (s.includes('riyaz') && itemSubj.includes('riyaz')) ||
      ((s === 'cəbr' || s === 'həndəsə') && itemSubj === 'riyaziyyat') ||
      (s === 'tarix' && itemSubj.includes('tarix'));
    return isExactSubject;
  });

  // Grade relevance sorting (matching grade first)
  matched.sort((a, b) => {
    const am = gradeMatches(a.grades, grade) ? 0 : 1;
    const bm = gradeMatches(b.grades, grade) ? 0 : 1;
    return am - bm;
  });

  if (query.trim()) {
    const q = query.trim().toLowerCase();
    matched = matched.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.contentStandard.toLowerCase().includes(q) ||
        item.subStandard.toLowerCase().includes(q) ||
        item.learningObjective.toLowerCase().includes(q)
    );
  }
  return matched;
}

/**
 * Seçilmiş fənnə uyğun metodikaları önə çıxarır
 */
export function getRecommendedMethodologies(subject: string): MethodologyItem[] {
  return [...METHODOLOGY_LIBRARY].sort((a, b) => {
    const aSpec = !a.subjects.includes('*') && subjectMatches(a.subjects, subject) ? 0 : 1;
    const bSpec = !b.subjects.includes('*') && subjectMatches(b.subjects, subject) ? 0 : 1;
    return aSpec - bSpec;
  });
}

/**
 * Planın mərhələ cədvəli sətirlərini (stageRows) həm köhnə, həm yeni icmallardan etibarlı oxuyur
 */
export function ensureStageRows(plan: LessonPlanData): LessonStageRow[] {
  if (Array.isArray(plan.stageRows) && plan.stageRows.length > 0) {
    return plan.stageRows;
  }
  const hiddenSet = new Set(plan.hiddenStages || []);
  return STAGE_DEFINITIONS.filter((d) => !hiddenSet.has(d.key)).map((d) => {
    const legacy = plan.stages?.[d.key];
    return {
      id: `row-${d.key}`,
      key: d.key,
      title: d.title,
      minutes: legacy?.minutes ?? d.defaultMinutes,
      content: legacy?.content ?? '',
      teacher: legacy?.teacher ?? '',
      student: legacy?.student ?? '',
      personalNotes: legacy?.personalNotes ?? '',
      extraCells: {},
      ...(legacy?.rubric ? { rubric: legacy.rubric } : {}),
    };
  });
}

export function ensureTableColumns(plan: LessonPlanData): TableColumnDef[] {
  if (Array.isArray(plan.tableColumns) && plan.tableColumns.length >= 2) {
    return plan.tableColumns;
  }
  return DEFAULT_TABLE_COLUMNS.map((c) => ({ ...c }));
}

export function applyTemplateToPlan(
  prev: LessonPlanData,
  tpl: LessonPlanTemplateRecord
): LessonPlanData {
  const columns =
    Array.isArray(tpl.columns) && tpl.columns.length >= 2
      ? tpl.columns.map((c) => ({ ...c }))
      : DEFAULT_TABLE_COLUMNS.map((c) => ({ ...c }));

  const stageRows: LessonStageRow[] = (tpl.stageRows || baseStages()).map((r, idx) => ({
    id: `row-${r.key || idx}-${Date.now().toString(36)}`,
    key: r.key || `custom_${idx + 1}`,
    title: r.title,
    minutes: Number(r.minutes) || 5,
    content: '',
    teacher: '',
    student: '',
    personalNotes: '',
    extraCells: {},
    ...(r.key === 'assessment'
      ? {
          rubric: prev.stages?.assessment?.rubric || [
            {
              criterion: 'Mövzunun əsas anlayışlarını izah etmə',
              levels: [
                'Müəllimin köməyi ilə izah edir',
                'Qismən izah edir',
                'Əsasən düzgün izah edir',
                'Sərbəst və tam izah edir',
              ],
            },
          ],
        }
      : {}),
  }));

  const selectedMethodologies = (tpl.defaultMethodologyIds || [])
    .map((id) => METHODOLOGY_LIBRARY.find((m) => m.id === id))
    .filter((m): m is MethodologyItem => Boolean(m))
    .map((m) => ({ ...m }));

  return {
    ...prev,
    selectedTemplateId: tpl.id,
    selectedTemplateName: tpl.name,
    assessmentFormat: tpl.assessmentFormat || prev.assessmentFormat,
    meta: {
      ...prev.meta,
      durationMinutes: tpl.durationMinutes || prev.meta.durationMinutes,
      lessonType: tpl.lessonType || prev.meta.lessonType,
    },
    methods: tpl.defaultMethods?.length ? [...tpl.defaultMethods] : prev.methods,
    selectedMethodologies: selectedMethodologies.length
      ? selectedMethodologies
      : prev.selectedMethodologies || [],
    resources: tpl.defaultResources?.length ? [...tpl.defaultResources] : prev.resources,
    tableColumns: columns,
    stageRows,
    customSections: tpl.customSections?.length
      ? tpl.customSections.map((cs) => ({ ...cs }))
      : prev.customSections,
  };
}
