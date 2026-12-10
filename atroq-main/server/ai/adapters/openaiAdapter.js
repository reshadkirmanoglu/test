// server/ai/adapters/openaiAdapter.js
// EDUNEX - OpenAI Provider Adapter (GPT-4o, GPT-4o-mini, o3-mini)

import { BaseAiAdapter } from '../baseAdapter.js';
import { SUPPORTED_PROVIDERS } from '../types.js';

export class OpenAiAdapter extends BaseAiAdapter {
  constructor() {
    super(SUPPORTED_PROVIDERS.OPENAI);
  }

  /**
   * Test connection with OpenAI API
   */
  async testConnection(apiKey, model = null) {
    if (!apiKey || !apiKey.trim()) {
      return {
        isConfigured: false,
        isReachable: false,
        latencyMs: 0,
        activeModel: null,
        availableModels: this.availableModels,
        error: 'OpenAI API açarı daxil edilməyib.'
      };
    }

    const targetModel = model || this.defaultModel;
    const { result, latencyMs, error } = await this.measureTime(async () => {
      // Lightweight verification call to /v1/models or test ping
      const res = await fetch('https://api.openai.com/v1/models', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey.trim()}`
        }
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg = data?.error?.message || `HTTP ${res.status}: ${res.statusText}`;
        throw new Error(msg);
      }

      const data = await res.json();
      const allModelIds = (data?.data || []).map(m => m.id);
      return { allModelIds };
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
   * Execute chat completion with OpenAI
   */
  async generate(request, apiKey, model = null) {
    if (!apiKey || !apiKey.trim()) {
      throw new Error('OpenAI API açarı tələb olunur.');
    }

    const activeModel = model || request.model || this.defaultModel;
    const isJson = request.responseFormat === 'json';

    const messages = [];
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt });
    }
    messages.push({ role: 'user', content: request.prompt });

    const body = {
      model: activeModel,
      messages,
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 4096
    };

    if (isJson) {
      body.response_format = { type: 'json_object' };
    }

    const { result, latencyMs, error } = await this.measureTime(async () => {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData?.error?.message || `OpenAI API Error: HTTP ${res.status}`;
        throw new Error(msg);
      }

      return res.json();
    });

    if (error) {
      throw error;
    }

    const choice = result?.choices?.[0];
    const textContent = choice?.message?.content || '';
    const inputTokens = result?.usage?.prompt_tokens || 0;
    const outputTokens = result?.usage?.completion_tokens || 0;
    const totalTokens = result?.usage?.total_tokens || (inputTokens + outputTokens);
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
