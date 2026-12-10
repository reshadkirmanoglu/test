// src/lib/mathRendererEngine.ts
// EDUNEX Dərslik və İmtahan Standartında Vahid Riyazi Render Mühərriki
// Həm Veb UI (AI Generator, Redaktə, Şagird İmtahanı), həm də PDF İxracı üçün vahid mənbə

import katex from 'katex';
import { sanitizeMathClipboardText } from './mathClipboardSanitizer';

export const SUP_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  'ⁿ': 'n', 'ᵐ': 'm', 'ᵏ': 'k', 'ᵗ': 't', 'ˣ': 'x',
  '⁺': '+', '⁻': '-'
};

export const SUB_MAP: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  'ₙ': 'n', 'ₘ': 'm', 'ᵢ': 'i', 'ⱼ': 'j', 'ₖ': 'k',
  'ₐ': 'a', 'ₓ': 'x'
};

export const FRAC_MAP: Record<string, string> = {
  '½': '\\frac{1}{2}',
  '¼': '\\frac{1}{4}',
  '¾': '\\frac{3}{4}',
  '⅓': '\\frac{1}{3}',
  '⅔': '\\frac{2}{3}',
  '⅛': '\\frac{1}{8}',
  '⅜': '\\frac{3}{8}',
  '⅝': '\\frac{5}{8}',
  '⅞': '\\frac{7}{8}'
};

export interface MathRenderOptions {
  block?: boolean;
  forPdf?: boolean;
}

interface MathToken {
  type: 'text' | 'math';
  display?: boolean;
  content: string;
}

const KATEX_MACROS: Record<string, string> = {
  '\\tg': '\\operatorname{tg}',
  '\\ctg': '\\operatorname{ctg}',
  '\\arctg': '\\operatorname{arctg}',
  '\\arcctg': '\\operatorname{arcctg}',
  '\\lg': '\\operatorname{lg}',
  '\\degree': '^\\circ',
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
};

/**
 * Restore control chars caused by single-backslash JSON parsing (e.g. \f -> \frac, \t -> \text/\times)
 */
