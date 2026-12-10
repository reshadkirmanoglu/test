// src/lib/documentQuestionParser.ts
// EDUNEX Word (.docx, .doc) və PDF sənədlərindən test suallarını tanıyan intellektual parser mühərriki
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
import mammoth from 'mammoth';
import { Question, QuestionOption } from '../types';
import { sanitizeMathClipboardText } from './mathClipboardSanitizer';

export interface ParsedQuestionItem {
  id: string;
  number: number;
  question_text: string;
  options: QuestionOption[];
  correct_answer: string;
  subject: string;
  points: number;
  explanation?: string;
  selected: boolean;
}

/**
 * Extracts plain text from a Word document buffer (.docx)
 */
export async function extractTextFromWord(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return sanitizeMathClipboardText(result.value || '');
  } catch (err: any) {
    throw new Error('Word sənədi oxuna bilmədi: ' + (err.message || 'Format xətası'));
  }
}

export interface PdfTextSpan {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Converts common Unicode math & trig expressions into clean LaTeX wrapped in $...$
 * when a line/option contains superscripts, subscripts, fractions, roots, or math symbols.
 */
export function normalizeMathTextToLatex(text: string): string {
  if (!text) return '';
  if (text.includes('$')) return text;

  const hasMathStructure =
    /\\frac|\\sqrt|\^\{?[\w\-+\*]+\}?|_\{?[\w\-+\*]+\}?|[√∫∑∏α-ωΑ-Ω≤≥≠±∞²³]/.test(text);
  if (!hasMathStructure) return text;

  const toLatexBody = (raw: string) =>
    raw
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/∛\s*\(([^)]+)\)/g, '\\sqrt[3]{$1}')
      .replace(/∛\s*([a-zA-Z0-9α-ωΑ-Ω]+)/g, '\\sqrt[3]{$1}')
      .replace(/√\s*\(([^)]+)\)/g, '\\sqrt{$1}')
      .replace(/√\s*([a-zA-Z0-9α-ωΑ-Ω]+)/g, '\\sqrt{$1}')
      .replace(/√/g, '\\sqrt{}')
      .replace(/α/g, '\\alpha ')
      .replace(/β/g, '\\beta ')
      .replace(/γ/g, '\\gamma ')
      .replace(/δ/g, '\\delta ')
      .replace(/θ/g, '\\theta ')
      .replace(/φ/g, '\\varphi ')
      .replace(/π/g, '\\pi ')
      .replace(/≤/g, '\\le ')
      .replace(/≥/g, '\\ge ')
      .replace(/≠/g, '\\neq ')
      .replace(/±/g, '\\pm ')
      .replace(/∞/g, '\\infty ')
      .replace(/·/g, '\\cdot ')
      .replace(/×/g, '\\times ')
      // Handle flattened trig powers like cos2\alpha, 2sin2\alpha, tan2\alpha (while preserving sin(2\alpha))
      .replace(/(?<![a-zA-Z\\])(sin|cos|tan|cot)(\d+)([\\a-zA-Z])/g, '\\$1^$2 $3')
      .replace(/(?<![a-zA-Z\\])(tg|ctg)(\d+)([\\a-zA-Z])/g, '\\operatorname{$1}^$2 $3')
      .replace(/(?<![a-zA-Z\\])(sin|cos|tan|cot|log|ln|lim)(?=[^a-zA-Z]|$)/g, '\\$1 ')
      .replace(/(?<![a-zA-Z\\])(tg|ctg)(?=[^a-zA-Z]|$)/g, '\\operatorname{$1} ')
      // Convert simple slash fractions like "4 / \sqrt{3}" or "a / b" inside math expressions
      .replace(/(\\(?:sqrt(?:\[[^\]]+\])?\{[^}]+\})|[a-zA-Z0-9]+)\s*\/\s*(\\(?:sqrt(?:\[[^\]]+\])?\{[^}]+\})|[a-zA-Z0-9]+)/g, '\\frac{$1}{$2}')
      .replace(/\s+/g, ' ')
      .trim();

  // If the entire string is a pure math expression (no Azerbaijani prose words), wrap whole string
  const hasProseWords = /[əöüğıçşƏÖÜĞIÇŞ]|[a-zA-Z]{4,}/.test(
    text
      .replace(/\\(?:frac|sqrt|alpha|beta|gamma|delta|theta|varphi|pi|sin|cos|tan|cot|log|ln|lim|operatorname|le|ge|neq|pm|infty|cdot|times)\b/g, '')
      .replace(/\b(?:sin|cos|tan|cot|log|ln|lim|tg|ctg)\b/gi, '')
  );

  if (!hasProseWords) {
    return `$${toLatexBody(text)}$`;
  }

  // Otherwise wrap individual math tokens (expressions containing fractions, roots, ^, _, trig/Greek/operators)
  const exprAtom =
    '(?:\\\\frac\\{(?:[^{}]|\\{[^{}]*\\})*\\}\\{(?:[^{}]|\\{[^{}]*\\})*\\}|\\\\sqrt(?:\\[[^\\]]+\\])?\\{[^}]*\\}|[√∛]\\s*(?:\\([^)]+\\)|[a-zA-Z0-9α-ωΑ-Ω]+)|(?:sin|cos|tan|cot|tg|ctg|log|ln)\\s*\\([^)]+\\)|[a-zA-Z0-9\\\\]+(?:\\^\\{?[\\w\\-+]+\\}?|_\\{?[\\w\\-+]+\\}?)(?:[α-ωΑ-Ωa-zA-Z]+)?|[α-ωΑ-Ω²³°√≤≥≠±∞]+)';
  const inlineMathRegex = new RegExp(
    `(${exprAtom}(?:\\s*(?:[+\\-=<>·×/]|\\\\neq|\\\\le|\\\\ge|\\\\cdot|\\\\times)\\s*(?:${exprAtom}|[a-zA-Z0-9]+))*)`,
    'g'
  );
  return text.replace(inlineMathRegex, (m) => `$${toLatexBody(m)}$`);
}

