// Əsas məlumat tipləri

export type LayoutType = 'title' | 'bullet_points' | 'two_column' | 'quote_highlight' | 'quiz';

export type ThemeId = 'modern_dark' | 'academic_light' | 'ocean_blue' | 'warm_minimal';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface Slide {
  id: string;
  slideNumber: number;
  layoutType: LayoutType;
  title: string;
  subtitle?: string;
  content: string[];
  speakerNotes: string;
  imageKeyword: string;
  quiz?: QuizQuestion[];
}

export interface Presentation {
  id: string;
  topic: string;
  grade: string;
  themeId: ThemeId;
  slides: Slide[];
  createdAt: string;
  updatedAt: string;
  source: 'ai' | 'demo';
}

export interface GenerateRequest {
  topic: string;
  grade: string;
  slideCount: number;
  themeId: ThemeId;
}

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  unsplashAccessKey: string;
}
