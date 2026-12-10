// server/routes/aiGatewayRoutes.js
// EDUNEX - Central Multi-Provider AI Gateway Express Routes

import express from 'express';
import { aiGateway } from '../ai/aiGateway.js';
import { keyVault } from '../ai/keyVault.js';
import { questionMemory } from '../ai/questionMemory.js';
import { similarityEngine } from '../ai/similarityEngine.js';
import { negativeContextBuilder } from '../ai/negativeContext.js';
import { deduplicationFilter } from '../ai/deduplicationFilter.js';
import { reviewerEngine } from '../ai/reviewerEngine.js';
import { generatorCriticPipeline } from '../ai/generatorCriticPipeline.js';
import { buildDimArtiPrompt, buildDiagramArtistServerPrompt, cleanQuestionExamText } from '../ai/dimArtiPedagogy.js';

export const aiRouter = express.Router();

function extractQuestionsList(parsedJson) {
  if (Array.isArray(parsedJson)) return parsedJson;
  if (parsedJson && Array.isArray(parsedJson.questions)) return parsedJson.questions;
  if (parsedJson && Array.isArray(parsedJson.items)) return parsedJson.items;
  return [];
}

/**
 * 1. GET /api/ai/providers
 * Returns all supported providers, whether they have a key configured, their models, pricing, and metrics.
 * Note: RAW KEYS ARE NEVER EXPOSED. Only masked keys or null are returned.
 */
