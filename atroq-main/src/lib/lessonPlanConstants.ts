// src/lib/lessonPlanConstants.ts
// ATROQ Education — Dərs İcmalı Studiyası Sabitlər, Standartlar Bazası və Şablonlar

import type {
  LessonPlanData,
  MaterialTypeKey,
  StageKey,
} from '../types/lessonPlan';

export const STAGE_DEFINITIONS: Array<{
  key: StageKey;
  order: number;
  title: string;
  shortTitle: string;
  defaultMinutes: number;
  hint: string;
}> = [
  {
    key: 'org',
    order: 1,
    title: 'Təşkilati mərhələ',
    shortTitle: 'Təşkilati',
    defaultMinutes: 2,
    hint: 'Salamlaşma, davamiyyətin yoxlanılması, sinfin dərsə hazırlanması',
  },
  {
    key: 'motivation',
    order: 2,
    title: 'Motivasiya',
    shortTitle: 'Motivasiya',
    defaultMinutes: 5,
    hint: 'Maraqlı giriş, şəkil və ya situasiya, problemli sual, ilkin fikirlər',
  },
  {
    key: 'research_question',
    order: 3,
    title: 'Tədqiqat sualı',
    shortTitle: 'Tədqiqat sualı',
    defaultMinutes: 3,
    hint: 'Mövzunun mahiyyətini açan əsas tədqiqat sualı və fərziyyələr',
  },
  {
    key: 'research',
    order: 4,
    title: 'Tədqiqatın aparılması',
    shortTitle: 'Tədqiqat',
    defaultMinutes: 12,
    hint: 'Müəllimin izahı, şagird fəaliyyəti, fərdi/qrup tapşırıqları, praktik çalışmalar',
  },
  {
    key: 'exchange',
    order: 5,
    title: 'Məlumat mübadiləsi',
    shortTitle: 'Mübadilə',
    defaultMinutes: 7,
    hint: 'Şagirdlərin əldə etdikləri nəticələri təqdim etməsi',
  },
  {
    key: 'discussion',
    order: 6,
    title: 'Müzakirə və ümumiləşdirmə',
    shortTitle: 'Müzakirə',
    defaultMinutes: 5,
    hint: 'Cavabların təhlili, istiqamətləndirici suallar, düzgün nəticələrin çıxarılması',
  },
  {
    key: 'creative',
    order: 7,
    title: 'Yaradıcı tətbiqetmə',
    shortTitle: 'Yaradıcı tətbiq',
    defaultMinutes: 5,
    hint: 'Mövzunun mənimsənilməsini yoxlayan yeni və praktik tapşırıqlar',
  },
  {
    key: 'assessment',
    order: 8,
    title: 'Qiymətləndirmə',
    shortTitle: 'Qiymətləndirmə',
    defaultMinutes: 2,
    hint: 'Formativ qiymətləndirmə, meyarlar, müşahidə, nailiyyət səviyyələri, özünüqiymətləndirmə',
  },
  {
    key: 'reflection',
    order: 9,
    title: 'Refleksiya',
    shortTitle: 'Refleksiya',
    defaultMinutes: 2,
    hint: 'Şagirdlərin dərs haqqında düşüncələri və öyrəndiklərinin qiymətləndirilməsi',
  },
  {
    key: 'homework',
    order: 10,
    title: 'Ev tapşırığı',
    shortTitle: 'Ev tapşırığı',
    defaultMinutes: 2,
    hint: 'Mövzuya uyğun, yaş səviyyəsinə əsaslanan fərqli çətinlikli tapşırıqlar',
  },
];

export const LESSON_TYPE_OPTIONS = [
  'Yeni bilik verən dərs (İnduktiv)',
  'Bilik və bacarıqları möhkəmləndirən dərs',
  'Tətbiqetmə / Praktik dərs',
  'Ümumiləşdirici və təkrar dərs',
  'Tədqiqat / Layihə dərsi',
  'İnteqrativ dərs',
  'Qiymətləndirmə (KSQ / BSQ) dərsi',
  'Qarışıq (kombinəedilmiş) dərs',
];

export const LESSON_LANGUAGE_OPTIONS = [
  'Azərbaycan dili',
  'Rus dili',
  'İngilis dili',
];

export const LESSON_FORM_OPTIONS = [
  'Ənənəvi (sinifdə üz-üzə)',
  'İnteraktiv / Qrup işi',
  'Laboratoriya / Praktik məşğələ',
  'Hibrid dərs',
  'Onlayn (məsafədən)',
  'Ekskursiya / Açıq hava dərsi',
];