function repairControlCharLatex(input: string): string {
  return input
    .replace(/\u000c(?=(?:rac|orall)\b)/g, '\\f')
    .replace(/\u0009(?=(?:ext|extbf|extit|imes|an|heta|riangle|au)\b)/g, '\\t')
    .replace(/\u0009(?=g(?:\s|[\(\[\{^_0-9]|$))/g, '\\t')
    .replace(/\u0008(?=(?:eta|inom|ar)\b)/g, '\\b')
    .replace(/\u000d(?=(?:ightarrow|ho|ight)\b)/g, '\\r');
}

const MATH_HTML_CACHE = new Map<string, string>();
const MAX_MATH_CACHE_SIZE = 800;

/**
 * Mətndəki riyazi ifadələri aşkar edib dərslik standartında KaTeX HTML-ə çevirir.
 * Qırmızı xəta rəngini (#cc0000) və xam LaTeX kodlarını tamamilə aradan qaldırır.
 */
export function renderMathToHtml(rawInput: string, options: MathRenderOptions = {}): string {
  if (!rawInput) return '';

  const isBlock = !!options.block;
  const isPdf = !!options.forPdf;
  const shouldCache = rawInput.length < 4000;
  const cacheKey = shouldCache ? `${isBlock ? '1' : '0'}:${isPdf ? '1' : '0'}:${rawInput}` : '';
  if (shouldCache) {
    const cached = MATH_HTML_CACHE.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }
  }

  // 1. Əgər kontent birbaşa şəkildirsə (Base64 data URL)
  const trimmed = rawInput.trim();
  if (trimmed.startsWith('data:image/')) {
    if (isPdf) {
      return `<img src="${trimmed}" alt="Şəkil" style="max-height: 160px; max-width: 100%; object-fit: contain; display: block; margin: 4px 0;" />`;
    }
    return `<img src="${trimmed}" alt="Şəkil" class="max-h-56 max-w-full w-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain block my-1 text-left" style="margin-left: 0; margin-right: auto;" />`;
  }

  // 2. Clipboard və pozulmuş JSON simvollarını təmizləyirik
  const sanitized = repairControlCharLatex(sanitizeMathClipboardText(rawInput));

  // 3. Ekrana çıxarılacaq Markdown şəkillərini placeholder ilə qoruyaq: ![alt](url)
  const images: string[] = [];
  const withImagePlaceholders = sanitized.replace(
    /!\[([^\]]*)\]\((data:image\/[^)]+|https?:\/\/[^)]+|\/[^)]+)\)/g,
    (_, alt, url) => {
      const idx = images.length;
      if (isPdf) {
        images.push(`<img src="${url}" alt="${alt || 'Şəkil'}" style="max-height: 160px; max-width: 100%; object-fit: contain; display: block; margin: 4px 0;" />`);
      } else {
        images.push(`<img src="${url}" alt="${alt || 'Şəkil'}" class="max-h-56 max-w-full w-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain block my-1 text-left" style="margin-left: 0; margin-right: auto;" />`);
      }
      return `###IMG_PLACEHOLDER_${idx}###`;
    }
  );

  // 4. Tokenizasiya: İlkin olaraq açıq LaTeX delimitatorlarını ayırırıq
  let str = withImagePlaceholders.replace(/\\\\([()[\]])/g, '\\$1');

  // Delimitatorlar: \[ ... \], $$ ... $$, \( ... \), $ ... $
  const delimiterRegex = /(\\\[[\s\S]*?\\\]|\$\$(?:\\\$|[^\$])+?\$\$|\\\([\s\S]*?\\\)|\$(?:\\\$|[^\$])+?\$)/g;

  const initialTokens: MathToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = delimiterRegex.exec(str)) !== null) {
    if (match.index > lastIndex) {
      initialTokens.push({ type: 'text', content: str.substring(lastIndex, match.index) });
    }
    const raw = match[0];
    let display = false;
    let mathContent = '';

    if (raw.startsWith('\\[') && raw.endsWith('\\]')) {
      display = true;
      mathContent = raw.slice(2, -2);
    } else if (raw.startsWith('$$') && raw.endsWith('$$')) {
      display = true;
      mathContent = raw.slice(2, -2);
    } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
      display = false;
      mathContent = raw.slice(2, -2);
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      display = false;
      mathContent = raw.slice(1, -1);
    }

    initialTokens.push({ type: 'math', display, content: mathContent });
    lastIndex = delimiterRegex.lastIndex;
  }

  if (lastIndex < str.length) {
    initialTokens.push({ type: 'text', content: str.substring(lastIndex) });
  }

  // 5. Yalnız açıq mətn seqmentlərindəki sərbəst riyazi ifadələri aşkarlayırıq
  const finalTokens: MathToken[] = [];

  for (const token of initialTokens) {
    if (token.type === 'math') {
      finalTokens.push(token);
    } else {
      finalTokens.push(...parsePlainTextForMath(token.content));
    }
  }

  // 6. Tokenləri dərslik KaTeX formatında HTML-ə çeviririk
  const outputParts: string[] = [];

  for (const t of finalTokens) {
    if (t.type === 'text') {
      outputParts.push(escapeHtml(t.content));
    } else {
      const displayMode = isBlock || !!t.display;
      const cleanLatex = cleanLatexInternal(t.content);
      if (!cleanLatex) continue;

      try {
        const rendered = katex.renderToString(cleanLatex, {
          displayMode,
          throwOnError: true,
          errorColor: 'inherit',
          strict: false,
          trust: true,
          macros: KATEX_MACROS,
        });

        if (isPdf) {
          if (displayMode) {
            outputParts.push(`<div style="margin: 6px 0; text-align: center;">${rendered}</div>`);
          } else {
            outputParts.push(`<span style="display: inline; vertical-align: baseline;">${rendered}</span>`);
          }
        } else {
          if (displayMode) {
            outputParts.push(`<div class="word-equation-display">${rendered}</div>`);
          } else {
            outputParts.push(`<span class="word-equation-math">${rendered}</span>`);
          }
        }
      } catch {
        // KaTeX xətası olsa belə xam LaTeX/qırmızı mətn görünmür, oxunaqlı dərslik mətni kimi göstərilir
        const fallback = fallbackTextMath(cleanLatex);
        if (isPdf) {
          outputParts.push(`<span style="font-family: 'Times New Roman', serif; font-style: italic;">${escapeHtml(fallback)}</span>`);
        } else {
          outputParts.push(`<span class="word-equation-math font-serif italic">${escapeHtml(fallback)}</span>`);
        }
      }
    }
  }

  let finalHtml = outputParts.join('');

  // Şəkilləri bərpa edirik
  images.forEach((imgHtml, idx) => {
    finalHtml = finalHtml.replace(`###IMG_PLACEHOLDER_${idx}###`, imgHtml);
  });

  if (shouldCache) {
    if (MATH_HTML_CACHE.size >= MAX_MATH_CACHE_SIZE) {
      const oldestKey = MATH_HTML_CACHE.keys().next().value;
      if (oldestKey !== undefined) MATH_HTML_CACHE.delete(oldestKey);
    }
    MATH_HTML_CACHE.set(cacheKey, finalHtml);
  }

  return finalHtml;
}

