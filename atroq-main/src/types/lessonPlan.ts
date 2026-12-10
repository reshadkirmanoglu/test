// src/types/lessonPlan.ts
// ATROQ Education — Dərs İcmalı Hazırlama Studiyası Məlumat Strukturları (Dinamik Şablon Sistemi)

export type LessonPlanMenuSection =
  | 'new'
  | 'my_plans'
  | 'drafts'
  | 'ready'
  | 'templates'
  | 'recent';

export type LessonPlanStatus = 'draft' | 'ready';

export type TemplateScope = 'system' | 'subject' | 'grade' | 'personal';

export type TemplateCategoryId =
  | 'general'
  | 'subject_specific'
  | 'active_learning'
  | 'inquiry'
  | 'problem_based'
  | 'project_based'
  | 'lab_practical'
  | 'integrative'
  | 'review'
  | 'assessment'
  | 'open_lesson'
  | 'differentiated';

export type StageKey =
  | 'org'
  | 'motivation'
  | 'research_question'
  | 'research'
  | 'exchange'
  | 'discussion'
  | 'creative'
  | 'assessment'
  | 'reflection'
  | 'homework';

export type MaterialTypeKey =
  | 'worksheet'
  | 'group_task'
  | 'individual_task'
  | 'qa_cards'
  | 'assessment_table'
  | 'images'
  | 'presentation_plan'
  | 'homework_sheet'
  | 'extra_explanations';

export interface LessonPlanMeta {
  schoolName: string;
  teacherName: string;
  academicYear: string;
  grade: string;
  subject: string;
  topic: string;
  lessonDate: string;
  lessonNumber: string;
  durationMinutes: number;
  lessonType: string;
  language: string;
  studentCount: number;
  lessonForm: string;
}

export interface LessonPlanStandards {
  contentStandard: string;
  subStandard: string;
  learningObjective: string;
  learningOutcomes: string;
  keyCompetencies: string;
  interdisciplinary: string;
  skills: string;
  /** Rəsmi təsdiqlənməmiş AI təklifi olduqda true olur və ayrıca xəbərdarlıqla göstərilir */
  isAiSuggested: boolean;
  sourceNote?: string;
}

export interface LessonPlanGoals {
  general: string;
  knowledge: string;
  skills: string;
  practical: string;
  upbringing: string;
}

export interface LessonPlanOutcomes {
  know: string;
  explain: string;
  perform: string;
  demonstrate: string;
}

export interface AssessmentRubricRow {
  criterion: string;
  levels: [string, string, string, string];
}

export interface LessonStageData {
  minutes: number;
  content: string;
  teacher: string;
  student: string;
  personalNotes?: string;
  rubric?: AssessmentRubricRow[];
}

export interface TableColumnDef {
  id: string;
  key: 'stage' | 'content' | 'teacher' | 'student' | 'personalNotes' | string;
  label: string;
  builtIn?: boolean;
}

export interface LessonStageRow {
  id: string;
  key: StageKey | string;
  title: string;
  minutes: number;
  content: string;
  teacher: string;
  student: string;
  /** Müəllimin şəxsi qeydləri — AI avtomatik doldurmur, yalnız müəllim yazır */
  personalNotes: string;
  extraCells?: Record<string, string>;
  rubric?: AssessmentRubricRow[];
}

export interface MethodologyItem {
  id: string;
  name: string;
  subjects: string[]; // ['*'] for all subjects or specific subject names
  lessonTypes: string[];
  description: string;
  purpose: string;
  howToApply: string;
  teacherActivity: string;
  studentActivity: string;
  expectedOutcome: string;
}

export interface LessonDifferentiation {
  support: string;
  core: string;
  advanced: string;
}

export interface SupplementaryMaterial {
  id: string;
  type: MaterialTypeKey;
  title: string;
  content: string;
  includeInPdf: boolean;
}

export interface CustomPlanSection {
  id: string;
  title: string;
  content: string;
}

export interface EnabledPlanSections {
  standards: boolean;
  goals: boolean;
  outcomes: boolean;
  methodologies: boolean;
  resources: boolean;
  timingTable: boolean;
  differentiation: boolean;
  materials: boolean;
  teacherNotes: boolean;
}

export interface LessonPlanTemplateRecord {
  id: string;
  name: string;
  category: TemplateCategoryId;
  scope: TemplateScope;
  teacher_id?: string | null;
  grades: string[]; // ['*'] or ['5-ci sinif', ...]
  subjects: string[]; // ['*'] or ['Riyaziyyat', ...]
  purpose: string;
  description: string;
  durationMinutes: number;
  lessonType: string;
  assessmentFormat?: string;
  defaultMethods: string[];
  defaultMethodologyIds?: string[];
  defaultResources: string[];
  columns: TableColumnDef[];
  stageRows: Array<{
    key: StageKey | string;
    title: string;
    minutes: number;
    hint?: string;
  }>;
  customSections?: CustomPlanSection[];
  created_at?: string;
  updated_at?: string;
}

export interface LessonPlanData {
  meta: LessonPlanMeta;
  selectedTemplateId?: string;
  selectedTemplateName?: string;
  assessmentFormat?: string;
  enabledSections?: EnabledPlanSections;
  standards: LessonPlanStandards;
  concept: string;
  goals: LessonPlanGoals;
  outcomes: LessonPlanOutcomes;
  methods: string[];
  selectedMethodologies?: MethodologyItem[];
  methodsRationale: string;
  resources: string[];
  extraResources: string;
  researchQuestion: string;
  tableColumns?: TableColumnDef[];
  stageRows?: LessonStageRow[];
  /** Köhnə icmallarla uyğunluq üçün saxlanılır */
  stages: Record<StageKey, LessonStageData>;
  hiddenStages: StageKey[];
  differentiation: LessonDifferentiation;
  materials: SupplementaryMaterial[];
  customSections: CustomPlanSection[];
  teacherNotes: string;
  aiMeta?: {
    provider?: string;
    model?: string;
    usedFallback?: boolean;
    generatedAt?: string;
  };
}

export interface LessonPlanRecord {
  id: string;
  teacher_id: string;
  teacher_name: string;
  school_name: string;
  title: string;
  grade: string;
  subject: string;
  topic: string;
  academic_year: string;
  lesson_date: string;
  duration_minutes: number;
  status: LessonPlanStatus;
  is_template: boolean;
  data?: LessonPlanData;
  created_at: string;
  updated_at: string;
  last_opened_at: string;
}
