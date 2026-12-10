// server/ai/adapters/claudeAdapter.js
// EDUNEX - Anthropic Claude Provider Adapter (Claude 3.5 Sonnet, Claude 3.5 Haiku)

import { BaseAiAdapter } from '../baseAdapter.js';
import { SUPPORTED_PROVIDERS } from '../types.js';

export class ClaudeAdapter extends BaseAiAdapter {
  constructor() {
    super(SUPPORTED_PROVIDERS.CLAUDE);
  }

  /**
   * Test connection with Anthropic Claude API
   */
  async testConnection(apiKey, model = null) {
    if (!apiKey || !apiKey.trim()) {
      return {
        isConfigured: false,
        isReachable: false,
        latencyMs: 0,
        activeModel: null,
        availableModels: this.availableModels,
        error: 'Anthropic Claude API açarı daxil edilməyib.'
      };
    }

    const cleanKey = apiKey.trim();
    const targetModel = model || this.defaultModel;

    const { result, latencyMs, error } = await this.measureTime(async () => {
      // Lightweight verification request to /v1/messages
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cleanKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: targetModel,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Salam' }]
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData?.error?.message || `HTTP ${res.status}: ${res.statusText}`;
        throw new Error(msg);
      }

      return res.json();
    });

    if (error) {
      return {
        isConfigured: true,
        isReachable: false,
        latencyMs,
        activeModel: targetModel,
        availableModels: this.availableModels,
        error: error.message
      };
    }

    return {
      isConfigured: true,
      isReachable: true,
      latencyMs,
      activeModel: targetModel,
      availableModels: this.availableModels,
      error: null
    };
  }

  /**
   * Execute message creation with Anthropic Claude
   */
  async generate(request, apiKey, model = null) {
    if (!apiKey || !apiKey.trim()) {
      throw new Error('Anthropic Claude API açarı tələb olunur.');
    }

    const cleanKey = apiKey.trim();
    const activeModel = model || request.model || this.defaultModel;
    const isJson = request.responseFormat === 'json';

    let promptText = request.prompt;
    if (isJson) {
      promptText = `${promptText}\n\n[ÇIXIŞ TƏLƏBİ]: YALNIZ etibarlı JSON formatında cavab ver. Heç bir giriş, izah və ya markdown mətni əlavə etmə. Cavab bilavasitə { və ya [ ilə başlamalıdır.`;
    }

    const body = {
      model: activeModel,
      max_tokens: request.maxTokens ?? 4096,
      temperature: request.temperature ?? 0.7,
      messages: [{ role: 'user', content: promptText }]
    };

    if (request.systemPrompt) {
      body.system = request.systemPrompt;
    }

    const { result, latencyMs, error } = await this.measureTime(async () => {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cleanKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData?.error?.message || `Claude API Error: HTTP ${res.status}`;
        throw new Error(msg);
      }

      return res.json();
    });

    if (error) {
      throw error;
    }

    const textContent = result?.content?.[0]?.text || '';
    const inputTokens = result?.usage?.input_tokens || Math.round(request.prompt.length / 4);
    const outputTokens = result?.usage?.output_tokens || Math.round(textContent.length / 4);
    const totalTokens = inputTokens + outputTokens;
    const costUsd = this.calculateCost(activeModel, inputTokens, outputTokens);
    const parsedJson = isJson ? this.extractJson(textContent) : null;

    return {
      provider: this.providerId,
      model: activeModel,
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
