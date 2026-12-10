// server/ai/similarityEngine.js
// EDUNEX - Deep Structural & Semantic Similarity Engine
// Compares: Canonical Concept, Structural N-grams, Formulas, and Thinking Logic

import { extractCanonicalConcept, extractQuestionMetadata } from './questionMemory.js';

/**
 * Tokenize string into array of normalized words
 */
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\wəıöüğşç<>\s]/gi, ' ')
    .split(/\s+/)
    .filter(w => w.length > 0);
}

/**
 * Extract character or word n-grams
 */
function extractNgrams(tokens, n = 2) {
  const ngrams = new Set();
  if (tokens.length < n) {
    if (tokens.length > 0) ngrams.add(tokens.join(' '));
    return ngrams;
  }
  for (let i = 0; i <= tokens.length - n; i++) {
    ngrams.add(tokens.slice(i, i + n).join(' '));
  }
  return ngrams;
}

/**
 * Jaccard Similarity between two sets
 */
function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 1.0;
  if (setA.size === 0 || setB.size === 0) return 0.0;

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Dice Coefficient (Sørensen–Dice)
 */
function diceCoefficient(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 1.0;
  if (setA.size === 0 || setB.size === 0) return 0.0;

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  return (2 * intersection) / (setA.size + setB.size);
}

export class SimilarityEngine {
  constructor(threshold = 0.65) {
    this.duplicateThreshold = threshold; // 65% similarity triggers duplicate rejection
  }

  /**
   * Compare two questions and return detailed multi-metric similarity score
   */
  compareQuestions(q1Text, q2Text, q1Meta = null, q2Meta = null) {
    // 1. Canonical concept comparison (Numbers & names normalized)
    const c1 = extractCanonicalConcept(q1Text);
    const c2 = extractCanonicalConcept(q2Text);

    // Exact canonical match check (covers simple number/name swapping)
    if (c1 === c2 && c1.length > 10) {
      return {
        overallScore: 1.0,
        isDuplicate: true,
        reason: 'Eynilik: Sadəcə rəqəm, ad və ya variantlar dəyişdirilib (Kanonik struktur 100% eynidir).'
      };
    }

    const tokens1 = tokenize(c1);
    const tokens2 = tokenize(c2);

    // 2. Token Jaccard on normalized concept
    const set1 = new Set(tokens1);
    const set2 = new Set(tokens2);
    const tokenScore = jaccardSimilarity(set1, set2);

    // 3. Bi-gram and Tri-gram structural similarity
    const bigrams1 = extractNgrams(tokens1, 2);
    const bigrams2 = extractNgrams(tokens2, 2);
    const bigramScore = diceCoefficient(bigrams1, bigrams2);

    const trigrams1 = extractNgrams(tokens1, 3);
    const trigrams2 = extractNgrams(tokens2, 3);
    const trigramScore = diceCoefficient(trigrams1, trigrams2);

    // 4. Metadata and formula comparison
    const m1 = q1Meta || extractQuestionMetadata(q1Text);
    const m2 = q2Meta || extractQuestionMetadata(q2Text);

    let formulaBonus = 0.0;
    if (m1.formulaPattern && m2.formulaPattern && m1.formulaPattern === m2.formulaPattern) {
      formulaBonus = 0.20; // Exact same mathematical formula type
    }

    let methodBonus = 0.0;
    if (m1.thinkingMethod && m2.thinkingMethod && m1.thinkingMethod === m2.thinkingMethod) {
      methodBonus = 0.05;
    }

    // Weighted composite similarity
    let compositeScore =
      tokenScore * 0.45 +
      bigramScore * 0.35 +
      trigramScore * 0.20 +
      formulaBonus +
      methodBonus;

    compositeScore = Math.min(1.0, Math.max(0.0, Number(compositeScore.toFixed(4))));
    const isDuplicate = compositeScore >= this.duplicateThreshold;

    let reason = null;
    if (isDuplicate) {
      if (formulaBonus > 0 && tokenScore > 0.40) {
        reason = `Riyazi həll üsulu və formula tənliyi eynidir (${m1.formulaPattern}).`;
      } else if (bigramScore > 0.60) {
        reason = `Sualın cümlə strukturu və soruşulan məntiqi xassə təkrar olunur (Oxşarlıq: ${Math.round(compositeScore * 100)}%).`;
      } else {
        reason = `Məzmun və anlayış oxşarlığı yüksəkdir (Oxşarlıq: ${Math.round(compositeScore * 100)}%).`;
      }
    }

    return {
      overallScore: compositeScore,
      tokenScore: Number(tokenScore.toFixed(3)),
      bigramScore: Number(bigramScore.toFixed(3)),
      isDuplicate,
      reason
    };
  }

  /**
   * Check a candidate question against an array of past/existing questions
   * Returns: { isDuplicate: boolean, maxScore: number, matchedQuestion: string, reason: string }
   */
  evaluateCandidate(candidateText, existingQuestionsList = []) {
    let maxScore = 0.0;
    let matchedQuestion = null;
    let duplicateReason = null;

    const candCanonical = extractCanonicalConcept(candidateText);
    const candMeta = extractQuestionMetadata(candidateText);

    for (const past of existingQuestionsList) {
      const pastText = past.question_text || past;
      const comp = this.compareQuestions(candidateText, pastText, candMeta);

      if (comp.overallScore > maxScore) {
        maxScore = comp.overallScore;
        if (comp.isDuplicate) {
          matchedQuestion = pastText;
          duplicateReason = comp.reason;
        }
      }

      // Early exit if 100% exact match
      if (maxScore >= 0.95) break;
    }

    return {
      isDuplicate: maxScore >= this.duplicateThreshold,
      maxSimilarityScore: maxScore,
      matchedQuestion,
      reason: duplicateReason
    };
  }
}

export const similarityEngine = new SimilarityEngine(0.65);
