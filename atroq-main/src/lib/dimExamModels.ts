// src/lib/dimExamModels.ts
// EDUNEX – DİM Qəbul İmtahanı (I-IV Qruplar) və Buraxılış İmtahanları (9 və 11-ci Siniflər) Tam İmtahan Modeli
// DİM-in qüvvədə olan qəbul və buraxılış standartlarına uyğun fənn qrupları və tam mövzu bazası

import { CURRICULUM_DATA, ALL_SCHOOL_SUBJECTS } from './curriculumData';

export type ExamTrackType = 'custom' | 'dim_admission' | 'buraxilis_4' | 'buraxilis_9' | 'buraxilis_11';

export type DimGroupId = 'I_RK' | 'I_RI' | 'II' | 'III_TC' | 'III_DT' | 'IV';

export interface DimGroupMetadata {
  id: DimGroupId;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  subjects: {
    subject: string;
    defaultCount: number;
    recommendedTopicsScope: 'full_5_11' | 'full_7_11' | 'full_6_11';
  }[];
}

export interface BuraxilisModelMetadata {
  id: 'buraxilis_4' | 'buraxilis_9' | 'buraxilis_11';
  gradeNumber: 4 | 9 | 11;
  name: string;
  shortName: string;
  description: string;
  subjects: {
    subject: string;
    defaultCount: number;
    recommendedTopicsScope: 'primary_1_4' | 'full_5_9' | 'full_5_11';
  }[];
}

