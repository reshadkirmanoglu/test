// src/lib/geminiAiService.ts
// EDUNEX - Google Gemini Canlı Süni İntellektlə Təkrarolunmaz Sual Generasiya Xidməti
// Aktiv Free Tier modellər: gemini-3.5-flash-lite, gemini-3-flash-preview, gemini-3.8-flash, gemini-3.6-flash
// 3 Bölmə: ARTİ, DİM və Hibrid üzrə ixtisaslaşmış məntiq və promptlar

import { Question, ExamModel } from '../types';
import { normalizeAiQuestionList } from './aiQuestionNormalizer';
import {
  VisualTestMode,
  VisualStyleMode,
  buildVisualDiagramPromptSection,
  buildDiagramArtistPrompt
} from './aiDiagramRenderer';
import {
  analyzeSubjectAndTopic,
  getRecentNegativeContextForPrompt,
  isQuestionRepeatedInHistory,
  recordGeneratedQuestionsToHistory,
} from './questionDiversityEngine';

export type AiTestEngineMode = 'arti' | 'dim' | 'hybrid';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const ACTIVE_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-flash-lite-latest'
] as const;

const RETIRED_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro'
]);

export interface AiApiConfig {
  provider: 'gemini' | 'openai';
  apiKey: string;
  model?: string;
}

const STORAGE_KEY_GEMINI = 'edunex_gemini_api_key';
const STORAGE_KEY_OPENAI = 'edunex_openai_api_key';
const STORAGE_KEY_PROVIDER = 'edunex_active_ai_provider';

export function resolveActiveGeminiModel(model?: string): string {
  const clean = (model || '').trim();
  if (!clean || RETIRED_GEMINI_MODELS.has(clean)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return clean;
}

export function getStoredAiConfig(): AiApiConfig {
  const provider = (localStorage.getItem(STORAGE_KEY_PROVIDER) as 'gemini' | 'openai') || 'gemini';
  const apiKey = provider === 'gemini'
    ? (localStorage.getItem(STORAGE_KEY_GEMINI) || '')
    : (localStorage.getItem(STORAGE_KEY_OPENAI) || '');
  return { provider, apiKey, model: DEFAULT_GEMINI_MODEL };
}

export function saveStoredAiConfig(config: AiApiConfig) {
  localStorage.setItem(STORAGE_KEY_PROVIDER, config.provider);
  if (config.provider === 'gemini') {
    localStorage.setItem(STORAGE_KEY_GEMINI, config.apiKey.trim());
  } else {
    localStorage.setItem(STORAGE_KEY_OPENAI, config.apiKey.trim());
  }
}

export interface LiveAiGenerationRequest {
  subject: string;
  grade: string;
  topics: string[];
  closedCount: number;
  openCount: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  examModel: ExamModel;
  mode: AiTestEngineMode;
  visualMode?: VisualTestMode;
  visualStyle?: VisualStyleMode;
  extraNegativeStems?: string[];
}

export interface LiveAiGenerationDetailedResult {
  questions: Question[];
  model: string;
  latencyMs: number;
}

/**
 * Extracts only non-thought output text from Gemini candidate parts.
 */
export function extractGeminiCandidateText(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p: any) => !p?.thought && typeof p?.text === 'string')
    .map((p: any) => p.text)
    .join('')
    .trim();
}

/**
 * Resiliently parses JSON from LLM output (strips markdown fences or surrounding prose).
 */
