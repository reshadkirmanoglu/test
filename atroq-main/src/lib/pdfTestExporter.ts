// src/lib/pdfTestExporter.ts
// EDUNEX - Peşəkar A4 PDF İmtahan Vərəqi və Sual Kitabçası İxrac Mühərriki
// Aydın oxunaqlı şriftlər, dəqiq KaTeX riyazi ifadələr, səhifə kəsilmədən Cavab Açarı və İzahlı Həllər

import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { cleanQuestionTextForDisplay } from './aiTestGenerator';
import { renderMathToHtml } from './mathRendererEngine';

export interface PdfExportQuestion {
  id: string | number;
  order_index?: number;
  question_text?: string;
  question?: string;
  question_type?: string;
  type?: string;
  subject?: string;
  topic?: string;
  points?: number;
  is_listening?: boolean;
  image_url?: string;
  image?: string;
  graph_data?: {
    imageDataUrl?: string;
  };
  options?: Array<{
    id: string;
    text: string;
    is_correct?: boolean;
  }>;
  correct_answer?: string;
  explanation?: string;
}

export interface PdfExportOptions {
  testTitle: string;
  subject?: string;
  grade?: string;
  schoolName?: string;
  examDate?: string;
  durationMinutes?: number;
  includeAnswerKey?: boolean;
  includeExplanations?: boolean;
  isListening?: boolean;
  listeningPassage?: string;
  onProgress?: (progressPercent: number, message: string) => void;
}

export interface PdfValidationResult {
  isValid: boolean;
  totalPages: number;
  totalQuestions: number;
  marginsMm: number;
  overflowDetected: boolean;
  katexErrorsCount: number;
  details: string[];
}

function renderMathHtml(content: string): string {
  if (!content) return '';
  return renderMathToHtml(content, { forPdf: true });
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

function isClosedQuestion(q: PdfExportQuestion): boolean {
  const qType = String(q.question_type || q.type || '').toLowerCase();
  return (
    Array.isArray(q.options) &&
    q.options.length > 0 &&
    qType !== 'numeric' &&
    qType !== 'open' &&
    qType !== 'open_ended' &&
    qType !== 'situation'
  );
}

/**
 * Estimates visual display length of an option (ignoring LaTeX markup) to decide 1-column vs 2-column grid.
 */
function getOptionVisualMetrics(text: string): { visualLength: number; hasTallMath: boolean } {
  const raw = text || '';
  const hasTallMath = /\\(?:[dt]?frac|sqrt|sum|int|lim|pmatrix|cases)\b|data:image\//i.test(raw);
  const stripped = raw
    .replace(/\\(?:text|mathrm|textbf|textit)\{([^}]*)\}/g, '$1')
    .replace(/\\(?:frac|sqrt|cdot|times|pm|le|ge|ne|left|right)\b/g, ' ')
    .replace(/[{}$\\]/g, '')
    .trim();
  return { visualLength: stripped.length, hasTallMath };
}

/**
 * A4 ölçüləri (96 DPI veb pikseli): 210mm x 297mm -> 794px x 1123px
 * Kənar boşluğu: 10mm (1 sm) = 38px
 */
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const MARGIN_10MM_PX = 38;
const FOOTER_HEIGHT_PX = 26;

function sanitizeTestTitle(rawTitle: string): string {
  if (!rawTitle) return 'SUAL KİTABÇASI';
  let t = rawTitle;
  t = t.replace(/\s*[\(\[][^\)\]]*(?:sinif|profil|variant|bölmə)[^\)\]]*[\)\]]/gi, '');
  t = t.trim();
  return t || 'SUAL KİTABÇASI';
}

const fontDataUriCache = new Map<string, string>();