export const ACADEMIC_YEAR_OPTIONS = [
  '2025-2026',
  '2026-2027',
  '2027-2028',
];

export const TEACHING_METHODS = [
  'Beyin həmləsi',
  'Müzakirə',
  'Problemli təlim',
  'Klaster',
  'Venn diaqramı',
  'Qruplarla iş',
  'Cütlərlə iş',
  'Fərdi iş',
  'Sual-cavab',
  'Tədqiqat',
  'Praktik fəaliyyət',
  'İnteraktiv təlim',
];

export const TEACHING_RESOURCES = [
  'Dərslik',
  'İş vərəqləri',
  'Elektron təqdimatlar',
  'Kompüter',
  'Proyektor',
  'İnteraktiv lövhə',
  'Şəkillər',
  'Video materiallar',
  'Əyani vəsaitlər',
  'Rəqəmsal tədris resursları',
];

export const MATERIAL_TYPE_DEFINITIONS: Array<{
  key: MaterialTypeKey;
  label: string;
  description: string;
}> = [
  { key: 'worksheet', label: 'İş vərəqləri', description: 'Şagirdlər üçün çap edilə bilən iş vərəqi' },
  { key: 'group_task', label: 'Qrup tapşırıqları', description: 'Qruplar üzrə bölünmüş tədqiqat tapşırıqları' },
  { key: 'individual_task', label: 'Fərdi tapşırıqlar', description: 'Müstəqil iş üçün fərdi tapşırıqlar' },
  { key: 'qa_cards', label: 'Sual-cavab kartları', description: 'Sürətli sorğu və təkrar üçün kartlar' },
  { key: 'assessment_table', label: 'Qiymətləndirmə cədvəli', description: 'Meyar və səviyyələr üzrə qiymətləndirmə vərəqi' },
  { key: 'images', label: 'Mövzuya aid şəkillər', description: 'Vizual materialların təsviri və istifadə planı' },
  { key: 'presentation_plan', label: 'Təqdimat planı', description: 'Slayd-slayd təqdimat ssenarisi' },
  { key: 'homework_sheet', label: 'Ev tapşırığı vərəqi', description: '3 çətinlik səviyyəli ev tapşırığı vərəqi' },
  { key: 'extra_explanations', label: 'Dərs üçün əlavə izahlar', description: 'Müəllim üçün metodiki və elmi qeydlər' },
];

export interface StandardsBankItem {
  id: string;
  subject: string;
  gradeRange: string;
  title: string;
  contentStandard: string;
  subStandard: string;
  learningObjective: string;
  learningOutcomes: string;
  keyCompetencies: string;
  interdisciplinary: string;
  skills: string;
}

