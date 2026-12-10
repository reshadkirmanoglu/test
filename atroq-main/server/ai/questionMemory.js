// server/ai/questionMemory.js
// EDUNEX - Persistent Question Memory Database & Canonical Normalizer
// SQLite Table: GeneratedQuestionsHistory

import { db } from '../db.js';

export function initQuestionMemoryTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS GeneratedQuestionsHistory (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      grade INTEGER NOT NULL,
      topic TEXT NOT NULL,
      subtopic TEXT,
      difficulty TEXT DEFAULT 'medium',
      question_type TEXT DEFAULT 'single_choice',
      question_text TEXT NOT NULL,
      canonical_concept TEXT NOT NULL,
      core_keywords TEXT NOT NULL,
      formula_pattern TEXT,
      cognitive_skill TEXT DEFAULT 'application',
      thinking_method TEXT DEFAULT 'logical_deduction',
      options_json TEXT,
      correct_answer TEXT,
      explanation TEXT,
      created_at TEXT NOT NULL,
      test_session_id TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_qhistory_subject_topic 
    ON GeneratedQuestionsHistory(subject, topic, grade);

    CREATE INDEX IF NOT EXISTS idx_qhistory_created 
    ON GeneratedQuestionsHistory(created_at);

    CREATE TABLE IF NOT EXISTS QuestionReviewAuditLogs (
      id TEXT PRIMARY KEY,
      question_id TEXT,
      subject TEXT,
      grade INTEGER,
      topic TEXT,
      generator_provider TEXT,
      generator_model TEXT,
      generator_answer TEXT,
      reviewer_provider TEXT,
      reviewer_model TEXT,
      reviewer_answer TEXT,
      answers_matched INTEGER,
      quality_score INTEGER,
      verdict TEXT,
      critique_notes TEXT,
      attempt_number INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_qreview_created
    ON QuestionReviewAuditLogs(created_at);
  `);
}

/**
 * Common names and proper nouns in Azerbaijani questions to be normalized to <NAME>
 */
const COMMON_NAMES = [
  'əli', 'veli', 'vəli', 'həsən', 'hüseyn', 'murad', 'elmir', 'aydan', 'ayan', 'leyla',
  'nərgiz', 'günel', 'sevil', 'samir', 'rüfət', 'elçin', 'anar', 'fərid', 'nigar', 'zəhra'
];

/**
 * Normalize question text to its canonical structural blueprint:
 * 1. Replaces all numbers and numeric expressions with <NUM>
 * 2. Replaces person names with <NAME>
 * 3. Strips punctuation and Azerbaijani common grammatical endings
 * 4. Extracts mathematical/formula pattern if present
 */
export function extractCanonicalConcept(questionText) {
  if (!questionText || typeof questionText !== 'string') return '';

  let text = questionText.toLowerCase();

  // 1. Normalize numbers in math formulas ($ ... $) and in prose
  // Replaces decimal, integer, fractions
  text = text.replace(/\b\d+([.,]\d+)?\b/g, '<NUM>');
  text = text.replace(/<num>([.,]<num>)+/g, '<NUM>');

  // 2. Normalize common names
  for (const name of COMMON_NAMES) {
    const reg = new RegExp(`\\b${name}([a-zəıöüğşç]*)\\b`, 'gi');
    text = text.replace(reg, '<NAME>');
  }

  // 3. Remove KaTeX markup noise but preserve structural symbols
  text = text.replace(/\\(frac|sqrt|cdot|times|pm|le|ge|neq|alpha|beta|gamma)/g, ' $1 ');
  text = text.replace(/[{}$^_()]/g, ' ');

  // 4. Clean punctuation and excess whitespace
  text = text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~«»"'\?]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

/**
 * Extract structural keywords and formula pattern
 */
export function extractQuestionMetadata(questionText, subject = '') {
  const sLower = (subject || '').toLowerCase();
  const text = (questionText || '').toLowerCase();

  // Detect Thinking Method
  let thinkingMethod = 'logical_deduction';
  if (/hansı səbəbdən|nəticəsində|səbəb-nəticə/i.test(text)) {
    thinkingMethod = 'cause_effect';
  } else if (/xronoloji|ardıcıllıq|əvvəl|sonra|tarixdə/i.test(text)) {
    thinkingMethod = 'chronology';
  } else if (/fərqləndir|müqayisə|ortaq cəhət|oxşarlıq/i.test(text)) {
    thinkingMethod = 'comparative_analysis';
  } else if (/hesabla|qiymətini tap|tənliyi həll|sahəsini/i.test(text)) {
    thinkingMethod = 'computational_algorithm';
  } else if (/situasiya|real həyatda|şagird laboratoriyada|təcrübə/i.test(text)) {
    thinkingMethod = 'real_world_application';
  } else if (/yanlışdır|uyğun deyil|istisna|pozur/i.test(text)) {
    thinkingMethod = 'anomaly_detection';
  }

  // Detect Cognitive Skill
  let cognitiveSkill = 'application';
  if (/təhlil edin|araşdırın|müəyyən edin/i.test(text)) {
    cognitiveSkill = 'analysis';
  } else if (/nədir|hansıdır|adlanır|qaydası/i.test(text)) {
    cognitiveSkill = 'comprehension';
  } else if (/qiymətləndirin|mühakimə/i.test(text)) {
    cognitiveSkill = 'evaluation';
  }

  // Detect Formula Pattern for STEM
  let formulaPattern = null;
  if (sLower.includes('riyaz') || sLower.includes('cəbr') || sLower.includes('həndəsə') || sLower.includes('fizik')) {
    if (/kvadrat|x\^2|tənliy/i.test(text)) formulaPattern = 'QUADRATIC_EQUATION';
    else if (/pifaqor|katet|hipotenuz|ücbucaq/i.test(text)) formulaPattern = 'PYTHAGOREAN_GEOMETRY';
    else if (/sürət|gedilən yol|zaman|v\s*=|s\s*=/i.test(text)) formulaPattern = 'SPEED_TIME_DISTANCE';
    else if (/faiz|nisbət|tənasüb/i.test(text)) formulaPattern = 'RATIO_PERCENTAGE';
    else if (/sahə|perimetr|həcm/i.test(text)) formulaPattern = 'AREA_VOLUME_CALCULATION';
    else if (/loqarifm|qüvvət|kök/i.test(text)) formulaPattern = 'EXPONENTIAL_LOGARITHM';
  }

  // Extract core domain keywords (tokens of length >= 4)
  const tokens = text
    .replace(/[^\wəıöüğşç\s]/gi, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && !COMMON_NAMES.includes(w));

  const uniqueKeywords = [...new Set(tokens)].slice(0, 12);

  return {
    thinkingMethod,
    cognitiveSkill,
    formulaPattern,
    coreKeywords: uniqueKeywords
  };
}

export class QuestionMemory {
  constructor() {
    initQuestionMemoryTable();
  }

  /**
   * Save a newly generated question into the persistent history
   */
  saveQuestion(question, sessionInfo = {}) {
    if (!question || !question.question_text) return null;

    const id = question.id || `qmem-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const subject = question.subject || sessionInfo.subject || 'Ümumi';
    const grade = parseInt(question.grade) || parseInt(sessionInfo.grade) || 9;
    const topic = question.topic || sessionInfo.topic || 'Ümumi';
    const subtopic = question.subtopic || '';
    const difficulty = question.difficulty || 'medium';
    const questionType = question.question_type || 'single_choice';
    const questionText = question.question_text.trim();

    const canonicalConcept = extractCanonicalConcept(questionText);
    const meta = extractQuestionMetadata(questionText, subject);

    const now = new Date().toISOString();
    const optionsJson = question.options ? JSON.stringify(question.options) : '[]';
    const correctAnswer = question.correct_answer || 'A';
    const explanation = question.explanation || '';
    const sessionId = sessionInfo.sessionId || null;

    try {
      db.prepare(`
        INSERT INTO GeneratedQuestionsHistory (
          id, subject, grade, topic, subtopic, difficulty, question_type,
          question_text, canonical_concept, core_keywords, formula_pattern,
          cognitive_skill, thinking_method, options_json, correct_answer,
          explanation, created_at, test_session_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, subject, grade, topic, subtopic, difficulty, questionType,
        questionText, canonicalConcept, JSON.stringify(meta.coreKeywords),
        meta.formulaPattern, meta.cognitiveSkill, meta.thinkingMethod,
        optionsJson, correctAnswer, explanation, now, sessionId
      );
      return id;
    } catch (e) {
      console.warn('[QuestionMemory] saveQuestion error:', e.message);
      return null;
    }
  }

  /**
   * Save a batch of questions from a completed test
   */
  saveBatch(questions, sessionInfo = {}) {
    let savedCount = 0;
    for (const q of questions || []) {
      const res = this.saveQuestion(q, sessionInfo);
      if (res) savedCount++;
    }
    return savedCount;
  }

  /**
   * Fetch previous questions for the given subject, grade, and topic
   * Used for negative context injection and similarity verification
   */
  getPastQuestions(subject, grade = null, topic = null, limit = 50) {
    try {
      let query = 'SELECT * FROM GeneratedQuestionsHistory WHERE subject = ?';
      const params = [subject];

      if (grade) {
        query += ' AND grade = ?';
        params.push(parseInt(grade));
      }
      if (topic && topic !== 'all') {
        query += ' AND topic LIKE ?';
        params.push(`%${topic.trim()}%`);
      }

      query += ' ORDER BY created_at DESC LIMIT ?';
      params.push(limit);

      return db.prepare(query).all(...params);
    } catch (e) {
      console.warn('[QuestionMemory] getPastQuestions error:', e.message);
      return [];
    }
  }

  /**
   * Get total count of stored questions in memory
   */
  getTotalCount() {
    try {
      const row = db.prepare('SELECT COUNT(*) as count FROM GeneratedQuestionsHistory').get();
      return row?.count || 0;
    } catch (e) {
      return 0;
    }
  }

  /**
   * Log Reviewer Audit decision into QuestionReviewAuditLogs (Requirement 9)
   */
  logReviewAudit(audit) {
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    try {
      db.prepare(`
        INSERT INTO QuestionReviewAuditLogs (
          id, question_id, subject, grade, topic, generator_provider, generator_model,
          generator_answer, reviewer_provider, reviewer_model, reviewer_answer,
          answers_matched, quality_score, verdict, critique_notes, attempt_number, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        audit.questionId || null,
        audit.subject || 'Ümumi',
        parseInt(audit.grade) || 9,
        audit.topic || 'Ümumi',
        audit.generatorProvider || 'openai',
        audit.generatorModel || 'default',
        audit.generatorAnswer || 'A',
        audit.reviewerProvider || 'claude',
        audit.reviewerModel || 'default',
        audit.reviewerAnswer || 'A',
        audit.answersMatched ? 1 : 0,
        audit.qualityScore || 7,
        audit.verdict || 'APPROVED',
        audit.critiqueNotes || '',
        audit.attemptNumber || 1,
        now
      );
      return id;
    } catch (e) {
      console.warn('[QuestionMemory] logReviewAudit error:', e.message);
      return null;
    }
  }

  /**
   * Get recent review audit logs
   */
  getReviewAuditLogs(limit = 50) {
    try {
      return db.prepare('SELECT * FROM QuestionReviewAuditLogs ORDER BY created_at DESC LIMIT ?').all(limit);
    } catch (e) {
      return [];
    }
  }

  /**
   * Clear question memory (for testing or reset purposes)
   */
  clearMemory() {
    db.prepare('DELETE FROM GeneratedQuestionsHistory').run();
    db.prepare('DELETE FROM QuestionReviewAuditLogs').run();
    return { success: true };
  }
}

export const questionMemory = new QuestionMemory();