async function fetchAsDataUri(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  const cached = fontDataUriCache.get(url);
  if (cached) return cached;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Asset fetch failed (${resp.status}): ${url}`);
  }
  const blob = await resp.blob();
  const dataUri = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(fr.error || new Error('FileReader failed'));
    fr.readAsDataURL(blob);
  });
  fontDataUriCache.set(url, dataUri);
  return dataUri;
}

/**
 * Extracts KaTeX CSS rules cleanly (excluding Google variable fonts & Tailwind oklch rules)
 * for fallback html2canvas onclone.
 */
function extractSafePdfFontAndKatexCss(): string {
  const safeRules: string[] = [];
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | undefined;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        const text = rule.cssText || '';
        if (text.includes('Plus Jakarta')) continue;
        const isKatexFontFace =
          (rule.type === CSSRule.FONT_FACE_RULE || text.startsWith('@font-face')) &&
          text.includes('KaTeX');
        const isKatexRule = text.includes('.katex') || text.includes('KaTeX');
        if ((isKatexFontFace || isKatexRule) && !/oklch|oklab|color-mix/i.test(text)) {
          safeRules.push(text);
        }
      }
    }
  } catch { }
  return safeRules.join('\n');
}

/**
 * Extracts KaTeX CSS with @font-face font URLs embedded as base64 data URIs
 * so SVG <foreignObject> renders razor-sharp native Chromium math without network blocks.
 */
async function buildEmbeddedSvgKatexCss(): Promise<string> {
  const safeRules: string[] = [];
  const sheets = Array.from(document.styleSheets);
  for (const sheet of sheets) {
    let rules: CSSRuleList | undefined;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    if (!rules) continue;
    for (const rule of Array.from(rules)) {
      const text = rule.cssText || '';
      if (!text || text.includes('Plus Jakarta')) continue;
      const isKatexFontFace =
        (rule.type === CSSRule.FONT_FACE_RULE || text.startsWith('@font-face')) &&
        text.includes('KaTeX');
      if (isKatexFontFace) {
        const woff2Match =
          text.match(/url\(["']?([^"')]+\.woff2[^"')]*)["']?\)/i) ||
          text.match(/url\(["']?([^"')]+)["']?\)/i);
        if (woff2Match?.[1]) {
          try {
            const dataUri = await fetchAsDataUri(woff2Match[1]);
            const fmt = woff2Match[1].includes('woff2')
              ? 'woff2'
              : woff2Match[1].includes('woff')
                ? 'woff'
                : 'truetype';
            safeRules.push(text.replace(/src:\s*[^;]+;/i, `src: url("${dataUri}") format("${fmt}");`));
          } catch {
            // Skip unreachable font fallback gracefully
          }
        }
      } else if ((text.includes('.katex') || text.includes('KaTeX')) && !/oklch|oklab|color-mix/i.test(text)) {
        safeRules.push(text);
      }
    }
  }
  return safeRules.join('\n');
}

async function renderPageViaNativeSvg(
  pageEl: HTMLElement,
  pageCss: string
): Promise<string> {
  const wrapper = document.createElement('div');
  wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  wrapper.className = 'edunex-pdf-export-root';
  wrapper.style.width = `${A4_WIDTH_PX}px`;
  wrapper.style.height = `${A4_HEIGHT_PX}px`;
  wrapper.style.margin = '0';
  wrapper.style.padding = '0';
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.color = '#000000';
  wrapper.style.fontFamily = "'Segoe UI', Arial, Helvetica, sans-serif";
  wrapper.style.overflow = 'hidden';

  const styleEl = document.createElement('style');
  styleEl.textContent = pageCss;
  wrapper.appendChild(styleEl);

  const clonedPage = pageEl.cloneNode(true) as HTMLElement;
  clonedPage.style.margin = '0';

  const imgs = Array.from(clonedPage.querySelectorAll('img'));
  for (const img of imgs) {
    const src = img.getAttribute('src') || '';
    if (src && !src.startsWith('data:')) {
      const dataUri = await fetchAsDataUri(src);
      img.setAttribute('src', dataUri);
    }
  }

  wrapper.appendChild(clonedPage);

  // Strip invalid XML 1.0 control characters so SVG parses cleanly
  const xhtmlStr = new XMLSerializer()
    .serializeToString(wrapper)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${A4_WIDTH_PX}" height="${A4_HEIGHT_PX}"><foreignObject width="100%" height="100%">${xhtmlStr}</foreignObject></svg>`;
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('SVG foreignObject load timeout')), 6000);
    img.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('SVG foreignObject image render error'));
    };
    img.src = svgDataUrl;
  });

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH_PX * scale;
  canvas.height = A4_HEIGHT_PX * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);

  return canvas.toDataURL('image/png');
}

