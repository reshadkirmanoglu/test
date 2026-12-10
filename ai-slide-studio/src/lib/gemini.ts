import { GoogleGenAI, Type } from '@google/genai';
import type { GenerateRequest, LayoutType, Presentation, QuizQuestion, Slide } from '../types';
import { uid } from './storage';

const LAYOUTS: LayoutType[] = ['title', 'bullet_points', 'two_column', 'quote_highlight', 'quiz'];

/** Sinif səviyyəsinə görə dil və mürəkkəblik təlimatı */
function gradeGuidance(grade: string): string {
  const n = parseInt(grade, 10);
  if (grade === 'Universitet') {
    return 'Auditoriya universitet tələbələridir: elmi terminologiyadan sərbəst istifadə et, anlayışların dərin mexanizmlərini, səbəb-nəticə əlaqələrini və müasir tədqiqat kontekstini ver.';
  }
  if (n <= 2) {
    return 'Auditoriya 6–8 yaşlı uşaqlardır: çox qısa, sadə cümlələr, gündəlik həyatdan tanış nümunələr (oyuncaq, ailə, təbiət) işlət. Termin işlətsən, dərhal sadə sözlə izah et.';
  }
  if (n <= 4) {
    return 'Auditoriya ibtidai sinif şagirdləridir: sadə və aydın dil, maraqlı faktlar, konkret nümunələr. Mürəkkəb terminlərdən qaç.';
  }
  if (n <= 6) {
    return 'Auditoriya 11–12 yaşlı şagirdlərdir: əsas elmi terminləri qısa izahla təqdim et, nümunələr və müqayisələr işlət.';
  }
  if (n <= 9) {
    return 'Auditoriya ümumi orta təhsil şagirdləridir: dərslik səviyyəsində elmi terminlər, qayda və düsturlar, praktik tətbiq nümunələri ver.';
  }
  return 'Auditoriya yuxarı sinif (lisey) şagirdləridir: dərin elmi izah, düsturlar, təhlil və buraxılış imtahanına uyğun dəqiqlik.';
}

function buildPrompt(req: GenerateRequest): string {
  return `Sən Azərbaycan məktəbləri üçün dərs təqdimatları hazırlayan təcrübəli müəllim və təqdimat dizaynerisən.

MÖVZU: "${req.topic}"
SƏVİYYƏ: ${req.grade}
SLAYD SAYI: dəqiq ${req.slideCount}

SƏVİYYƏ TƏLİMATI: ${gradeGuidance(req.grade)}

QAYDALAR:
1. Bütün mətn (title, subtitle, content, speakerNotes, quiz) YALNIZ düzgün Azərbaycan ədəbi dilində, Azərbaycan əlifbası hərfləri (ə, ğ, ı, ö, ü, ş, ç) ilə yazılmalıdır.
2. imageKeyword YALNIZ ingiliscə, 2–4 sözlük, foto axtarışı üçün konkret ifadə olsun (məs. "solar system planets", "quadratic graph parabola").
3. Slayd 1 layoutType="title" olmalıdır (başlıq + maraqlı subtitle).
4. Son slayd (slideNumber=${req.slideCount}) MÜTLƏQ layoutType="quiz", title="Bilik yoxlaması" olmalı, "quiz" sahəsində mövzuya aid 3 test sualı (hər birində 3–4 variant, correctIndex 0-dan başlayır) olmalıdır. Quiz slaydında content boş massiv ola bilər.
5. Aradakı slaydlarda "bullet_points", "two_column" və ən azı bir "quote_highlight" (maraqlı fakt və ya sitat) istifadə et. two_column üçün content 4–6 bənd olsun: birinci yarı sol sütun, ikinci yarı sağ sütun.
6. Hər content bəndi qısa və təsirli olsun — MAKSİMUM 15 söz. Bir slaydda 3–5 bənd.
7. quote_highlight üçün content[0] sitatın/faktın özü, subtitle isə mənbə və ya izah olsun.
8. speakerNotes müəllim üçün ətraflı izahdır (4–7 cümlə): nə deməli, hansı sualı verməli, hansı nümunə göstərməli.
9. Faktlar elmi cəhətdən dəqiq olmalıdır; əmin olmadığın rəqəm və tarix uydurma.
10. Məzmun mövzu üzrə məntiqi ardıcıllıqla qurulsun: giriş → əsas anlayışlar → nümunələr/tətbiq → ümumiləşdirmə → bilik yoxlaması.`;
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          slideNumber: { type: Type.INTEGER },
          layoutType: { type: Type.STRING, enum: LAYOUTS },
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          content: { type: Type.ARRAY, items: { type: Type.STRING } },
          speakerNotes: { type: Type.STRING },
          imageKeyword: { type: Type.STRING },
          quiz: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
              },
              required: ['question', 'options', 'correctIndex'],
            },
          },
        },
        required: ['slideNumber', 'layoutType', 'title', 'content', 'speakerNotes', 'imageKeyword'],
        propertyOrdering: ['slideNumber', 'layoutType', 'title', 'subtitle', 'content', 'speakerNotes', 'imageKeyword', 'quiz'],
      },
    },
  },
  required: ['slides'],
};

/** Bəndi 15 sözlə məhdudlaşdırır */
function clampWords(text: string, max = 15): string {
  const words = text.trim().replace(/\s+/g, ' ').split(' ');
  return words.length <= max ? words.join(' ') : `${words.slice(0, max).join(' ')}…`;
}

