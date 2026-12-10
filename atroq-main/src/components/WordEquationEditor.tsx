// src/components/WordEquationEditor.tsx
// EDUNEX - Microsoft Word Equation Tipli Vahid Vizual Riyazi Redaktor
// MathLive əsaslı: Heç bir LaTeX kodu tələb etmir, tam vizual WYSIWYG düstur qurucusu.

import React, { useState, useRef, useEffect, useCallback } from 'react';
import 'mathlive';
import type { MathfieldElement } from 'mathlive';
import {
  ArrowRight,
  Trash2,
  Check,
  Calculator,
  Undo2,
  Redo2,
  Delete,
  X,
  Sparkles,
  BookOpen,
  Award,
  Copy,
  FileText
} from 'lucide-react';
import { normalizeMathExpression } from '../lib/mathAnswerEvaluator';
import { MathRenderer } from './MathRenderer';

/**
 * Düzgün kəsr çeviricisi:
 * "4/3" -> \frac{4}{3}
 * "a/b" -> \frac{a}{b}
 * "(x+1)/(x-1)" -> \frac{x+1}{x-1}
 * Surət və məxrəci düzgün mövqedə yerləşdirir, kəsr xəttini mərkəzə qoyur.
 */
export function convertSlashToFraction(val: string): string {
  if (!val) return '';
  let str = val;

  // Single-digit/letter frac fixups from raw MathLive output: \frac43 -> \frac{4}{3}
  str = str.replace(/\\frac(\d)(\d)/g, '\\frac{$1}{$2}');
  str = str.replace(/\\frac([a-zA-Z])([a-zA-Z])/g, '\\frac{$1}{$2}');
  str = str.replace(/\\frac\{([^}]+)\}(\d)/g, '\\frac{$1}{$2}');
  str = str.replace(/\\frac(\d)\{([^}]+)\}/g, '\\frac{$1}{$2}');

  // Convert (A)/(B) -> \frac{A}{B}
  str = str.replace(/\(\s*([^\(\)]+)\s*\)\s*\/\s*\(\s*([^\(\)]+)\s*\)/g, '\\frac{$1}{$2}');
  
  // Convert (A)/B -> \frac{A}{B}
  str = str.replace(/\(\s*([^\(\)]+)\s*\)\s*\/\s*([a-zA-Z0-9]+)/g, '\\frac{$1}{$2}');
  
  // Convert A/(B) -> \frac{A}{B}
  str = str.replace(/([a-zA-Z0-9]+)\s*\/\s*\(\s*([^\(\)]+)\s*\)/g, '\\frac{$1}{$2}');

  // Convert standalone X/Y -> \frac{X}{Y} (məsələn: 4/3, 12/35, x/y)
  str = str.replace(/(^|[^a-zA-Z0-9\\_])([a-zA-Z0-9]+)\s*\/\s*([a-zA-Z0-9]+)(?![a-zA-Z0-9])/g, '$1\\frac{$2}{$3}');

  return str;
}

// Unicode Superscript & Subscript converters for clean inline text export
const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  'a': 'ᵃ', 'b': 'ᵇ', 'c': 'ᶜ', 'd': 'ᵈ', 'e': 'ᵉ', 'f': 'ᶠ', 'g': 'ᵍ', 'h': 'ʰ',
  'i': 'ⁱ', 'j': 'ʲ', 'k': 'ᵏ', 'l': 'ˡ', 'm': 'ᵐ', 'n': 'ⁿ', 'o': 'ᵒ', 'p': 'ᵖ',
  'r': 'ʳ', 's': 'ˢ', 't': 'ᵗ', 'u': 'ᵘ', 'v': 'ᵛ', 'w': 'ʷ', 'x': 'ˣ', 'y': 'ʸ', 'z': 'ᶻ'
};

const ALL_SUPERSCRIPTS = new Set([
  '⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹',
  '⁺', '⁻', '⁼', '⁽', '⁾', 'ⁿ', 'ⁱ', 'ˣ', 'ʸ', 'ᶻ',
  'ᵃ', 'ᵇ', 'ᶜ', 'ᵈ', 'ᵉ', 'ᶠ', 'ᵍ', 'ʰ', 'ʲ', 'ᵏ', 'ˡ', 'ᵐ', 'ᵒ', 'ᵖ', 'ʳ', 'ˢ', 'ᵗ', 'ᵘ', 'ᵛ', 'ʷ'
]);

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  'a': 'ₐ', 'e': 'ₑ', 'o': 'ₒ', 'x': 'ₓ', 'n': 'ₙ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'p': 'ₚ', 's': 'ₛ', 't': 'ₜ'
};

const ALL_SUBSCRIPTS = new Set([
  '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉',
  '₊', '₋', '₌', '₍', '₎', 'ₐ', 'ₑ', 'ₒ', 'ₓ', 'ₙ', 'ᵢ', 'ⱼ', 'ₖ', 'ₗ', 'ₘ', 'ₚ', 'ₛ', 'ₜ'
]);

export function toSuperscript(str: string): string {
  if (!str) return '';
  const cleaned = str.replace(/[()^]/g, '').trim();
  if (!cleaned) return '';
  if (cleaned.split('').every(c => ALL_SUPERSCRIPTS.has(c))) return cleaned;
  return cleaned.split('').map(c => (ALL_SUPERSCRIPTS.has(c) ? c : SUPERSCRIPT_MAP[c] || c)).join('');
}

export function toSubscript(str: string): string {
  if (!str) return '';
  const cleaned = str.replace(/[()_]/g, '').trim();
  if (!cleaned) return '';
  if (cleaned.split('').every(c => ALL_SUBSCRIPTS.has(c))) return cleaned;
  return cleaned.split('').map(c => (ALL_SUBSCRIPTS.has(c) ? c : SUBSCRIPT_MAP[c] || c)).join('');
}

/**
 * LaTeX və ya MathLive çıxışını oxunaqlı, təbii dərslik tənliyinə çevirir:
 * \frac{4}{64}x^2 + 5y = 32 -> 4/64 x² + 5y = 32
 */
