// server/ai/keyVault.js
// EDUNEX - Secure Server-Side Key Vault & Configuration Manager

import { db } from '../db.js';
import { SUPPORTED_PROVIDERS } from './types.js';

// Initialize the database table for AI provider configs
export function initKeyVaultTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS AiProviderConfigs (
      provider TEXT PRIMARY KEY,
      api_key TEXT NOT NULL,
      default_model TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      latency_ms INTEGER DEFAULT 0,
      total_tokens_used INTEGER DEFAULT 0,
      total_cost_usd REAL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

/**
 * Mask an API key so that the raw secret is NEVER sent to the browser
 * e.g., "sk-proj-1234567890abcdef" -> "sk-proj-••••••••cdef"
 */
export function maskApiKey(key) {
  if (!key || typeof key !== 'string') return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••••••';
  const prefix = trimmed.slice(0, 7);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••••••${suffix}`;
}

export class KeyVault {
  constructor() {
    initKeyVaultTable();
  }

  /**
   * Get raw key for internal server use only
   */
  getRawKey(provider) {
    // 1. Check database first
    const row = db.prepare('SELECT api_key, is_active FROM AiProviderConfigs WHERE provider = ?').get(provider);
    if (row && row.is_active && row.api_key) {
      return row.api_key.trim();
    }

    // 2. Check environment variables as secondary fallback
    const envMap = {
      [SUPPORTED_PROVIDERS.OPENAI]: process.env.OPENAI_API_KEY,
      [SUPPORTED_PROVIDERS.GEMINI]: process.env.GEMINI_API_KEY,
      [SUPPORTED_PROVIDERS.CLAUDE]: process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY,
      [SUPPORTED_PROVIDERS.DEEPSEEK]: process.env.DEEPSEEK_API_KEY
    };

    const envKey = envMap[provider];
    if (envKey && typeof envKey === 'string' && envKey.trim()) {
      return envKey.trim();
    }

    return null;
  }

  /**
   * Check if a provider has a configured API key
   */
  hasKey(provider) {
    const key = this.getRawKey(provider);
    return Boolean(key && key.length > 5);
  }

  /**
   * Save or update an API key securely
   */
  saveKey(provider, apiKey, defaultModel = null) {
    if (!apiKey || !apiKey.trim()) {
      throw new Error('API açarı boş ola bilməz.');
    }
    const cleanKey = apiKey.trim();
    const now = new Date().toISOString();

    const existing = db.prepare('SELECT provider FROM AiProviderConfigs WHERE provider = ?').get(provider);
    if (existing) {
      db.prepare(`
        UPDATE AiProviderConfigs 
        SET api_key = ?, default_model = COALESCE(?, default_model), is_active = 1, updated_at = ?
        WHERE provider = ?
      `).run(cleanKey, defaultModel, now, provider);
    } else {
      db.prepare(`
        INSERT INTO AiProviderConfigs (provider, api_key, default_model, is_active, created_at, updated_at)
        VALUES (?, ?, ?, 1, ?, ?)
      `).run(provider, cleanKey, defaultModel, now, now);
    }

    return { success: true, maskedKey: maskApiKey(cleanKey) };
  }

  /**
   * Update preferred default model for an existing provider config
   */
  setDefaultModel(provider, defaultModel) {
    if (!provider || !defaultModel || !defaultModel.trim()) {
      throw new Error('Provayder və model adı tələb olunur.');
    }
    const cleanModel = defaultModel.trim();
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT provider FROM AiProviderConfigs WHERE provider = ?').get(provider);
    if (!existing) {
      throw new Error(`${provider} üçün əvvəlcə API açarı yadda saxlanılmalıdır.`);
    }
    db.prepare('UPDATE AiProviderConfigs SET default_model = ?, updated_at = ? WHERE provider = ?').run(
      cleanModel,
      now,
      provider
    );
    return { success: true, defaultModel: cleanModel };
  }

  /**
   * Remove or deactivate a provider key
   */
  deleteKey(provider) {
    db.prepare('DELETE FROM AiProviderConfigs WHERE provider = ?').run(provider);
    return { success: true };
  }

  /**
   * Get safe metadata for all providers for frontend display (NO raw keys!)
   */
  getSafeProviderConfigs() {
    const rows = db.prepare('SELECT provider, default_model, is_active, latency_ms, total_tokens_used, total_cost_usd, updated_at FROM AiProviderConfigs').all();
    const configs = {};

    rows.forEach(r => {
      configs[r.provider] = {
        isConfigured: true,
        isActive: Boolean(r.is_active),
        defaultModel: r.default_model,
        latencyMs: r.latency_ms || 0,
        totalTokens: r.total_tokens_used || 0,
        totalCostUsd: Number((r.total_cost_usd || 0).toFixed(4)),
        updatedAt: r.updated_at
      };
    });

    return configs;
  }

  /**
   * Update metrics after execution
   */
  recordUsage(provider, latencyMs, tokens = 0, costUsd = 0) {
    try {
      db.prepare(`
        UPDATE AiProviderConfigs 
        SET latency_ms = ?, 
            total_tokens_used = total_tokens_used + ?, 
            total_cost_usd = total_cost_usd + ?,
            updated_at = ?
        WHERE provider = ?
      `).run(latencyMs || 0, tokens || 0, costUsd || 0, new Date().toISOString(), provider);
    } catch (e) {
      console.warn(`[KeyVault] recordUsage error for ${provider}:`, e.message);
    }
  }
}

export const keyVault = new KeyVault();
