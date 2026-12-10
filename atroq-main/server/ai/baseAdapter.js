// server/ai/baseAdapter.js
// EDUNEX - Base Abstract Adapter for all AI Providers

import { PROVIDER_METADATA } from './types.js';

export class BaseAiAdapter {
  constructor(providerId) {
    this.providerId = providerId;
    this.metadata = PROVIDER_METADATA[providerId] || {
      id: providerId,
      name: providerId,
      defaultModel: 'default',
      availableModels: [],
      pricing: {}
    };
  }

  get id() {
    return this.providerId;
  }

  get name() {
    return this.metadata.name;
  }

  get defaultModel() {
    return this.metadata.defaultModel;
  }

  get availableModels() {
    return this.metadata.availableModels;
  }

  /**
   * Helper to measure execution time
   */
  async measureTime(fn) {
    const start = performance.now();
    try {
      const result = await fn();
      const latencyMs = Math.round(performance.now() - start);
      return { result, latencyMs, error: null };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);
      return { result: null, latencyMs, error: err };
    }
  }

  /**
   * Calculate cost in USD based on model and token counts
   */
  calculateCost(model, inputTokens, outputTokens) {
    const pricing = this.metadata.pricing?.[model] || { inputPer1M: 0.20, outputPer1M: 0.60 };
    const inputCost = (inputTokens / 1_000_000) * pricing.inputPer1M;
    const outputCost = (outputTokens / 1_000_000) * pricing.outputPer1M;
    return Number((inputCost + outputCost).toFixed(6));
  }

  /**
   * Repair unescaped LaTeX backslashes (e.g. \frac, \cdot, \text, \sqrt) inside JSON strings.
   */
  repairLatexJsonEscapes(jsonStr) {
    return jsonStr.replace(
      /(\\\\)|\\(?=(?:frac|tfrac|dfrac|forall|text|textbf|textit|times|tan|theta|triangle|tau|beta|binom|neq|ne|nabla|notin|rightarrow|Rightarrow|rho|right)|u(?![0-9a-fA-F]{4})|[^"\\/bfnrtu])/g,
      (m, dbl) => (dbl ? dbl : '\\\\')
    );
  }

  /**
   * Clean and parse JSON response from LLMs that may wrap in markdown ```json ... ```
   */
  extractJson(rawText) {
    if (!rawText || typeof rawText !== 'string') return null;
    let clean = rawText.trim();
    if (clean.startsWith('```json')) {
      clean = clean.replace(/^```json\s*/, '');
    } else if (clean.startsWith('```')) {
      clean = clean.replace(/^```\s*/, '');
    }
    if (clean.endsWith('```')) {
      clean = clean.replace(/\s*```$/, '');
    }
    clean = this.repairLatexJsonEscapes(clean.trim())
      .replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(clean);
    } catch (e) {
      // Try to find first [ or { to last ] or }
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
        const sliced = clean.slice(startIdx, endIdx + 1);
        try {
          return JSON.parse(sliced);
        } catch {
          // Recover truncated JSON array of question objects
          const qKeyIdx = sliced.indexOf('"questions"');
          const arrStart = qKeyIdx !== -1 ? sliced.indexOf('[', qKeyIdx) : sliced.indexOf('[');
          if (arrStart !== -1) {
            let searchFrom = sliced.length - 1;
            while (searchFrom > arrStart) {
              const lastObjEnd = sliced.lastIndexOf('}', searchFrom);
              if (lastObjEnd <= arrStart) break;
              const candidate = sliced.slice(arrStart, lastObjEnd + 1) + ']';
              try {
                const arr = JSON.parse(candidate);
                if (Array.isArray(arr) && arr.length > 0) {
                  return qKeyIdx !== -1 ? { questions: arr } : arr;
                }
              } catch {}
              searchFrom = lastObjEnd - 1;
            }
          }
        }
      }
      return null;
    }
  }

  /**
   * Abstract methods to be implemented by child classes
   */
  async testConnection(apiKey, model = null) {
    throw new Error(`testConnection not implemented in ${this.constructor.name}`);
  }

  async generate(request, apiKey, model = null) {
    throw new Error(`generate not implemented in ${this.constructor.name}`);
  }
}