/**
 * Groups PDF text items on a page (or column) into sorted lines using X/Y/height coordinates,
 * reconstructing superscripts (^), subscripts (_), and stacked vertical fractions (\frac{num}{den}).
 */
export function itemsToOrderedLines(items: PdfTextSpan[]): string[] {
  if (items.length === 0) return [];

  // Filter out common page footers at very bottom of page
  const filtered = items.filter((it) => !(it.y < 48 && it.h <= 9.5));
  const workItems = filtered.length > 0 ? filtered : items;

  const heights = workItems.map((it) => it.h || 10).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 10;

  // Step 0: Attach inline superscripts/subscripts directly to their immediately preceding span BEFORE merging runs
  // (e.g., "sin" [90.4..103.2] + "2" [103.2..107.8, dy=+4.4] -> "sin^2", preventing "2" from being misread as a fraction)
  const sortedRaw = [...workItems].sort((a, b) => (a.x !== b.x ? a.x - b.x : b.y - a.y));
  const attachedIdx = new Set<number>();

  for (let i = 0; i < sortedRaw.length; i++) {
    if (attachedIdx.has(i)) continue;
    const sp = sortedRaw[i];
    const h = sp.h || 10;
    const trimmed = sp.str.trim();
    if (!trimmed || trimmed.length > 5 || h >= medianH * 0.92) continue;

    // Find a normal-sized span touching/immediately to the left on a nearby baseline
    let hostIdx = -1;
    let bestDx = Infinity;
    for (let j = 0; j < sortedRaw.length; j++) {
      if (j === i || attachedIdx.has(j)) continue;
      const host = sortedRaw[j];
      const hostEnd = host.x + host.w;
      const dx = sp.x - hostEnd;
      const dy = sp.y - host.y;
      if (
        dx >= -2.5 &&
        dx <= 3.5 &&
        Math.abs(dy) > 1.3 &&
        Math.abs(dy) <= (host.h || 10) * 0.85 &&
        (host.h || 10) > h
      ) {
        if (Math.abs(dx) < bestDx) {
          bestDx = Math.abs(dx);
          hostIdx = j;
        }
      }
    }

    if (hostIdx !== -1) {
      const host = sortedRaw[hostIdx];
      const sym = sp.y - host.y > 0 ? '^' : '_';
      const clean = trimmed.replace(/\s+/g, '');
      const suffix = clean.length === 1 ? `${sym}${clean}` : `${sym}{${clean}}`;
      sortedRaw[hostIdx] = {
        ...host,
        str: host.str.trimEnd() + suffix,
        w: Math.max(host.w, sp.x + sp.w - host.x),
      };
      attachedIdx.add(i);
    }
  }

  const remainingSpans = sortedRaw.filter((_, idx) => !attachedIdx.has(idx));

  // Step 1: Build tight horizontal runs (same baseline within 2.5pt, gap < 16pt)
  interface Run {
    y: number;
    h: number;
    x: number;
    endX: number;
    text: string;
    isFraction?: boolean;
  }

  const sortedSpans = [...remainingSpans].sort((a, b) => (Math.abs(b.y - a.y) <= 2.5 ? a.x - b.x : b.y - a.y));
  const runs: Run[] = [];

  for (const sp of sortedSpans) {
    const h = sp.h || 10;
    const str = sp.str;
    if (!str.trim()) continue;

    let matchedRun: Run | undefined;
    for (let i = runs.length - 1; i >= 0; i--) {
      const r = runs[i];
      if (Math.abs(sp.y - r.y) <= 2.5 && sp.x >= r.endX - 3 && sp.x - r.endX <= 16) {
        matchedRun = r;
        break;
      }
    }

    if (matchedRun) {
      const gap = sp.x - matchedRun.endX;
      const needsSpace = gap > 1.8 && !matchedRun.text.endsWith(' ') && !str.startsWith(' ') && !matchedRun.text.endsWith('^2') && !matchedRun.text.endsWith('^3');
      matchedRun.text += (needsSpace ? ' ' : '') + str;
      matchedRun.endX = Math.max(matchedRun.endX, sp.x + sp.w);
      matchedRun.h = Math.max(matchedRun.h, h);
    } else {
      runs.push({
        y: sp.y,
        h,
        x: sp.x,
        endX: sp.x + sp.w,
        text: str,
      });
    }
  }

  const activeRuns = runs;

  // Step 3: Detect stacked vertical fractions (topRun directly above botRun with overlapping X and 6..24pt Y-gap)
  const labelOrHeaderRegex = /^(?:[A-E][\)\.\:\-]|(?:Sual|Test|Q)\s*№?\s*\d+|№\s*\d+|\d{1,3}[\.\)\-\:])/i;
  const usedInFraction = new Set<number>();
  const mergedRuns: Run[] = [];

  for (let i = 0; i < activeRuns.length; i++) {
    if (usedInFraction.has(i)) continue;
    const top = activeRuns[i];
    if (labelOrHeaderRegex.test(top.text.trim())) {
      mergedRuns.push(top);
      continue;
    }

    // Find best matching denominator directly below `top`
    let bestBotIdx = -1;
    let bestScore = Infinity;
    for (let j = 0; j < activeRuns.length; j++) {
      if (i === j || usedInFraction.has(j)) continue;
      const bot = activeRuns[j];
      if (labelOrHeaderRegex.test(bot.text.trim())) continue;

      const dy = top.y - bot.y;
      if (dy < 6 || dy > 24) continue;

      const overlap = Math.min(top.endX, bot.endX) - Math.max(top.x, bot.x);
      const minW = Math.min(top.endX - top.x, bot.endX - bot.x);
      if (overlap > -3 && (overlap >= minW * 0.25 || Math.abs((top.x + top.endX) / 2 - (bot.x + bot.endX) / 2) <= 12)) {
        // Ensure there isn't a full prose line separating them, and both are relatively compact math expressions
        if (top.text.length <= 45 && bot.text.length <= 45 && !/[əöüğıçşƏÖÜĞIÇŞ]{3,}/.test(top.text + bot.text)) {
          const score = dy + Math.abs((top.x + top.endX) / 2 - (bot.x + bot.endX) / 2);
          if (score < bestScore) {
            bestScore = score;
            bestBotIdx = j;
          }
        }
      }
    }

    if (bestBotIdx !== -1) {
      const bot = activeRuns[bestBotIdx];
      usedInFraction.add(i);
      usedInFraction.add(bestBotIdx);
      mergedRuns.push({
        y: (top.y + bot.y) / 2,
        h: Math.max(top.h, bot.h),
        x: Math.min(top.x, bot.x),
        endX: Math.max(top.endX, bot.endX),
        text: `\\frac{${top.text.trim()}}{${bot.text.trim()}}`,
        isFraction: true,
      });
    } else {
      mergedRuns.push(top);
    }
  }

  // Step 4: Group all runs (including newly synthesized \frac{...}{...} spans!) into final reading lines
  mergedRuns.sort((a, b) => (Math.abs(b.y - a.y) <= 5.5 ? a.x - b.x : b.y - a.y));
  const finalLines: Array<{ y: number; runs: Run[] }> = [];

  for (const r of mergedRuns) {
    const tol = r.isFraction ? 7 : 4.5;
    const lastLine = finalLines.find((l) => Math.abs(l.y - r.y) <= tol);
    if (lastLine) {
      lastLine.runs.push(r);
    } else {
      finalLines.push({ y: r.y, runs: [r] });
    }
  }

  finalLines.sort((a, b) => b.y - a.y);

  return finalLines
    .map((line) => {
      line.runs.sort((a, b) => a.x - b.x);
      return line.runs
        .map((r) => r.text.trim())
        .filter(Boolean)
        .join(' ')
        .replace(/−\s+\\frac/g, '−\\frac')
        .replace(/-\s+\\frac/g, '-\\frac')
        .replace(/\s+/g, ' ')
        .trim();
    })
    .filter(Boolean);
}

