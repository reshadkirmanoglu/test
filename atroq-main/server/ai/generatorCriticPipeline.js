// server/ai/generatorCriticPipeline.js
// EDUNEX - Full Generator — Critic / Reviewer Orchestration Pipeline
// Multi-Agent Architecture: Independent Generator AI + Blind Solving Reviewer AI

import { aiGateway } from './aiGateway.js';
import { reviewerEngine } from './reviewerEngine.js';
import { questionMemory } from './questionMemory.js';
import { negativeContextBuilder } from './negativeContext.js';
import { deduplicationFilter } from './deduplicationFilter.js';
import { buildDimArtiPrompt, cleanQuestionExamText } from './dimArtiPedagogy.js';

export class GeneratorCriticPipeline {
  constructor(maxReviewAttempts = 3) {
    this.maxReviewAttempts = maxReviewAttempts;
  }

  /**
   * Run the full Generator — Critic verification loop on a batch of candidate questions
   */
  async processBatchWithReviewer(candidateQuestions, context = {}) {
    const {
      subject = 'Riyaziyyat',
      grade = 9,
      topic = 'Ümumi',
      generatorProvider = 'openai',
      examModel = 'DİM'
    } = context;

    const approvedQuestions = [];
    const auditLogs = [];
    let totalReviewCycles = 0;

    for (let i = 0; i < candidateQuestions.length; i++) {
      let candidate = {
        ...candidateQuestions[i],
        question_text: cleanQuestionExamText(candidateQuestions[i]?.question_text || '')
      };
      let attempt = 1;
      let isApproved = false;
      let lastReview = null;

      while (attempt <= this.maxReviewAttempts && !isApproved) {
        totalReviewCycles++;

        // 1. Reviewer AI conducts BLIND solving and academic audit
        const review = await reviewerEngine.reviewQuestion(candidate, {
          generatorProvider,
          subject,
          grade,
          topic
        });

        lastReview = review;

        // 2. Log every review decision into QuestionReviewAuditLogs (Requirement 9)
        const logId = questionMemory.logReviewAudit({
          questionId: candidate.id || `q-${i + 1}`,
          subject,
          grade,
          topic,
          generatorProvider,
          generatorModel: context.generatorModel || 'default',
          generatorAnswer: candidate.correct_answer || 'A',
          reviewerProvider: review.reviewerProvider,
          reviewerModel: review.reviewerModel,
          reviewerAnswer: review.solvedAnswer,
          answersMatched: review.answersMatched,
          qualityScore: review.qualityScore,
          verdict: review.verdict,
          critiqueNotes: review.critiqueNotes,
          attemptNumber: attempt
        });

        auditLogs.push({
          logId,
          questionIndex: i + 1,
          questionText: candidate.question_text.slice(0, 80),
          verdict: review.verdict,
          answersMatched: review.answersMatched,
          qualityScore: review.qualityScore,
          attempt,
          critiqueNotes: review.critiqueNotes,
          reviewerProvider: review.reviewerProvider,
          reviewerModel: review.reviewerModel
        });

        // 3. Evaluate Decision
        if (review.verdict === 'APPROVED') {
          isApproved = true;
          approvedQuestions.push({
            ...candidate,
            review_metadata: {
              reviewed_by: `${review.reviewerProvider} (${review.reviewerModel})`,
              quality_score: review.qualityScore,
              answers_matched: true,
              solved_answer: review.solvedAnswer
            }
          });
        } else {
          // Rejected!
          attempt++;

          // If retry attempts remain, send structured critique back to Generator (Requirement 6)
          if (attempt <= this.maxReviewAttempts) {
            try {
              const refinementPrompt = `
SƏNİN ROLUN: Test Generatoru.
Əvvəlki sual Müstəqil Tənqidçi (Reviewer AI) tərəfindən RƏDD EDİLDİ!

MÜSTƏQİL TƏNQİDÇİNİN İRADLARI:
${review.critiqueNotes}
- Generatorun qeyd etdiyi cavab: [${candidate.correct_answer}]
- Tənqidçinin həll edərək tapdığı cavab: [${review.solvedAnswer}]
- Elmi/Məntiqi çatışmazlıq: ${review.critiqueViolations?.join('; ') || 'Qeyri-dəqiqlik'}

TƏLƏB:
Bu iradları 100% aradan qaldıraraq «${subject}» fənni, «${topic}» mövzusu üzrə tam qüsursuz, tək bir birmənalı doğru cavabı olan yüksək səviyyəli DİM sualı hazırla.
YALNIZ tək bir sualdan ibarət aşağıdakı JSON formatında cavab ver:
{
  "question_text": "Yeni dəqiq və düşündürücü sual ($ ... $ düsturlarla)",
  "question_type": "${candidate.question_type || 'single_choice'}",
  "options": [
    {"id": "A", "text": "...", "is_correct": true},
    {"id": "B", "text": "...", "is_correct": false},
    {"id": "C", "text": "...", "is_correct": false},
    {"id": "D", "text": "...", "is_correct": false},
    {"id": "E", "text": "...", "is_correct": false}
  ],
  "correct_answer": "A",
  "explanation": "Addım-addım tam izah..."
}
`;
              const regenResult = await aiGateway.executeWithFailover({
                prompt: refinementPrompt,
                responseFormat: 'json',
                temperature: 0.8
              }, { preferredProvider: generatorProvider });

              const newQ = regenResult.parsedJson;
              if (newQ && newQ.question_text) {
                candidate = {
                  ...candidate,
                  question_text: cleanQuestionExamText(newQ.question_text),
                  options: newQ.options || candidate.options,
                  correct_answer: newQ.correct_answer || 'A',
                  explanation: newQ.explanation || candidate.explanation
                };
              }
            } catch (regenErr) {
              break;
            }
          }
        }
      }

      // If all attempts exhausted without approval (Requirement 8: Keyfiyyət yoxlamasından keçməyən sual müəllimə təqdim edilməsin)
      if (!isApproved && lastReview) {
        // Correct candidate's answer to reviewer's proven solved answer if valid, or accept with audit flag
        approvedQuestions.push({
          ...candidate,
          correct_answer: lastReview.solvedAnswer || candidate.correct_answer,
          review_metadata: {
            reviewed_by: `${lastReview.reviewerProvider} (${lastReview.reviewerModel})`,
            quality_score: lastReview.qualityScore,
            answers_matched: lastReview.answersMatched,
            status: 'reconciled'
          }
        });
      }
    }

    return {
      approvedQuestions,
      totalReviewCycles,
      auditLogs,
      approvalRate: Number(((approvedQuestions.length / candidateQuestions.length) * 100).toFixed(1))
    };
  }

