// src/lib/aiDiagramRenderer.ts
// EDUNEX - AI tərəfindən yaradılan 3D / 2D təhsil illüstrasiyalarını (<svg>) sanitizasiya edir,
// sual verilənlərinə uyğun dəqiq Unicode simvollarla bəzəyir və yüksək keyfiyyətli 2x PNG-ə çevirir.

import { Question } from '../types';

export type VisualTestMode = 'none' | 'mixed' | 'visual';
export type VisualStyleMode = 'auto' | '3d' | 'technical';

const DEFAULT_W = 540;
const DEFAULT_H = 310;

/**
 * Mərhələ 1 (Sual + Vizual Spesifikasiya) üçün AI təlimatı qurur.
 * Ağıllı 2-mərhələli axın: əvvəlcə sual + dəqiq "visual_spec" təsviri yazılır,
 * sonra yüksək səviyyəli rəssam model hər sual üçün fərdi 3D/2D təsvir çəkir.
 */
export function buildVisualDiagramPromptSection(
  visualMode: VisualTestMode = 'none',
  totalCount = 5,
  visualStyle: VisualStyleMode = '3d'
): string {
  if (visualMode === 'none') return '';

  const ratioInstruction =
    visualMode === 'visual'
      ? `HƏR BİR SUALDA (${totalCount} sualın HAMISINDA) mütləq "needs_visual": true və ətraflı "visual_spec" olmalıdır. Sual "Verilmiş şəkilə / diaqrama / sxemə əsasən..." üslubunda qurulmalıdır.`
      : `Sualların təxminən YARISINDA (ən azı ${Math.max(1, Math.ceil(totalCount / 2))} sualda) "needs_visual": true və ətraflı "visual_spec" olmalıdır; qalanlarında "needs_visual": false yaz.`;

  const styleNote =
    visualStyle === '3d'
      ? `Üslub: Həcmli 3D fəza fiqurları, 3D realistik laboratoriya/fizika qurğuları, 3D anatomik/coğrafi kəsiklər (və yalnız funksiya tələb etdikdə koordinat qrafiki).`
      : visualStyle === 'technical'
        ? `Üslub: Dəqiq texniki 2D sxem, həndəsi çertyoj və koordinat qrafikləri.`
        : `Üslub: Mövzuya ən uyğun formatı seç (fəza/fizika/biologiya/kimya/real səhnələr üçün 3D həcmli təsvir, tənlik/funksiya üçün koordinat qrafiki, planimetriya üçün dəqiq çertyoj).`;

  return `
ŞƏKİLLİ / 3D SUAL VƏ VİZUAL SPESİFİKASİYA TƏLƏBİ (ÇOX VACİB):
${ratioInstruction}
${styleNote}
- "visual_spec" sahəsində şəkildə nəyin çəkilməli olduğunu tam detalı ilə yaz:
  1) Sualda olan BÜTÜN ədədi qiymətlər, təpə hərfləri, bucaqlar, qüvvələr, ölçülər və nisbətlər (məs: "Düz dairəvi konus: oturacaq radiusu R = 6 sm, hündürlük H = 8 sm, doğuran l = ?, 3D kölgəli görüntü").
  2) Axtarılan kəmiyyət heç vaxt açıq yazılmasın — "?", "x", "y" və ya rəqəm nişanları ("1", "2") ilə göstərilsin.
  3) Sadə mətn qutusu istəmə — real həndəsi fiqur, 3D cisim, koordinat sistemi, tərəzi/dövrə/hüceyrə/relyef səhnəsi tələb et!
- QEYD: Bu mərhələdə hələ böyük SVG kodu yazmağa ehtiyac yoxdur; yalnız dəqiq "needs_visual" və "visual_spec" qaytar.
`;
}

/**
 * Mərhələ 2 (Dedicated Visual Artist) üçün 3D/2D dəqiq illüstrasiya promptunu qurur.
 */