/**
 * Balanced-brace helper for extracting nested LaTeX commands like \frac{\sqrt{2}}{x+1} from plain text.
 */
function readBalancedGroup(text: string, startPos: number): number {
  let i = startPos;
  while (i < text.length && /\s/.test(text[i])) i++;
  if (i >= text.length || text[i] !== '{') return -1;
  let depth = 0;
  for (; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

/**
 * Extracts undelimited LaTeX commands (\frac{...}{...}, \sqrt[...]{...}, \alpha, etc.) with balanced braces
 * without turning surrounding Azerbaijani prose into math italics.
 */
function splitBalancedLatexCommands(text: string): MathToken[] {
  const cmdRegex = /\\(?:[dt]?frac|sqrt|text(?:bf|it)?|mathrm|overline|underline)\b/g;
  const tokens: MathToken[] = [];
  let cursor = 0;
  let m: RegExpExecArray | null;

  while ((m = cmdRegex.exec(text)) !== null) {
    if (m.index < cursor) continue;
    const cmd = m[0];
    let pos = m.index + cmd.length;

    // Optional [...] for \sqrt[n]{...}
    if (cmd === '\\sqrt') {
      while (pos < text.length && /\s/.test(text[pos])) pos++;
      if (text[pos] === '[') {
        const closeBracket = text.indexOf(']', pos);
        if (closeBracket !== -1) pos = closeBracket + 1;
      }
    }

    const end1 = readBalancedGroup(text, pos);
    if (end1 === -1) continue;

    let endFinal = end1;
    if (/\\(?:[dt]?frac)$/.test(cmd)) {
      const end2 = readBalancedGroup(text, end1);
      if (end2 === -1) continue;
      endFinal = end2;
    }

    if (m.index > cursor) {
      tokens.push({ type: 'text', content: text.slice(cursor, m.index) });
    }
    tokens.push({ type: 'math', display: false, content: text.slice(m.index, endFinal) });
    cursor = endFinal;
    cmdRegex.lastIndex = endFinal;
  }

  if (cursor < text.length) {
    tokens.push({ type: 'text', content: text.slice(cursor) });
  }
  return tokens;
}

/**
 * Açıq mətndəki sərbəst riyazi elementləri (Word tənlikləri, köklər, kəsrlər, qüvvətlər) tanıyır.
 * Mövcud riyazi bloklara toxunmur.
 */
function parsePlainTextForMath(text: string): MathToken[] {
  if (!text) return [];

  const preSplit = splitBalancedLatexCommands(text);
  const result: MathToken[] = [];

  const mathPattern = /(?:[½¼¾⅓⅔⅛⅜⅝⅞]|\\?frac\s*\{[^}]+\}\s*\{[^}]+\}|\\?sqrt(?:\[[^{}\]]*\])?\{[^}]+\}|[ⁿ∛∜]?√\([^)]+\)|[ⁿ∛∜]?√\d+|√\[[^\]]*\]|\[[^\]]+\]\s*\/\s*\[[^\]]+\]|\[\s*⬚\s*\]|(?:[a-zA-Z0-9\)]+\s*\^\s*\{?[0-9a-zA-Z+\-]+\}?(?:\s*[-+*/=><≤≥]\s*[a-zA-Z0-9\(\)\^\_{}\.\,]+)+)|(?:[a-zA-Z0-9\)]+[²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻]+(?:\s*[-+*/=><≤≥]\s*[a-zA-Z0-9\(\)\^\_{}\.\,]+)+)|(?:[a-zA-Z0-9\)]+\s*\^\s*\{[^}]+\})|(?:[a-zA-Z0-9\)]+\s*\^\s*\([0-9a-zA-Z+\-]+\))|(?:[a-zA-Z0-9\)]+\s*\^\s*[0-9a-zA-Z])|(?:[a-zA-Z0-9\)])[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻]+|(?:[a-zA-Z]\s*_\s*\{[^}]+\})|(?:[a-zA-Z]\s*_\s*[0-9a-zA-Z])|(?:[a-zA-Z])[₀₁₂₃₄₅₆₇₈₉ₙₘᵢⱼₖₐₓ]+|\\(?:alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|sigma|phi|omega|infty|pm|times|div|cdot|approx|le|ge|ne|leq|geq|neq|implies|iff|rightarrow|Rightarrow|emptyset|cdots|ldots|degree|circ|tg|ctg|arctg|arcctg|sin|cos|tan|cot|arcsin|arccos|arctan|lg|ln|log)\b)/g;

  for (const chunk of preSplit) {
    if (chunk.type === 'math') {
      result.push(chunk);
      continue;
    }

    const segment = chunk.content;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    mathPattern.lastIndex = 0;

    while ((match = mathPattern.exec(segment)) !== null) {
      if (match.index > lastIndex) {
        result.push({ type: 'text', content: segment.substring(lastIndex, match.index) });
      }

      const matchedStr = match[0];
      const convertedLatex = convertFragmentToLatex(matchedStr);
      result.push({ type: 'math', display: false, content: convertedLatex });

      lastIndex = mathPattern.lastIndex;
    }

    if (lastIndex < segment.length) {
      result.push({ type: 'text', content: segment.substring(lastIndex) });
    }
  }

  return result;
}

