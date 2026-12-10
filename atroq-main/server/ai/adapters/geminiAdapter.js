// server/ai/adapters/geminiAdapter.js
// EDUNEX - Google Gemini Provider Adapter (Free Tier Active Models: Gemini 3.5 Flash-Lite, 3 Flash Preview, 3.8 Flash)

import { BaseAiAdapter } from '../baseAdapter.js';
import { SUPPORTED_PROVIDERS } from '../types.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-flash-lite-latest',
  'gemini-flash-latest'
];

// Retired or unavailable models on Google AI Studio Free Tier (auto-migrated to active defaults)
const RETIRED_OR_UNAVAILABLE_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-flash-001',
  'gemini-1.5-flash-002',
  'gemini-1.5-pro',
  'gemini-1.5-pro-latest',
  'gemini-2.0-flash',
  'gemini-2.0-flash-001',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash-lite-001',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite'
]);

/**
 * Resolve any legacy/retired Gemini model name to an active Free-Tier model.
 */
export function resolveActiveGeminiModel(requestedModel) {
  const clean = typeof requestedModel === 'string' ? requestedModel.trim() : '';
  if (!clean || RETIRED_OR_UNAVAILABLE_MODELS.has(clean)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return clean;
}

/**
 * Extract only non-thought output text from Gemini candidate parts.
 */
function extractGeminiCandidateText(data) {
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  return parts
    .filter(p => !p?.thought && typeof p?.text === 'string')
    .map(p => p.text)
    .join('')
    .trim();
}

export class GeminiAdapter extends BaseAiAdapter {
  constructor() {
    super(SUPPORTED_PROVIDERS.GEMINI);
  }

  /**
   * Build ordered deduplicated list of candidate models starting from requested/default.
   */
  getCandidateModels(requestedModel = null) {
    const primary = resolveActiveGeminiModel(requestedModel || this.defaultModel);
    return [primary, ...GEMINI_FALLBACK_MODELS].filter((m, i, arr) => arr.indexOf(m) === i);
  }

  /**
   * Execute a single generateContent HTTP request with timeout.
   */
  async invokeGenerateEndpoint(cleanKey, modelName, requestBody, timeoutMs = 45000) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify(requestBody)
      });

      if (res.ok) {
        return res.json();
      }

      const errData = await res.json().catch(() => ({}));
      const msg = errData?.error?.message || `HTTP ${res.status}: ${res.statusText}`;
      if ((res.status === 503 || res.status === 429) && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      const err = new Error(`[${modelName}] ${msg}`);
      err.statusCode = res.status;
      throw err;
    }
  }

  /**
   * Test connection with Google Gemini API by verifying BOTH key inventory and live generateContent.
   */
  async testConnection(apiKey, model = null) {
    if (!apiKey || !apiKey.trim()) {
      return {
        isConfigured: false,
        isReachable: false,
        latencyMs: 0,
        activeModel: null,
        availableModels: this.availableModels,
        error: 'Google Gemini API açarı daxil edilməyib.'
      };
    }

    const cleanKey = apiKey.trim();
    const candidates = this.getCandidateModels(model);

    const { result, latencyMs, error } = await this.measureTime(async () => {
      // 1. Validate API key via models list
      const listEndpoint = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`;
      const listRes = await fetch(listEndpoint, {
        method: 'GET',
        signal: AbortSignal.timeout(15000)
      });

      if (!listRes.ok) {
        const data = await listRes.json().catch(() => ({}));
        const msg = data?.error?.message || `HTTP ${listRes.status}: ${listRes.statusText}`;
        throw new Error(msg);
      }

      // 2. Verify an actual generateContent call succeeds (prevents false-positives on retired models)
      const pingBody = {
        contents: [{ parts: [{ text: 'Cavab olaraq yalnız OK yaz.' }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 32 }
      };

      let lastPingError = null;
      for (const mName of candidates) {
        try {
          const data = await this.invokeGenerateEndpoint(cleanKey, mName, pingBody, 15000);
          const reply = extractGeminiCandidateText(data);
          if (reply) {
            return { workingModel: mName };
          }
        } catch (pingErr) {
          lastPingError = pingErr;
        }
      }

      throw lastPingError || new Error('Heç bir aktiv Gemini modeli sorğuya cavab vermədi.');
    });

    if (error) {
      return {
        isConfigured: true,
        isReachable: false,
        latencyMs,
        activeModel: candidates[0],
        availableModels: this.availableModels,
        error: error.message
      };
    }

    return {
      isConfigured: true,
      isReachable: true,
      latencyMs,
      activeModel: result.workingModel,
      availableModels: this.availableModels,
      error: null
    };
  }

  /**
   * Execute text, JSON, or multimodal (inlineData) content generation with automatic model fallback.
   */
  async generate(request, apiKey, model = null) {
    if (!apiKey || !apiKey.trim()) {
      throw new Error('Google Gemini API açarı tələb olunur.');
    }

    const cleanKey = apiKey.trim();
    const candidateModels = this.getCandidateModels(model || request.model);
    const isJson = request.responseFormat === 'json';

    const parts = [];
    if (request.systemPrompt) {
      parts.push({ text: `[TƏLİMATLAR / SİSTEM QAYDALARI]:\n${request.systemPrompt}\n\n` });
    }
    if (request.prompt) {
      parts.push({ text: request.prompt });
    }
    if (request.inlineData?.data) {
      parts.push({
        inlineData: {
          mimeType: request.inlineData.mimeType || 'image/png',
          data: request.inlineData.data
        }
      });
    }

    const requestBody = {
      contents: [{ parts }],
      generationConfig: {
        temperature: request.temperature ?? 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: request.maxTokens ?? 16384
      }
    };

    if (isJson) {
      requestBody.generationConfig.responseMimeType = 'application/json';
    }

    let lastError = null;
    let successfulData = null;
    let parsedJson = null;
    let textContent = '';
    let usedModel = candidateModels[0];
    let latencyMs = 0;

    for (const mName of candidateModels) {
      const perModelBody = {
        ...requestBody,
        generationConfig: {
          ...requestBody.generationConfig,
          ...(isJson && mName.startsWith('gemini-3') ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {})
        }
      };

      const timeResult = await this.measureTime(async () => {
        const data = await this.invokeGenerateEndpoint(cleanKey, mName, perModelBody, request.timeoutMs ?? 45000);
        const extracted = extractGeminiCandidateText(data);
        if (!extracted) {
          throw new Error(`[${mName}] Boş cavab qaytarıldı.`);
        }
        const parsed = isJson ? this.extractJson(extracted) : null;
        if (isJson && !parsed) {
          throw new Error(`[${mName}] Qaytarılan JSON formatı düzgün oxunmadı.`);
        }
        return { data, extracted, parsed };
      });

      if (!timeResult.error && timeResult.result) {
        successfulData = timeResult.result.data;
        textContent = timeResult.result.extracted;
        parsedJson = timeResult.result.parsed;
        usedModel = mName;
        latencyMs = timeResult.latencyMs;
        break;
      } else {
        lastError = timeResult.error;
        console.warn(`[GeminiAdapter] ${mName} uğursuz oldu: ${timeResult.error?.message}. Növbəti model yoxlanılır...`);
      }
    }

    if (!successfulData) {
      throw (lastError || new Error('Google Gemini API-dən cavab alına bilmədi.'));
    }

    const usage = successfulData?.usageMetadata || {};
    const inputTokens = usage.promptTokenCount || Math.round((request.prompt?.length || 0) / 4);
    const outputTokens =
      (usage.candidatesTokenCount || Math.round(textContent.length / 4)) +
      (usage.thoughtsTokenCount || 0);
    const totalTokens = usage.totalTokenCount || (inputTokens + outputTokens);
    const costUsd = this.calculateCost(usedModel, inputTokens, outputTokens);

    return {
      provider: this.providerId,
      model: usedModel,
      text: textContent,
      parsedJson,
      latencyMs,
      tokens: {
        input: inputTokens,
        output: outputTokens,
        total: totalTokens
      },
      costUsd
    };
  }
}