aiRouter.get('/providers', async (req, res) => {
  try {
    const providers = await aiGateway.listProviders();
    res.json({ success: true, providers });
  } catch (err) {
    console.error('Error fetching AI providers:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 2. POST /api/ai/test
 * Test an API key (either a newly submitted key or the currently stored key)
 * Body: { provider: 'openai' | 'gemini' | 'claude' | 'deepseek', apiKey?: string, model?: string }
 */
aiRouter.post('/test', async (req, res) => {
  try {
    const { provider, apiKey, model } = req.body;
    if (!provider) {
      return res.status(400).json({ success: false, error: 'Provayder göstərilməlidir.' });
    }

    const testResult = await aiGateway.testProvider(provider, apiKey, model);
    res.json({ success: true, ...testResult });
  } catch (err) {
    console.error(`Error testing provider ${req.body?.provider}:`, err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 3. POST /api/ai/save-key
 * Securely store an API key on the server
 * Body: { provider: string, apiKey: string, defaultModel?: string }
 */
aiRouter.post('/save-key', (req, res) => {
  try {
    const { provider, apiKey, defaultModel } = req.body;
    if (!provider || !apiKey || !apiKey.trim()) {
      return res.status(400).json({ success: false, error: 'Provayder və API açarı daxil edilməlidir.' });
    }

    const saved = keyVault.saveKey(provider, apiKey.trim(), defaultModel);
    res.json({
      success: true,
      message: `${provider} üçün API açarı uğurla saxlanıldı.`,
      maskedKey: saved.maskedKey
    });
  } catch (err) {
    console.error(`Error saving key for ${req.body?.provider}:`, err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 4. POST /api/ai/delete-key
 * Remove an API key from the server
 * Body: { provider: string }
 */
aiRouter.post('/delete-key', (req, res) => {
  try {
    const { provider } = req.body;
    if (!provider) {
      return res.status(400).json({ success: false, error: 'Provayder göstərilməlidir.' });
    }

    keyVault.deleteKey(provider);
    res.json({ success: true, message: `${provider} üçün API açarı silindi.` });
  } catch (err) {
    console.error(`Error deleting key for ${req.body?.provider}:`, err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 5. POST /api/ai/generate
 * Unified generation endpoint with automatic failover
 * Body: { 
 *   prompt: string, 
 *   systemPrompt?: string, 
 *   responseFormat?: 'json' | 'text', 
 *   temperature?: number, 
 *   maxTokens?: number,
 *   preferredProvider?: string,
 *   model?: string
 * }
 */
aiRouter.post('/generate', async (req, res) => {
  try {
    const {
      prompt,
      systemPrompt,
      responseFormat = 'json',
      temperature,
      maxTokens,
      preferredProvider,
      model
    } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ success: false, error: 'Prompt daxil edilməlidir.' });
    }

    const request = {
      prompt,
      systemPrompt,
      responseFormat,
      temperature,
      maxTokens
    };

    const options = {
      preferredProvider,
      model
    };

    const result = await aiGateway.executeWithFailover(request, options);
    res.json(result);
  } catch (err) {
    console.error('Error in /api/ai/generate:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 6. GET /api/ai/metrics
 * Usage metrics and cost tracking
 */
aiRouter.get('/metrics', async (req, res) => {
  try {
    const providers = await aiGateway.listProviders();
    const totalCost = providers.reduce((sum, p) => sum + (p.metrics?.totalCostUsd || 0), 0);
    const totalTokens = providers.reduce((sum, p) => sum + (p.metrics?.totalTokens || 0), 0);

    res.json({
      success: true,
      totalCostUsd: Number(totalCost.toFixed(4)),
      totalTokens,
      providers: providers.map(p => ({
        id: p.id,
        name: p.name,
        isConfigured: p.isConfigured,
        metrics: p.metrics
      }))
    });
  } catch (err) {
    console.error('Error fetching metrics:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 7. GET /api/ai/memory/stats
 * Statistics on persistent question memory database
 */
aiRouter.get('/memory/stats', (req, res) => {
  try {
    const totalCount = questionMemory.getTotalCount();
    const { subject, grade, topic } = req.query;
    const sample = questionMemory.getPastQuestions(subject || 'Riyaziyyat', grade || null, topic || null, 10);

    res.json({
      success: true,
      totalStoredQuestions: totalCount,
      sampleRecentQuestions: sample.map(q => ({
        id: q.id,
        subject: q.subject,
        grade: q.grade,
        topic: q.topic,
        questionText: q.question_text.slice(0, 100),
        correctAnswer: q.correct_answer,
        thinkingMethod: q.thinking_method,
        createdAt: q.created_at
      }))
    });
  } catch (err) {
    console.error('Error fetching memory stats:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 8. POST /api/ai/memory/check-duplicate
 * Evaluate candidate question text against persistent memory
 * Body: { questionText: string, subject?: string, grade?: number, topic?: string }
 */
aiRouter.post('/memory/check-duplicate', (req, res) => {
  try {
    const { questionText, subject = 'Ümumi', grade = 9, topic = '' } = req.body;
    if (!questionText) {
      return res.status(400).json({ success: false, error: 'Sual mətni daxil edilməlidir.' });
    }

    const pastQuestions = questionMemory.getPastQuestions(subject, grade, topic, 100);
    const evaluation = similarityEngine.evaluateCandidate(questionText, pastQuestions);

    res.json({
      success: true,
      ...evaluation
    });
  } catch (err) {
    console.error('Error checking duplicate:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 9. POST /api/ai/memory/clear
 * Clear persistent memory (for test automation / reset)
 */
aiRouter.post('/memory/clear', (req, res) => {
  try {
    const result = questionMemory.clearMemory();
    res.json({ success: true, message: 'Daimi sual yaddaşı uğurla təmizləndi.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 10. POST /api/ai/generate-test
 * End-to-End Test Generator with Negative Context Injection, Deduplication, and Persistent Storage
 */
aiRouter.post('/generate-test', async (req, res) => {
  try {
    const {
      subject = 'Riyaziyyat',
      grade = 9,
      topics = [],
      closedCount = 5,
      openCount = 0,
      difficulty = 'medium',
      mode = 'dim',
      visualMode = 'none',
      visualStyle = '3d',
      preferredProvider
    } = req.body;

    const totalReq = closedCount + openCount;
    const modeBadge = mode === 'arti' ? 'ARTİ' : mode === 'dim' ? 'DİM' : 'Hibrid';

    // 1. Build Negative Context from previous generations of this subject/topic
    const negCtx = negativeContextBuilder.buildNegativeContext(subject, grade, topics);

    // 2. Stage 4: DİM / ARTİ Pedaqoji Prompt (Blum Taksonomiyası, KaTeX dərslik formatı, artıq başlıqsız)
    const basePrompt = buildDimArtiPrompt({
      subject,
      grade,
      topics,
      count: totalReq,
      closedCount,
      openCount,
      difficulty,
      mode,
      examProfile: req.body?.examProfile || 'buraxilis',
      questionTypes: req.body?.questionTypes || ['single_choice'],
      visualMode,
      visualStyle
    });

    const prompt = `
${basePrompt}

ƏVVƏLKİ TƏKRARLARIN VƏ STATİK ŞABLONLARIN QARŞISINI ALMAQ ÜÇÜN XÜSUSİ TƏLİMAT:
${negCtx.promptFragment}
`;

    // 3. Execute generation via AI Gateway (with automatic failover)
    const genResult = await aiGateway.executeWithFailover({
      prompt,
      responseFormat: 'json',
      temperature: 0.85,
      maxTokens: 16384
    }, { preferredProvider });

    const rawQuestions = extractQuestionsList(genResult.parsedJson).map(q => ({
      ...q,
      question_text: cleanQuestionExamText(q.question_text || '')
    }));

    // 4. Pass through Deduplication Filter (rejection of duplicates + bounded replacement)
    const filterResult = await deduplicationFilter.filterAndDeduplicate(rawQuestions, {
      subject,
      grade,
      topic: topics[0] || subject,
      mode
    });

    res.json({
      success: true,
      provider: genResult.provider,
      model: genResult.model,
      latencyMs: genResult.latencyMs,
      questions: filterResult.approvedQuestions.slice(0, totalReq),
      deduplicationStats: {
        totalGenerated: rawQuestions.length,
        rejectedDuplicates: filterResult.rejectedCount,
        rejections: filterResult.rejections,
        savedToMemory: filterResult.savedToMemoryCount,
        suggestedStrategy: negCtx.suggestedStrategy
      }
    });
  } catch (err) {
    console.error('Error in /api/ai/generate-test:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 11. POST /api/ai/review
 * Blind independent solving and critique of a single question
 */
aiRouter.post('/review', async (req, res) => {
  try {
    const { question, generatorProvider = 'openai' } = req.body;
    if (!question || !question.question_text) {
      return res.status(400).json({ success: false, error: 'Sual obyekti daxil edilməlidir.' });
    }

    const review = await reviewerEngine.reviewQuestion(question, { generatorProvider });
    res.json({ success: true, ...review });
  } catch (err) {
    console.error('Error reviewing question:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 12. GET /api/ai/review/audit-logs
 * Fetch recent QuestionReviewAuditLogs
 */
aiRouter.get('/review/audit-logs', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const logs = questionMemory.getReviewAuditLogs(limit);
    res.json({ success: true, total: logs.length, logs });
  } catch (err) {
    console.error('Error fetching review audit logs:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 13. POST /api/ai/pipeline/generate
 * Full Multi-Agent Pipeline: Generator AI -> Blind Reviewer AI -> Deduplication -> Memory
 */
aiRouter.post('/pipeline/generate', async (req, res) => {
  try {
    const pipelineResult = await generatorCriticPipeline.generateReviewedAndDeduplicatedTest(req.body);
    res.json(pipelineResult);
  } catch (err) {
    console.error('Error in /api/ai/pipeline/generate:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 14. POST /api/ai/ocr-image
 * Extract text & math questions from a base64 PNG/JPEG image using server-side Gemini Vision
 */
aiRouter.post('/ocr-image', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/png', prompt, clientApiKey } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ success: false, error: 'Şəkil məlumatı göndərilməyib.' });
    }

    const apiKey = keyVault.getRawKey('gemini') || (typeof clientApiKey === 'string' ? clientApiKey.trim() : '');
    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Serverdə Gemini API açarı tapılmadı. AI Tənzimləmələrindən Gemini açarı əlavə edin.'
      });
    }

    const ocrPrompt =
      prompt ||
      'Bu imtahan səhifəsindəki bütün test suallarını və variantlarını dəqiq mətnə çevir. Hər sualı "1. Sual mətni", variantları isə "A) ... B) ... C) ... D) ... E) ..." formatında yaz. ÇOX VACİB: Bütün riyazi ifadələri, funksiyaları, qüvvətləri, kökləri, kəsrləri və yunan hərflərini mütləq LaTeX formatında $...$ daxilində yaz (məsələn: $\\sin^2\\alpha + \\cos^2\\alpha$, $\\sqrt{x}$, $\\sqrt[3]{a}$, $\\frac{a}{b}$, $x^2$, $a_n$, $\\log_2 x$, $\\le, \\ge, \\neq, \\pi$). Heç vaxt sin2 a kimi düz mətn yazma, həmişə $\\sin^2\\alpha$ kimi yaz. Əlavə şərh yazma.';

    const geminiAdapter = aiGateway.getAdapter('gemini');
    const ocrResult = await geminiAdapter.generate(
      {
        prompt: ocrPrompt,
        inlineData: { mimeType, data: imageBase64 },
        responseFormat: 'text',
        temperature: 0.2,
        maxTokens: 8192
      },
      apiKey
    );

    res.json({ success: true, text: ocrResult.text, model: ocrResult.model });
  } catch (err) {
    console.error('Error in /api/ai/ocr-image:', err);
    const status = /API açarı|tapılmadı/i.test(err.message) ? 400 : 502;
    res.status(status).json({ success: false, error: err.message });
  }
});

/**
 * 14b. POST /api/ai/generate-diagram
 * Generate a rich 3D/2D educational vector SVG illustration aligned with full question details
 */
aiRouter.post('/generate-diagram', async (req, res) => {
  try {
    const {
      questionText,
      options = [],
      visualSpec = '',
      visualStyle = '3d',
      subject = 'Ümumi',
      grade = '9-cu sinif'
    } = req.body || {};

    if (!questionText || typeof questionText !== 'string' || !questionText.trim()) {
      return res.status(400).json({ success: false, error: 'Diaqram üçün sual mətni daxil edilməlidir.' });
    }

    const diagramPrompt = buildDiagramArtistServerPrompt({
      questionText,
      options,
      visualSpec,
      visualStyle,
      subject,
      grade
    });

    const extractSvg = (result) => {
      const parsed = result?.parsedJson || {};
      const candidate = parsed.svg_diagram || parsed.svg || (result?.text || '').match(/<svg[\s\S]*?<\/svg>/i)?.[0] || '';
      const primitiveCount = (candidate.match(/<(?:path|rect|circle|ellipse|polygon|polyline|line)\b/gi) || []).length;
      const isRich = /<svg[\s\S]*<\/svg>/i.test(candidate) && candidate.length >= 260 && primitiveCount >= 2;
      return isRich ? candidate : '';
    };

    // Prefer gemini-3-flash-preview for rich 3D/shaded academic graphics (with automatic fallback)
    let genResult = await aiGateway.executeWithFailover(
      {
        prompt: diagramPrompt,
        responseFormat: 'json',
        temperature: 0.45,
        maxTokens: 12288,
        timeoutMs: 45000
      },
      { model: 'gemini-3-flash-preview' }
    );

    let svgDiagram = extractSvg(genResult);

    // Retry with gemini-3.8-flash if the first SVG was empty or too bare
    if (!svgDiagram) {
      genResult = await aiGateway.executeWithFailover(
        {
          prompt: diagramPrompt,
          responseFormat: 'json',
          temperature: 0.5,
          maxTokens: 12288,
          timeoutMs: 45000
        },
        { model: 'gemini-3.8-flash' }
      );
      svgDiagram = extractSvg(genResult);
    }

    if (!svgDiagram) {
      return res.status(502).json({ success: false, error: 'AI etibarlı və dolğun 3D/2D təsvir qaytarmadı.' });
    }

    res.json({
      success: true,
      svg_diagram: svgDiagram,
      provider: genResult.provider,
      model: genResult.model,
      latencyMs: genResult.latencyMs
    });
  } catch (err) {
    console.error('Error in /api/ai/generate-diagram:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 15. POST /api/ai/set-model
 * Update active default model for a configured provider
 */
aiRouter.post('/set-model', (req, res) => {
  try {
    const { provider, model } = req.body || {};
    if (!provider || !model) {
      return res.status(400).json({ success: false, error: 'Provayder və model seçilməlidir.' });
    }
    const updated = keyVault.setDefaultModel(provider, model);
    res.json({ success: true, ...updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});