function normalizeQuiz(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q: any) => {
      const options = Array.isArray(q?.options) ? q.options.map((o: unknown) => String(o ?? '').trim()).filter(Boolean).slice(0, 4) : [];
      const ci = Number(q?.correctIndex);
      return {
        question: String(q?.question ?? '').trim(),
        options,
        correctIndex: Number.isInteger(ci) && ci >= 0 && ci < options.length ? ci : 0,
      };
    })
    .filter((q) => q.question && q.options.length >= 2)
    .slice(0, 3);
}

/** AI cavabını tətbiqin slayd modelinə çevirir və tələbləri təmin edir */
export function normalizeSlides(raw: any[], slideCount: number, topic: string): Slide[] {
  let slides: Slide[] = (raw || []).map((s: any, i: number) => {
    const layout: LayoutType = LAYOUTS.includes(s?.layoutType) ? s.layoutType : 'bullet_points';
    const content = Array.isArray(s?.content) ? s.content.map((c: unknown) => String(c ?? '').trim()).filter(Boolean) : [];
    return {
      id: uid(),
      slideNumber: i + 1,
      layoutType: layout,
      title: String(s?.title ?? '').trim() || `Slayd ${i + 1}`,
      subtitle: s?.subtitle ? String(s.subtitle).trim() : '',
      content: layout === 'quote_highlight' ? content.slice(0, 1) : content.slice(0, 6).map((c: string) => clampWords(c)),
      speakerNotes: String(s?.speakerNotes ?? '').trim(),
      imageKeyword: String(s?.imageKeyword ?? '').trim() || topic,
      quiz: layout === 'quiz' ? normalizeQuiz(s?.quiz) : undefined,
    };
  });

  // Yalnız son slayd quiz ola bilər — aradakı quiz-ləri siyahıya çevir
  slides = slides.map((s, i) => (s.layoutType === 'quiz' && i !== slides.length - 1 ? { ...s, layoutType: 'bullet_points', quiz: undefined } : s));

  if (slides.length > slideCount) {
    const last = slides[slides.length - 1];
    slides = [...slides.slice(0, slideCount - 1), last];
  }

  const last = slides[slides.length - 1];
  if (!last || last.layoutType !== 'quiz' || !last.quiz?.length) {
    const quizSlide: Slide = {
      id: uid(),
      slideNumber: 0,
      layoutType: 'quiz',
      title: 'Bilik yoxlaması',
      subtitle: 'Düzgün cavabı seçin',
      content: [],
      speakerNotes: 'Sualları sinifə oxuyun, şagirdlərə düşünmək üçün vaxt verin, sonra variantı seçərək düzgün cavabı birlikdə yoxlayın.',
      imageKeyword: 'quiz question',
      quiz: last?.quiz?.length ? last.quiz : [],
    };
    if (last && last.layoutType === 'quiz') slides[slides.length - 1] = { ...quizSlide, quiz: last.quiz ?? [] };
    else if (slides.length >= slideCount) slides[slides.length - 1] = quizSlide;
    else slides.push(quizSlide);
  }
  if (slides[0]) slides[0] = { ...slides[0], layoutType: slides.length > 1 ? 'title' : slides[0].layoutType };

  return slides.map((s, i) => ({ ...s, slideNumber: i + 1, title: s.layoutType === 'quiz' && !s.title ? 'Bilik yoxlaması' : s.title }));
}

export async function generatePresentation(
  req: GenerateRequest,
  apiKey: string,
  model: string
): Promise<Presentation> {
  if (!apiKey.trim()) {
    throw new Error('Gemini API açarı daxil edilməyib. Yuxarıdakı "Tənzimləmələr" düyməsindən açarı əlavə edin.');
  }
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: buildPrompt(req),
      config: {
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.8,
      },
    });
  } catch (err: any) {
    const msg = String(err?.message || err);
    if (/API key not valid|API_KEY_INVALID|permission|401|403/i.test(msg)) {
      throw new Error('API açarı etibarsızdır və ya bu modelə icazə yoxdur. Açarı Tənzimləmələrdə yoxlayın.');
    }
    if (/not found|404/i.test(msg)) {
      throw new Error(`"${model}" modeli tapılmadı. Tənzimləmələrdən başqa model seçin.`);
    }
    if (/429|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
      throw new Error('Sorğu limiti aşılıb. Bir az gözləyib yenidən cəhd edin.');
    }
    throw new Error(`AI ilə əlaqə zamanı xəta: ${msg}`);
  }

  const text = response.text ?? '';
  let parsed: any;
  try {
    parsed = JSON.parse(text.replace(/^```json\s*|```$/g, '').trim());
  } catch {
    throw new Error('AI cavabı düzgün JSON formatında deyil. Yenidən cəhd edin.');
  }
  const rawSlides = Array.isArray(parsed) ? parsed : parsed?.slides;
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    throw new Error('AI heç bir slayd qaytarmadı. Mövzunu dəqiqləşdirib yenidən cəhd edin.');
  }

  const now = new Date().toISOString();
  return {
    id: uid('p'),
    topic: req.topic.trim(),
    grade: req.grade,
    themeId: req.themeId,
    slides: normalizeSlides(rawSlides, req.slideCount, req.topic),
    createdAt: now,
    updatedAt: now,
    source: 'ai',
  };
}

/** Açarı yoxlamaq üçün kiçik sorğu */
export async function testApiKey(apiKey: string, model: string): Promise<void> {
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const r = await ai.models.generateContent({ model, contents: 'Yalnız "OK" yaz.' });
  if (!r.text) throw new Error('Boş cavab alındı.');
}