export function formatCleanEquation(formula: string): string {
  if (!formula) return '';
  let str = formula;

  // 1. MathLive və ya xam kəsrləri normallaşdırmaq: \frac{7}{7}, \frac 7 7, \frac77, frac77 -> 7/7
  str = str.replace(/\\?frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '($1)/($2)');
  str = str.replace(/\\?frac\s+([a-zA-Z0-9]+)\s+([a-zA-Z0-9]+)/g, '($1)/($2)');
  str = str.replace(/\\?frac(\d)(\d)/g, '$1/$2');
  str = str.replace(/\\?frac([a-zA-Z])([a-zA-Z])/g, '$1/$2');
  str = str.replace(/\bfrac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '($1)/($2)');
  str = str.replace(/\bfrac\s+(\S+)\s+(\S+)/g, '($1)/($2)');
  str = str.replace(/\bfrac(\d)(\d)\b/g, '$1/$2');
  str = str.replace(/\(([a-zA-Z0-9]+)\)\/\(([a-zA-Z0-9]+)\)/g, '$1/$2');

  // MathLive / LaTeX kodlarını sadələşdirmək
  str = str.replace(/\\left|\\right/g, '');
  str = str.replace(/\\(?:times|cdot)/g, ' · ');
  str = str.replace(/\\div/g, ' ÷ ');
  str = str.replace(/\\pm/g, ' ± ');
  str = str.replace(/\\ne/g, ' ≠ ');
  str = str.replace(/\\approx/g, ' ≈ ');
  str = str.replace(/\\le/g, ' ≤ ');
  str = str.replace(/\\ge/g, ' ≥ ');
  str = str.replace(/\\infty/g, '∞');
  str = str.replace(/\\pi/g, 'π');
  str = str.replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β').replace(/\\gamma/g, 'γ').replace(/\\theta/g, 'θ');

  // Köklər
  str = str.replace(/\\sqrt\[3\]\{([^}]*)\}/g, '∛($1)');
  str = str.replace(/\\sqrt\[4\]\{([^}]*)\}/g, '∜($1)');
  str = str.replace(/\\sqrt\[([^\]]+)\]\{([^}]*)\}/g, '$1√($2)');
  str = str.replace(/\\sqrt\{([^}]*)\}/g, '√($1)');

  // Triqonometriya və loqarifm
  str = str.replace(/\\(sin|cos|tan|tg|cot|ctg|arcsin|arccos|arctan|log|ln|lg)/g, '$1');

  // Dərəcə
  str = str.replace(/\^\{\\circ\}/g, '°');

  // Qüvvətlər: x^{2} -> x², x^(2) -> x², x^2 -> x²
  str = str.replace(/([a-zA-Z0-9\)])\s*\^\s*\{([^{}]+)\}/g, (_, b, e) => `${b}${toSuperscript(e)}`);
  str = str.replace(/([a-zA-Z0-9\)])\s*\^\s*\(([^\(\)]+)\)/g, (_, b, e) => `${b}${toSuperscript(e)}`);
  str = str.replace(/([a-zA-Z0-9\)])\s*\^\s*([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻]+|[0-9]+|[a-zA-Z])/g, (_, b, e) => `${b}${toSuperscript(e)}`);
  str = str.replace(/\^\s*\{([^{}]+)\}/g, (_, e) => toSuperscript(e));
  str = str.replace(/\^\s*\(([^\(\)]+)\)/g, (_, e) => toSuperscript(e));
  str = str.replace(/\^\s*([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻]+|[0-9]+|[a-zA-Z])/g, (_, e) => toSuperscript(e));

  // İndekslər: x_{1} -> x₁, x_1 -> x₁
  str = str.replace(/([a-zA-Z])\s*_\s*\{([^{}]+)\}/g, (_, b, s) => `${b}${toSubscript(s)}`);
  str = str.replace(/([a-zA-Z])\s*_\s*\(([^\(\)]+)\)/g, (_, b, s) => `${b}${toSubscript(s)}`);
  str = str.replace(/([a-zA-Z])\s*_\s*([₀₁₂₃₄₅₆₇₈₉\ₙ\ₘ\ᵢ\ⱼ\ₖ\ₐ\ₓ]+|[0-9]+|[a-zA-Z])/g, (_, b, s) => `${b}${toSubscript(s)}`);

  // Kəsr əmsalı ilə dəyişən və ya kök arasına təmiz məsafə
  str = str.replace(/(\d+\/\d+)([a-zA-Z\(√∛∜])/g, '$1 $2');
  str = str.replace(/(\))([a-zA-Z\(√∛∜])/g, '$1 $2');

  // Bərabərlik və müqayisə işarələri ətrafında standart tənlik boşluğu:
  str = str.replace(/\s*(=|≠|≈|≤|≥|<|>)\s*/g, ' $1 ');

  // İkili hesab əməlləri ətrafında səliqəli tənlik boşluğu (+, -, ±, ·, ×, ÷)
  str = str.replace(/([a-zA-Z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻₀₁₂₃₄₅₆₇₈₉\)])\s*([+±·×÷])\s*([a-zA-Z0-9\(√∛∜])/g, '$1 $2 $3');
  str = str.replace(/([a-zA-Z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻₀₁₂₃₄₅₆₇₈₉\)])\s*(-)\s*([a-zA-Z0-9\(√∛∜])/g, '$1 - $3');

  // Artıq dollar və boşluqları təmizləmək
  str = str.replace(/\$/g, '');
  str = str.replace(/\\/g, '');
  str = str.replace(/\s{2,}/g, ' ').trim();

  return str;
}

export interface WordQuestionItem {
  id: number;
  text: string;
  hint: string;
  expectedNormalized: string;
  savedLatex?: string;
}

const DEFAULT_LAB_QUESTIONS: WordQuestionItem[] = [
  {
    id: 1,
    text: "Kvadrat tənliyin ümumi şəklini yazın:",
    hint: "Nümunə: ax² + bx + c = 0",
    expectedNormalized: "ax2+bx+c=0"
  },
  {
    id: 2,
    text: "Pifaqor teoreminin düsturunu yazın:",
    hint: "Nümunə: a² + b² = c²",
    expectedNormalized: "a2+b2=c2"
  },
  {
    id: 3,
    text: "Əsas triqonometrik eyniliyi yazın:",
    hint: "Nümunə: sin²α + cos²α = 1",
    expectedNormalized: "sin2α+cos2α=1"
  },
  {
    id: 4,
    text: "Radiusu R olan dairənin sahə düsturunu yazın:",
    hint: "Nümunə: S = πR²",
    expectedNormalized: "s=πr2"
  },
  {
    id: 5,
    text: "Kvadrat tənliyin köklərinin tapılması düsturu (x = ...):",
    hint: "Nümunə: x = (-b ± √(b² - 4ac)) / (2a)",
    expectedNormalized: "x=(-b+-sqrt(b2-4ac))/(2a)"
  }
];

