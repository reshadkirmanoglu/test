// src/lib/aiQuestionNormalizer.ts
// AI tərəfindən qaytarılan sual və cavab variantlarını təhlükəsiz normallaşdıran və doğrulayan modul

import { Question, QuestionOption, ExamModel } from '../types';
import { svgToDataUrl } from './aiDiagramRenderer';

export interface NormalizeAiContext {
  subject: string;
  grade: string;
  examModel: ExamModel;
  topics: string[];
  modeBadge: string;
  sourcePrefix?: string;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

function resolveVisualMeta(rawItem: any): {
  imageUrl?: string;
  needsVisual?: boolean;
  visualSpec?: string;
} {
  const explicitImg = typeof rawItem?.image_url === 'string' ? rawItem.image_url.trim() : '';
  const rawSvg = rawItem?.svg_diagram ?? rawItem?.svg ?? rawItem?.diagram_svg;
  const svgUrl = typeof rawSvg === 'string' && rawSvg.trim() ? (svgToDataUrl(rawSvg) || undefined) : undefined;
  const visualSpec = typeof rawItem?.visual_spec === 'string' && rawItem.visual_spec.trim()
    ? rawItem.visual_spec.trim()
    : undefined;
  const needsVisual =
    rawItem?.needs_visual === true ||
    rawItem?.needs_visual === 'true' ||
    Boolean(visualSpec) ||
    Boolean(explicitImg || svgUrl);
  return {
    imageUrl: explicitImg || svgUrl,
    needsVisual,
    visualSpec
  };
}

/**
 * AI-dən gələn raw sual obyektini yoxlayır, variantları və düzgün cavabı müəyyənləşdirir.
 * Natamam və ya xətalı struktura görə heç vaxt undefined.is_correct xətası vermir.
 */
export function normalizeSingleAiQuestion(
  rawItem: any,
  idx: number,
  ctx: NormalizeAiContext
): Question | null {
  if (!rawItem || typeof rawItem !== 'object') {
    return null;
  }

  const rawText = String(rawItem.question_text ?? rawItem.question ?? rawItem.text ?? '').trim();
  if (!rawText) {
    return null;
  }

  const rawType = String(rawItem.question_type ?? rawItem.type ?? 'single_choice').toLowerCase();
  const isOpen =
    rawType === 'numeric' ||
    rawType === 'open_numerical' ||
    rawType === 'open_ended' ||
    rawType === 'situation';

  const parsedGrade = parseInt(String(ctx.grade || '').replace(/[^0-9]/g, ''), 10) || 9;
  const prefix = ctx.sourcePrefix || 'ai';
  const rawCorrectVal = rawItem.correct_answer ?? rawItem.answer;
  const visualMeta = resolveVisualMeta(rawItem);

  if (isOpen) {
    const ansText = String(rawCorrectVal ?? '').trim();
    if (!ansText && rawType !== 'situation') {
      return null;
    }
    return {
      id: `${prefix}-${Date.now()}-${idx + 1}-${Math.random().toString(36).substring(2, 6)}`,
      subject: ctx.subject,
      topic: rawItem.topic || ctx.topics[0] || ctx.subject,
      grade: parsedGrade,
      exam_model: ctx.examModel,
      question_text: rawText,
      question_type: rawType === 'situation' ? 'situation' : rawType === 'open_ended' ? 'open_ended' : 'numeric',
      image_url: visualMeta.imageUrl,
      needs_visual: visualMeta.needsVisual,
      visual_spec: visualMeta.visualSpec,
      options: [],
      correct_answer: ansText || '0',
      explanation:
        rawItem.explanation ||
        `Bu sual ${ctx.modeBadge} standartlarına uyğun olaraq ${ctx.subject} proqramı əsasında hazırlanmışdır.`,
      points: Number(rawItem.points) > 0 ? Number(rawItem.points) : 2,
      order_index: idx
    };
  }

  // Qapalı sual üçün variantları təhlükəsiz normallaşdır
  const rawOptions = Array.isArray(rawItem.options) ? rawItem.options : [];
  const cleanedOptions: QuestionOption[] = [];

  for (let i = 0; i < rawOptions.length && cleanedOptions.length < 5; i++) {
    const opt = rawOptions[i];
    if (opt === null || opt === undefined) continue;

    const letter = LETTERS[cleanedOptions.length];
    if (typeof opt === 'string') {
      const cleanStr = opt.replace(/^[A-E]\)\s*/i, '').trim();
      if (cleanStr) {
        cleanedOptions.push({
          id: letter,
          text: cleanStr,
          is_correct: false
        });
      }
    } else if (typeof opt === 'object') {
      const optIdRaw = String(opt.id || letter).trim().toUpperCase();
      const optId = /^[A-E]$/.test(optIdRaw) ? optIdRaw : letter;
      const optText = String(opt.text ?? opt.label ?? opt.value ?? '').trim();
      if (!optText) continue;

      const explicitCorrect =
        opt.is_correct === true ||
        opt.is_correct === 1 ||
        String(opt.is_correct).toLowerCase() === 'true';

      cleanedOptions.push({
        id: optId,
        text: optText,
        is_correct: explicitCorrect
      });
    }
  }

