// server/ai/aiGateway.js
// EDUNEX - Central Multi-Provider AI Gateway & Failover Orchestrator

import { SUPPORTED_PROVIDERS, PROVIDER_METADATA } from './types.js';
import { keyVault, maskApiKey } from './keyVault.js';
import { OpenAiAdapter } from './adapters/openaiAdapter.js';
import { GeminiAdapter } from './adapters/geminiAdapter.js';
import { ClaudeAdapter } from './adapters/claudeAdapter.js';
import { DeepSeekAdapter } from './adapters/deepseekAdapter.js';

export class AiGateway {
  constructor() {
    this.adapters = new Map();

    // Register all default supported providers
    this.registerAdapter(new OpenAiAdapter());
    this.registerAdapter(new GeminiAdapter());
    this.registerAdapter(new ClaudeAdapter());
    this.registerAdapter(new DeepSeekAdapter());
  }

  /**
   * Register a new AI Provider Adapter (Extensible Architecture)
   */
  registerAdapter(adapter) {
    if (!adapter || !adapter.id) {
      throw new Error('Adapter must have a valid id');
    }
    this.adapters.set(adapter.id, adapter);
  }

  /**
   * Get an adapter by ID
   */
  getAdapter(providerId) {
    return this.adapters.get(providerId);
  }

  /**
   * List all providers with their live configuration status and metadata
   */
  async listProviders() {
    const safeConfigs = keyVault.getSafeProviderConfigs();
    const result = [];

    for (const [id, meta] of Object.entries(PROVIDER_METADATA)) {
      const adapter = this.adapters.get(id);
      const rawKey = keyVault.getRawKey(id);
      const isConfigured = Boolean(rawKey && rawKey.length > 5);
      const dbConfig = safeConfigs[id];

      result.push({
        id,
        name: meta.name,
        company: meta.company,
        description: meta.description,
        isConfigured,
        isActive: isConfigured && (dbConfig ? dbConfig.isActive : true),
        maskedKey: isConfigured ? maskApiKey(rawKey) : null,
        defaultModel: dbConfig?.defaultModel || meta.defaultModel,
        availableModels: meta.availableModels,
        pricing: meta.pricing,
        website: meta.website,
        metrics: {
          latencyMs: dbConfig?.latencyMs || 0,
          totalTokens: dbConfig?.totalTokens || 0,
          totalCostUsd: dbConfig?.totalCostUsd || 0,
          updatedAt: dbConfig?.updatedAt || null
        }
      });
    }

    return result;
  }

  /**
   * Test a specific provider's API key and latency
   */
  async testProvider(providerId, customApiKey = null, model = null) {
    const adapter = this.getAdapter(providerId);
    if (!adapter) {
      return {
        provider: providerId,
        isConfigured: false,
        isReachable: false,
        latencyMs: 0,
        error: `Provayder tapılmadı: ${providerId}`
      };
    }

    const keyToTest = (customApiKey && customApiKey.trim()) || keyVault.getRawKey(providerId);
    if (!keyToTest) {
      return {
        provider: providerId,
        isConfigured: false,
        isReachable: false,
        latencyMs: 0,
        error: `${adapter.name} API açarı daxil edilməyib.`
      };
    }

    const testResult = await adapter.testConnection(keyToTest, model);
    
    // If test was successful and customApiKey was provided, we don't auto-save; user decides
    return {
      provider: providerId,
      name: adapter.name,
      ...testResult
    };
  }

  /**
   * Get the ordered list of candidate providers for failover execution
   */
  getCandidateProviders(preferredProvider = null) {
    const configured = [];

    // 1. If preferred provider is configured, place it first
    if (preferredProvider && keyVault.hasKey(preferredProvider) && this.adapters.has(preferredProvider)) {
      configured.push(preferredProvider);
    }

    // 2. Add remaining configured providers in default priority order
    const priorityOrder = [
      SUPPORTED_PROVIDERS.OPENAI,
      SUPPORTED_PROVIDERS.GEMINI,
      SUPPORTED_PROVIDERS.DEEPSEEK,
      SUPPORTED_PROVIDERS.CLAUDE
    ];

    for (const p of priorityOrder) {
      if (!configured.includes(p) && keyVault.hasKey(p) && this.adapters.has(p)) {
        configured.push(p);
      }
    }

    return configured;
  }

  /**
   * Alias for executeWithFailover
   */
  async generate(request, options = {}) {
    return this.executeWithFailover(request, options);
  }

  /**
   * Execute AI generation with Automatic Multi-Provider Failover
   */
  async executeWithFailover(request, options = {}) {
    const preferred = options.preferredProvider || null;
    const candidates = this.getCandidateProviders(preferred);

    if (candidates.length === 0) {
      throw new Error(
        'Heç bir aktiv AI provayderi konfiqurasiya edilməyib. Zəhmət olmasa tənzimləmələrdən ən azı bir AI açarı (OpenAI, Gemini, Claude və ya DeepSeek) daxil edin.'
      );
    }

    let lastError = null;
    const failoverPath = [];

    for (const providerId of candidates) {
      const adapter = this.getAdapter(providerId);
      const rawKey = keyVault.getRawKey(providerId);

      if (!adapter || !rawKey) continue;

      failoverPath.push(providerId);

      try {
        const response = await adapter.generate(request, rawKey, options.model);

        // Record metrics in database
        keyVault.recordUsage(
          providerId,
          response.latencyMs,
          response.tokens?.total || 0,
          response.costUsd || 0
        );

        return {
          success: true,
          ...response,
          failoverOccurred: failoverPath.length > 1,
          failoverPath,
          attemptedProvidersCount: failoverPath.length
        };
      } catch (err) {
        lastError = err;
        console.warn(`[AiGateway Failover] ${providerId} xətası: ${err.message}. Növbəti provayderə keçilir...`);
      }
    }

    // If all configured providers failed
    throw new Error(
      `Bütün əlçatan AI provayderlərində (${failoverPath.join(' -> ')}) xəta baş verdi: ${lastError?.message || 'Naməlum xəta'}`
    );
  }
}

export const aiGateway = new AiGateway();