export function extractJsonFromAiText(rawText: string): any {
  if (!rawText || typeof rawText !== 'string') return null;
  let clean = rawText.trim();
  if (clean.startsWith('```json')) clean = clean.replace(/^```json\s*/, '');
  else if (clean.startsWith('```')) clean = clean.replace(/^```\s*/, '');
  if (clean.endsWith('```')) clean = clean.replace(/\s*```$/, '');
  clean = clean.trim().replace(
    /(\\\\)|\\(?=(?:frac|tfrac|dfrac|forall|text|textbf|textit|times|tan|theta|triangle|tau|beta|binom|neq|ne|nabla|notin|rightarrow|Rightarrow|rho|right)|u(?![0-9a-fA-F]{4})|[^"\\/bfnrtu])/g,
    (m, dbl) => (dbl ? dbl : '\\\\')
  );

  try {
    return JSON.parse(clean);
  } catch {
    const firstBracket = clean.indexOf('[');
    const firstBrace = clean.indexOf('{');
    let startIdx = -1;
    let endIdx = -1;

    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
      startIdx = firstBrace;
      endIdx = clean.lastIndexOf('}');
    } else if (firstBracket !== -1) {
      startIdx = firstBracket;
      endIdx = clean.lastIndexOf(']');
    }

    if (startIdx !== -1 && endIdx > startIdx) {
      try {
        return JSON.parse(clean.slice(startIdx, endIdx + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Extracts normalized questions array regardless of whether AI returned { questions: [...] } or [...].
 */
export function extractQuestionsArrayFromPayload(parsed: any): any[] {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.questions)) return parsed.questions;
  if (parsed && Array.isArray(parsed.items)) return parsed.items;
  return [];
}

/**
 * Shared Gemini generateContent caller across active Free Tier models with automatic fallback.
 */
export async function callGeminiGenerateContent(
  apiKey: string,
  contents: any[],
  options: {
    model?: string;
    temperature?: number;
    maxOutputTokens?: number;
    responseMimeType?: string;
    timeoutMs?: number;
  } = {}
): Promise<{ text: string; model: string; latencyMs: number; raw: any }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Google Gemini API açarı daxil edilməyib.');
  }

  const primary = resolveActiveGeminiModel(options.model);
  const candidates = [primary, ...ACTIVE_GEMINI_MODELS].filter((m, i, arr) => arr.indexOf(m) === i);
  let lastError: Error | null = null;

  for (const modelName of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
    const generationConfig: Record<string, any> = {
      temperature: options.temperature ?? 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: options.maxOutputTokens ?? 16384
    };
    if (options.responseMimeType) {
      generationConfig.responseMimeType = options.responseMimeType;
      if (options.responseMimeType === 'application/json' && modelName.startsWith('gemini-3')) {
        generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
      }
    }

    const t0 = performance.now();
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(options.timeoutMs ?? 45000),
        body: JSON.stringify({ contents, generationConfig })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const msg = errorData?.error?.message || `HTTP ${response.status}`;
        console.warn(`[Gemini API] ${modelName} xətası (${response.status}), növbəti model yoxlanılır...`, msg);
        lastError = new Error(`Model xətası (${modelName}): ${msg}`);
        continue;
      }

      const data = await response.json();
      const rawText = extractGeminiCandidateText(data);
      if (rawText) {
        return {
          text: rawText,
          model: modelName,
          latencyMs: Math.round(performance.now() - t0),
          raw: data
        };
      }
      lastError = new Error(`Model (${modelName}) boş cavab qaytardı.`);
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`[Gemini API] ${modelName} sorğusunda xəta:`, lastError.message);
    }
  }

  throw new Error(lastError?.message || 'Google Gemini API-dən cavab alına bilmədi.');
}

/**
 * Rejimə (ARTİ, DİM, Hibrid) uyğun ixtisaslaşmış unikal prompt yaradır
 */
export function buildModeSpecificPrompt(request: LiveAiGenerationRequest): string {
  const modeInstructions = {
    arti: `
SƏNİN ROLUN VƏ MİSSİYAN:
Sən Azərbaycan Respublikasının Təhsil İnstitutunun (ARTİ) milli kurrikulum və fənn standartları üzrə baş metodistisən.
MƏQSƏDİN: Şagirdlərin məntiqi, tənqidi və yaradıcı təfəkkürünü, bilikləri real həyat situasiyalarında tətbiq etmək bacarığını yoxlayan ÖYRƏDİCİ və TƏTBİQİ test sualları hazırlamaqdır.

ARTİ BÖLMƏSİNİN ƏSAS TƏLƏBLƏRİ:
1. Kurrikulum Məzmun Xətləri və Alt-standartlar: Suallar dərslik proqramının məzmun xətlərinə, idraki fəaliyyət səviyyələrinə (anlama, tətbiqetmə, təhlil) tam uyğun olmalıdır.
2. Əzbərçilikdən uzaq, tətbiq yönümlü: Şagird faktı sadəcə yaddaşdan çıxarmamalı, verilmiş şərt və ya qısa situasiyaya əsasən məntiqi nəticə çıxarmalıdır.
3. Hərtərəfli və Öyrədici İzah ("explanation"): Hər bir sualın altında ətraflı metodik izah yaz. İzahda doğru cavabın elmi/pedaqoji əsası, addım-addım həlli və digər variantların niyə yanlış olduğu aydın göstərilməlidir.
4. Riyazi və elmi simvollar: Mütləq Word Equation / KaTeX formatında dollar işarələri arasında ($ ... $) yazılmalıdır (məs: $x^2 - 4 = 0$, $\\frac{a}{b}$, $\\sqrt{81}$).
`,
    dim: `
SƏNİN ROLUN VƏ MİSSİYAN:
Sən Dövlət İmtahan Mərkəzinin (DİM) qəbul və buraxılış imtahanları üzrə elmi-metodik seminar rəhbəri və aparıcı test ekspertisən.
MƏQSƏDİN: DİM-in qəbul və buraxılış imtahanlarının ən son rəsmi modelinə tam uyğun, dəqiq və akademik imtahan standartında test sualları hazırlamaqdır.

DİM BÖLMƏSİNİN ƏSAS TƏLƏBLƏRİ:
1. DİM İmtahan Üslubu və Rəsmi Dili: Sualların şərti qısa, dəqiq, birmənalı və rəsmi imtahan dilində olmalıdır (məs: "Uyğunluğu müəyyən edin", "Doğru fikirləri seçin", "İfadənin qiymətini hesablayın").
2. Güclü və İnandırıcı Distraktorlar (Variantlar): A, B, C, D, E variantları şagirdlərin ən çox etdiyi tipik səhvlər və incə fərqlər nəzərə alınmaqla peşəkarca tərtib edilməlidir.
3. Açıq Sualların DİM Standartı: Açıq suallar üçün cavablar DİM optik cavab vərəqinə kodlaşdırıla bilən dəqiq tam və ya onluq kəsr ədəd (məs: "24", "3,5", "-12") və ya qısa dəqiq cavab formatında olmalıdır.
4. DİM Qiymətləndirmə İzahı ("explanation"): Hər sual üçün DİM meyarlarına uyğun rəsmi həll ardıcıllığı və yekun cavabın çıxarılışı qeyd olunmalıdır.
5. Riyazi və elmi simvollar: Mütləq Word Equation / KaTeX formatında dollar işarələri arasında ($ ... $) yazılmalıdır.
`,
    hybrid: `
SƏNİN ROLUN VƏ MİSSİYAN:
Sən həm ARTİ kurrikulum islahatları, həm də DİM qəbul/buraxılış imtahanı sistemi üzrə yüksək ixtisaslı baş ekspertsən.
MƏQSƏDİN: İki sistemin ən güclü cəhətlərini balanslaşdıraraq şagird üçün həm öyrədici, həm də dövlət imtahanına tam hazırlayan HİBRİD test hazırlamaqdır.

HİBRİD BÖLMƏSİNİN ƏSAS TƏLƏBLƏRİ:
1. Balanslaşdırılmış 50/50 Tərkib: Sualların təxminən 50%-i ARTİ standartına uyğun (məntiqi-tətbiqi situasiya və dərin izahlı), 50%-i isə DİM imtahan standartına uyğun (akademik imtahan dili, güclü distraktorlu qapalı və açıq hesablama) olmalıdır.
2. Vəhdət və Əhatəlilik: Şagird bu testlə həm mövzunun məntiqi mahiyyətini dərindən mənimsəyir, həm də real DİM imtahanında qarşılaşacağı formatla sınaqdan keçir.
3. Hər iki istiqamət üçün aydın metodik izah ("explanation") təqdim olunmalıdır.
4. Riyazi və elmi simvollar: Mütləq Word Equation / KaTeX formatında dollar işarələri arasında ($ ... $) yazılmalıdır.
`
  };

  const selectedInstruction = modeInstructions[request.mode] || modeInstructions.hybrid;
  const analysis = analyzeSubjectAndTopic(request.subject, request.topics[0] || '');
  const recentNegative = getRecentNegativeContextForPrompt(request.subject, 20);
  const extraNegative = (request.extraNegativeStems || [])
    .slice(-20)
    .map((s, i) => `${i + 1}. ${s.slice(0, 140)}`)
    .join('\n');
  const combinedNegative = [recentNegative, extraNegative].filter(Boolean).join('\n');
  const diversityNonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const totalCount = request.closedCount + request.openCount;
  const visualDirective = buildVisualDiagramPromptSection(
    request.visualMode || 'none',
    totalCount,
    request.visualStyle || '3d'
  );
  const hasVisuals = Boolean(request.visualMode && request.visualMode !== 'none');
  const svgSchemaField = hasVisuals
    ? `\n      "needs_visual": true,\n      "visual_spec": "3D kölgəli görüntü: ...",`
    : '';

  const openInstruction = request.openCount > 0
    ? `
AÇIQ SUALLAR ÜÇÜN FORMAT QAYDASI (${request.openCount} ədəd):
- Açıq suallarda "question_type": "numeric" (və ya humanitar fənlərdə "open_ended"), "options": [] (boş massiv) və dəqiq "correct_answer" (məs: "12" və ya qısa açar cavab) yaz, "points": 2.`
    : '';

  return `
${selectedInstruction}

SESSİYA UNİKALLIQ KODU: ${diversityNonce}
MÖVZU TƏHLİLİ VƏ TƏLƏB OLUNAN SUAL MÜXTƏLİFLİYİ (${request.subject}):
- Aşağıdakı yanaşmaları suallar arasında bərabər bölüşdür: ${analysis.angles.join(', ')}.
- QƏTİ QADAĞA: Yalnız rəqəmləri və ya sözləri dəyişdirməklə eyni sual qəlibini təkrarlama! Hər sual fərqli bilik, fərqli sual strukturu və fərqli həll üsulu yoxlamalıdır.
- Sual mətnində [Mövzu], [Bölmə], [DİM], [ARTİ] kimi etiketlər və ya başlanğıcda "1." kimi nömrə yazma!
- JSON MƏTNİNDƏ LaTeX QAYDASI: Bütün LaTeX komandalarının qarşısında İKİLİ backslash yaz (məs: "$\\\\frac{a}{b}$", "$\\\\sqrt{x}$", "$\\\\cdot$").
${visualDirective}
${combinedNegative ? `\nƏVVƏLKİ TESTLƏRDƏ İSTİFADƏ OLUNMUŞ SUALLAR (BUNLARI VƏ OXŞARLARINI TƏKRAR YARATMA):\n${combinedNegative}\n` : ''}

TEST PARAMETRLƏRİ:
- SEÇİLMİŞ BÖLMƏ: ${request.mode.toUpperCase()}
- FƏNN: ${request.subject}
- SİNİF: ${request.grade}
- MÖVZULAR: ${request.topics.slice(0, 15).join(', ')}
- İMTAHAN MODELİ: ${request.examModel}
- ÇƏTİNLİK DƏRƏCƏSİ: ${request.difficulty}
- CƏMİ SUAL SAYI: ${totalCount} (Dəqiq ${request.closedCount} qapalı + ${request.openCount} açıq sual)
- QAPALI TEST SUALLARININ SAYI: ${request.closedCount} ("question_type": "single_choice", hər biri A, B, C, D, E 5 variantlı, yalnız 1 doğru cavabla)
- AÇIQ SUALLARIN SAYI: ${request.openCount}
${openInstruction}

TƏLƏB OLUNAN ÇIXIŞ FORMATI:
YALNIZ aşağıdakı strukturda təmiz JSON obyekti qaytar, heç bir əlavə giriş və ya sonluq mətni yazma:

{
  "questions": [
    {
      "number": 1,
      "question_text": "Sual mətni...",${svgSchemaField}
      "question_type": "single_choice",
      "explanation": "Doğru cavabın ətraflı addım-addım həlli və niyə bu variant olduğu (cavab seçməzdən əvvəl dəqiq hesabla)...",
      "options": [
        {"id": "A", "text": "Variant A mətni", "is_correct": true},
        {"id": "B", "text": "Variant B mətni", "is_correct": false},
        {"id": "C", "text": "Variant C mətni", "is_correct": false},
        {"id": "D", "text": "Variant D mətni", "is_correct": false},
        {"id": "E", "text": "Variant E mətni", "is_correct": false}
      ],
      "correct_answer": "A",
      "topic": "${request.topics[0] || request.subject}",
      "difficulty": "medium",
      "points": 1
    }
  ]
}
`;
}

/**
 * Aktiv Free-Tier Gemini modelləri vasitəsilə suallar generasiya edir (model və gecikmə məlumatı ilə).
 */
export async function generateQuestionsWithGeminiDetailed(
  request: LiveAiGenerationRequest,
  apiKey: string
): Promise<LiveAiGenerationDetailedResult> {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Google Gemini API açarı daxil edilməyib. Zəhmət olmasa tənzimləmələrdən API açarını daxil edin.');
  }

  const cleanKey = apiKey.trim();
  const modeBadge = request.mode === 'arti' ? 'ARTİ' : request.mode === 'dim' ? 'DİM' : 'Hibrid';
  const totalRequested = Math.max(1, request.closedCount + request.openCount);
  const MAX_BATCH = 12;

  const batches: Array<{ closed: number; open: number }> = [];
  let remClosed = Math.max(0, request.closedCount);
  let remOpen = Math.max(0, request.openCount);

  while (remClosed + remOpen > 0) {
    const batchClosed = Math.min(remClosed, MAX_BATCH);
    remClosed -= batchClosed;
    const roomLeft = MAX_BATCH - batchClosed;
    const batchOpen = Math.min(remOpen, roomLeft);
    remOpen -= batchOpen;
    batches.push({ closed: batchClosed, open: batchOpen });
  }

  const allCollected: Question[] = [];
  const usedStems: string[] = [...(request.extraNegativeStems || [])];
  let lastModel = DEFAULT_GEMINI_MODEL;
  let totalLatencyMs = 0;

  for (const batch of batches) {
    const prompt = buildModeSpecificPrompt({
      ...request,
      closedCount: batch.closed,
      openCount: batch.open,
      extraNegativeStems: usedStems
    });

    const res = await callGeminiGenerateContent(
      cleanKey,
      [{ parts: [{ text: prompt }] }],
      {
        temperature: 0.75,
        maxOutputTokens: 16384,
        responseMimeType: 'application/json'
      }
    );

    lastModel = res.model;
    totalLatencyMs += res.latencyMs;

    const parsed = extractJsonFromAiText(res.text);
    const list = extractQuestionsArrayFromPayload(parsed);
    const normalized = normalizeAiQuestionList(list, {
      subject: request.subject,
      grade: request.grade,
      examModel: request.examModel,
      topics: request.topics,
      modeBadge,
      sourcePrefix: `gemini-${request.mode}`
    });

    for (const q of normalized) {
      allCollected.push(q);
      usedStems.push(q.question_text);
    }
  }

  if (allCollected.length === 0) {
    throw new Error('AI cavabında etibarlı sual və düzgün cavab variantları tapılmadı.');
  }

  const deduped = allCollected.filter((q) => !isQuestionRepeatedInHistory(q.question_text, request.subject));
  const finalQuestions = (deduped.length > 0 ? deduped : allCollected).slice(0, totalRequested);
  recordGeneratedQuestionsToHistory(finalQuestions, request.subject, request.topics[0] || '');

  return {
    questions: finalQuestions,
    model: lastModel,
    latencyMs: totalLatencyMs
  };
}

/**
 * Tək sual üçün birbaşa brauzer API açarı ilə 3D/2D vektor diaqram yaradır.
 */
export async function generateDiagramWithGemini(
  apiKey: string,
  params: {
    questionText: string;
    options?: Array<{ id?: string; text?: string }>;
    visualSpec?: string;
    visualStyle?: VisualStyleMode;
    subject?: string;
    grade?: string;
  }
): Promise<{ success: boolean; svg_diagram?: string; model?: string; error?: string }> {
  try {
    const prompt = buildDiagramArtistPrompt(params);
    const res = await callGeminiGenerateContent(
      apiKey.trim(),
      [{ parts: [{ text: prompt }] }],
      {
        model: 'gemini-3-flash-preview',
        temperature: 0.45,
        maxOutputTokens: 12288,
        responseMimeType: 'application/json'
      }
    );
    const parsed = extractJsonFromAiText(res.text);
    const svgDiagram = parsed?.svg_diagram || parsed?.svg || res.text.match(/<svg[\s\S]*?<\/svg>/i)?.[0] || '';
    if (!svgDiagram || !/<svg[\s\S]*?<\/svg>/i.test(svgDiagram)) {
      return { success: false, error: 'Diaqram SVG formatında alınmadı.' };
    }
    return { success: true, svg_diagram: svgDiagram, model: res.model };
  } catch (err: any) {
    return { success: false, error: err.message || 'Gemini diaqram xətası.' };
  }
}

/**
 * Aktiv Free-Tier Gemini modelləri vasitəsilə suallar generasiya edir.
 */
export async function generateQuestionsWithGemini(
  request: LiveAiGenerationRequest,
  apiKey: string
): Promise<Question[]> {
  const result = await generateQuestionsWithGeminiDetailed(request, apiKey);
  return result.questions;
}