export const STANDARDS_BANK: StandardsBankItem[] = [
  {
    id: 'std-math-algebra',
    subject: 'Riyaziyyat',
    gradeRange: '7–11-ci sinif',
    title: 'Cəbr və funksiyalar (Tənliklər və bərabərsizliklər)',
    contentStandard: '2.1. Cəbri ifadələr, tənliklər və bərabərsizliklərdən istifadə edərək məsələlər həll edir.',
    subStandard: '2.1.2. Mövzuya uyğun tənlik və bərabərsizlikləri qurur, həll edir və nəticəni yoxlayır.',
    learningObjective: 'Şagirdlərdə cəbri modelləşdirmə və məsələ həlli bacarıqlarını formalaşdırmaq.',
    learningOutcomes: '- Tənlik və ifadələrin həll alqoritmini izah edir\n- Mətnli məsələləri riyazi modelə çevirir\n- Alınan nəticənin doğruluğunu yoxlayır',
    keyCompetencies: '- Riyazi savadlılıq\n- Problem həlletmə\n- Məntiqi və tənqidi düşüncə',
    interdisciplinary: 'Fizika (düsturlarla hesablama), İnformatika (alqoritmik düşüncə)',
    skills: '- Hesablama dəqiqliyi\n- Riyazi əsaslandırma\n- Modelləşdirmə',
  },
  {
    id: 'std-az-lang',
    subject: 'Azərbaycan dili',
    gradeRange: '5–11-ci sinif',
    title: 'Dil qaydaları və mətnin təhlili',
    contentStandard: '4.1. Azərbaycan dilinin qrammatik normalarına əməl edir.',
    subStandard: '4.1.2. Sözlərin qrammatik mənasını və cümlədəki sintaktik rolunu müəyyənləşdirir.',
    learningObjective: 'Şagirdlərdə dil qaydalarını nitqdə və yazıda düzgün tətbiq etmə bacarığını inkişaf etdirmək.',
    learningOutcomes: '- Mövzuya uyğun dil qaydalarını nümunələrlə izah edir\n- Mətndə qrammatik vahidləri seçir\n- Nitq və yazı normalarına əməl edir',
    keyCompetencies: '- Ana dilində ünsiyyət\n- Oxuyub-anlama\n- Məlumat savadlılığı',
    interdisciplinary: 'Ədəbiyyat (bədii mətnin təhlili), Tarix (mənbə oxunuşu)',
    skills: '- Nitq mədəniyyəti\n- Təhlil və sintez\n- Redaktə bacarığı',
  },
  {
    id: 'std-physics',
    subject: 'Fizika',
    gradeRange: '7–11-ci sinif',
    title: 'Fiziki hadisələr, qanunauyğunluqlar və təcrübə',
    contentStandard: '1.1. Fiziki hadisələri müşahidə edir və qanunauyğunluqları izah edir.',
    subStandard: '1.1.2. Fiziki kəmiyyətlər arasındakı asılılığı düstur və qrafiklə ifadə edir.',
    learningObjective: 'Fiziki qanunauyğunluqları eksperiment və hesablamalar əsasında mənimsətmək.',
    learningOutcomes: '- Fiziki hadisənin mahiyyətini izah edir\n- Düsturlardan istifadə edərək məsələ həll edir\n- Sadə təcrübənin nəticəsini təhlil edir',
    keyCompetencies: '- Təbiət elmləri savadlılığı\n- Eksperimental tədqiqat\n- Problem həlletmə',
    interdisciplinary: 'Riyaziyyat (funksional asılılıqlar), Kimya (maddə quruluşu)',
    skills: '- Müşahidə və ölçmə\n- Qrafik oxuma\n- Elmi nəticə çıxarma',
  },
  {
    id: 'std-biology',
    subject: 'Biologiya',
    gradeRange: '6–11-ci sinif',
    title: 'Canlı orqanizmlərin quruluşu və həyat fəaliyyəti',
    contentStandard: '2.1. Canlı sistemlərin quruluşunu və funksiyalarını izah edir.',
    subStandard: '2.1.1. Bioloji prosesləri müşahidə edir, müqayisə edir və əhəmiyyətini əsaslandırır.',
    learningObjective: 'Canlı orqanizmlərdə gedən prosesləri elmi əsaslarla anlamaq və ekoloji məsuliyyət aşılamaq.',
    learningOutcomes: '- Bioloji quruluş və prosesləri izah edir\n- Canlı sistemləri müqayisə edir\n- Sağlamlıq və ekologiya ilə əlaqələndirir',
    keyCompetencies: '- Elmi təfəkkür\n- Ekoloji mədəniyyət\n- Araşdırma bacarığı',
    interdisciplinary: 'Kimya (biokimyəvi proseslər), Coğrafiya (ekosistemlər)',
    skills: '- Müqayisə və təsnifat\n- Müşahidə\n- Səbəb-nəticə əlaqəsi qurma',
  },
  {
    id: 'std-history',
    subject: 'Azərbaycan tarixi',
    gradeRange: '5–11-ci sinif',
    title: 'Tarixi hadisələrin xronologiyası və mənbə təhlili',
    contentStandard: '1.1. Tarixi hadisə, proses və təzahürləri zaman və məkan daxilində dəyərləndirir.',
    subStandard: '1.1.2. Tarixi mənbələr əsasında səbəb-nəticə əlaqələrini müəyyənləşdirir.',
    learningObjective: 'Tarixi faktları tənqidi təhlil etmək və dövlətçilik ənənələrini dərk etdirmək.',
    learningOutcomes: '- Tarixi hadisələri xronoloji ardıcıllıqla izah edir\n- Xəritə və mənbə üzərində işləyir\n- Hadisələrin nəticələrini əsaslandırır',
    keyCompetencies: '- Vətəndaşlıq məsuliyyəti\n- Tənqidi düşüncə\n- Mənbə ilə işləmə',
    interdisciplinary: 'Coğrafiya (tarixi xəritə), Ədəbiyyat (dövrün mədəniyyəti)',
    skills: '- Xronoloji düşüncə\n- Müqayisəli təhlil\n- Arqumentasiya',
  },
  {
    id: 'std-informatics',
    subject: 'İnformatika',
    gradeRange: '5–11-ci sinif',
    title: 'Alqoritmləşdirmə və rəqəmsal savadlılıq',
    contentStandard: '2.2. Məsələlərin həlli üçün alqoritmlər qurur və proqramlaşdırır.',
    subStandard: '2.2.1. Sadə alqoritmik strukturları tətbiq edərək praktik tapşırıqları icra edir.',
    learningObjective: 'Şagirdlərdə alqoritmik düşüncə və rəqəmsal alətlərdən səmərəli istifadə bacarığını inkişaf etdirmək.',
    learningOutcomes: '- Alqoritm anlayışını və blok-sxemləri izah edir\n- Praktik tapşırığın həll alqoritmini qurur\n- Rəqəmsal təhlükəsizlik qaydalarına əməl edir',
    keyCompetencies: '- Rəqəmsal savadlılıq\n- Alqoritmik düşüncə\n- Yaradıcılıq',
    interdisciplinary: 'Riyaziyyat (məntiq), Fizika (modelləşdirmə)',
    skills: '- Sistemli düşüncə\n- Səhvlərin tapılması\n- Layihə hazırlama',
  },
];