/**
 * Extracts layout-aware plain text page by page from a PDF document buffer (.pdf),
 * preserving line breaks and handling both 1-column and 2-column exam layouts.
 */
export async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
      cMapPacked: true,
    });
    const pdf = await loadingTask.promise;
    const pagesText: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      const items: PdfTextSpan[] = [];
      for (const raw of textContent.items as any[]) {
        if (!raw?.str || !raw.str.trim()) continue;
        const x = raw.transform?.[4] ?? 0;
        const y = raw.transform?.[5] ?? 0;
        const h = Math.max(6, Math.hypot(raw.transform?.[2] ?? 0, raw.transform?.[3] ?? 0) || raw.height || 10);
        const w = raw.width ?? 0;
        items.push({ str: raw.str, x, y, w, h });
      }

      if (items.length === 0) continue;

      // Detect 2-column layout (e.g., DİM / test books): check clear vertical gutter near page center
      const midX = viewport.width / 2;
      const leftItems = items.filter((it) => it.x + it.w < midX - 8);
      const rightItems = items.filter((it) => it.x > midX + 8 && it.y >= 48);
      const crossingItems = items.filter((it) => it.x < midX - 12 && it.x + it.w > midX + 12);
      const distinctRightLines = new Set(rightItems.map((it) => Math.round(it.y / 8))).size;

      const isTwoColumn =
        leftItems.length >= 12 &&
        rightItems.length >= Math.max(15, Math.floor(items.length * 0.25)) &&
        distinctRightLines >= 5 &&
        crossingItems.length <= Math.max(2, Math.floor(items.length * 0.04));

      if (isTwoColumn) {
        const leftLines = itemsToOrderedLines(leftItems);
        const rightLines = itemsToOrderedLines(rightItems);
        pagesText.push([...leftLines, ...rightLines].join('\n'));
      } else {
        pagesText.push(itemsToOrderedLines(items).join('\n'));
      }
    }

    return sanitizeMathClipboardText(pagesText.join('\n\n'));
  } catch (err: any) {
    throw new Error('PDF sənədi oxuna bilmədi: ' + (err.message || 'Format xətası'));
  }
}