export async function exportTestToProfessionalPdf(
  questions: PdfExportQuestion[],
  options: PdfExportOptions
): Promise<PdfValidationResult> {
  const {
    testTitle,
    includeAnswerKey = true,
    includeExplanations = includeAnswerKey,
    onProgress
  } = options;

  onProgress?.(15, 'Sənədin A4 formatı və riyazi ifadələr hazırlanır...');

  const cleanTitle = sanitizeTestTitle(testTitle);

  // Off-screen full-opacity host so html2canvas captures sharp full-alpha pixels without flashing the UI
  const container = document.createElement('div');
  container.className = 'edunex-pdf-export-root';
  container.style.position = 'fixed';
  container.style.top = '0px';
  container.style.left = '-12000px';
  container.style.width = `${A4_WIDTH_PX}px`;
  container.style.opacity = '1';
  container.style.pointerEvents = 'none';
  container.style.fontFamily = "'Segoe UI', Arial, Helvetica, sans-serif";
  container.style.color = '#000000';
  container.style.backgroundColor = '#ffffff';

  const mathStyle = document.createElement('style');
  mathStyle.textContent = `
    .edunex-pdf-export-root,
    .edunex-pdf-export-root .a4-pdf-page,
    .edunex-pdf-export-root .page-content-area,
    .edunex-pdf-export-root .question-flow-item,
    .edunex-pdf-export-root .page-footer {
      box-sizing: border-box;
      -webkit-font-smoothing: antialiased;
    }
    .edunex-pdf-export-root .katex,
    .edunex-pdf-export-root .katex * {
      box-sizing: content-box !important;
      color: #000000 !important;
    }
    .edunex-pdf-export-root .katex {
      font-size: 1.06em !important;
    }
    .edunex-pdf-export-root .katex .katex-mathml {
      display: none !important;
    }
    .edunex-pdf-export-root .katex-error {
      color: #000000 !important;
      background: transparent !important;
      border: none !important;
    }
  `;
  container.appendChild(mathStyle);
  document.body.appendChild(container);

  try {
    // Ensure KaTeX math fonts and web fonts are fully loaded before layout measurement & canvas capture
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const createPageElement = (pageNum: number, isFirstPage: boolean): { pageEl: HTMLDivElement; contentEl: HTMLDivElement } => {
      const pageEl = document.createElement('div');
      pageEl.className = 'a4-pdf-page';
      pageEl.style.width = `${A4_WIDTH_PX}px`;
      pageEl.style.height = `${A4_HEIGHT_PX}px`;
      pageEl.style.padding = `${MARGIN_10MM_PX}px`;
      pageEl.style.boxSizing = 'border-box';
      pageEl.style.backgroundColor = '#ffffff';
      pageEl.style.color = '#000000';
      pageEl.style.position = 'relative';
      pageEl.style.display = 'flex';
      pageEl.style.flexDirection = 'column';
      pageEl.style.overflow = 'hidden';

      if (isFirstPage) {
        const headerEl = document.createElement('div');
        headerEl.style.display = 'flex';
        headerEl.style.justifyContent = 'space-between';
        headerEl.style.alignItems = 'baseline';
        headerEl.style.gap = '12px';
        headerEl.style.borderBottom = '2px solid #000000';
        headerEl.style.paddingBottom = '8px';
        headerEl.style.marginBottom = '14px';
        headerEl.style.flexShrink = '0';

        headerEl.innerHTML = `
          <div style="font-size: 14px; font-weight: 800; color: #000000; text-transform: uppercase; letter-spacing: 0.3px; flex: 1;">
            ${escapeHtml(cleanTitle)}
          </div>
          <div style="font-size: 11px; font-weight: 700; color: #1e293b; white-space: nowrap;">
            Şagird: ____________________________________
          </div>
        `;
        pageEl.appendChild(headerEl);
      } else {
        const miniHeaderEl = document.createElement('div');
        miniHeaderEl.style.display = 'flex';
        miniHeaderEl.style.justifyContent = 'space-between';
        miniHeaderEl.style.alignItems = 'center';
        miniHeaderEl.style.borderBottom = '1px solid #cbd5e1';
        miniHeaderEl.style.paddingBottom = '5px';
        miniHeaderEl.style.marginBottom = '12px';
        miniHeaderEl.style.fontSize = '10px';
        miniHeaderEl.style.color = '#475569';
        miniHeaderEl.style.fontWeight = '700';
        miniHeaderEl.style.flexShrink = '0';

        miniHeaderEl.innerHTML = `
          <span>${escapeHtml(cleanTitle)}</span>
          <span>BILORA TEST SİSTEMİ</span>
        `;
        pageEl.appendChild(miniHeaderEl);
      }

      const contentEl = document.createElement('div');
      contentEl.className = 'page-content-area';
      contentEl.style.flex = '1';
      contentEl.style.minHeight = '0';
      contentEl.style.display = 'flex';
      contentEl.style.flexDirection = 'column';
      contentEl.style.gap = '10px';
      contentEl.style.overflow = 'hidden';
      pageEl.appendChild(contentEl);

      const footerEl = document.createElement('div');
      footerEl.className = 'page-footer';
      footerEl.style.height = `${FOOTER_HEIGHT_PX}px`;
      footerEl.style.display = 'flex';
      footerEl.style.justifyContent = 'space-between';
      footerEl.style.alignItems = 'center';
      footerEl.style.borderTop = '1px solid #cbd5e1';
      footerEl.style.marginTop = '8px';
      footerEl.style.paddingTop = '5px';
      footerEl.style.fontSize = '10px';
      footerEl.style.color = '#475569';
      footerEl.style.fontWeight = '600';
      footerEl.style.flexShrink = '0';

      footerEl.innerHTML = `
        <span>Bilora • İmtahan Vərəqi</span>
        <span class="page-number-label">Səhifə ${pageNum}</span>
      `;
      pageEl.appendChild(footerEl);

      container.appendChild(pageEl);
      return { pageEl, contentEl };
    };

    const pages: Array<{ pageEl: HTMLDivElement; contentEl: HTMLDivElement }> = [];
    let current = createPageElement(1, true);
    pages.push(current);

    const appendBlockWithPagination = (block: HTMLElement, forceNewPage = false) => {
      if (forceNewPage && current.contentEl.children.length > 0) {
        current = createPageElement(pages.length + 1, false);
        pages.push(current);
      }

      current.contentEl.appendChild(block);

      // Actual DOM overflow check against real flex container height
      if (
        current.contentEl.scrollHeight > current.contentEl.clientHeight + 2 &&
        current.contentEl.children.length > 1
      ) {
        current.contentEl.removeChild(block);
        current = createPageElement(pages.length + 1, false);
        pages.push(current);
        current.contentEl.appendChild(block);
      }
    };

    const createQuestionCard = (q: PdfExportQuestion, index: number): HTMLDivElement => {
      const qBlock = document.createElement('div');
      qBlock.className = 'question-flow-item';
      qBlock.style.border = 'none';
      qBlock.style.padding = '0 0 6px 0';
      qBlock.style.backgroundColor = 'transparent';
      qBlock.style.boxSizing = 'border-box';

      const isClosed = isClosedQuestion(q);
      const cleanRawText = cleanQuestionTextForDisplay(q.question_text || q.question || '');
      const questionHtml = renderMathHtml(cleanRawText);

      let html = `
        <div style="display: flex; align-items: baseline; gap: 6px; font-size: 13px; font-weight: 600; color: #000000; line-height: 1.55; word-break: break-word;">
          <span style="font-weight: 800; min-width: 22px; color: #000000; flex-shrink: 0;">${index + 1}.</span>
          <div style="flex: 1; min-width: 0;">${questionHtml}</div>
        </div>
      `;

      const imgSrc = q.graph_data?.imageDataUrl || q.image_url || q.image;
      if (imgSrc) {
        html += `
          <div style="margin: 6px 0 4px 28px;">
            <img src="${imgSrc}" alt="Sual şəkli" style="max-height: 175px; max-width: 380px; width: auto; height: auto; object-fit: contain; display: block; border: 1px solid #cbd5e1; border-radius: 5px;" />
          </div>
        `;
      }

      if (isClosed && q.options) {
        const metrics = q.options.map(o => getOptionVisualMetrics(o.text || ''));
        const maxVisualLen = Math.max(...metrics.map(m => m.visualLength), 0);
        const anyTallMath = metrics.some(m => m.hasTallMath);
        const gridCols = maxVisualLen > 24 || anyTallMath ? '1fr' : 'repeat(2, minmax(0, 1fr))';

        html += `<div style="display: grid; grid-template-columns: ${gridCols}; gap: 6px 20px; margin-top: 7px; padding-left: 28px;">`;
        q.options.forEach((opt) => {
          const optCleanText = opt.text ? opt.text.replace(/^[A-E]\)\s*/i, '').trim() : '';
          const optHtml = renderMathHtml(optCleanText);
          html += `
            <div style="display: flex; align-items: baseline; gap: 6px; font-size: 12.5px; color: #0f172a; line-height: 1.45; word-break: break-word; min-width: 0;">
              <span style="font-weight: 800; color: #000000; min-width: 18px; flex-shrink: 0;">${escapeHtml(opt.id)})</span>
              <span style="flex: 1; min-width: 0;">${optHtml}</span>
            </div>
          `;
        });
        html += `</div>`;
      } else {
        html += `
          <div style="margin-top: 8px; padding-left: 28px;">
            <div style="border-bottom: 1px dotted #64748b; height: 20px;"></div>
          </div>
        `;
      }

      qBlock.innerHTML = html;
      return qBlock;
    };

    onProgress?.(35, 'Suallar oxunaqlı A4 səhifələrinə yerləşdirilir...');

    for (let i = 0; i < questions.length; i++) {
      const qCard = createQuestionCard(questions[i], i);
      appendBlockWithPagination(qCard);
    }

    // Cavab Açarı və İzahlı Həllər Bölməsi
    if (includeAnswerKey) {
      const answerHeaderAndGrid = document.createElement('div');
      answerHeaderAndGrid.style.marginTop = '10px';
      answerHeaderAndGrid.style.paddingTop = '10px';
      answerHeaderAndGrid.style.borderTop = '2px solid #000000';

      answerHeaderAndGrid.innerHTML = `
        <div style="font-size: 12.5px; font-weight: 800; color: #000000; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.3px;">
          CAVAB AÇARI
        </div>
        <div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px;">
          ${questions.map((q, idx) => {
        const closed = isClosedQuestion(q);
        const rawAns = closed
          ? (q.options?.find(o => o?.is_correct)?.id || q.correct_answer || '—')
          : (q.correct_answer || '—');
        const chipDisplay = !closed && String(rawAns).length > 18 ? 'Açıq (bax: aşağıda)' : String(rawAns);
        return `
              <div style="background: #f8fafc; padding: 5px 8px; border-radius: 4px; border: 1px solid #cbd5e1; font-size: 11.5px; color: #000000; display: flex; align-items: baseline; gap: 4px; min-width: 0; word-break: break-word;">
                <strong style="flex-shrink: 0;">${idx + 1}.</strong>
                <span style="font-weight: 700; min-width: 0;">${renderMathHtml(chipDisplay)}</span>
              </div>
            `;
      }).join('')}
        </div>
      `;

      // Start answer section on a fresh page if little space left, or flow naturally if plenty of room
      const remainingSpace = current.contentEl.clientHeight - current.contentEl.scrollHeight;
      appendBlockWithPagination(answerHeaderAndGrid, remainingSpace < 190);

      // Dinləmə mətni (əgər varsa)
      if (options.listeningPassage) {
        const passageEl = document.createElement('div');
        passageEl.style.marginTop = '8px';
        passageEl.style.padding = '8px 10px';
        passageEl.style.background = '#f8fafc';
        passageEl.style.border = '1px solid #cbd5e1';
        passageEl.style.borderRadius = '6px';
        passageEl.style.fontSize = '11px';
        passageEl.style.color = '#1e293b';
        passageEl.style.lineHeight = '1.5';
        passageEl.innerHTML = `
          <strong style="color: #000000; text-transform: uppercase;">Dinləmə Mətni (Listening Transcript):</strong>
          <div style="margin-top: 4px;">${escapeHtml(options.listeningPassage)}</div>
        `;
        appendBlockWithPagination(passageEl);
      }

      // İzahlı Cavablar və Həll Yolları (hər sual ayrı sətir kimi səhifələnir — kəsilmə olmur)
      const itemsWithSolution = questions
        .map((q, idx) => ({ q, idx }))
        .filter(({ q }) => !isClosedQuestion(q) || (includeExplanations && Boolean(q.explanation?.trim())));

      if (itemsWithSolution.length > 0) {
        const solHeader = document.createElement('div');
        solHeader.style.marginTop = '10px';
        solHeader.style.paddingBottom = '4px';
        solHeader.style.borderBottom = '1px solid #94a3b8';
        solHeader.style.fontSize = '12px';
        solHeader.style.fontWeight = '800';
        solHeader.style.color = '#000000';
        solHeader.style.textTransform = 'uppercase';
        solHeader.textContent = 'İZAHLI CAVABLAR VƏ HƏLL YOLLARI';
        appendBlockWithPagination(solHeader);

        for (const { q, idx } of itemsWithSolution) {
          const correctOpt = isClosedQuestion(q)
            ? (q.options?.find(o => o?.is_correct)?.id || q.correct_answer || '—')
            : (q.correct_answer || '—');
          const solRow = document.createElement('div');
          solRow.style.fontSize = '11.5px';
          solRow.style.color = '#0f172a';
          solRow.style.lineHeight = '1.5';
          solRow.style.padding = '5px 8px';
          solRow.style.background = '#f8fafc';
          solRow.style.borderLeft = '3px solid #334155';
          solRow.style.borderRadius = '3px';
          solRow.style.wordBreak = 'break-word';

          solRow.innerHTML = `
            <div style="font-weight: 700; color: #000000; margin-bottom: ${q.explanation ? '3px' : '0'};">
              ${idx + 1}. Düzgün cavab: <span>${renderMathHtml(String(correctOpt))}</span>
            </div>
            ${includeExplanations && q.explanation ? `<div style="color: #1e293b;">${renderMathHtml(q.explanation)}</div>` : ''}
          `;
          appendBlockWithPagination(solRow);
        }
      }
    }

    // Real validation checks
    const katexErrorsCount = container.querySelectorAll('.katex-error').length;
    const overflowDetected = pages.some(p => p.contentEl.scrollHeight > p.contentEl.clientHeight + 2);

    const totalPagesCount = pages.length;
    pages.forEach((p, idx) => {
      const label = p.pageEl.querySelector('.page-number-label');
      if (label) {
        label.textContent = `Səhifə ${idx + 1} / ${totalPagesCount}`;
      }
    });

    const embeddedSvgKatexCss = await buildEmbeddedSvgKatexCss();
    const combinedSvgPageCss = `${embeddedSvgKatexCss}\n${mathStyle.textContent || ''}`;
    const extractedKatexAndFontCss = extractSafePdfFontAndKatexCss();

    onProgress?.(65, 'Yüksək keyfiyyətli A4 PDF səhifələri hazırlanır...');

    const pdfDoc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      onProgress?.(
        Math.round(65 + ((pIdx + 1) / pages.length) * 30),
        `Səhifə ${pIdx + 1} / ${pages.length} hazırlanır...`
      );

      await new Promise(r => setTimeout(r, 15));

      const targetPageEl = pages[pIdx].pageEl;

      let imgData: string;
      try {
        imgData = await renderPageViaNativeSvg(targetPageEl, combinedSvgPageCss);
      } catch (svgErr) {
        console.warn('Native SVG render fallback to html2canvas:', svgErr);
        const canvas = await html2canvas(targetPageEl, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          imageTimeout: 5000,
          onclone: (clonedDoc) => {
            clonedDoc.documentElement.classList.remove('dark');
            clonedDoc.documentElement.style.colorScheme = 'light';
            clonedDoc.body.style.background = '#ffffff';
            clonedDoc.body.style.color = '#000000';

            // Disable app/Tailwind v4 stylesheets in the cloned document so oklch()/dark rules never break html2canvas
            clonedDoc.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
              const el = node as HTMLElement;
              if (!el.closest('.edunex-pdf-export-root')) {
                el.remove();
              }
            });

            // Re-inject clean KaTeX + @font-face rules extracted from live stylesheets
            if (extractedKatexAndFontCss) {
              const katexStyleEl = clonedDoc.createElement('style');
              katexStyleEl.textContent = extractedKatexAndFontCss;
              clonedDoc.head.appendChild(katexStyleEl);
            }

            const clonedRoot = clonedDoc.querySelector('.edunex-pdf-export-root') as HTMLElement | null;
            if (clonedRoot) {
              clonedRoot.style.left = '0px';
              clonedRoot.style.top = '0px';
            }
          }
        });
        imgData = canvas.toDataURL('image/png');
      }

      if (pIdx > 0) {
        pdfDoc.addPage('a4', 'portrait');
      }

      pdfDoc.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    }

    onProgress?.(98, 'Fayl endirilir...');

    const sanitizedFileStem = (
      cleanTitle
        .replace(/[^a-zA-Z0-9_\u00C0-\u02AF\u0400-\u04FF]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 75)
        .replace(/_+$/, '')
    ) || 'Sual_Kitabcasi';
    const fileName = `${sanitizedFileStem}.pdf`;

    try {
      const pdfBlob = pdfDoc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch {
      pdfDoc.save(fileName);
    }

    onProgress?.(100, 'Tamamlandı!');

    return {
      isValid: !overflowDetected && katexErrorsCount === 0,
      totalPages: totalPagesCount,
      totalQuestions: questions.length,
      marginsMm: 10,
      overflowDetected,
      katexErrorsCount,
      details: [
        `Uğurlu ixrac: ${totalPagesCount} səhifə, ${questions.length} sual, KaTeX xətası: ${katexErrorsCount}.`
      ]
    };
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}
