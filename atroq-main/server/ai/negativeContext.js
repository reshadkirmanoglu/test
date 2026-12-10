// server/ai/negativeContext.js
// EDUNEX - Negative Context Builder & Cognitive Strategy Rotator
// Prevents repetition by injecting past question fingerprints and directing AI to fresh thinking angles

import { questionMemory } from './questionMemory.js';

export const COGNITIVE_STRATEGIES = [
  {
    name: 'situasiya_analizi',
    title: 'Situasiya və Real Həyat Tətbiqi',
    directive: 'Şagirdə real həyat, laboratoriya təcrübəsi və ya praktiki hadisə konteksti ver və nəticəni təhlil etməsini tələb et.'
  },
  {
    name: 'ters_mesele',
    title: 'Tərs Məsələ və Şərtin Tapılması',
    directive: 'Birbaşa cavabı soruşma. Nəticəni hazır ver və başlanğıc şərti, dəyişəni və ya səbəbi tapmağı tələb et.'
  },
  {
    name: 'ziddiyyet_istisna',
    title: 'Ziddiyyət, Anomaliya və ya İstisna Axtarışı',
    directive: 'Ümumi qaydaya tabe olmayan xüsusi halı, istisnanı və ya yanlış mühakiməni tapmağı hədəflə.'
  },
  {
    name: 'sebeb_netice_zenciri',
    title: 'Dərin Səbəb-Nəticə Əlaqəsi',
    directive: 'Hadisənin və ya qanunun mexanizmini yoxla: «Əgər X amili dəyişərsə, Y kəmiyyəti və sistem necə davranar? »'
  },
  {
    name: 'muqayiseli_ferqlendirme',
    title: 'Müqayisəli Struktur Təhlili',
    directive: 'İki oxşar anlayış, qanun, orqanoid, tarixi dövr və ya qrammatik qayda arasındakı incə fərqi və ya ortaq cəhəti soruş.'
  },
  {
    name: 'diaqram_sxem_mentiq',
    title: 'Sxematik və Alqoritmik Məntiq',
    directive: 'Addım-addım alqoritm, mərhələlərin ardıcıllığı və ya məntiqi təsnifat prinsiplərini yoxla.'
  }
];

export class NegativeContextBuilder {
  /**
   * Build negative constraints and fresh cognitive directives for a new test request
   */
  buildNegativeContext(subject, grade, topics = []) {
    const topicStr = topics[0] || '';
    const pastQuestions = questionMemory.getPastQuestions(subject, grade, topicStr, 25);

    if (pastQuestions.length === 0) {
      // First generation for this subject/topic: direct to general balanced cognitive strategy
      const strategy = COGNITIVE_STRATEGIES[0];
      return {
        promptFragment: `[MƏNTİQİ DÜŞÜNMƏ STRATEGİYASI]: Sualları «${strategy.title}» prinsipinə əsasən tərtib et: ${strategy.directive}`,
        pastQuestionsCount: 0,
        suggestedStrategy: strategy.name
      };
    }

    // Summarize past questions to provide explicit negative examples
    const usedThemes = [];
    const usedMethods = new Set();

    pastQuestions.slice(0, 15).forEach((q, idx) => {
      // Short summary of question condition
      const snippet = q.question_text.slice(0, 90).replace(/\n/g, ' ');
      usedThemes.push(`  ${idx + 1}) "${snippet}..." (Cavab: ${q.correct_answer})`);
      if (q.thinking_method) usedMethods.add(q.thinking_method);
    });

    // Select an orthogonal strategy that was least used recently
    let nextStrategy = COGNITIVE_STRATEGIES[0];
    for (const strat of COGNITIVE_STRATEGIES) {
      if (!usedMethods.has(strat.name)) {
        nextStrategy = strat;
        break;
      }
    }

    const promptFragment = `
[QƏTİYYƏN TƏKRARLANMAMALI KEÇMİŞ SUALLAR VƏ MÖVZU ŞABLONLARI]:
Diqqət! Bu mövzu üzrə əvvəlki testlərdə artıq aşağıdakı suallar verilmişdir. Aşağıdakı sualları və ya onların sadəcə rəqəmləri, adları, sözləri və variantları dəyişdirilmiş surətlərini QƏTİYYƏN TƏKRARLAMA:
${usedThemes.join('\n')}

[TƏLƏB OLUNAN YENİ DÜŞÜNMƏ BUCАĞI VƏ MƏNTİQİ YANAŞMA]:
Əvvəlki testlərdən fərqlənmək üçün növbəti sualları xüsusilə «${nextStrategy.title}» yanaşması ilə hazırla:
${nextStrategy.directive}
`;

    return {
      promptFragment,
      pastQuestionsCount: pastQuestions.length,
      suggestedStrategy: nextStrategy.name,
      negativeCount: usedThemes.length
    };
  }
}

export const negativeContextBuilder = new NegativeContextBuilder();