function convertFragmentToLatex(str: string): string {
  let s = str.trim();

  // Vulgar kəsrlər (½, ¾ və s.)
  if (FRAC_MAP[s]) return FRAC_MAP[s];

  // Word kəsri: [ a ] / [ b ]
  if (/^\[\s*([^\]]+)\s*\]\s*\/\s*\[\s*([^\]]+)\s*\]$/.test(s)) {
    return s.replace(/^\[\s*([^\]]+)\s*\]\s*\/\s*\[\s*([^\]]+)\s*\]$/, (_, num, den) => {
      const n = num.trim() === '⬚' ? '\\Box' : num.trim();
      const d = den.trim() === '⬚' ? '\\Box' : den.trim();
      return `\\frac{${n}}{${d}}`;
    });
  }

  // Word kökü: √[ ... ]
  if (/^√\[\s*([^\]]*)\s*\]$/.test(s)) {
    return s.replace(/^√\[\s*([^\]]*)\s*\]$/, (_, v) => {
      const val = (!v || v.trim() === '⬚') ? '\\Box' : v.trim();
      return `\\sqrt{${val}}`;
    });
  }

  // Word xanası: [ ⬚ ]
  if (s === '[ ⬚ ]' || s === '[⬚]') return '\\Box';

  // frac{a}{b} -> \frac{a}{b}
  if (/^frac\s*\{([^}]+)\}\s*\{([^}]+)\}$/.test(s)) {
    return s.replace(/^frac\s*\{([^}]+)\}\s*\{([^}]+)\}$/, '\\frac{$1}{$2}');
  }

  // Balanslaşdırılmış köklər: √(x+4)
  if (/^[ⁿ∛∜]?√\(([^)]+)\)$/.test(s)) {
    return s.replace(/^([ⁿ∛∜]?√)\(([^)]+)\)$/, (_, p, inner) => {
      const deg = p.startsWith('∛') ? '[3]' : p.startsWith('∜') ? '[4]' : p.startsWith('ⁿ') ? '[n]' : '';
      return `\\sqrt${deg}{${inner}}`;
    });
  }
  if (/^[ⁿ∛∜]?√(\d+)$/.test(s)) {
    return s.replace(/^([ⁿ∛∜]?√)(\d+)$/, (_, p, inner) => {
      const deg = p.startsWith('∛') ? '[3]' : p.startsWith('∜') ? '[4]' : p.startsWith('ⁿ') ? '[n]' : '';
      return `\\sqrt${deg}{${inner}}`;
    });
  }

  // Unicode üst qüvvətlər: x² -> x^{2}
  s = s.replace(/([a-zA-Z0-9\)])([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻]+)/g, (_, base, sups) => {
    const exp = sups.split('').map((c: string) => SUP_MAP[c] || c).join('');
    return `${base}^{${exp}}`;
  });

  // Unicode alt indekslər: x₁ -> x_{1}
  s = s.replace(/([a-zA-Z])([₀₁₂₃₄₅₆₇₈₉ₙₘᵢⱼₖₐₓ]+)/g, (_, base, subs) => {
    const idx = subs.split('').map((c: string) => SUB_MAP[c] || c).join('');
    return `${base}_{${idx}}`;
  });

  return s;
}

