// src/lib/mathClipboardSanitizer.ts

/**
 * Symbol Font and Microsoft Word / MathType Private Use Area (PUA) Unicode characters
 * mapped to standard Unicode mathematical symbols and clean ASCII equivalents.
 */
const SYMBOL_FONT_MAP: Record<string, string> = {
  '\uF020': ' ',
  '\uF021': '!',
  '\uF022': '∀',
  '\uF023': '#',
  '\uF024': '∃',
  '\uF025': '%',
  '\uF026': '&',
  '\uF028': '(',
  '\uF029': ')',
  '\uF02A': '*',
  '\uF02B': '+',
  '\uF02C': ',',
  '\uF02D': '-',
  '\uF02E': '.',
  '\uF02F': '/',
  '\uF03A': ':',
  '\uF03B': ';',
  '\uF03C': '<',
  '\uF03D': '=',
  '\uF03E': '>',
  '\uF03F': '?',
  '\uF05B': '[',
  '\uF05C': '\\',
  '\uF05D': ']',
  '\uF05E': '⊥',
  '\uF05F': '_',
  '\uF07B': '{',
  '\uF07C': '|',
  '\uF07D': '}',
  '\uF07E': '~',
  // Common Math Operators in Symbol Font
  '\uF0A3': '≤',
  '\uF0A5': '∞',
  '\uF0B0': '°',
  '\uF0B1': '±',
  '\uF0B2': '²',
  '\uF0B3': '≥',
  '\uF0B4': '×',
  '\uF0B5': '∝',
  '\uF0B6': '∂',
  '\uF0B7': '·',
  '\uF0B8': '÷',
  '\uF0B9': '≠',
  '\uF0BA': '≡',
  '\uF0BB': '≈',
  '\uF0BC': '…',
  '\uF0C6': '∅',
  '\uF0C7': '∩',
  '\uF0C8': '∪',
  '\uF0C9': '⊃',
  '\uF0CA': '⊇',
  '\uF0CB': '⊄',
  '\uF0CC': '⊂',
  '\uF0CD': '⊆',
  '\uF0CE': '∈',
  '\uF0CF': '∉',
  '\uF0D0': '∠',
  '\uF0D1': '∇',
  '\uF0D5': '∏',
  '\uF0D6': '√',
  '\uF0D7': '·',
  '\uF0D8': '¬',
  '\uF0D9': '∧',
  '\uF0DA': '∨',
  '\uF0DB': '⇔',
  '\uF0DC': '⇐',
  '\uF0DD': '⇑',
  '\uF0DE': '⇒',
  '\uF0DF': '⇓',
  // Greek letters
  '\uF061': 'α',
  '\uF062': 'β',
  '\uF063': 'χ',
  '\uF064': 'δ',
  '\uF065': 'ε',
  '\uF066': 'φ',
  '\uF067': 'γ',
  '\uF068': 'η',
  '\uF069': 'ι',
  '\uF06A': 'ϕ',
  '\uF06B': 'κ',
  '\uF06C': 'λ',
  '\uF06D': 'μ',
  '\uF06E': 'ν',
  '\uF06F': 'ο',
  '\uF070': 'π',
  '\uF071': 'θ',
  '\uF072': 'ρ',
  '\uF073': 'σ',
  '\uF074': 'τ',
  '\uF075': 'υ',
  '\uF076': 'ϖ',
  '\uF077': 'ω',
  '\uF078': 'ξ',
  '\uF079': 'ψ',
  '\uF07A': 'ζ',
  '\uF041': 'Α',
  '\uF042': 'Β',
  '\uF047': 'Γ',
  '\uF044': 'Δ',
  '\uF045': 'Ε',
  '\uF05A': 'Ζ',
  '\uF048': 'Η',
  '\uF051': 'Θ',
  '\uF049': 'Ι',
  '\uF04B': 'Κ',
  '\uF04C': 'Λ',
  '\uF04D': 'Μ',
  '\uF04E': 'Ν',
  '\uF058': 'Ξ',
  '\uF04F': 'Ο',
  '\uF050': 'Π',
  '\uF052': 'Ρ',
  '\uF053': 'Σ',
  '\uF054': 'Τ',
  '\uF055': 'Υ',
  '\uF046': 'Φ',
  '\uF057': 'Ω',
};

// Double-encoded UTF-8 / Windows-1254 mojibake corrections
const MOJIBAKE_MAP: [RegExp, string][] = [
  [/Ã§/g, 'ç'],
  [/Ã‡/g, 'Ç'],
  [/ÅŸ/g, 'ş'],
  [/Åž/g, 'Ş'],
  [/Ä±/g, 'ı'],
  [/Ä°/g, 'İ'],
  [/Ã¶/g, 'ö'],
  [/Ã–/g, 'Ö'],
  [/Ã¼/g, 'ü'],
  [/Ãœ/g, 'Ü'],
  [/Æ /g, 'ə'],
  [/É™/g, 'ə'],
  [/âˆ’/g, '-'],
  [/â‰¤/g, '≤'],
  [/â‰¥/g, '≥'],
  [/â‰ /g, '≠'],
  [/âˆš/g, '√'],
  [/âˆž/g, '∞'],
  [/â€¢/g, '•'],
  [/â†’/g, '→'],
  [/â†/g, '←'],
  [/â‡’/g, '⇒'],
];

/**
 * Clean corrupted characters ("eroqlif") from text copied from Word, PDF, or MathType.
 */
export function sanitizeMathClipboardText(text: string): string {
  if (!text) return '';

  let cleaned = text;

  // 1. Replace private-use Symbol Font characters
  cleaned = cleaned.replace(/[\uF000-\uF0FF]/g, (char) => {
    return SYMBOL_FONT_MAP[char] || char;
  });

  // 2. Fix known double-encoded UTF-8 sequences
  for (const [pattern, replacement] of MOJIBAKE_MAP) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  // 3. Remove Word RTF / HTML artifacts if pasted as plain text
  cleaned = cleaned
    .replace(/<!--\[if[\s\S]*?<!\[endif\]-->/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/{\\rtf1[\s\S]*?}/gi, '');

  // 4. Normalize invisible non-breaking / zero-width spaces that cause parser errors
  cleaned = cleaned
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ');

  return cleaned;
}

/**
 * Check if the string represents an image (either raw base64 data URL or markdown image)
 */
export function isImageContent(text: string): { isImage: boolean; imageUrl: string; caption?: string } {
  if (!text) return { isImage: false, imageUrl: '' };
  const trimmed = text.trim();

  // Case 1: Raw data URL (with optional trailing caption text on a new line; preserve spaces while typing!)
  const dataUrlMatch = text.match(/^\s*(data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+)(?:\r?\n([\s\S]*))?$/i);
  if (dataUrlMatch) {
    return { isImage: true, imageUrl: dataUrlMatch[1], caption: dataUrlMatch[2] ?? '' };
  }

  // Case 2: Markdown image format: ![alt](data:image/...) or ![alt](url)
  const mdMatch = trimmed.match(/^!\[([^\]]*)\]\((data:image\/[^)]+|https?:\/\/[^)]+|\/[^)]+)\)$/);
  if (mdMatch) {
    return { isImage: true, imageUrl: mdMatch[2], caption: mdMatch[1] };
  }

  return { isImage: false, imageUrl: '' };
}