/**
 * Mərhələ dəqiqələrini seçilmiş dərs müddətinə dəqiq bərabərləşdirir
 */
export function normalizeStageTiming(
  currentMinutes: Partial<Record<StageKey, number>>,
  durationMinutes: number,
  hiddenStages: StageKey[] = []
): Record<StageKey, number> {
  const hiddenSet = new Set(hiddenStages);
  const activeDefs = STAGE_DEFINITIONS.filter((s) => !hiddenSet.has(s.key));
  const targetTotal = Math.max(activeDefs.length || 1, Math.round(Number(durationMinutes) || 45));

  const out: Record<StageKey, number> = {} as Record<StageKey, number>;
  for (const def of STAGE_DEFINITIONS) {
    out[def.key] = 0;
  }
  if (activeDefs.length === 0) return out;

  const weights = activeDefs.map((d) => {
    const val = Number(currentMinutes[d.key]);
    return Number.isFinite(val) && val > 0 ? val : d.defaultMinutes;
  });
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * targetTotal);
  const res = raw.map((r) => Math.max(1, Math.floor(r)));
  let diff = targetTotal - res.reduce((a, b) => a + b, 0);

  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);

  let guard = 0;
  while (diff !== 0 && guard < 1000) {
    for (const { i } of order) {
      if (diff === 0) break;
      if (diff > 0) {
        res[i] += 1;
        diff -= 1;
      } else if (res[i] > 1) {
        res[i] -= 1;
        diff += 1;
      }
    }
    guard += 1;
  }

  activeDefs.forEach((d, idx) => {
    out[d.key] = res[idx];
  });
  return out;
}

export function createEmptyLessonPlanData(defaults?: {
  teacherName?: string;
  schoolName?: string;
  grade?: string;
  subject?: string;
  topic?: string;
}): LessonPlanData {
  const today = new Date().toISOString().slice(0, 10);
  const stages = {} as LessonPlanData['stages'];
  for (const def of STAGE_DEFINITIONS) {
    stages[def.key] = {
      minutes: def.defaultMinutes,
      content: '',
      teacher: '',
      student: '',
      ...(def.key === 'assessment'
        ? {
            rubric: [
              {
                criterion: 'Mövzunun əsas anlayışlarını izah etmə',
                levels: [
                  'Müəllimin köməyi ilə izah edir',
                  'Qismən izah edir',
                  'Əsasən düzgün izah edir',
                  'Sərbəst və tam izah edir',
                ],
              },
              {
                criterion: 'Praktik tapşırıqları yerinə yetirmə',
                levels: [
                  'Çətinlik çəkir',
                  'Bəzi səhvlərlə yerinə yetirir',
                  'Kiçik səhvlərlə yerinə yetirir',
                  'Səhvsiz yerinə yetirir',
                ],
              },
            ],
          }
        : {}),
    };
  }

  return {
    meta: {
      schoolName: defaults?.schoolName || '',
      teacherName: defaults?.teacherName || '',
      academicYear: '2026-2027',
      grade: defaults?.grade || '9-cu sinif',
      subject: defaults?.subject || 'Riyaziyyat',
      topic: defaults?.topic || '',
      lessonDate: today,
      lessonNumber: '1',
      durationMinutes: 45,
      lessonType: LESSON_TYPE_OPTIONS[0],
      language: 'Azərbaycan dili',
      studentCount: 24,
      lessonForm: LESSON_FORM_OPTIONS[0],
    },
    standards: {
      contentStandard: '',
      subStandard: '',
      learningObjective: '',
      learningOutcomes: '',
      keyCompetencies: '',
      interdisciplinary: '',
      skills: '',
      isAiSuggested: false,
      sourceNote: '',
    },
    concept: '',
    goals: {
      general: '',
      knowledge: '',
      skills: '',
      practical: '',
      upbringing: '',
    },
    outcomes: {
      know: '',
      explain: '',
      perform: '',
      demonstrate: '',
    },
    methods: ['Beyin həmləsi', 'Qruplarla iş', 'Müzakirə', 'Sual-cavab'],
    methodsRationale: '',
    resources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə'],
    extraResources: '',
    researchQuestion: '',
    stages,
    hiddenStages: [],
    differentiation: {
      support: '',
      core: '',
      advanced: '',
    },
    materials: [],
    customSections: [],
    teacherNotes: '',
  };
}