// -------------------------------------------------------------
// 1. DİM QƏBUL İMTAHANI QRUPLARI (I, II, III və IV Qruplar)
// -------------------------------------------------------------
export const DIM_ADMISSION_GROUPS: DimGroupMetadata[] = [
  {
    id: 'I_RK',
    name: 'I Qrup (Riyaziyyat – Kimya)',
    shortName: 'I Qrup (RK)',
    badge: 'I Qrup',
    description: 'Mühəndislik, neft-qaz, kimya texnologiyaları və tətbiqi elmlər ixtisasları',
    subjects: [
      { subject: 'Riyaziyyat', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Fizika', defaultCount: 30, recommendedTopicsScope: 'full_7_11' },
      { subject: 'Kimya', defaultCount: 30, recommendedTopicsScope: 'full_7_11' }
    ]
  },
  {
    id: 'I_RI',
    name: 'I Qrup (Riyaziyyat – İnformatika)',
    shortName: 'I Qrup (Rİ)',
    badge: 'I Qrup',
    description: 'Kompüter elmləri, İT, proqram mühəndisliyi və kibertəhlükəsizlik ixtisasları',
    subjects: [
      { subject: 'Riyaziyyat', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Fizika', defaultCount: 30, recommendedTopicsScope: 'full_7_11' },
      { subject: 'İnformatika', defaultCount: 30, recommendedTopicsScope: 'full_5_11' }
    ]
  },
  {
    id: 'II',
    name: 'II Qrup (Riyaziyyat – Coğrafiya – Tarix)',
    shortName: 'II Qrup',
    badge: 'II Qrup',
    description: 'İqtisadiyyat, idarəetmə, maliyyə, biznes və beynəlxalq münasibətlər ixtisasları',
    subjects: [
      { subject: 'Riyaziyyat', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Coğrafiya', defaultCount: 30, recommendedTopicsScope: 'full_6_11' },
      { subject: 'Azərbaycan tarixi', defaultCount: 30, recommendedTopicsScope: 'full_5_11' }
    ]
  },
  {
    id: 'III_TC',
    name: 'III Qrup (Azərbaycan dili – Ədəbiyyat – Tarix)',
    shortName: 'III Qrup (TC)',
    badge: 'III Qrup',
    description: 'Hüquqşünaslıq, filologiya, jurnalistika, tərcümə və pedaqoji ixtisaslar',
    subjects: [
      { subject: 'Azərbaycan dili', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Ədəbiyyat', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Tarix', defaultCount: 30, recommendedTopicsScope: 'full_5_11' }
    ]
  },
  {
    id: 'III_DT',
    name: 'III Qrup (Azərbaycan dili – Tarix – Coğrafiya)',
    shortName: 'III Qrup (DT)',
    badge: 'III Qrup',
    description: 'Dövlət idarəçiliyi, regionşünaslıq və beynəlxalq münasibətlər ixtisasları',
    subjects: [
      { subject: 'Azərbaycan dili', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Tarix', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Coğrafiya', defaultCount: 30, recommendedTopicsScope: 'full_6_11' }
    ]
  },
  {
    id: 'IV',
    name: 'IV Qrup (Biologiya – Kimya – Fizika)',
    shortName: 'IV Qrup',
    badge: 'IV Qrup',
    description: 'Tibb, stomatologiya, əczaçılıq, biologiya, ekologiya və psixologiya ixtisasları',
    subjects: [
      { subject: 'Biologiya', defaultCount: 30, recommendedTopicsScope: 'full_6_11' },
      { subject: 'Kimya', defaultCount: 30, recommendedTopicsScope: 'full_7_11' },
      { subject: 'Fizika', defaultCount: 30, recommendedTopicsScope: 'full_7_11' }
    ]
  }
];

// -------------------------------------------------------------
// 2. BURAXILIŞ İMTAHANLARI (9-cu və 11-ci Siniflər)
// -------------------------------------------------------------
export const BURAXILIS_EXAM_MODELS: Record<'buraxilis_4' | 'buraxilis_9' | 'buraxilis_11', BuraxilisModelMetadata> = {
  buraxilis_4: {
    id: 'buraxilis_4',
    gradeNumber: 4,
    name: '4-cü Sinif Buraxılış / Monitorinq İmtahanı',
    shortName: '4-cü Sinif Buraxılış',
    description: 'İbtidai təhsil səviyyəsi (1-4-cü siniflərin proqramı üzrə 60 sual)',
    subjects: [
      { subject: 'Azərbaycan dili', defaultCount: 30, recommendedTopicsScope: 'primary_1_4' },
      { subject: 'Riyaziyyat', defaultCount: 30, recommendedTopicsScope: 'primary_1_4' }
    ]
  },
  buraxilis_9: {
    id: 'buraxilis_9',
    gradeNumber: 9,
    name: '9-cu Sinif Buraxılış İmtahanı',
    shortName: '9-cu Sinif Buraxılış',
    description: 'Ümumi orta təhsil səviyyəsi (5-9-cu siniflərin tam proqramı üzrə 85 sual)',
    subjects: [
      { subject: 'Azərbaycan dili', defaultCount: 30, recommendedTopicsScope: 'full_5_9' },
      { subject: 'Riyaziyyat', defaultCount: 25, recommendedTopicsScope: 'full_5_9' },
      { subject: 'İngilis dili', defaultCount: 30, recommendedTopicsScope: 'full_5_9' }
    ]
  },
  buraxilis_11: {
    id: 'buraxilis_11',
    gradeNumber: 11,
    name: '11-ci Sinif Buraxılış İmtahanı',
    shortName: '11-ci Sinif Buraxılış',
    description: 'Tam orta təhsil səviyyəsi (5-11-ci siniflərin tam DİM proqramı üzrə 85 sual)',
    subjects: [
      { subject: 'Azərbaycan dili', defaultCount: 30, recommendedTopicsScope: 'full_5_11' },
      { subject: 'Riyaziyyat', defaultCount: 25, recommendedTopicsScope: 'full_5_11' },
      { subject: 'İngilis dili', defaultCount: 30, recommendedTopicsScope: 'full_5_11' }
    ]
  }
};

// -------------------------------------------------------------
// 3. FƏNLƏR ÜZRƏ TAM MÖVZU PROQRAMI STRUKTURU (5-11-ci Siniflər)
// -------------------------------------------------------------
export interface CurriculumTopicGroup {
  gradeLabel: string;
  gradeKey: string;
  topics: string[];
}

export interface FullSubjectCurriculumScope {
  subjectName: string;
  totalTopicsCount: number;
  gradeGroups: CurriculumTopicGroup[];
  allTopicsFlat: string[];
}

/**
 * Fənn üçün seçilmiş imtahan növünə və ya sinfə uyğun mövzu proqramını
 * təmiz, ardıcıl və artıq etiketlər ([5-ci sinif] və s.) OLMADAN qaytarır.
 */
export function getFullCurriculumScopeForSubject(
  subjectName: string,
  scope: 'full_5_11' | 'full_5_9' | 'primary_1_4' | 'all_1_11' | 'all' | string = 'full_5_11'
): FullSubjectCurriculumScope {
  const subjectData = CURRICULUM_DATA[subjectName] || {};
  const allGrades = Object.keys(subjectData);

  let targetGrades: string[] = [];

  if (scope === 'full_5_9') {
    targetGrades = ['5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif', '9-cu sinif'];
  } else if (scope === 'full_5_11') {
    targetGrades = [
      '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif',
      '9-cu sinif', '10-cu sinif', '11-ci sinif'
    ];
  } else if (scope === 'primary_1_4') {
    targetGrades = ['1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif'];
  } else if (scope.includes('sinif')) {
    // Specific single grade requested (e.g. '1-ci sinif' or '7-ci sinif')
    targetGrades = [scope];
  } else {
    // all_1_11 or all
    targetGrades = [
      '1-ci sinif', '2-ci sinif', '3-cü sinif', '4-cü sinif',
      '5-ci sinif', '6-cı sinif', '7-ci sinif', '8-ci sinif',
      '9-cu sinif', '10-cu sinif', '11-ci sinif'
    ];
  }

  // Filter only grades that actually exist in CURRICULUM_DATA for this subject
  const existingTargetGrades = targetGrades.filter(g => subjectData[g] && subjectData[g].length > 0);
  const effectiveGrades = existingTargetGrades.length > 0 ? existingTargetGrades : allGrades;

  const gradeGroups: CurriculumTopicGroup[] = [];
  const allTopicsFlat: string[] = [];

  effectiveGrades.forEach(g => {
    const rawTopics = subjectData[g] || [];
    // Tələb 2: Mövzu adına heç bir süni [X-ci sinif] etiketi qatılmır! Təmiz mətn saxlanılır.
    gradeGroups.push({
      gradeLabel: g,
      gradeKey: g,
      topics: rawTopics
    });
    allTopicsFlat.push(...rawTopics);
  });

  return {
    subjectName,
    totalTopicsCount: allTopicsFlat.length,
    gradeGroups,
    allTopicsFlat
  };
}

/**
 * Multi-subject configuration interface for the AI test generator
 */
export interface MultiSubjectItemConfig {
  id: string;
  subject: string;
  grade?: string; // e.g. '1-ci sinif', '5-ci sinif', 'all'
  questionCount: number;
  topicsScope: 'all' | 'custom';
  selectedTopics: string[]; // Pure clean topic names
  // Per-subject full AI Studio overrides (same capabilities as Bir fənn)
  aiSourceMode?: 'arti' | 'dim' | 'hybrid';
  closedCount?: number;
  openCount?: number;
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
  includeExplanations?: boolean;
  questionTypes?: string[];
  visualMode?: 'standard' | 'mixed' | 'visual_heavy';
  customPrompt?: string;
  testFormat?: 'standard' | 'listening';
  listeningLevel?: 'A1' | 'A2' | 'B1' | 'B2';
  listeningSpeed?: number;
  listeningMaxPlays?: number;
  listeningVoiceGender?: 'female' | 'male';
}
