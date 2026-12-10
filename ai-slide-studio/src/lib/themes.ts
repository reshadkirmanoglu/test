import type { ThemeId } from '../types';

export interface SlideTheme {
  id: ThemeId;
  name: string;
  description: string;
  /** Hex rənglər '#' olmadan da pptx üçün istifadə olunur */
  background: string;
  backgroundAlt: string;
  surface: string;
  title: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  /** Veb şrift ailəsi */
  headingFont: string;
  bodyFont: string;
  /** PowerPoint-də mövcud olan ekvivalent şriftlər */
  pptHeadingFont: string;
  pptBodyFont: string;
  dark: boolean;
}

export const THEMES: Record<ThemeId, SlideTheme> = {
  modern_dark: {
    id: 'modern_dark',
    name: 'Müasir Tünd',
    description: 'Tünd fon, parlaq bənövşəyi və firuzəyi vurğular',
    background: '#0F172A',
    backgroundAlt: '#1E1B4B',
    surface: '#1E293B',
    title: '#F8FAFC',
    text: '#CBD5E1',
    muted: '#94A3B8',
    accent: '#8B5CF6',
    accent2: '#22D3EE',
    headingFont: "'Inter', 'Segoe UI', sans-serif",
    bodyFont: "'Inter', 'Segoe UI', sans-serif",
    pptHeadingFont: 'Segoe UI Semibold',
    pptBodyFont: 'Segoe UI',
    dark: true,
  },
  academic_light: {
    id: 'academic_light',
    name: 'Akademik Açıq',
    description: 'Ağ fon, tünd göy başlıqlar, klassik serif şrift',
    background: '#FFFFFF',
    backgroundAlt: '#F1F5F9',
    surface: '#F8FAFC',
    title: '#1E3A5F',
    text: '#334155',
    muted: '#64748B',
    accent: '#B91C1C',
    accent2: '#1E3A5F',
    headingFont: "'Merriweather', Georgia, serif",
    bodyFont: "'Inter', 'Segoe UI', sans-serif",
    pptHeadingFont: 'Georgia',
    pptBodyFont: 'Calibri',
    dark: false,
  },
  ocean_blue: {
    id: 'ocean_blue',
    name: 'Okean Mavisi',
    description: 'Dərin mavi fon, dəniz yaşılı vurğular',
    background: '#0C4A6E',
    backgroundAlt: '#075985',
    surface: '#0E5A85',
    title: '#FFFFFF',
    text: '#E0F2FE',
    muted: '#7DD3FC',
    accent: '#2DD4BF',
    accent2: '#FBBF24',
    headingFont: "'Inter', 'Segoe UI', sans-serif",
    bodyFont: "'Inter', 'Segoe UI', sans-serif",
    pptHeadingFont: 'Segoe UI Semibold',
    pptBodyFont: 'Segoe UI',
    dark: true,
  },
  warm_minimal: {
    id: 'warm_minimal',
    name: 'İsti Minimal',
    description: 'Krem fon, terrakota vurğular, sakit görünüş',
    background: '#FAF6F0',
    backgroundAlt: '#F3EBDD',
    surface: '#FFFFFF',
    title: '#3F2A1D',
    text: '#5B4636',
    muted: '#A08A76',
    accent: '#C2410C',
    accent2: '#65A30D',
    headingFont: "'Merriweather', Georgia, serif",
    bodyFont: "'Inter', 'Segoe UI', sans-serif",
    pptHeadingFont: 'Georgia',
    pptBodyFont: 'Calibri',
    dark: false,
  },
};

export const THEME_LIST = Object.values(THEMES);

export const GRADE_OPTIONS = [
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
  'Universitet',
];

export const LAYOUT_LABELS: Record<string, string> = {
  title: 'Başlıq slaydı',
  bullet_points: 'Siyahı',
  two_column: 'İki sütun',
  quote_highlight: 'Sitat / vurğu',
  quiz: 'Bilik yoxlaması',
};

export const MODEL_OPTIONS = [
  { id: 'gemini-flash-latest', label: 'Gemini Flash (ən son, tövsiyə olunur)' },
  { id: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite (sürətli, qənaətcil)' },
  { id: 'gemini-pro-latest', label: 'Gemini Pro (daha dərin məzmun)' },
];