export function cleanLatexInternal(latex: string): string {
  let m = repairControlCharLatex(latex.trim());
  // Kənarda qalmış təsadüfi delimitatorları təmizləyirik
  m = m.replace(/^\\\(|\\\)$/g, '').replace(/^\\\[|\\\]$/g, '');
  m = m.replace(/^\$+|\$+$/g, '');

  // Təsadüfi ikiqat backslash əmrlərini (\\frac -> \frac) düzəlt (matris/cases sətir qırılmalarına toxunma)
  m = m.replace(/\\\\([a-zA-Z]+)/g, '\\$1');

  // Daxildəki unicode qüvvətləri standart LaTeX qüvvətinə salırıq
  m = m.replace(/([a-zA-Z0-9\)])([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵐᵏᵗˣ⁺⁻]+)/g, (_, base, sups) => {
    const exp = sups.split('').map((c: string) => SUP_MAP[c] || c).join('');
    return `${base}^{${exp}}`;
  });

  // Daxildəki unicode indeksləri standart LaTeX indeksinə salırıq
  m = m.replace(/([a-zA-Z])([₀₁₂₃₄₅₆₇₈₉ₙₘᵢⱼₖₐₓ]+)/g, (_, base, subs) => {
    const idx = subs.split('').map((c: string) => SUB_MAP[c] || c).join('');
    return `${base}_{${idx}}`;
  });

  // Mötərizəsiz \frac12 -> \frac{1}{2}
  m = m.replace(/\\frac(\d)(\d)/g, '\\frac{$1}{$2}');

  return m.trim();
}

export function fallbackTextMath(latex: string): string {
  return latex
    .replace(/\\(?:text|mathrm|textbf|textit)\{([^}]*)\}/g, '$1')
    .replace(/\\(?:left|right)\s*/g, '')
    .replace(/\\[dt]?frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, '$1√($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\(?:times|cdot)/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\(?:leq?|le)/g, '≤')
    .replace(/\\(?:geq?|ge)/g, '≥')
    .replace(/\\(?:neq?|ne)/g, '≠')
    .replace(/\\(?:implies|Rightarrow)/g, '⇒')
    .replace(/\\(?:iff|Leftrightarrow)/g, '⇔')
    .replace(/\\rightarrow/g, '→')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\pi/g, 'π')
    .replace(/\\infty/g, '∞')
    .replace(/\\emptyset/g, '∅')
    .replace(/\\[dt]?frac\{([^}]*)\}\{([^}]*)\}?/g, '($1)/($2)')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[{}]/g, '');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br/>');
}