/**
 * Parses an answer key string like:
 * - "1-D 2-C 3-A 4-B"
 * - "1.D, 2.C, 3.A"
 * - "1) B 2) C 3) A"
 * - "1: B; 2: C"
 * - "1 B 2 C 3 A"
 * - Two-row table ("1 2 3 4\nA B C D")
 * - Pure sequence ("DCAB...")
 */
export function parseAnswerKeyString(input: string): Map<number, string> {
  const map = new Map<number, string>();
  if (!input || !input.trim()) return map;

  const cleaned = input.replace(/\u00A0/g, ' ').trim();

  // 1. Explicit numbered pairs: 1-A, 1.A, 1) A, 1: A, 01-B, 1 A
  const pairRegex = /(?:^|[\s,;|\/])0*(\d{1,3})\s*(?:[\.\-\)\:\=–—]\s*|\s+)([A-Ea-e])(?=$|[\s,;|\/\.\)])/g;
  let m: RegExpExecArray | null;
  while ((m = pairRegex.exec(cleaned)) !== null) {
    const num = parseInt(m[1], 10);
    if (num >= 1 && num <= 200) {
      map.set(num, m[2].toUpperCase());
    }
  }
  if (map.size > 0) return map;

  // 2. Two-row table format: line of numbers followed by line of letters A-E
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length - 1; i++) {
    const nums = lines[i].match(/\b\d{1,3}\b/g);
    const letters = lines[i + 1].match(/\b[A-Ea-e]\b/g);
    if (nums && letters && nums.length >= 2 && letters.length >= 2) {
      const count = Math.min(nums.length, letters.length);
      for (let k = 0; k < count; k++) {
        const n = parseInt(nums[k], 10);
        if (n >= 1 && n <= 200) {
          map.set(n, letters[k].toUpperCase());
        }
      }
    }
  }
  if (map.size > 0) return map;

  // 3. Pure letter sequence (e.g. "B C A D E" or "BCADE")
  const compact = cleaned.replace(/[\s,;|\-\.]+/g, '');
  if (/^[A-Ea-e]{2,}$/.test(compact)) {
    for (let i = 0; i < compact.length; i++) {
      map.set(i + 1, compact[i].toUpperCase());
    }
  }

  return map;
}