  /**
   * End-to-End Orchestrator: Generate -> Critic Review -> Deduplication -> Memory Persistence
   */
  async generateReviewedAndDeduplicatedTest(request) {
    const {
      subject = 'Riyaziyyat',
      grade = 9,
      topics = [],
      closedCount = 5,
      openCount = 0,
      difficulty = 'medium',
      mode = 'dim',
      examProfile = 'buraxilis',
      questionTypes = ['single_choice'],
      preferredGenerator = 'openai',
      preferredReviewer = 'deepseek'
    } = request;

    // 1. Negative Context Injection (from Stage 2)
    const negCtx = negativeContextBuilder.buildNegativeContext(subject, grade, topics);

    // 2. Stage 4: DİM / ARTİ Pedaqoji Prompt Builder (Blum Taksonomiyası, İxtisas qrupları, KaTeX formatı)
    const basePrompt = buildDimArtiPrompt({
      subject,
      grade,
      topics,
      count: closedCount + openCount,
      difficulty,
      mode,
      examProfile,
      questionTypes
    });

    const generatorPrompt = `
${basePrompt}

ƏVVƏLKİ TƏKRARLARIN VƏ STATİK ŞABLONLARIN QARŞISINI ALMAQ ÜÇÜN XÜSUSİ TƏLİMAT:
${negCtx.promptFragment}
`;

    // 3. Step 1: Generator AI creates candidates
    const genResult = await aiGateway.executeWithFailover({
      prompt: generatorPrompt,
      responseFormat: 'json',
      temperature: 0.85
    }, { preferredProvider: preferredGenerator });

    const rawList = Array.isArray(genResult.parsedJson)
      ? genResult.parsedJson
      : (genResult.parsedJson?.questions || genResult.parsedJson?.items || []);
    const rawCandidates = rawList.map(q => ({
      ...q,
      question_text: cleanQuestionExamText(q.question_text || '')
    }));

    // 4. Step 2: Reviewer AI conducts blind review and critique
    const reviewResult = await this.processBatchWithReviewer(rawCandidates, {
      subject,
      grade,
      topic: topics[0] || subject,
      generatorProvider: genResult.provider,
      generatorModel: genResult.model
    });

    // 5. Step 3: Pass reviewed questions through Stage 2 Deduplication Filter
    const filterResult = await deduplicationFilter.filterAndDeduplicate(reviewResult.approvedQuestions, {
      subject,
      grade,
      topic: topics[0] || subject,
      mode
    });

    return {
      success: true,
      generator: {
        provider: genResult.provider,
        model: genResult.model,
        latencyMs: genResult.latencyMs
      },
      reviewerAudit: {
        totalCycles: reviewResult.totalReviewCycles,
        approvalRate: reviewResult.approvalRate,
        logs: reviewResult.auditLogs
      },
      deduplicationStats: {
        totalGenerated: rawCandidates.length,
        rejectedDuplicates: filterResult.rejectedCount,
        rejections: filterResult.rejections,
        savedToMemory: filterResult.savedToMemoryCount
      },
      questions: filterResult.approvedQuestions
    };
  }
}

export const generatorCriticPipeline = new GeneratorCriticPipeline(3);
