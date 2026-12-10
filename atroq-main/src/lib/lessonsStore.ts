// src/lib/lessonsStore.ts
// Persistent localStorage store for ATROQ Education Lessons Center
// Shares data between Teacher Panel and Student Panel by grade & subject.

export const GRADES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'] as const;
export type GradeLevel = (typeof GRADES)[number];

export const SUBJECTS = [
  'Riyaziyyat',
  'Azərbaycan dili',
  'Fizika',
  'Kimya',
  'Biologiya',
  'Tarix',
  'Coğrafiya',
  'İnformatika',
  'İngilis dili',
  'Ədəbiyyat',
] as const;
export type SubjectName = (typeof SUBJECTS)[number];

export interface TextbookItem {
  id: string;
  title: string;
  grade: string;
  subject: string;
  section?: 'Azərbaycan' | 'Rus';
  author: string;
  pages: number;
  pdfUrl: string;
  topics: string[];
  createdAt: string;
}

export interface LessonPlanItem {
  id: string;
  title: string;
  grade: string;
  subject: string;
  standards: string;
  motivation: string;
  researchQuestion: string;
  lessonFlow: string;
  assessment: string;
  teacherId: string;
  createdAt: string;
}

export interface InteractiveLessonItem {
  id: string;
  title: string;
  grade: string;
  subject: string;
  type: '3D Model' | 'Simulyasiya' | 'Elmi Animasiya' | 'Vizual İzah';
  description: string;
  duration: string;
  interactiveDemoType: 'solar' | 'geometry' | 'atom' | 'wave' | 'cell';
}

export interface TopicMaterialItem {
  id: string;
  title: string;
  grade: string;
  subject: string;
  category: 'Konspekt' | 'Təqdimat' | 'Oxu materialı' | 'İş vərəqi';
  fileType: 'PDF' | 'Word' | 'PowerPoint' | 'Şəkil';
  fileName: string;
  fileDataUrl?: string;
  summary: string;
  teacherName: string;
  createdAt: string;
}

export interface HomeworkSubmission {
  id: string;
  studentId: string;
  studentName: string;
  answerText: string;
  submittedAt: string;
  gradeScore?: number;
  teacherFeedback?: string;
  status: 'submitted' | 'graded';
}

export interface HomeworkAssignment {
  id: string;
  title: string;
  grade: string;
  subject: string;
  description: string;
  dueDate: string;
  teacherId: string;
  teacherName: string;
  createdAt: string;
  submissions: HomeworkSubmission[];
}

export interface LessonsDatabase {
  textbooks: TextbookItem[];
  lessonPlans: LessonPlanItem[];
  interactiveLessons: InteractiveLessonItem[];
  materials: TopicMaterialItem[];
  homeworks: HomeworkAssignment[];
}

const STORAGE_KEY = 'atroq_lessons_center_v1';