export function formatAnswerKeyString(map: Map<number, string>): string {
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([num, letter]) => `${num}-${letter}`)
    .join(' ');
}

export const formatAnswerKeyMap = formatAnswerKeyString;

/**
 * Automatically detects an answer key block at the bottom (or anywhere labeled) of a PDF/Word document
 * and returns both the parsed Map<questionNumber, letter> and the text with that block stripped.
 */
export function extractAnswerKeyFromDocumentText(rawText: string): {
  answerKeyMap: Map<number, string>;
  strippedText: string;
} {
  if (!rawText || !rawText.trim()) {
    return { answerKeyMap: new Map(), strippedText: rawText || '' };
  }

  // 1. Labeled answer key block (e.g. "Cavablar:", "Cavab açarı:", "Düzgün cavablar:", "Açar:", "Answers:")
  const answerBlockRegex =
    /(?:^|\n)\s*(?:Testin\s+cavablar[ıi]|Düzgün\s+cavablar|Doğru\s+cavablar|Cavab\s+açar[ıi]|Cavablar|Açar|Answers|Answer\s*key|Ответы)\s*[:\-–—]?\s*\n?([\s\S]+)$/i;
  const matchAnswerBlock = rawText.match(answerBlockRegex);

  if (matchAnswerBlock && matchAnswerBlock.index !== undefined) {
    const parsed = parseAnswerKeyString(matchAnswerBlock[1]);
    if (parsed.size >= 1) {
      return {
        answerKeyMap: parsed,
        strippedText: rawText.substring(0, matchAnswerBlock.index).trim(),
      };
    }
  }

  // 2. Unlabeled dense key lines near the end of the document (e.g., "1-B 2-C 3-A 4-D ...")
  const lines = rawText.split(/\r?\n/);
  const tailStart = Math.max(0, lines.length - 18);
  const tailLines = lines.slice(tailStart);
  let firstKeyLineOffset = -1;
  const collectedTail = new Map<number, string>();

  for (let i = 0; i < tailLines.length; i++) {
    const ln = tailLines[i].trim();
    if (!ln) continue;
    // A dense key line has at least 3 "num-letter" pairs and very little prose
    const pairs = ln.match(/(?:^|[\s,;|\/])0*\d{1,3}\s*[\.\-\)\:\=–—]\s*[A-Ea-e](?=$|[\s,;|\/\.\)])/g);
    const proseWords = ln.replace(/\d+|[\.\-\)\:\=–—]/g, ' ').match(/[A-Za-zƏÖÜĞIÇŞəöüğıçş]{4,}/g);
    if (pairs && pairs.length >= 3 && (!proseWords || proseWords.length <= 2)) {
      if (firstKeyLineOffset === -1) firstKeyLineOffset = i;
      const lineMap = parseAnswerKeyString(ln);
      lineMap.forEach((v, k) => collectedTail.set(k, v));
    }
  }

  if (collectedTail.size >= 3 && firstKeyLineOffset !== -1) {
    const cutLine = tailStart + firstKeyLineOffset;
    return {
      answerKeyMap: collectedTail,
      strippedText: lines.slice(0, cutLine).join('\n').trim(),
    };
  }

  return { answerKeyMap: new Map(), strippedText: rawText };
}