export interface WordEquationEditorProps {
  initialValue?: string;
  onSave?: (latex: string, readableText: string) => void;
  onClose?: () => void;
  submitButtonText?: string;
  title?: string;
  showTestMode?: boolean;
  className?: string;
}

export const WordEquationEditor: React.FC<WordEquationEditorProps> = ({
  initialValue = '',
  onSave,
  onClose,
  submitButtonText,
  title = 'Word Equation – Vizual Riyazi Redaktor',
  showTestMode = false,
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mathfieldRef = useRef<MathfieldElement | null>(null);

  // Active category tab in Ribbon
  const [activeCategory, setActiveCategory] = useState<string>('operations');
  const [liveLatex, setLiveLatex] = useState<string>('');
  const [liveReadable, setLiveReadable] = useState<string>('');
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  // Sınaq rejimi
  const [questions, setQuestions] = useState<WordQuestionItem[]>(DEFAULT_LAB_QUESTIONS);
  const [currentQId, setCurrentQId] = useState<number>(1);
  const [gradeResult, setGradeResult] = useState<string | null>(null);
  const [checkedResults, setCheckedResults] = useState<Record<number, boolean>>({});

  // Initialize MathLive custom element
  useEffect(() => {
    if (!containerRef.current) return;

    // Create MathField web component
    const mf = document.createElement('math-field') as MathfieldElement;
    mf.className = 'edunex-word-mathfield';
    mf.mathVirtualKeyboardPolicy = 'manual'; // Bizim zəngin Word ribbon menyumuz var
    (mf as any).defaultMode = 'math';
    mf.smartMode = false; // Mətni və ya kəsrləri səhv çevirməsin
    mf.smartFence = true;
    mf.smartSuperscript = true;

    // Word Equation visual styling (theme-aware via .edunex-word-mathfield CSS)
    mf.style.width = '100%';
    mf.style.minHeight = '96px';
    mf.style.padding = '12px 16px';
    mf.style.fontSize = '24px';
    mf.style.borderRadius = '12px';
    mf.style.display = 'flex';
    mf.style.alignItems = 'center';
    mf.style.outline = 'none';
    mf.style.userSelect = 'text';
    (mf.style as any).webkitUserSelect = 'text';
    mf.style.cursor = 'text';
    mf.style.pointerEvents = 'auto';
    mf.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        mf.executeCommand('moveAfterParent');
      }
    });
    mf.style.cursor = 'text';

    // MathLive daxili menyunu (Insert Matrix, Font Style və s.) söndürürük ki, ekranı tutmasın
    try {
      (mf as any).menuItems = [];
      mf.setAttribute('menu-items', '[]');
      if (typeof (mf as any).setOptions === 'function') {
        (mf as any).setOptions({ menuItems: [] });
      }
    } catch (_) {}
    mf.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }, true);

    if (initialValue) {
      const formattedInit = convertSlashToFraction(initialValue);
      mf.setValue(formattedInit);
      setLiveLatex(formattedInit);
      setLiveReadable(formatCleanEquation(formattedInit));
    }

    const handleInput = () => {
      const val = mf.getValue();
      setLiveLatex(val);
      setLiveReadable(formatCleanEquation(val));
    };

    mf.addEventListener('input', handleInput);
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(mf);
    mathfieldRef.current = mf;

    // Auto-focus
    setTimeout(() => {
      mf.focus();
    }, 100);

    return () => {
      mf.removeEventListener('input', handleInput);
      mf.remove();
      mathfieldRef.current = null;
    };
  }, []);

  // Insert command into MathLive
  const insertSnippet = useCallback((snippet: string) => {
    const mf = mathfieldRef.current;
    if (!mf) return;
    mf.focus();
    mf.executeCommand(['insert', snippet]);
  }, []);

  // Kəsr düyməsinə basıldıqda (4/3 yazılıbsa \frac{4}{3}-ə çevirir, yoxdursa yeni kəsr xanası açır)
  const handleInsertFraction = useCallback(() => {
    const mf = mathfieldRef.current;
    if (!mf) return;
    mf.focus();
    const currentVal = mf.getValue();
    if (currentVal && (currentVal.includes('/') || /\\frac\d\d/.test(currentVal))) {
      const converted = convertSlashToFraction(currentVal);
      if (converted !== currentVal) {
        mf.setValue(converted);
        setLiveLatex(converted);
        setLiveReadable(formatCleanEquation(converted));
        return;
      }
    }
    mf.executeCommand(['insert', '\\frac{#?}{#?}']);
  }, []);

  const handleUndo = useCallback(() => {
    mathfieldRef.current?.executeCommand('undo');
  }, []);

  const handleRedo = useCallback(() => {
    mathfieldRef.current?.executeCommand('redo');
  }, []);

  const handleBackspace = useCallback(() => {
    mathfieldRef.current?.executeCommand('deleteBackward');
  }, []);

  const handleExitBox = useCallback(() => {
    const mf = mathfieldRef.current;
    if (!mf) return;
    mf.focus();
    // Növbəti xanaya keç
    mf.executeCommand('moveToNextPlaceholder');
  }, []);

  const handleClear = useCallback(() => {
    const mf = mathfieldRef.current;
    if (!mf) return;
    mf.setValue('');
    setLiveLatex('');
    setLiveReadable('');
    mf.focus();
  }, []);

  // Çölə Çıx düyməsi: Redaktoru bağlayır, yazılan düsturu sual redaktoruna tam qoruyaraq ötürür
  const handleExitEditor = useCallback(() => {
    const mf = mathfieldRef.current;
    let val = (mf ? mf.getValue() : liveLatex) || '';
    val = convertSlashToFraction(val);
    const cleanText = formatCleanEquation(val);

    if (val && val.trim() && onSave) {
      onSave(val, cleanText);
    }
    if (onClose) {
      onClose();
    }
  }, [liveLatex, onSave, onClose]);

  const handleSave = () => {
    const mf = mathfieldRef.current;
    let val = (mf ? mf.getValue() : liveLatex) || '';
    val = convertSlashToFraction(val);
    const cleanText = formatCleanEquation(val);

    if (onSave) {
      onSave(val, cleanText);
    }

    if (showTestMode) {
      setQuestions(prev => prev.map(q => q.id === currentQId ? { ...q, savedLatex: val } : q));
      if (currentQId < questions.length) {
        selectQuestion(currentQId + 1);
      }
    }
  };

  const handleCopyLatex = async () => {
    const mf = mathfieldRef.current;
    let val = (mf ? mf.getValue() : liveLatex) || '';
    val = convertSlashToFraction(val);
    const latexStr = val.startsWith('$') ? val : `$${val}$`;
    try {
      await navigator.clipboard.writeText(latexStr);
      setCopiedNotification('LaTeX ($...$) kopyalandı!');
      setTimeout(() => setCopiedNotification(null), 2500);
    } catch (_) {}
  };

  const handleCopyCleanText = async () => {
    const mf = mathfieldRef.current;
    let val = (mf ? mf.getValue() : liveLatex) || '';
    val = convertSlashToFraction(val);
    const clean = formatCleanEquation(val);
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedNotification('Mətn forması kopyalandı!');
      setTimeout(() => setCopiedNotification(null), 2500);
    } catch (_) {}
  };

  const handleExportWord = async () => {
    const mf = mathfieldRef.current;
    let val = (mf ? mf.getValue() : liveLatex) || '';
    val = convertSlashToFraction(val);
    let mathml = '';
    try {
      if (mf && typeof (mf as any).getValue === 'function') {
        mathml = (mf as any).getValue('math-ml') || '';
      }
    } catch (_) {}

    const payload = mathml || formatCleanEquation(val);
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedNotification('Word uyğun format kopyalandı!');
      setTimeout(() => setCopiedNotification(null), 2500);
    } catch (_) {}
  };

  const selectQuestion = (qId: number) => {
    setCurrentQId(qId);
    const q = questions.find(item => item.id === qId);
    const mf = mathfieldRef.current;
    if (mf) {
      mf.setValue(q?.savedLatex || '');
      setLiveLatex(q?.savedLatex || '');
      setLiveReadable(formatCleanEquation(q?.savedLatex || ''));
      mf.focus();
    }
  };

  const gradeTest = () => {
    let correct = 0;
    const res: Record<number, boolean> = {};

    questions.forEach(q => {
      const studentNorm = normalizeMathExpression(q.savedLatex ? formatCleanEquation(q.savedLatex) : '');
      const expectedNorm = normalizeMathExpression(q.expectedNormalized);
      const isOk = !!(studentNorm && studentNorm === expectedNorm);
      res[q.id] = isOk;
      if (isOk) correct++;
    });

    setCheckedResults(res);
    setGradeResult(`Nəticə: ${questions.length} sualdan ${correct} doğru cavab!`);
  };

  // 11 Əsas Kateqoriya Menyusu (User tələblərinə 100% uyğun)
  const categories = [
    { id: 'operations', label: '1. Əsas Əməllər', icon: '±=' },
    { id: 'fractions', label: '2. Kəsrlər', icon: '½' },
    { id: 'roots', label: '3. Köklər', icon: '√□' },
    { id: 'powers', label: '4. Qüvvət & İndeks', icon: 'xⁿ' },
    { id: 'logs', label: '5. Loqarifmlər', icon: 'log' },
    { id: 'brackets', label: '6. Mötərizə & Modul', icon: '|□|' },
    { id: 'trig', label: '7. Triqonometriya', icon: 'sin' },
    { id: 'calculus', label: '8. Cəm & İnteqral', icon: '∫∑' },
    { id: 'geometry', label: '9. Həndəsə & Vektor', icon: '∠△' },
    { id: 'matrices', label: '10. Matrislər & Sistem', icon: '[::]' },
    { id: 'greek', label: '11. Yunan Hərfləri', icon: 'αβπ' },
  ];

  return (
    <div className={`word-equation-editor-root flex flex-col gap-4 ${className}`}>
      {/* 1. ÜST BAŞLIQ VƏ ƏMƏLİYYAT DÜYMƏLƏRİ */}
      <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl p-5 shadow-xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#155EEF] dark:text-blue-400 flex items-center justify-center shrink-0">
                <Calculator className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white m-0">
                    {title}
                  </h2>
                  {showTestMode && (
                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-md text-xs font-medium">
                      Sual #{currentQId}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Düsturu klaviaturadan yazın və ya aşağıdakı bölmələrdən seçin
                </p>
              </div>
            </div>

            {/* Sağ yuxarı künc: Bağla ikonu */}
            <button
              type="button"
              onClick={handleExitEditor}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Pəncərəni bağla (Yazılanlar qorunur)"
              aria-label="Bağla"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Undo / Redo */}
              <button
                type="button"
                onClick={handleUndo}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Geri al"
              >
                <Undo2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Geri</span>
              </button>

              <button
                type="button"
                onClick={handleRedo}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="İrəli al"
              >
                <Redo2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">İrəli</span>
              </button>

              <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:inline-block" />

              {/* Növbəti xana (Tab keycap) */}
              <button
                type="button"
                onClick={handleExitBox}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Növbəti xanaya keç"
              >
                <span>Növbəti xana</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400">Tab</kbd>
              </button>

              {/* Kənara Çıx (Arrow keycap) */}
              <button
                type="button"
                onClick={() => {
                  const mf = mathfieldRef.current;
                  if (mf) {
                    mf.executeCommand('moveAfterParent');
                    mf.focus();
                  }
                }}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Kökaltından, kəsrdən və ya qüvvətdən çıx"
              >
                <span>Kənara çıx</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400">→</kbd>
              </button>

              <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:inline-block" />

              {/* Sil (Backspace) */}
              <button
                type="button"
                onClick={handleBackspace}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Son simvolu sil"
              >
                <Delete className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Sil</span>
              </button>

              {/* Təmizlə */}
              <button
                type="button"
                onClick={handleClear}
                className="h-8 px-2.5 bg-white hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Bütün düsturu təmizlə"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Təmizlə</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap ml-auto">
              {/* Copy LaTeX */}
              <button
                type="button"
                onClick={handleCopyLatex}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="LaTeX formatında kopyala"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Kopyala</span>
              </button>

              {/* Export Word (MathML) */}
              <button
                type="button"
                onClick={handleExportWord}
                className="h-8 px-2.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-slate-700"
                title="Word formatında (MathML) kopyala"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Word</span>
              </button>

              {/* Təsdiq / Əlavə Et düyməsi — Tək Əsas CTA */}
              <button
                type="button"
                onClick={handleSave}
                className="h-8 px-3.5 bg-[#155EEF] hover:bg-[#1249C4] text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{submitButtonText || (showTestMode ? 'Cavabı yoxla' : 'Əlavə et')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bildiriş pəncərəsi (Kopyalandı və s.) */}
        {copiedNotification && (
          <div className="mb-3 px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{copiedNotification}</span>
          </div>
        )}

        {/* 2. DÜSTUR YAZILAN ƏSAS WORD EQUATION EKRANI */}
        <div className="mb-3">
          <div
            ref={containerRef}
            className="w-full transition-colors"
            title="Düsturu yazın və ya aşağıdakı alətlər ilə qurun"
          />
        </div>

        {/* Canlı Tənlik Ön-baxışı */}
        {liveLatex && (
          <div className="flex items-center gap-3 px-3.5 py-2.5 mb-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-300">
            <span className="text-slate-500 dark:text-slate-400 font-medium shrink-0">Canlı görünüş:</span>
            <div className="text-base text-slate-900 dark:text-white font-medium flex-1 overflow-x-auto">
              <MathRenderer content={`$${liveLatex}$`} />
            </div>
            {liveReadable && (
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 hidden sm:inline truncate max-w-xs">
                {liveReadable}
              </span>
            )}
          </div>
        )}

        {/* 3. 11 KATEQORİYA ÜZRƏ WORD RİBBON TABLARI (Kəsilmədən bükülür) */}
        <div className="flex flex-wrap gap-1.5 mb-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 border ${
                activeCategory === cat.id
                  ? 'bg-[#155EEF] text-white border-[#155EEF]'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
              }`}
            >
              <span className="text-[11px] opacity-80">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* 4. SEÇİLMİŞ KATEQORİYAYA UYĞUN ALƏTLƏR PANELİ */}
        <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800 max-h-[320px] overflow-y-auto scrollbar-thin">
          {/* TAB 1: ƏSAS ƏMƏLLƏR & RƏQƏMLƏR */}
          {activeCategory === 'operations' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Rəqəmlər:</span>
                {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', ','].map(n => (
                  <button key={n} type="button" onClick={() => insertSnippet(n)} className="we-btn">
                    {n}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Hesab və Bərabərlik:</span>
                <button type="button" onClick={() => insertSnippet(' + ')} className="we-btn">+</button>
                <button type="button" onClick={() => insertSnippet(' - ')} className="we-btn">−</button>
                <button type="button" onClick={() => insertSnippet(' \\cdot ')} className="we-btn">·</button>
                <button type="button" onClick={() => insertSnippet(' \\times ')} className="we-btn">×</button>
                <button type="button" onClick={() => insertSnippet(' \\div ')} className="we-btn">÷</button>
                <button type="button" onClick={() => insertSnippet(' = ')} className="we-btn">=</button>
                <button type="button" onClick={() => insertSnippet(' \\pm ')} className="we-btn">±</button>
                <button type="button" onClick={() => insertSnippet(' \\ne ')} className="we-btn">≠</button>
                <button type="button" onClick={() => insertSnippet(' \\approx ')} className="we-btn">≈</button>
                <button type="button" onClick={() => insertSnippet(' \\le ')} className="we-btn">≤</button>
                <button type="button" onClick={() => insertSnippet(' \\ge ')} className="we-btn">≥</button>
                <button type="button" onClick={() => insertSnippet(' < ')} className="we-btn">&lt;</button>
                <button type="button" onClick={() => insertSnippet(' > ')} className="we-btn">&gt;</button>
                <button type="button" onClick={() => insertSnippet('\\infty')} className="we-btn">∞</button>
                <button type="button" onClick={() => insertSnippet('%')} className="we-btn">%</button>
              </div>
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Dəyişənlər:</span>
                {['x', 'y', 'z', 'a', 'b', 'c', 'k', 'm', 'n', 't', 'p', 'q', 'R', 'r', 'S', 'P', 'V'].map(v => (
                  <button key={v} type="button" onClick={() => insertSnippet(v)} className="we-btn italic font-serif">
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: KƏSRLƏR */}
          {activeCategory === 'fractions' && (
            <div className="flex flex-wrap gap-2 items-center">
              {/* Sadə Kəsr */}
              <button
                type="button"
                onClick={handleInsertFraction}
                className="we-tool-card"
                title="Şaquli adi kəsr (Yazılmış 4/3 və ya a/b-ni avtomatik düzgün kəsrə çevirir)"
              >
                <div className="flex flex-col items-center leading-tight">
                  <span className="border-b border-current px-2">□</span>
                  <span className="px-2">□</span>
                </div>
                <span className="text-[11px] font-bold">Sadə Kəsr</span>
              </button>

              {/* Qarışıq Kəsr */}
              <button
                type="button"
                onClick={() => insertSnippet('#? \\frac{#?}{#?}')}
                className="we-tool-card"
                title="Qarışıq kəsr (Tam hissə və kəsr hissəsi, məs: 2¾)"
              >
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold">c</span>
                  <div className="flex flex-col items-center leading-tight">
                    <span className="border-b border-current px-1 text-xs">a</span>
                    <span className="px-1 text-xs">b</span>
                  </div>
                </div>
                <span className="text-[11px] font-bold">Qarışıq Kəsr</span>
              </button>

              {/* Mürəkkəb Qatlı Kəsr (Surətdə Kəsr) */}
              <button
                type="button"
                onClick={() => insertSnippet('\\frac{\\frac{#?}{#?}}{#?}')}
                className="we-tool-card"
                title="Mürəkkəb kəsr (Surətdə kəsr)"
              >
                <span className="text-xs font-bold font-serif">(a/b) / c</span>
                <span className="text-[11px] font-bold">Qatlı (Surət)</span>
              </button>

              {/* Mürəkkəb Qatlı Kəsr (Məxrəcdə Kəsr) */}
              <button
                type="button"
                onClick={() => insertSnippet('\\frac{#?}{\\frac{#?}{#?}}')}
                className="we-tool-card"
                title="Mürəkkəb kəsr (Məxrəcdə kəsr)"
              >
                <span className="text-xs font-bold font-serif">a / (b/c)</span>
                <span className="text-[11px] font-bold">Qatlı (Məxrəc)</span>
              </button>

              {/* İkiqat Mürəkkəb Kəsr */}
              <button
                type="button"
                onClick={() => insertSnippet('\\frac{\\frac{#?}{#?}}{\\frac{#?}{#?}}')}
                className="we-tool-card"
                title="İkiqat mürəkkəb kəsr"
              >
                <span className="text-xs font-bold font-serif">(a/b)/(c/d)</span>
                <span className="text-[11px] font-bold">İkiqat Kəsr</span>
              </button>

              {/* Yarım, Üçdə bir, Dörddə bir, Dörddə üç */}
              <button
                type="button"
                onClick={() => insertSnippet('\\frac{1}{2}')}
                className="we-tool-card"
                title="Yarım (1/2)"
              >
                <span className="text-base font-bold">½</span>
                <span className="text-[11px]">Yarım (1/2)</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\frac{1}{3}')}
                className="we-tool-card"
                title="Üçdə bir (1/3)"
              >
                <span className="text-base font-bold">⅓</span>
                <span className="text-[11px]">Üçdə Bir</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\frac{1}{4}')}
                className="we-tool-card"
                title="Dörddə bir (1/4)"
              >
                <span className="text-base font-bold">¼</span>
                <span className="text-[11px]">Dörddə Bir</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\frac{3}{4}')}
                className="we-tool-card"
                title="Dörddə üç (3/4)"
              >
                <span className="text-base font-bold">¾</span>
                <span className="text-[11px]">Dörddə Üç</span>
              </button>
            </div>
          )}

          {/* TAB 3: KÖKLƏR */}
          {activeCategory === 'roots' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={() => insertSnippet('\\sqrt{#?}')}
                className="we-tool-card"
                title="Kvadrat Kök"
              >
                <span className="text-lg font-bold">√□</span>
                <span className="text-[11px]">Kvadrat Kök</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\sqrt[3]{#?}')}
                className="we-tool-card"
                title="Kub Kök"
              >
                <span className="text-lg font-bold">∛□</span>
                <span className="text-[11px]">Kub Kök (3-cü dərəcə)</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\sqrt[4]{#?}')}
                className="we-tool-card"
                title="4-cü dərəcə Kök"
              >
                <span className="text-lg font-bold">∜□</span>
                <span className="text-[11px]">4-cü Dərəcə Kök</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\sqrt[#?]{#?}')}
                className="we-tool-card"
                title="İxtiyari dərəcədən kök"
              >
                <span className="text-lg font-bold">ⁿ√□</span>
                <span className="text-[11px]">n-ci Dərəcə Kök</span>
              </button>
            </div>
          )}

          {/* TAB 4: QÜVVƏTLƏR VƏ İNDEKSLƏR */}
          {activeCategory === 'powers' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={() => insertSnippet('^{2}')}
                className="we-tool-card"
              >
                <span className="text-lg font-bold">□²</span>
                <span className="text-[11px]">Kvadrat (2)</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('^{3}')}
                className="we-tool-card"
              >
                <span className="text-lg font-bold">□³</span>
                <span className="text-[11px]">Kub (3)</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('^{#?}')}
                className="we-tool-card"
                title="İstənilən üst qüvvət"
              >
                <span className="text-lg font-bold">□^□</span>
                <span className="text-[11px]">Üst Qüvvət</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('_{#?}')}
                className="we-tool-card"
                title="Aşağı indeks"
              >
                <span className="text-lg font-bold">□_□</span>
                <span className="text-[11px]">Aşağı İndeks</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('_{#?}^{#?}')}
                className="we-tool-card"
                title="Həm üst həm alt indeks"
              >
                <span className="text-lg font-bold">□_□^□</span>
                <span className="text-[11px]">Həm Qüvvət, Həm İndeks</span>
              </button>
            </div>
          )}

          {/* TAB 5: LOQARİFMLƏR */}
          {activeCategory === 'logs' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={() => insertSnippet('\\log_{#?}(#?)')}
                className="we-tool-card"
                title="a əsasdan b loqarifmi"
              >
                <span className="text-base font-bold font-serif">logₐ(x)</span>
                <span className="text-[11px]">Əsaslı Loqarifm</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\ln(#?)')}
                className="we-tool-card"
                title="Natural loqarifm (e əsaslı)"
              >
                <span className="text-base font-bold font-serif">ln(x)</span>
                <span className="text-[11px]">Natural Loqarifm</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\lg(#?)')}
                className="we-tool-card"
                title="Onluq loqarifm (10 əsaslı)"
              >
                <span className="text-base font-bold font-serif">lg(x)</span>
                <span className="text-[11px]">Onluq Loqarifm</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\log_{2}(#?)')}
                className="we-tool-card"
              >
                <span className="text-base font-bold font-serif">log₂(x)</span>
                <span className="text-[11px]">2 Əsaslı Loqarifm</span>
              </button>
            </div>
          )}

          {/* TAB 6: MÖTƏRİZƏLƏR VƏ MODULLAR */}
          {activeCategory === 'brackets' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={() => insertSnippet('(#?)')}
                className="we-tool-card"
              >
                <span className="text-base font-bold">( □ )</span>
                <span className="text-[11px]">Dairəvi Mötərizə</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('[#?]')}
                className="we-tool-card"
              >
                <span className="text-base font-bold">[ □ ]</span>
                <span className="text-[11px]">Kvadrat Mötərizə</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\{#?\\}')}
                className="we-tool-card"
              >
                <span className="text-base font-bold">{'{ □ }'}</span>
                <span className="text-[11px]">Fiqurlu Mötərizə</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('|#?|')}
                className="we-tool-card"
              >
                <span className="text-base font-bold">| □ |</span>
                <span className="text-[11px]">Mütləq Qiymət (Modul)</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\|#?\\|')}
                className="we-tool-card"
              >
                <span className="text-base font-bold">∥ □ ∥</span>
                <span className="text-[11px]">Norma</span>
              </button>
            </div>
          )}

          {/* TAB 7: TRİQONOMETRİYA */}
          {activeCategory === 'trig' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button type="button" onClick={() => insertSnippet('\\sin(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">sin(x)</span>
                <span className="text-[11px]">Sinus</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\cos(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">cos(x)</span>
                <span className="text-[11px]">Kosinus</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\tan(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">tg(x)</span>
                <span className="text-[11px]">Tangens</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\cot(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">ctg(x)</span>
                <span className="text-[11px]">Kotangens</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\sin^{2}(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">sin²(x)</span>
                <span className="text-[11px]">Sinus Kvadrat</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\cos^{2}(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">cos²(x)</span>
                <span className="text-[11px]">Kosinus Kvadrat</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\arcsin(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">arcsin(x)</span>
                <span className="text-[11px]">Arksinus</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\arccos(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">arccos(x)</span>
                <span className="text-[11px]">Arkkosinus</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\arctan(#?)')} className="we-tool-card">
                <span className="text-base font-bold font-serif">arctg(x)</span>
                <span className="text-[11px]">Arktangens</span>
              </button>
            </div>
          )}

          {/* TAB 8: CƏMLƏR VƏ İNTEQRALLAR */}
          {activeCategory === 'calculus' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={() => insertSnippet('\\sum_{i=1}^{n}{#?}')}
                className="we-tool-card"
                title="Cəm işarəsi (Sigma)"
              >
                <span className="text-base font-bold">∑(i=1..n)</span>
                <span className="text-[11px]">Cəm (Sigma)</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\prod_{i=1}^{n}{#?}')}
                className="we-tool-card"
                title="Hasil işarəsi"
              >
                <span className="text-base font-bold">∏(i=1..n)</span>
                <span className="text-[11px]">Hasil</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\int_{#?}^{#?}{#?}\\,dx')}
                className="we-tool-card"
                title="Müəyyən İnteqral"
              >
                <span className="text-base font-bold">∫ₐᵇ dx</span>
                <span className="text-[11px]">Müəyyən İnteqral</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\int{#?}\\,dx')}
                className="we-tool-card"
                title="Qeyri-müəyyən İnteqral"
              >
                <span className="text-base font-bold">∫ dx</span>
                <span className="text-[11px]">Qeyri-müəyyən İnteqral</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\lim_{#?\\to #?}{#?}')}
                className="we-tool-card"
                title="Limit"
              >
                <span className="text-base font-bold">lim(x→a)</span>
                <span className="text-[11px]">Limit</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\frac{d}{dx}(#?)')}
                className="we-tool-card"
                title="Törəmə"
              >
                <span className="text-base font-bold">d/dx</span>
                <span className="text-[11px]">Törəmə</span>
              </button>
            </div>
          )}

          {/* TAB 9: HƏNDƏSƏ VƏ VEKTORLAR */}
          {activeCategory === 'geometry' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button type="button" onClick={() => insertSnippet('\\angle #?')} className="we-tool-card">
                <span className="text-lg font-bold">∠</span>
                <span className="text-[11px]">Bucaq (∠)</span>
              </button>
              <button type="button" onClick={() => insertSnippet('^{\\circ}')} className="we-tool-card">
                <span className="text-lg font-bold">°</span>
                <span className="text-[11px]">Dərəcə (°)</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\triangle #?')} className="we-tool-card">
                <span className="text-lg font-bold">△</span>
                <span className="text-[11px]">Üçbucaq (△)</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\vec{#?}')} className="we-tool-card">
                <span className="text-lg font-bold">v⃗</span>
                <span className="text-[11px]">Vektor</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\overline{#?}')} className="we-tool-card">
                <span className="text-lg font-bold font-serif">AB̅</span>
                <span className="text-[11px]">Parça (AB)</span>
              </button>
              <button type="button" onClick={() => insertSnippet(' \\perp ')} className="we-tool-card">
                <span className="text-lg font-bold">⊥</span>
                <span className="text-[11px]">Perpendikulyar</span>
              </button>
              <button type="button" onClick={() => insertSnippet(' \\parallel ')} className="we-tool-card">
                <span className="text-lg font-bold">∥</span>
                <span className="text-[11px]">Paralel</span>
              </button>
              <button type="button" onClick={() => insertSnippet(' \\sim ')} className="we-tool-card">
                <span className="text-lg font-bold">∼</span>
                <span className="text-[11px]">Oxşar</span>
              </button>
              <button type="button" onClick={() => insertSnippet(' \\cong ')} className="we-tool-card">
                <span className="text-lg font-bold">≅</span>
                <span className="text-[11px]">Konqruyent</span>
              </button>
              <button type="button" onClick={() => insertSnippet('\\odot')} className="we-tool-card">
                <span className="text-lg font-bold">⊙</span>
                <span className="text-[11px]">Çevrə Mərkəzi</span>
              </button>
            </div>
          )}

          {/* TAB 10: MATRİSLƏR VƏ TƏNLİK SİSTEMLƏRİ */}
          {activeCategory === 'matrices' && (
            <div className="flex flex-wrap gap-2 items-center">
              <button
                type="button"
                onClick={() => insertSnippet('\\begin{pmatrix} #? & #? \\\\ #? & #? \\end{pmatrix}')}
                className="we-tool-card"
                title="2x2 Matris"
              >
                <span className="text-base font-bold font-mono">[ 2 × 2 ]</span>
                <span className="text-[11px]">2×2 Matris</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\begin{pmatrix} #? & #? & #? \\\\ #? & #? & #? \\\\ #? & #? & #? \\end{pmatrix}')}
                className="we-tool-card"
                title="3x3 Matris"
              >
                <span className="text-base font-bold font-mono">[ 3 × 3 ]</span>
                <span className="text-[11px]">3×3 Matris</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\begin{cases} #? \\\\ #? \\end{cases}')}
                className="we-tool-card"
                title="2 Tənlikli Sistem"
              >
                <span className="text-base font-bold font-mono">{'{ 2-li }'}</span>
                <span className="text-[11px]">2-li Tənlik Sistemi</span>
              </button>

              <button
                type="button"
                onClick={() => insertSnippet('\\begin{cases} #? \\\\ #? \\\\ #? \\end{cases}')}
                className="we-tool-card"
                title="3 Tənlikli Sistem"
              >
                <span className="text-base font-bold font-mono">{'{ 3-lü }'}</span>
                <span className="text-[11px]">3-lü Tənlik Sistemi</span>
              </button>
            </div>
          )}

          {/* TAB 11: YUNAN HƏRFLƏRİ VƏ SİMVOLLAR */}
          {activeCategory === 'greek' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Yunan Hərfləri:</span>
                {[
                  { sym: 'α', tex: '\\alpha' },
                  { sym: 'β', tex: '\\beta' },
                  { sym: 'γ', tex: '\\gamma' },
                  { sym: 'θ', tex: '\\theta' },
                  { sym: 'λ', tex: '\\lambda' },
                  { sym: 'μ', tex: '\\mu' },
                  { sym: 'π', tex: '\\pi' },
                  { sym: 'ρ', tex: '\\rho' },
                  { sym: 'σ', tex: '\\sigma' },
                  { sym: 'φ', tex: '\\phi' },
                  { sym: 'ω', tex: '\\omega' },
                  { sym: 'Δ', tex: '\\Delta' },
                  { sym: 'Ω', tex: '\\Omega' },
                ].map(item => (
                  <button key={item.sym} type="button" onClick={() => insertSnippet(item.tex)} className="we-btn">
                    {item.sym}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Çoxluqlar və Məntiq:</span>
                {[
                  { sym: '∈', tex: ' \\in ' },
                  { sym: '∉', tex: ' \\notin ' },
                  { sym: '⊂', tex: ' \\subset ' },
                  { sym: '∪', tex: ' \\cup ' },
                  { sym: '∩', tex: ' \\cap ' },
                  { sym: '∅', tex: '\\emptyset' },
                  { sym: '∀', tex: '\\forall ' },
                  { sym: '∃', tex: '\\exists ' },
                ].map(item => (
                  <button key={item.sym} type="button" onClick={() => insertSnippet(item.tex)} className="we-btn">
                    {item.sym}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SINAQ VƏ TEST REJİMİ (Əgər showTestMode aktivdirsə) */}
      {showTestMode && (
        <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap justify-between items-center gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 m-0">
              <BookOpen className="w-4 h-4 text-[#155EEF] dark:text-blue-400" />
              <span>İnteraktiv riyazi sınaq sualları</span>
            </h3>
            <button
              type="button"
              onClick={gradeTest}
              className="h-8 px-3.5 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Bütün sualları yoxla</span>
            </button>
          </div>

          {gradeResult && (
            <div className="px-3.5 py-2.5 mb-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{gradeResult.replace(/!+$/, '')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {questions.map(q => {
              const isSelected = q.id === currentQId;
              const hasAnswer = !!q.savedLatex;
              const isChecked = checkedResults[q.id] !== undefined;
              const isCorrect = checkedResults[q.id];

              return (
                <div
                  key={q.id}
                  onClick={() => selectQuestion(q.id)}
                  className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-sky-50/70 dark:bg-sky-950/40 border-[#155EEF] dark:border-blue-500 ring-1 ring-[#155EEF]/20'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        Sual #{q.id}
                      </span>
                      {isChecked ? (
                        isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-700/50">
                            <Check className="w-3 h-3 shrink-0" />
                            <span>Düzgün</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-800/60">
                            <X className="w-3 h-3 shrink-0" />
                            <span>Yanlış</span>
                          </span>
                        )
                      ) : hasAnswer ? (
                        <span className="text-[10.5px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/50 px-2 py-0.5 rounded-md">
                          Daxil edilib
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                      {q.text}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {q.hint}
                    </div>
                  </div>

                  {q.savedLatex && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700 text-[11px] font-mono text-[#155EEF] dark:text-blue-400 truncate">
                      {formatCleanEquation(q.savedLatex)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Styles for Ribbon toolbar buttons (Light & Dark theme-aware) */}
      <style>{`
        .we-btn {
          min-width: 32px;
          height: 32px;
          padding: 0 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #ffffff;
          color: #0f172a;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        .we-btn:hover {
          background: #eff6ff;
          color: #155EEF;
          border-color: #93c5fd;
        }
        html.dark .we-btn {
          background: #1e293b;
          color: #f8fafc;
          border-color: #334155;
        }
        html.dark .we-btn:hover {
          background: #155EEF;
          color: #ffffff;
          border-color: #155EEF;
        }
        .we-tool-card {
          min-width: 88px;
          height: 60px;
          padding: 6px 10px;
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          background: #ffffff;
          color: #0f172a;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          cursor: pointer;
          transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        .we-tool-card:hover {
          background: #eff6ff;
          color: #155EEF;
          border-color: #93c5fd;
        }
        html.dark .we-tool-card {
          background: #1e293b;
          color: #f8fafc;
          border-color: #334155;
        }
        html.dark .we-tool-card:hover {
          background: #155EEF;
          color: #ffffff;
          border-color: #155EEF;
        }
        /* MathLive custom field styling */
        math-field::part(menu-toggle),
        math-field::part(virtual-keyboard-toggle) {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        .ML__menu,
        .ML__popover,
        .ui-menu,
        [role="menu"].ML__menu,
        div.ML__popover,
        div.ML__menu {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
        math-field.edunex-word-mathfield {
          background: #f8fafc;
          color: #0f172a;
          border: 1.5px solid #cbd5e1;
          --primary: #155EEF;
          --selection-background-color: rgba(21, 94, 239, 0.18);
          --placeholder-color: #94a3b8;
          --placeholder-opacity: 0.8;
          --text-color: #0f172a;
          font-family: 'Cambria Math', 'Times New Roman', serif;
        }
        math-field.edunex-word-mathfield:focus-within {
          background: #ffffff;
          border-color: #155EEF !important;
          box-shadow: 0 0 0 3px rgba(21, 94, 239, 0.14) !important;
        }
        html.dark math-field.edunex-word-mathfield {
          background: #0f172a;
          color: #f8fafc;
          border-color: #334155;
          --text-color: #f8fafc;
        }
        html.dark math-field.edunex-word-mathfield:focus-within {
          border-color: #3b82f6 !important;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2) !important;
        }
      `}</style>
    </div>
  );
};