export function buildDiagramArtistPrompt(params: {
  questionText: string;
  options?: Array<{ id?: string; text?: string }>;
  visualSpec?: string;
  visualStyle?: VisualStyleMode;
  subject?: string;
  grade?: string;
}): string {
  const {
    questionText,
    options = [],
    visualSpec = '',
    visualStyle = '3d',
    subject = 'Ümumi',
    grade = '9-cu sinif'
  } = params;

  const optsList = options.length
    ? `\nSUAL VARİANTLARI (bunlardakı DÜZGÜN CAVABI şəkildə açıq YAZMA):\n${options.map(o => `${o.id}) ${o.text}`).join('\n')}`
    : '';

  const styleBlock =
    visualStyle === 'technical'
      ? `DİM rəsmi dərslik üslubunda təmiz 2D çertyoj/sxem çək: dəqiq xətlər, oxlar, ölçü ştrixləri, koordinat şəbəkəsi, təmiz rəng vurğuları.`
      : `**3D HƏCMLİ, KÖLGƏLİ VƏ REALİSTİK** təhsil illüstrasiyası çək:
  - <defs> daxilində ən azı 4 ədəd <linearGradient>, <radialGradient> və <filter id='ds'> (yumşaq kölgə) istifadə et!
  - Stereometriya/Fəza cisimlərində (kub, prizma, piramida, silindr, konus, kürə, kəsik konus) perspektiv proyeksiyalı üzlər, işıqlı-kölgəli qradientlər, arxa gizli tillər (stroke-dasharray='5,5') və döşəmə kölgəsi çək.
  - Fizika/Kimya/Biologiya/Coğrafiya suallarında real 3D obyektlər (mail müstəvi üzərində 3D taxta blok və çarx, 3D linza/prizma şüaları, 3D şüşə kolba və maye meniski, 3D hüceyrə/orqan kəsiyi, 3D vulkan/relyef layları, real saat/ölçü qabı/tərəzi) çək.
  - Yalnız sırf funksiya qrafiki / planimetriya suallarında dəqiq 2D oxlar/çertyoj çək (3D kölgəli vurğularla).`;

  return `
Sən yüksək səviyyəli 3D elmi illüstrator və Azərbaycan DİM dərslik dizaynerisən.
Aşağıdakı ${grade} «${subject}» sualını TAM əhatə edən, sualda qeyd olunan BÜTÜN verilənləri və şərtləri 100% DƏQİQ əks etdirən SVG illüstrasiyası yarat:

SUAL MƏTNİ:
"${questionText.trim()}"
${visualSpec ? `\nVİZUAL SPESİFİKASİYA:\n${visualSpec.trim()}\n` : ''}${optsList}

RƏSM ÜSLUBU VƏ KEYFİYYƏT QAYDALARI:
${styleBlock}

MƏCBURİ TEXNİKİ QAYDALAR:
1. Yalnız tək "svg_diagram" sahəsi olan təmiz JSON qaytar: {"svg_diagram": "<svg ...>...</svg>"}.
2. SVG kökü: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 540 310'>".
3. JSON xətası olmasın deyə SVG atributlarında YALNIZ TƏK DIRNAQ (') istifadə et.
4. İlk element mütləq ağ fon olsun: <rect width='540' height='310' fill='#ffffff'/>; əsas fiqur və təsvir sahənin 85%-ni doldursun (boş kənarlar qoyma!).
5. Sualda verilən HƏR BİR rəqəm, ölçü, bucaq, təpə hərfi (A, B, C, D...), vektor adı və əlaqə şəkildə ÖZ DƏQİQ YERİNDƏ göstərilsin!
6. SVG <text> teqlərinin içində xam LaTeX (\\frac, \\sqrt, ^2, _1) YAZMA — yalnız təmiz Unicode işlət (√48, x², x₁, 90°, α, ∠ABC, μ, π).
7. Şəkildə heç vaxt düsturlu ipucu ("S = πRl" kimi) və ya axtarılan düzgün cavabı açıq YAZMA — axtarılan yerlərə '?', 'x', yaxud '1', '2' yaz!
8. Cəbr/tənlik məsələlərində qutuya mətn yazıb keçmə — tərəzi, koordinat qrafiki, sahə bölünməsi və ya həndəsi model çək.
9. YAZI ÖLÇÜSÜ VƏ SƏLİQƏ (ÇOX VACİB): Yazılar incə, zərif, lakin kristal kimi net və oxunaqlı olsun: font-family='Segoe UI, Arial, sans-serif', font-size='13' - '15', font-weight='500' (qalın və kobud şrift işlətmə!). Qutuların/dairələrin ölçüsünü mətnə görə geniş götür ki, yazı heç vaxt qutudan kənara çıxmasın. Birləşdirici xətləri və oxları ƏVVƏLCƏ çək, qutuları və yazıları SONRA çək ki, xətlər yazının üstündən keçməsin!
`;
}