const SEED_DATA: LessonsDatabase = {
  textbooks: [
    {
      id: 'tb-1',
      title: 'Riyaziyyat 9 — Dərslik',
      grade: 'IX',
      subject: 'Riyaziyyat',
      author: 'M. Kərimov, İ. Hüseynov',
      pages: 224,
      pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      topics: ['Kvadrat funksiyalar', 'Tənliklər sistemi', 'Üçbucaqların oxşarlığı', 'Triqonometriya əsasları'],
      createdAt: '2026-09-01',
    },
    {
      id: 'tb-2',
      title: 'Fizika 8 — Dərslik',
      grade: 'VIII',
      subject: 'Fizika',
      author: 'M. Murquzov, R. Abdurazaqov',
      pages: 192,
      pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      topics: ['İstilik hadisələri', 'Elektrik cərəyanı', 'Om qanunu', 'Maqnit sahəsi'],
      createdAt: '2026-09-01',
    },
    {
      id: 'tb-3',
      title: 'Azərbaycan dili 10 — Dərslik',
      grade: 'X',
      subject: 'Azərbaycan dili',
      author: 'T. Hacıyev, B. Xəlilov',
      pages: 208,
      pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      topics: ['Üslubiyyat və nitq mədəniyyəti', 'Mürəkkəb cümlənin növləri', 'Durğu işarələri'],
      createdAt: '2026-09-01',
    },
    {
      id: 'tb-4',
      title: 'Biologiya 7 — Dərslik',
      grade: 'VII',
      subject: 'Biologiya',
      author: 'Y. Seyidli, N. Əliyeva',
      pages: 176,
      pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      topics: ['Hüceyrənin quruluşu', 'Fotosintez prosesi', 'Bitki və heyvan toxumaları'],
      createdAt: '2026-09-01',
    },
  ],
  lessonPlans: [
    {
      id: 'lp-1',
      title: 'Kvadrat tənliklər və Viyet teoremi',
      grade: 'IX',
      subject: 'Riyaziyyat',
      standards: '2.1.1, 2.2.2 — Kvadrat tənlikləri həll edir və köklər arasında əlaqəni tətbiq edir.',
      motivation: 'Lövhədə sahəsi 24 sm², perimetri 20 sm olan düzbucaqlının tərəflərini tapmaq məsələsi qoyulur.',
      researchQuestion: 'Kvadrat tənliyin kökləri ilə əmsalları arasında hansı qanunauyğunluq var?',
      lessonFlow: '1. Qruplarla iş (10 dəq)\n2. Viyet teoreminin çıxarılışı (15 dəq)\n3. Praktik tapşırıqlar (15 dəq)',
      assessment: 'Formativ qiymətləndirmə: meyar cədvəli üzrə (düzgün düstur, hesablama dəqiqliyi).',
      teacherId: 'usr-teacher-1',
      createdAt: '2026-12-01',
    },
  ],
  interactiveLessons: [
    {
      id: 'int-1',
      title: 'Günəş Sistemi və Planetlərin Hərəkəti',
      grade: 'VI',
      subject: 'Coğrafiya',
      type: '3D Model',
      description: 'Planetlərin Günəş ətrafında orbitlərini və fırlanma sürətlərini interaktiv izləyin.',
      duration: '12 dəq',
      interactiveDemoType: 'solar',
    },
    {
      id: 'int-2',
      title: 'Atomun Quruluşu və Elektron Təbəqələri',
      grade: 'VIII',
      subject: 'Kimya',
      type: 'Simulyasiya',
      description: 'Proton, neytron və elektronların sayını dəyişərək elementlərin xassələrini müşahidə edin.',
      duration: '15 dəq',
      interactiveDemoType: 'atom',
    },
    {
      id: 'int-3',
      title: 'Sinusoidal Dalğa və Tezlik',
      grade: 'X',
      subject: 'Fizika',
      type: 'Elmi Animasiya',
      description: 'Amplitud və tezliyi tənzimləyərək dalğanın formasını real vaxtda görün.',
      duration: '10 dəq',
      interactiveDemoType: 'wave',
    },
    {
      id: 'int-4',
      title: 'Fəza Fiqurları: Prizma və Piramida',
      grade: 'IX',
      subject: 'Riyaziyyat',
      type: 'Vizual İzah',
      description: 'Üçölçülü həndəsi fiqurların üzlərini, tillərini və həcm düsturlarını araşdırın.',
      duration: '14 dəq',
      interactiveDemoType: 'geometry',
    },
  ],
  materials: [
    {
      id: 'mat-1',
      title: 'Kvadrat tənliklər — Qısa konspekt',
      grade: 'IX',
      subject: 'Riyaziyyat',
      category: 'Konspekt',
      fileType: 'PDF',
      fileName: 'kvadrat-tenlikler-konspekt.pdf',
      summary: 'Diskriminant, köklər düsturu və Viyet teoremi üzrə əsas qaydalar və nümunə həllər.',
      teacherName: 'Nərmin Məmmədova',
      createdAt: '2026-12-03',
    },
    {
      id: 'mat-2',
      title: 'Elektrik dövrələri təqdimatı',
      grade: 'VIII',
      subject: 'Fizika',
      category: 'Təqdimat',
      fileType: 'PowerPoint',
      fileName: 'elektrik-dovreleri.pptx',
      summary: 'Ardıcıl və paralel birləşmələrin sxemləri, Om qanunu üzrə məsələlər.',
      teacherName: 'Nərmin Məmmədova',
      createdAt: '2026-12-05',
    },
  ],
  homeworks: [
    {
      id: 'hw-1',
      title: 'Viyet teoremi üzrə 5 məsələ',
      grade: 'IX',
      subject: 'Riyaziyyat',
      description: 'Dərslikdəki səhifə 64-də yerləşən 1-5 nömrəli tapşırıqları həll edib cavabları yazın.',
      dueDate: '2026-12-15',
      teacherId: 'usr-teacher-1',
      teacherName: 'Nərmin Məmmədova',
      createdAt: '2026-12-06',
      submissions: [
        {
          id: 'sub-1',
          studentId: 'usr-student-1',
          studentName: 'Aysel Həsənova',
          answerText: '1) x1=2, x2=3; 2) x1=-1, x2=5; 3) x1=4, x2=4',
          submittedAt: '2026-12-07',
          status: 'submitted',
        },
      ],
    },
  ],
};

export function loadLessonsDb(): LessonsDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATA));
      return SEED_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<LessonsDatabase>;
    return {
      textbooks: parsed.textbooks ?? SEED_DATA.textbooks,
      lessonPlans: parsed.lessonPlans ?? SEED_DATA.lessonPlans,
      interactiveLessons: parsed.interactiveLessons ?? SEED_DATA.interactiveLessons,
      materials: parsed.materials ?? SEED_DATA.materials,
      homeworks: parsed.homeworks ?? SEED_DATA.homeworks,
    };
  } catch {
    return SEED_DATA;
  }
}

export function saveLessonsDb(db: LessonsDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}