export interface BuiltInTemplate {
  id: string;
  name: string;
  badge: string;
  description: string;
  durationMinutes: number;
  lessonType: string;
  methods: string[];
  resources: string[];
  stageWeights: Record<StageKey, number>;
}

export const BUILT_IN_TEMPLATES: BuiltInTemplate[] = [
  {
    id: 'tpl-classic-45',
    name: 'Klassik Kurikulum Dərsi (45 dəq.)',
    badge: 'Standart',
    description: 'Azərbaycan ümumtəhsil kurikulumuna uyğun 10 mərhələli tam fəal dərs modeli.',
    durationMinutes: 45,
    lessonType: 'Yeni bilik verən dərs (İnduktiv)',
    methods: ['Beyin həmləsi', 'Qruplarla iş', 'Müzakirə', 'Sual-cavab', 'Klaster'],
    resources: ['Dərslik', 'İş vərəqləri', 'İnteraktiv lövhə', 'Elektron təqdimatlar'],
    stageWeights: {
      org: 2,
      motivation: 5,
      research_question: 3,
      research: 12,
      exchange: 7,
      discussion: 5,
      creative: 5,
      assessment: 2,
      reflection: 2,
      homework: 2,
    },
  },
  {
    id: 'tpl-lab-steam',
    name: 'Tədqiqat və Praktik Laboratoriya Dərsi',
    badge: 'STEAM',
    description: 'Təcrübə, müşahidə və qrup tədqiqatına daha çox vaxt ayıran praktik dərs şablonu.',
    durationMinutes: 45,
    lessonType: 'Tədqiqat / Layihə dərsi',
    methods: ['Tədqiqat', 'Praktik fəaliyyət', 'Qruplarla iş', 'Problemli təlim', 'Müzakirə'],
    resources: ['Dərslik', 'Əyani vəsaitlər', 'İş vərəqləri', 'Video materiallar', 'Kompüter'],
    stageWeights: {
      org: 2,
      motivation: 4,
      research_question: 2,
      research: 16,
      exchange: 6,
      discussion: 5,
      creative: 4,
      assessment: 2,
      reflection: 2,
      homework: 2,
    },
  },
  {
    id: 'tpl-review-consolidation',
    name: 'Ümumiləşdirici və Təkrar Dərs',
    badge: 'Təkrar',
    description: 'Bölmə sonu təkrar, yaradıcı tətbiq və formativ qiymətləndirməyə fokuslanan şablon.',
    durationMinutes: 45,
    lessonType: 'Ümumiləşdirici və təkrar dərs',
    methods: ['Venn diaqramı', 'Klaster', 'Cütlərlə iş', 'Sual-cavab', 'İnteraktiv təlim'],
    resources: ['Dərslik', 'İş vərəqləri', 'Elektron təqdimatlar', 'Rəqəmsal tədris resursları'],
    stageWeights: {
      org: 2,
      motivation: 4,
      research_question: 2,
      research: 9,
      exchange: 6,
      discussion: 6,
      creative: 8,
      assessment: 4,
      reflection: 2,
      homework: 2,
    },
  },
  {
    id: 'tpl-double-90',
    name: 'Qoşa Dərs / Layihə Seminarı (90 dəq.)',
    badge: '90 dəq.',
    description: 'Lisey və gimnaziyalar üçün genişləndirilmiş 90 dəqiqəlik dərinləşdirilmiş dərs modeli.',
    durationMinutes: 90,
    lessonType: 'Tətbiqetmə / Praktik dərs',
    methods: ['Problemli təlim', 'Tədqiqat', 'Qruplarla iş', 'Müzakirə', 'Praktik fəaliyyət'],
    resources: ['Dərslik', 'İş vərəqləri', 'Kompüter', 'Proyektor', 'Rəqəmsal tədris resursları'],
    stageWeights: {
      org: 3,
      motivation: 8,
      research_question: 5,
      research: 26,
      exchange: 14,
      discussion: 10,
      creative: 12,
      assessment: 5,
      reflection: 4,
      homework: 3,
    },
  },
];