const SVG_SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', 'n': 'ⁿ'
};

const SVG_SUBSCRIPTS: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'k': 'ₖ',
  'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ', 'o': 'ₒ', 'p': 'ₚ',
  'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'x': 'ₓ'
};

function prettifySvgLabelText(raw: string): string {
  let s = raw.replace(/\$/g, '');
  s = s
    .replace(/\\(?:text|mathrm|textbf|textit)\{([^}]*)\}/g, '$1')
    .replace(/\\[dt]?frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\[3\]\{([^}]+)\}/g, '∛($1)')
    .replace(/\\sqrt\{([a-zA-Z0-9]+)\}/g, '√$1')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\degree/g, '°')
    .replace(/\\angle/g, '∠')
    .replace(/\\(?:times|cdot)/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\(?:leq?|le)/g, '≤')
    .replace(/\\(?:geq?|ge)/g, '≥')
    .replace(/\\(?:neq?|ne)/g, '≠')
    .replace(/\\mu/g, 'μ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\pi/g, 'π')
    .replace(/\\theta/g, 'θ')
    .replace(/\\infty/g, '∞')
    .replace(/\^\{([0-9+\-n]+)\}|\^([0-9n])/g, (_, grp, single) => {
      const chars = (grp || single || '').split('');
      return chars.map((c: string) => SVG_SUPERSCRIPTS[c] || c).join('');
    })
    .replace(/_\{([0-9aehiklmnoprstx]+)\}|_([0-9aehiklmnoprstx])(?![a-zA-Z])/g, (_, grp, single) => {
      const chars = (grp || single || '').split('');
      return chars.map((c: string) => SVG_SUBSCRIPTS[c] || c).join('');
    });
  return s;
}

/**
 * Parses SVG viewBox dimensions safely.
 */
function parseSvgDimensions(svg: string): { width: number; height: number } {
  const viewBoxMatch = svg.match(/viewBox\s*=\s*['"]([^'"]+)['"]/i);
  if (viewBoxMatch?.[1]) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { width: Math.round(parts[2]), height: Math.round(parts[3]) };
    }
  }
  return { width: DEFAULT_W, height: DEFAULT_H };
}

/**
 * Strips scripts/event handlers and guarantees safe standalone SVG markup with a white background.
 */