/**
 * Parses raw text into structured questions, options, and correct answers
 */
export function parseQuestionsFromRawText(rawText: string, defaultSubject: string = 'Riyaziyyat'): ParsedQuestionItem[] {
  if (!rawText || !rawText.trim()) return [];

  // 1. Automatically extract answer key block from the bottom of PDF/Word text
  const { answerKeyMap, strippedText: textWithoutAnswerBlock } =
    extractAnswerKeyFromDocumentText(rawText);

  // 2. Normalize line breaks and clean whitespace
  const normalizedText = textWithoutAnswerBlock
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00A0/g, ' ')
    .trim();

  // 3. Split into candidate question chunks based on question numbering
  // Matches e.g. "1.", "1)", "1 -", "Sual 1:", "Test 1." at line boundaries or with preceding whitespace
  const lines = normalizedText.split('\n');
  const chunks: string[] = [];
  let currentChunk: string[] = [];

  const questionStartRegex = /^\s*(?:(?:Sual|Test|Q)\s*№?\s*(\d+)[\.\)\-\:\s]*|№\s*(\d+)[\.\)\-\:\s]*|(\d{1,3})[\.\)\-\:]\s*)(.*)$/i;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (currentChunk.length > 0) {
        currentChunk.push('');
      }
      continue;
    }

    if (questionStartRegex.test(trimmed)) {
      if (currentChunk.length > 0) {
        chunks.push(currentChunk.join('\n'));
        currentChunk = [];
      }
      currentChunk.push(line);
    } else {
      if (currentChunk.length > 0) {
        currentChunk.push(line);
      } else {
        // Preamble or header text before question 1
      }
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join('\n'));
  }

  // If numbering split didn't find multiple chunks, try paragraph split
  const rawChunks = chunks.length > 0 ? chunks : normalizedText.split(/\n\s*\n+/);

  const results: ParsedQuestionItem[] = [];

  rawChunks.forEach((chunk, index) => {
    const trimmedChunk = chunk.trim();
    if (!trimmedChunk) return;

    // Detect question number
    let questionNumber = index + 1;
    let body = trimmedChunk;

    const numMatch = trimmedChunk.match(/^\s*(?:(?:Sual|Test|Q)\s*№?\s*(\d+)[\.\)\-\:\s]*|№\s*(\d+)[\.\)\-\:\s]*|(\d{1,3})[\.\)\-\:]\s*)/i);
    if (numMatch) {
      questionNumber = parseInt(numMatch[1] || numMatch[2] || numMatch[3]) || (index + 1);
      body = trimmedChunk.substring(numMatch[0].length).trim();
    }

    // Extract inline answer line if present (e.g., "Cavab: B" or "Düzgün cavab: C")
    let identifiedCorrectAnswer = answerKeyMap.get(questionNumber) || '';
    const answerInChunkRegex = /(?:Cavab|Düzgün cavab|Doğru cavab|Açar|Answer|Correct)[:\s\-]+([A-Ea-e])/i;
    const ansMatch = body.match(answerInChunkRegex);
    if (ansMatch) {
      identifiedCorrectAnswer = ansMatch[1].toUpperCase();
      // Remove the answer declaration from the question text
      body = body.replace(answerInChunkRegex, '').trim();
    }

    // Extract options: A, B, C, D, E
    // Robust sequential detection: find A, then B, then C, then D, then E
    const options: QuestionOption[] = [];
    let questionStem = body;

    // Pattern to find option headers: line-start or preceded by whitespace, uppercase A-E (or line-start a-e)
    const headerRegex = /(?:^|\n|\r|[ \t]+)(?:(\*|\[x\]\s*))?([A-E])[\)\.\:\-][ \t]*/g;
    const rawMatches: Array<{ fullMatch: string; isMarked: boolean; letter: string; index: number; contentStartIndex: number }> = [];

    let hm: RegExpExecArray | null;
    while ((hm = headerRegex.exec(body)) !== null) {
      const isMarked = Boolean(hm[1]);
      const letter = hm[2].toUpperCase();
      const matchIndex = hm.index;
      const contentStartIndex = matchIndex + hm[0].length;
      rawMatches.push({
        fullMatch: hm[0],
        isMarked,
        letter,
        index: matchIndex,
        contentStartIndex
      });
    }

    // Verify sequential presence of A -> B -> C -> D -> (E)
    // If another 'A' appears before 'B' is found, restart from the new 'A' to ignore false 'A.' in the stem.
    let seqMatches: typeof rawMatches = [];
    const expectedOrder = ['A', 'B', 'C', 'D', 'E'];
    let nextExpectedIdx = 0;

    for (const m of rawMatches) {
      if (m.letter === 'A' && nextExpectedIdx === 1) {
        seqMatches = [m];
        continue;
      }
      if (m.letter === expectedOrder[nextExpectedIdx]) {
        seqMatches.push(m);
        nextExpectedIdx++;
      }
    }

    // Require at least A, B and C to form valid options
    if (seqMatches.length >= 2) {
      const firstOpt = seqMatches[0];
      questionStem = body.substring(0, firstOpt.index).trim();

      for (let i = 0; i < seqMatches.length; i++) {
        const cur = seqMatches[i];
        const next = seqMatches[i + 1];
        const optTextRaw = next
          ? body.substring(cur.contentStartIndex, next.index)
          : body.substring(cur.contentStartIndex);

        const cleanOptText = optTextRaw.replace(/\s+/g, ' ').trim();

        if (cur.isMarked && !identifiedCorrectAnswer) {
          identifiedCorrectAnswer = cur.letter;
        }

        options.push({
          id: cur.letter,
          text: cleanOptText ? normalizeMathTextToLatex(cleanOptText) : `Variant ${cur.letter}`,
          is_correct: false
        });
      }
    } else {
      // Line-by-line fallback parser
      const lines = body.split('\n');
      const stemLines: string[] = [];

      for (const line of lines) {
        const lineTrim = line.trim();
        const lineOptMatch = lineTrim.match(/^(\*|\[x\]\s*)?([A-Ea-e])[\)\.\:\-]\s*(.*)$/);
        if (lineOptMatch) {
          const isMarked = Boolean(lineOptMatch[1]);
          const label = lineOptMatch[2].toUpperCase();
          const text = lineOptMatch[3].trim();
          if (isMarked && !identifiedCorrectAnswer) {
            identifiedCorrectAnswer = label;
          }
          options.push({
            id: label,
            text,
            is_correct: false
          });
        } else if (options.length === 0) {
          stemLines.push(line);
        } else {
          if (options.length > 0) {
            options[options.length - 1].text += ' ' + lineTrim;
          }
        }
      }

      if (options.length >= 2) {
        questionStem = stemLines.join('\n').trim();
      }
    }

    // Do NOT invent a default correct answer when PDF does not specify one; let teacher choose it.
    options.forEach((opt) => {
      opt.is_correct = Boolean(identifiedCorrectAnswer && opt.id === identifiedCorrectAnswer);
    });

    // If options were not found (e.g. open-ended question), keep options empty so it imports as open_ended
    if (options.length < 2) {
      options.length = 0;
    }

    results.push({
      id: 'imp-' + Math.random().toString(36).substring(2, 9),
      number: questionNumber,
      question_text: normalizeMathTextToLatex(questionStem || trimmedChunk),
      options,
      correct_answer: identifiedCorrectAnswer,
      subject: defaultSubject,
      points: 1,
      selected: true
    });
  });

  return results;
}

