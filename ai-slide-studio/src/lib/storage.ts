import type { AppSettings, Presentation } from '../types';

const SETTINGS_KEY = 'ai-slide-studio:settings';
const PRESENTATION_KEY = 'ai-slide-studio:presentation';

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-flash-latest',
  unsplashAccessKey: '',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export function loadPresentation(): Presentation | null {
  try {
    const raw = localStorage.getItem(PRESENTATION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Presentation;
    return Array.isArray(p?.slides) && p.slides.length ? p : null;
  } catch {
    return null;
  }
}

export function savePresentation(p: Presentation | null) {
  try {
    if (p) localStorage.setItem(PRESENTATION_KEY, JSON.stringify(p));
    else localStorage.removeItem(PRESENTATION_KEY);
  } catch {
    /* yaddaş dolu ola bilər — səssiz keç */
  }
}

export function uid(prefix = 's') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}
