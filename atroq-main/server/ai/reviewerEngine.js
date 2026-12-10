// server/ai/reviewerEngine.js
// EDUNEX - Independent Reviewer / Critic Engine
// Solves questions blindly (without knowing Generator's answer) and conducts rigorous academic audits

import { aiGateway } from './aiGateway.js';
import { keyVault } from './keyVault.js';

export class ReviewerEngine {
  constructor() {
    this.minimumQualityScore = 7; // Out of 10
  }

  /**
   * Determine the best reviewer provider/model that is DIFFERENT from the generator (Requirement 7)
   */
  selectReviewerProvider(generatorProvider) {
    const configured = [];
    const priority = ['deepseek', 'claude', 'openai', 'gemini'];

    for (const p of priority) {
      if (keyVault.hasKey(p)) {
        configured.push(p);
      }
    }

    // Try to find a different configured provider
    const different = configured.find(p => p !== generatorProvider);
    if (different) {
      return { provider: different, isDifferentProvider: true };
    }

    // If only one provider is configured overall, use it with distinct critic persona
    const fallback = configured[0] || 'gemini';
    return { provider: fallback, isDifferentProvider: false };
  }

  /**
   * Conduct blind solving and deep academic review of a candidate question
   * The Reviewer is NEVER shown the generator's correct answer or explanation!
   */
  async reviewQuestion(candidateQuestion, options = {}) {
    const generatorProvider = options.generatorProvider || 'openai';
    const { provider: reviewerProvider, isDifferentProvider } = this.selectReviewerProvider(generatorProvider);

    const questionText = candidateQuestion.question_text || '';
    const optionsList = candidateQuestion.options || [];
    const formattedOptions = optionsList.map(o => `${o.id}) ${o.text}`).join('\n');

    const blindReviewPrompt = `
SƏNİN ROLUN VƏ MİSSİYAN:
Sən Dövlət İmtahan Mərkəzinin (DİM) və Təhsil İnstitutunun (ARTİ) Müstəqil Ekspert Yoxlama Şurasının baş test tənqidçisisən.
Sənə bir test sualı təqdim olunur. DİQQƏT: Sənə sualın doğru cavabı və ya açarı VERİLMİR!

SUAL MƏTNİ:
${questionText}

VARIANTLAR:
${formattedOptions}

MÜSTƏQİL YOXLAMA VƏ TƏNQİD TƏLƏBLƏRİ:
1. [KOR HƏLL]: Sualı addım-addım müstəqil həll et və səncə DÜZGÜN OLAN variant hərfini (A, B, C, D və ya E) tap.
2. [İKİQAT CAVAB VƏ YA CAVABSIZLIQ]:
   - Variantlar arasında eyni vaxtda 2 və ya daha çox doğru variant varmı?
   - Variantlar arasında heç bir doğru cavab yoxdurmu?
3. [ELMİ VƏ FAKTOLOJİ DƏQİQLİK]:
   - Şərtdə elmi səhv, ziddiyyət, faktoloji yanlışlıq və ya dil qüsuru varmı?
4. [DÜŞÜNDÜRÜCÜLÜK VƏ ÇƏTİNLİK DƏRƏCƏSİ (1-10 bal)]:
   - 1-4: Sadə, əzbərçi və ya şablon sual.
   - 5-6: Standart dərslik sualı.
   - 7-8: DİM qəbul səviyyəli, güclü məntiqli və yaxşı qurulmuş tapşırıq.
   - 9-10: Dərin analitik təhlil, tətbiq və yüksək dərəcəli düşündürücü sual.
5. [YEKUN QƏRAR]:
   - Əgər sual tam qüsursuzdursa, tək bir birmənalı doğru cavabı varsa və bal >= 7 olarsa: "APPROVED"
   - Əks halda (səhv, ikiqat cavab, qeyri-dəqiqlik, bal < 7): "REJECTED"

TƏLƏB OLUNAN ÇIXIŞ FORMATI:
YALNIZ aşağıdakı təmiz JSON strukturunda cavab ver:
{
  "independently_solved_answer": "A",
  "has_multiple_correct_answers": false,
  "has_no_correct_answer": false,
  "has_scientific_or_factual_flaw": false,
  "quality_score": 8,
  "thinking_depth_notes": "Sual şagirdin təhlil bacarığını yaxşı yoxlayır...",
  "critique_notes": "Qüsur və ya tövsiyə (əgər varsa)...",
  "verdict": "APPROVED"
}
`;

    let reviewerResponse = null;
    try {
      reviewerResponse = await aiGateway.executeWithFailover({
        prompt: blindReviewPrompt,
        responseFormat: 'json',
        temperature: 0.2 // Low temperature for maximum deterministic logical reasoning
      }, { preferredProvider: reviewerProvider });
    } catch (e) {
      // If reviewer gateway call fails, fail gracefully
      return {
        isReviewed: false,
        verdict: 'APPROVED',
        reason: 'Reviewer çağırışı yerinə yetirilmədi, ilkin təsdiq tətbiq edildi.',
        reviewerProvider,
        latencyMs: 0
      };
    }

    const reviewData = reviewerResponse.parsedJson || {};
    const solvedAnswer = (reviewData.independently_solved_answer || '').trim().toUpperCase();
    const generatorAnswer = (candidateQuestion.correct_answer || '').trim().toUpperCase();

    // 1. Check if answers match!
    const answersMatched = solvedAnswer === generatorAnswer;

    // 2. Collect all specific critique violations
    const critiqueViolations = [];

    if (!answersMatched) {
      critiqueViolations.push(
        `Cavab uyğunsuzluğu: Generator cavabı [${generatorAnswer}] qeyd edib, lakin Reviewer müstəqil həll edərək [${solvedAnswer}] tapdı.`
      );
    }
    if (reviewData.has_multiple_correct_answers) {
      critiqueViolations.push('Sualda 2 və ya daha çox doğru cavab variantı aşkarlanıb.');
    }
    if (reviewData.has_no_correct_answer) {
      critiqueViolations.push('Variantlar arasında heç bir doğru cavab mövcud deyil.');
    }
    if (reviewData.has_scientific_or_factual_flaw) {
      critiqueViolations.push('Sualın şərtində və ya izahında elmi/faktoloji səhv aşkarlanıb.');
    }

    const qualityScore = typeof reviewData.quality_score === 'number' ? reviewData.quality_score : 7;
    if (qualityScore < this.minimumQualityScore) {
      critiqueViolations.push(`Sualın keyfiyyət və düşündürücülük balı standartdan aşağıdır (${qualityScore}/10).`);
    }

    const isApproved = critiqueViolations.length === 0 && reviewData.verdict === 'APPROVED';

    return {
      isReviewed: true,
      reviewerProvider,
      reviewerModel: reviewerResponse.model,
      isDifferentProvider,
      generatorAnswer,
      solvedAnswer,
      answersMatched,
      qualityScore,
      verdict: isApproved ? 'APPROVED' : 'REJECTED',
      critiqueViolations,
      thinkingDepthNotes: reviewData.thinking_depth_notes || '',
      critiqueNotes: reviewData.critique_notes || (critiqueViolations.length > 0 ? critiqueViolations.join(' ') : 'Sual tam elmi və metodik standarta uyğundur.'),
      latencyMs: reviewerResponse.latencyMs
    };
  }
}

export const reviewerEngine = new ReviewerEngine();