  // Ən azı 2 etibarlı variant olmalıdır
  if (cleanedOptions.length < 2) {
    return null;
  }

  // Düzgün cavabın müəyyənləşdirilməsi (sadəcə false qoyulmur!)
  let correctIndex = cleanedOptions.findIndex(o => o.is_correct === true);

  if (correctIndex === -1 && rawCorrectVal !== undefined && rawCorrectVal !== null) {
    const rawAns = String(rawCorrectVal).trim();
    const cleanLetterMatch = rawAns.toUpperCase().match(/^([A-E])[\)\.\:]?$/);

    if (cleanLetterMatch) {
      const targetLetter = cleanLetterMatch[1];
      correctIndex = cleanedOptions.findIndex(o => o.id.toUpperCase() === targetLetter);
    }

    if (correctIndex === -1) {
      // Mətnə görə uyğun variantı tap
      const lowerAns = rawAns.toLowerCase();
      correctIndex = cleanedOptions.findIndex(
        o => o.text.toLowerCase() === lowerAns || o.text.toLowerCase().includes(lowerAns)
      );
    }

    if (correctIndex === -1 && /^[1-5]$/.test(rawAns)) {
      const numIdx = parseInt(rawAns, 10) - 1;
      if (numIdx >= 0 && numIdx < cleanedOptions.length) {
        correctIndex = numIdx;
      }
    }
  }

  // Əgər hələ də düzgün cavab müəyyən olunmayıbsa, sualı etibarsız say (yenidən generasiya/ehtiyat üçün)
  if (correctIndex === -1) {
    return null;
  }

  const normalizedOptions: QuestionOption[] = cleanedOptions.map((o, i) => ({
    id: LETTERS[i] || o.id,
    text: o.text,
    is_correct: i === correctIndex
  }));

  const finalCorrectLetter = normalizedOptions[correctIndex]?.id || 'A';

  return {
    id: `${prefix}-${Date.now()}-${idx + 1}-${Math.random().toString(36).substring(2, 6)}`,
    subject: ctx.subject,
    topic: rawItem.topic || ctx.topics[0] || ctx.subject,
    grade: parsedGrade,
    exam_model: ctx.examModel,
    question_text: rawText,
    question_type: 'single_choice',
    image_url: visualMeta.imageUrl,
    needs_visual: visualMeta.needsVisual,
    visual_spec: visualMeta.visualSpec,
    options: normalizedOptions,
    correct_answer: finalCorrectLetter,
    explanation:
      rawItem.explanation ||
      `Bu sual ${ctx.modeBadge} standartlarına uyğun olaraq ${ctx.subject} proqramı əsasında tərtib edilmişdir.`,
    points: Number(rawItem.points) > 0 ? Number(rawItem.points) : 1,
    order_index: idx
  };
}

/**
 * Bütün sual siyahısını normallaşdırır, natamam sualları çıxarır.
 */
export function normalizeAiQuestionList(
  rawList: any,
  ctx: NormalizeAiContext
): Question[] {
  if (!Array.isArray(rawList)) return [];
  const result: Question[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const normalized = normalizeSingleAiQuestion(rawList[i], result.length, ctx);
    if (normalized) {
      result.push(normalized);
    }
  }
  return result;
}