/**
 * Converts parsed questions to EDUNEX standard Question[] format
 */
export function convertParsedToQuestions(
  parsed: ParsedQuestionItem[],
  startIndex: number = 0
): Question[] {
  return parsed.map((p, idx) => ({
    id: p.id || 'q-' + Math.random().toString(36).substring(2, 9),
    subject: p.subject,
    topic: p.subject,
    question_text: p.question_text,
    question_type: p.options.length > 0 ? 'single_choice' : 'open_ended',
    options: p.options,
    correct_answer: p.correct_answer,
    points: p.points || 1,
    explanation: p.explanation || '',
    order_index: startIndex + idx
  }));
}

/**
 * Parses a single cropped question + options block (even without a leading question number)
 * so question stem goes to question_text and A->A, B->B, C->C, D->D, E->E cleanly.
 */
export function parseSingleCroppedQuestion(rawText: string): {
  question_text: string;
  options: Array<{ id: string; text: string }>;
  correct_answer?: string;
} | null {
  const cleaned = sanitizeMathClipboardText(rawText || '').trim();
  if (!cleaned) return null;

  const withNumber = /^\s*(?:Sual\s*№?\s*|Test\s*№?\s*|№\s*)?\d+[\.\)\-\:]/i.test(cleaned)
    ? cleaned
    : `1. ${cleaned}`;

  const parsed = parseQuestionsFromRawText(withNumber);
  if (parsed.length === 0) return null;

  const first = parsed[0];
  const hasRealOptions = first.options.some((o) => !/^Variant [A-E]$/i.test(o.text));
  if (!hasRealOptions) return null;

  return {
    question_text: first.question_text,
    options: first.options.map((o) => ({ id: o.id, text: o.text })),
    correct_answer: first.correct_answer,
  };
}