export function sanitizeSvgMarkup(rawSvg: string): string | null {
  if (!rawSvg || typeof rawSvg !== 'string') return null;

  const trimmed = rawSvg.trim();
  const match = trimmed.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;

  let svg = match[0];

  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|xlink:href)\s*=\s*(?:"(?:javascript:|https?:|\/\/)[^"]*"|'(?:javascript:|https?:|\/\/)[^']*')/gi, '');

  svg = svg.replace(/^<svg([^>]*)>/i, (_, attrs: string) => {
    let cleanAttrs = attrs || '';
    if (!/xmlns\s*=/i.test(cleanAttrs)) {
      cleanAttrs += " xmlns='http://www.w3.org/2000/svg'";
    }
    if (!/viewBox\s*=/i.test(cleanAttrs)) {
      cleanAttrs += ` viewBox='0 0 ${DEFAULT_W} ${DEFAULT_H}'`;
    }
    return `<svg${cleanAttrs}>`;
  });

  const { width: vbW, height: vbH } = parseSvgDimensions(svg);

  const hasWhiteBg = /<rect[^>]*(?:width=['"]100%['"]|fill=['"]#fff(?:fff)?['"]|fill=['"]white['"])/i.test(svg.slice(0, 350));
  if (!hasWhiteBg) {
    svg = svg.replace(/^(<svg[^>]*>)/i, `$1<rect width='${vbW}' height='${vbH}' fill='#ffffff'/>`);
  }

  // Keep refined, thin-medium crisp typography (no oversized chunky bold bloating outside boxes)
  const minLabelPx = 12;

  svg = svg.replace(/<text([^>]*)>([\s\S]*?)<\/text>/gi, (_, attrs: string, inner: string) => {
    const cleanInner = inner.includes('<') ? inner : prettifySvgLabelText(inner);

    let nextAttrs = attrs || '';
    const fsAttrMatch = nextAttrs.match(/font-size\s*=\s*['"](\d+(?:\.\d+)?)(?:px)?['"]/i);
    if (fsAttrMatch) {
      const currentFs = parseFloat(fsAttrMatch[1]);
      if (currentFs < minLabelPx) {
        nextAttrs = nextAttrs.replace(/font-size\s*=\s*['"][^'"]+['"]/i, `font-size='${minLabelPx}'`);
      }
    } else if (!/font-size\s*:/i.test(nextAttrs)) {
      nextAttrs += ` font-size='13.5'`;
    }

    // Replace heavy bold with clean medium weight unless explicitly kept subtle
    if (/font-weight\s*=\s*['"](?:bold|800|900)['"]/i.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(/font-weight\s*=\s*['"][^'"]+['"]/i, "font-weight='600'");
    } else if (!/font-weight\s*=/i.test(nextAttrs)) {
      nextAttrs += " font-weight='500'";
    }

    if (!/font-family\s*=/i.test(nextAttrs)) {
      nextAttrs += " font-family='Segoe UI, Arial, sans-serif'";
    }
    if (!/text-rendering\s*=/i.test(nextAttrs)) {
      nextAttrs += " text-rendering='geometricPrecision'";
    }

    const hasLightFill = /fill\s*=\s*['"](?:#fff(?:fff)?|white|#f8fafc|#f1f5f9|#e2e8f0)['"]/i.test(nextAttrs);
    const haloAttr =
      /paint-order|stroke\s*=/i.test(nextAttrs) || hasLightFill
        ? nextAttrs
        : `${nextAttrs} paint-order='stroke' stroke='#ffffff' stroke-opacity='0.85' stroke-width='2' stroke-linejoin='round'`;
    return `<text${haloAttr}>${cleanInner}</text>`;
  });

  return svg;
}

function utf8ToBase64(str: string): string {
  if (typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
  return Buffer.from(str, 'utf8').toString('base64');
}

function decodeSvgBase64ToText(dataUrl: string): string | null {
  try {
    const b64 = dataUrl.replace(/^data:image\/svg\+xml;base64,/i, '');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Converts raw SVG markup into a safe `data:image/svg+xml;base64,...` URI.
 */
export function svgToDataUrl(rawSvg: string): string | null {
  const clean = sanitizeSvgMarkup(rawSvg);
  if (!clean) return null;
  return `data:image/svg+xml;base64,${utf8ToBase64(clean)}`;
}

/**
 * Converts SVG markup or `data:image/svg+xml` URI to crisp 2x PNG (`data:image/png;base64,...`)
 * preserving the SVG viewBox aspect ratio dynamically.
 */
export async function rasterizeSvgToPngDataUrl(
  svgOrDataUrl: string
): Promise<string> {
  if (!svgOrDataUrl) return '';

  let rawMarkup: string | null = null;
  let dataUrl = svgOrDataUrl;
  if (svgOrDataUrl.startsWith('data:image/svg+xml;base64,')) {
    rawMarkup = decodeSvgBase64ToText(svgOrDataUrl);
  } else if (!svgOrDataUrl.startsWith('data:image/')) {
    rawMarkup = sanitizeSvgMarkup(svgOrDataUrl);
    if (!rawMarkup) return '';
    dataUrl = `data:image/svg+xml;base64,${utf8ToBase64(rawMarkup)}`;
  }

  const dims = rawMarkup ? parseSvgDimensions(rawMarkup) : { width: DEFAULT_W, height: DEFAULT_H };
  const targetW = Math.min(1600, Math.max(1080, Math.round(dims.width * 2.5)));
  const targetH = Math.round((targetW * dims.height) / dims.width);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return dataUrl;
  }

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('SVG diagram load timeout')), 5000);
      img.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error('SVG diagram decode failed'));
      };
      img.src = dataUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/png');
  } catch {
    return dataUrl;
  }
}

/**
 * Rasterizes any SVG data-URL visuals in a question batch into PNG data URLs in parallel.
 */
export async function rasterizeQuestionVisuals(questions: Question[]): Promise<Question[]> {
  return Promise.all(
    questions.map(async (q) => {
      if (q.image_url && q.image_url.startsWith('data:image/svg+xml')) {
        const pngUrl = await rasterizeSvgToPngDataUrl(q.image_url);
        return { ...q, image_url: pngUrl || q.image_url };
      }
      return q;
    })
  );
}
